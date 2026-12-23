import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { db, hashPassword, hashToken, initDatabase, verifyPassword } from './server/db.ts';
import { askNishiTutor } from './server/gemini.ts';
import { runJavaScriptIsolated, runPythonIsolated, runSqlIsolated } from './server/sandbox.ts';
import { buildSpringBootZipBuffer } from './server/springBootExport.ts';

dotenv.config();
initDatabase();

interface AuthenticatedStudent {
  id: number;
  roll_number: string;
  full_name: string;
  email: string;
  department: string;
  semester: number;
  section: string;
  phone: string;
  preferred_language: string;
  guardian_name: string;
  guardian_phone: string;
  bio: string;
  avatar_url: string;
  role: 'student' | 'faculty';
}

interface AuthedRequest extends Request {
  student?: AuthenticatedStudent;
  tokenHash?: string;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));

function createSession(studentId: number): string {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (student_id, token_hash, expires_at) VALUES (?, ?, ?)').run(
    studentId,
    tokenHash,
    expiresAt
  );
  return token;
}

function getStudentById(id: number): AuthenticatedStudent | undefined {
  return db
    .prepare(
      `SELECT id, roll_number, full_name, email, department, semester, section, phone,
              preferred_language, guardian_name, guardian_phone, bio, avatar_url, role
       FROM students WHERE id = ?`
    )
    .get(id) as AuthenticatedStudent | undefined;
}

function requireFaculty(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (req.student?.role !== 'faculty') {
    res.status(403).json({
      error: 'Only Faculty accounts are authorized to update student profiles, marks, attendance, results, or periods.',
    });
    return;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }
  const tokenHash = hashToken(token);
  const row = db
    .prepare('SELECT student_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { student_id: number; expires_at: string } | undefined;

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  const student = getStudentById(row.student_id);
  if (!student) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.student = student;
  req.tokenHash = tokenHash;
  next();
}

function handleZodError(res: Response, parsedError: z.ZodError): void {
  res.status(400).json({ error: parsedError.issues[0]?.message || 'Invalid request input.' });
}

// ---------- Public Auth & Export Endpoints ----------

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Enter a valid student email.').max(120),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(100),
  roll_number: z.string().trim().min(3, 'Roll number is required.').max(30),
  department: z.string().trim().min(2).max(100).default('Computer Science & Engineering'),
  semester: z.coerce.number().int().min(1).max(8).default(1),
  preferred_language: z.enum(['en', 'te', 'bilingual']).default('bilingual'),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);

  const data = parsed.data;
  const emailLower = data.email.toLowerCase();
  const existingEmail = db.prepare('SELECT id FROM students WHERE lower(email) = ?').get(emailLower);
  if (existingEmail) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const existingRoll = db.prepare('SELECT id FROM students WHERE lower(roll_number) = ?').get(data.roll_number.toLowerCase());
  if (existingRoll) {
    res.status(409).json({ error: 'This roll number is already registered.' });
    return;
  }

  const passwordHash = hashPassword(data.password);
  const result = db
    .prepare(
      `INSERT INTO students (roll_number, full_name, email, password_hash, department, semester, preferred_language, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.roll_number.toUpperCase(),
      data.full_name,
      emailLower,
      passwordHash,
      data.department,
      data.semester,
      data.preferred_language,
      'Focused on building strong fundamentals and consistent daily study habits.'
    );

  const studentId = Number(result.lastInsertRowid);
  const token = createSession(studentId);
  const student = getStudentById(studentId);
  res.status(201).json({ token, student });
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);

  const row = db
    .prepare('SELECT id, password_hash FROM students WHERE lower(email) = ?')
    .get(parsed.data.email.toLowerCase()) as { id: number; password_hash: string } | undefined;

  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = createSession(row.id);
  const student = getStudentById(row.id);
  res.json({ token, student });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.tokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.tokenHash);
  }
  res.json({ ok: true });
});

app.get('/api/export/spring-boot-zip', async (_req, res) => {
  try {
    const buffer = await buildSpringBootZipBuffer();
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="nishi-spring-boot-fullstack.zip"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to build ZIP archive.' });
  }
});

// ---------- Protected Dashboard & Profile ----------

app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const studentId = req.student!.id;

  const marks = db
    .prepare('SELECT * FROM marks WHERE student_id = ? ORDER BY semester DESC, subject_code ASC')
    .all(studentId);
  const attendance = db
    .prepare('SELECT * FROM attendance WHERE student_id = ? ORDER BY subject_code ASC')
    .all(studentId);
  const results = db
    .prepare('SELECT * FROM results WHERE student_id = ? ORDER BY semester ASC')
    .all(studentId);
  const tasks = db
    .prepare('SELECT * FROM study_tasks WHERE student_id = ? ORDER BY completed ASC, due_date ASC')
    .all(studentId);
  const notes = db
    .prepare('SELECT * FROM notes WHERE student_id = ? ORDER BY updated_at DESC, id DESC')
    .all(studentId);
  const reminders = db
    .prepare('SELECT * FROM exam_reminders WHERE student_id = ? ORDER BY exam_date ASC')
    .all(studentId);
  const quizzes = (db.prepare('SELECT * FROM quizzes ORDER BY id ASC').all() as Array<{
    id: number;
    title: string;
    subject: string;
    difficulty: string;
    questions_json: string;
  }>).map((q) => ({
    id: q.id,
    title: q.title,
    subject: q.subject,
    difficulty: q.difficulty,
    questions: JSON.parse(q.questions_json),
  }));
  const quizAttempts = db
    .prepare('SELECT * FROM quiz_attempts WHERE student_id = ? ORDER BY attempted_at DESC, id DESC LIMIT 25')
    .all(studentId);
  const chatMessages = db
    .prepare('SELECT * FROM chat_messages WHERE student_id = ? ORDER BY id ASC LIMIT 80')
    .all(studentId);
  const snippets = db
    .prepare('SELECT * FROM code_snippets WHERE student_id = ? ORDER BY updated_at DESC, id DESC')
    .all(studentId);
  const matchedTimetable = db
    .prepare(
      'SELECT * FROM timetable WHERE department = ? AND semester = ? ORDER BY period_number ASC'
    )
    .all(req.student!.department, req.student!.semester);
  const timetable =
    matchedTimetable.length > 0
      ? matchedTimetable
      : db.prepare('SELECT * FROM timetable ORDER BY period_number ASC').all();

  res.json({
    student: req.student,
    marks,
    attendance,
    results,
    tasks,
    notes,
    reminders,
    quizzes,
    quizAttempts,
    chatMessages,
    snippets,
    timetable,
  });
});

const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  department: z.string().trim().min(2).max(100),
  semester: z.coerce.number().int().min(1).max(8),
  section: z.string().trim().max(10).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  preferred_language: z.enum(['en', 'te', 'bilingual']),
  guardian_name: z.string().trim().max(100).optional().default(''),
  guardian_phone: z.string().trim().max(30).optional().default(''),
  bio: z.string().trim().max(400).optional().default(''),
});

app.put('/api/profile', requireAuth, requireFaculty, (req: AuthedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  db.prepare(
    `UPDATE students
     SET full_name = ?, department = ?, semester = ?, section = ?, phone = ?,
         preferred_language = ?, guardian_name = ?, guardian_phone = ?, bio = ?
     WHERE id = ?`
  ).run(
    d.full_name,
    d.department,
    d.semester,
    d.section,
    d.phone,
    d.preferred_language,
    d.guardian_name,
    d.guardian_phone,
    d.bio,
    req.student!.id
  );
  res.json({ student: getStudentById(req.student!.id) });
});

// ---------- Faculty-Only Student Management Endpoints ----------

app.get('/api/faculty/students', requireAuth, requireFaculty, (_req, res) => {
  const list = db
    .prepare(
      `SELECT id, roll_number, full_name, email, department, semester, section, phone,
              preferred_language, guardian_name, guardian_phone, bio, avatar_url, role
       FROM students WHERE role = 'student' ORDER BY full_name ASC`
    )
    .all();
  res.json({ students: list });
});

app.get('/api/faculty/students/:id', requireAuth, requireFaculty, (req, res) => {
  const id = Number(req.params.id);
  const student = getStudentById(id);
  if (!student || student.role !== 'student') {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  const marks = db
    .prepare('SELECT * FROM marks WHERE student_id = ? ORDER BY semester DESC, subject_code ASC')
    .all(id);
  const attendance = db
    .prepare('SELECT * FROM attendance WHERE student_id = ? ORDER BY subject_code ASC')
    .all(id);
  const results = db
    .prepare('SELECT * FROM results WHERE student_id = ? ORDER BY semester ASC')
    .all(id);
  res.json({ student, marks, attendance, results });
});

const facultyProfileSchema = profileSchema.extend({
  roll_number: z.string().trim().min(3).max(30),
});

app.put('/api/faculty/students/:id/profile', requireAuth, requireFaculty, (req, res) => {
  const id = Number(req.params.id);
  const parsed = facultyProfileSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const target = getStudentById(id);
  if (!target || target.role !== 'student') {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  const d = parsed.data;
  try {
    db.prepare(
      `UPDATE students
       SET full_name = ?, roll_number = ?, department = ?, semester = ?, section = ?, phone = ?,
           preferred_language = ?, guardian_name = ?, guardian_phone = ?, bio = ?
       WHERE id = ?`
    ).run(
      d.full_name,
      d.roll_number.toUpperCase(),
      d.department,
      d.semester,
      d.section,
      d.phone,
      d.preferred_language,
      d.guardian_name,
      d.guardian_phone,
      d.bio,
      id
    );
    res.json({ student: getStudentById(id) });
  } catch (err) {
    res.status(409).json({ error: 'Roll number is already assigned to another student.' });
  }
});

// ---------- Timetable Periods (Faculty write, All read) ----------

const periodSchema = z.object({
  department: z.string().trim().min(2).max(100),
  semester: z.coerce.number().int().min(1).max(8),
  day_of_week: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']),
  period_number: z.coerce.number().int().min(1).max(8),
  start_time: z.string().trim().min(3).max(20),
  end_time: z.string().trim().min(3).max(20),
  subject_code: z.string().trim().min(2).max(16),
  subject_name: z.string().trim().min(2).max(100),
  faculty_name: z.string().trim().min(2).max(100),
  room: z.string().trim().min(1).max(40),
});

app.post('/api/timetable', requireAuth, requireFaculty, (req, res) => {
  const parsed = periodSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO timetable (department, semester, day_of_week, period_number, start_time, end_time, subject_code, subject_name, faculty_name, room)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.department,
      d.semester,
      d.day_of_week,
      d.period_number,
      d.start_time,
      d.end_time,
      d.subject_code.toUpperCase(),
      d.subject_name,
      d.faculty_name,
      d.room
    );
  res.status(201).json(db.prepare('SELECT * FROM timetable WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.delete('/api/timetable/:id', requireAuth, requireFaculty, (req, res) => {
  db.prepare('DELETE FROM timetable WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ---------- Marks (Faculty-only write) ----------

const markSchema = z.object({
  student_id: z.coerce.number().int().positive().optional(),
  subject_code: z.string().trim().min(2).max(16),
  subject_name: z.string().trim().min(2).max(100),
  semester: z.coerce.number().int().min(1).max(8),
  internal_score: z.coerce.number().min(0).max(40),
  external_score: z.coerce.number().min(0).max(60),
  credits: z.coerce.number().int().min(1).max(6).default(3),
});

app.post('/api/marks', requireAuth, requireFaculty, (req: AuthedRequest, res) => {
  const parsed = markSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const targetId = d.student_id || req.student!.id;
  const info = db
    .prepare(
      `INSERT INTO marks (student_id, subject_code, subject_name, semester, internal_score, internal_max, external_score, external_max, credits)
       VALUES (?, ?, ?, ?, ?, 40, ?, 60, ?)`
    )
    .run(targetId, d.subject_code.toUpperCase(), d.subject_name, d.semester, d.internal_score, d.external_score, d.credits);
  const created = db.prepare('SELECT * FROM marks WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json(created);
});

app.delete('/api/marks/:id', requireAuth, requireFaculty, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM marks WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ---------- Attendance (Faculty-only write) ----------

const attendanceCreateSchema = z.object({
  student_id: z.coerce.number().int().positive().optional(),
  subject_code: z.string().trim().min(2).max(16),
  subject_name: z.string().trim().min(2).max(100),
  classes_held: z.coerce.number().int().min(0).max(500),
  classes_attended: z.coerce.number().int().min(0).max(500),
});

app.post('/api/attendance', requireAuth, requireFaculty, (req: AuthedRequest, res) => {
  const parsed = attendanceCreateSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const targetId = d.student_id || req.student!.id;
  const attended = Math.min(d.classes_attended, d.classes_held);
  const info = db
    .prepare(
      `INSERT INTO attendance (student_id, subject_code, subject_name, classes_held, classes_attended)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(targetId, d.subject_code.toUpperCase(), d.subject_name, d.classes_held, attended);
  res.status(201).json(db.prepare('SELECT * FROM attendance WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.patch('/api/attendance/:id/mark', requireAuth, requireFaculty, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const present = Boolean(req.body?.present);
  const existing = db
    .prepare('SELECT * FROM attendance WHERE id = ?')
    .get(id) as { classes_held: number; classes_attended: number } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Attendance record not found.' });
    return;
  }
  const held = existing.classes_held + 1;
  const attended = existing.classes_attended + (present ? 1 : 0);
  db.prepare(
    `UPDATE attendance SET classes_held = ?, classes_attended = ?, last_updated = datetime('now')
     WHERE id = ?`
  ).run(held, attended, id);
  res.json(db.prepare('SELECT * FROM attendance WHERE id = ?').get(id));
});

// ---------- Results (Faculty-only write) ----------

const resultSchema = z.object({
  student_id: z.coerce.number().int().positive().optional(),
  semester: z.coerce.number().int().min(1).max(8),
  sgpa: z.coerce.number().min(0).max(10),
  credits_earned: z.coerce.number().int().min(1).max(36),
  backlogs: z.coerce.number().int().min(0).max(10).default(0),
  status: z.enum(['Distinction', 'First Class', 'Pass', 'Reappear']),
  published_date: z.string().trim().min(4).max(20),
  remarks: z.string().trim().max(200).optional().default(''),
});

app.post('/api/results', requireAuth, requireFaculty, (req: AuthedRequest, res) => {
  const parsed = resultSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const targetId = d.student_id || req.student!.id;
  const info = db
    .prepare(
      `INSERT INTO results (student_id, semester, sgpa, credits_earned, backlogs, status, published_date, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(targetId, d.semester, d.sgpa, d.credits_earned, d.backlogs, d.status, d.published_date, d.remarks);
  res.status(201).json(db.prepare('SELECT * FROM results WHERE id = ?').get(Number(info.lastInsertRowid)));
});

// ---------- Study Planner ----------

const taskSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subject: z.string().trim().min(1).max(80),
  due_date: z.string().trim().min(4).max(20),
  duration_mins: z.coerce.number().int().min(10).max(360).default(45),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
});

app.post('/api/tasks', requireAuth, (req: AuthedRequest, res) => {
  const parsed = taskSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO study_tasks (student_id, title, subject, due_date, duration_mins, priority, completed)
       VALUES (?, ?, ?, ?, ?, ?, 0)`
    )
    .run(req.student!.id, d.title, d.subject, d.due_date, d.duration_mins, d.priority);
  res.status(201).json(db.prepare('SELECT * FROM study_tasks WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.patch('/api/tasks/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db
    .prepare('SELECT completed FROM study_tasks WHERE id = ? AND student_id = ?')
    .get(id, req.student!.id) as { completed: number } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  const nextVal = existing.completed ? 0 : 1;
  db.prepare('UPDATE study_tasks SET completed = ? WHERE id = ? AND student_id = ?').run(
    nextVal,
    id,
    req.student!.id
  );
  res.json(db.prepare('SELECT * FROM study_tasks WHERE id = ?').get(id));
});

app.delete('/api/tasks/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM study_tasks WHERE id = ? AND student_id = ?').run(
    Number(req.params.id),
    req.student!.id
  );
  res.json({ ok: true });
});

// ---------- Notes ----------

const noteSchema = z.object({
  title: z.string().trim().min(2).max(140),
  subject: z.string().trim().min(1).max(80),
  language: z.enum(['en', 'te', 'bilingual']).default('bilingual'),
  content: z.string().trim().min(1).max(8000),
});

app.post('/api/notes', requireAuth, (req: AuthedRequest, res) => {
  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO notes (student_id, title, subject, language, content)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(req.student!.id, d.title, d.subject, d.language, d.content);
  res.status(201).json(db.prepare('SELECT * FROM notes WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.put('/api/notes/:id', requireAuth, (req: AuthedRequest, res) => {
  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const id = Number(req.params.id);
  const d = parsed.data;
  db.prepare(
    `UPDATE notes SET title = ?, subject = ?, language = ?, content = ?, updated_at = datetime('now')
     WHERE id = ? AND student_id = ?`
  ).run(d.title, d.subject, d.language, d.content, id, req.student!.id);
  const updated = db.prepare('SELECT * FROM notes WHERE id = ? AND student_id = ?').get(id, req.student!.id);
  if (!updated) {
    res.status(404).json({ error: 'Note not found.' });
    return;
  }
  res.json(updated);
});

app.delete('/api/notes/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM notes WHERE id = ? AND student_id = ?').run(
    Number(req.params.id),
    req.student!.id
  );
  res.json({ ok: true });
});

// ---------- Quizzes ----------

const quizAttemptSchema = z.object({
  quiz_id: z.coerce.number().int().positive(),
  answers: z.array(z.number().int().min(-1).max(10)),
});

app.post('/api/quizzes/submit', requireAuth, (req: AuthedRequest, res) => {
  const parsed = quizAttemptSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(parsed.data.quiz_id) as
    | { id: number; title: string; questions_json: string }
    | undefined;
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  const questions = JSON.parse(quiz.questions_json) as Array<{ answer: number }>;
  let score = 0;
  questions.forEach((q, idx) => {
    if (parsed.data.answers[idx] === q.answer) score += 1;
  });
  const info = db
    .prepare(
      'INSERT INTO quiz_attempts (student_id, quiz_id, quiz_title, score, total) VALUES (?, ?, ?, ?, ?)'
    )
    .run(req.student!.id, quiz.id, quiz.title, score, questions.length);
  const attempt = db.prepare('SELECT * FROM quiz_attempts WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ attempt, score, total: questions.length });
});

// ---------- Exam Reminders ----------

const reminderSchema = z.object({
  subject: z.string().trim().min(2).max(100),
  exam_type: z.string().trim().min(2).max(60),
  exam_date: z.string().trim().min(4).max(20),
  exam_time: z.string().trim().min(2).max(20),
  room: z.string().trim().min(1).max(60),
  syllabus_focus: z.string().trim().max(240).optional().default(''),
});

app.post('/api/reminders', requireAuth, (req: AuthedRequest, res) => {
  const parsed = reminderSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO exam_reminders (student_id, subject, exam_type, exam_date, exam_time, room, syllabus_focus)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(req.student!.id, d.subject, d.exam_type, d.exam_date, d.exam_time, d.room, d.syllabus_focus);
  res.status(201).json(db.prepare('SELECT * FROM exam_reminders WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.delete('/api/reminders/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM exam_reminders WHERE id = ? AND student_id = ?').run(
    Number(req.params.id),
    req.student!.id
  );
  res.json({ ok: true });
});

// ---------- Gemini AI Tutor (English & Telugu) ----------

const tutorSchema = z.object({
  message: z.string().trim().min(1, 'Please type a question.').max(2000),
  language: z.enum(['en', 'te', 'bilingual']).default('bilingual'),
});

app.post('/api/tutor/chat', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = tutorSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);

  const student = req.student!;
  const history = db
    .prepare('SELECT role, content FROM chat_messages WHERE student_id = ? ORDER BY id DESC LIMIT 8')
    .all(student.id) as Array<{ role: string; content: string }>;
  history.reverse();

  try {
    const reply = await askNishiTutor({
      message: parsed.data.message,
      language: parsed.data.language,
      history,
      studentName: student.full_name,
      department: student.department,
    });

    const insertMsg = db.prepare(
      'INSERT INTO chat_messages (student_id, role, language, content) VALUES (?, ?, ?, ?)'
    );
    const userInfo = insertMsg.run(student.id, 'user', parsed.data.language, parsed.data.message);
    const botInfo = insertMsg.run(student.id, 'assistant', parsed.data.language, reply);

    res.json({
      userMessage: db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(Number(userInfo.lastInsertRowid)),
      assistantMessage: db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(Number(botInfo.lastInsertRowid)),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Gemini AI right now.';
    res.status(502).json({ error: msg });
  }
});

app.delete('/api/tutor/history', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM chat_messages WHERE student_id = ?').run(req.student!.id);
  res.json({ ok: true });
});

// ---------- Programming Lab (Isolated Execution + Saved Snippets) ----------

const runCodeSchema = z.object({
  language: z.enum(['javascript', 'python', 'sql']),
  code: z.string().max(50000),
});

app.post('/api/lab/run', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = runCodeSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);

  const { language, code } = parsed.data;
  if (language === 'javascript') {
    res.json(await runJavaScriptIsolated(code));
  } else if (language === 'python') {
    res.json(await runPythonIsolated(code));
  } else {
    res.json(runSqlIsolated(code));
  }
});

const snippetSchema = z.object({
  title: z.string().trim().min(2).max(100),
  language: z.enum(['javascript', 'python', 'sql', 'html']),
  code: z.string().min(1).max(50000),
});

app.post('/api/lab/snippets', requireAuth, (req: AuthedRequest, res) => {
  const parsed = snippetSchema.safeParse(req.body);
  if (!parsed.success) return handleZodError(res, parsed.error);
  const d = parsed.data;
  const info = db
    .prepare(
      'INSERT INTO code_snippets (student_id, title, language, code) VALUES (?, ?, ?, ?)'
    )
    .run(req.student!.id, d.title, d.language, d.code);
  res.status(201).json(db.prepare('SELECT * FROM code_snippets WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.delete('/api/lab/snippets/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM code_snippets WHERE id = ? AND student_id = ?').run(
    Number(req.params.id),
    req.student!.id
  );
  res.json({ ok: true });
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Nishi server running at http://localhost:${port}`);
  });
}

startServer();
