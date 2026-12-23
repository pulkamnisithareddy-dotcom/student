export type TutorLanguage = 'en' | 'te' | 'bilingual';

export type NavSection =
  | 'overview'
  | 'faculty'
  | 'profile'
  | 'periods'
  | 'marks'
  | 'attendance'
  | 'results'
  | 'tutor'
  | 'lab'
  | 'planner'
  | 'notes'
  | 'quizzes'
  | 'reminders';

export interface Student {
  id: number;
  roll_number: string;
  full_name: string;
  email: string;
  department: string;
  semester: number;
  section: string;
  phone: string;
  preferred_language: TutorLanguage;
  guardian_name: string;
  guardian_phone: string;
  bio: string;
  avatar_url: string;
  role: 'student' | 'faculty';
}

export interface TimetablePeriod {
  id: number;
  department: string;
  semester: number;
  day_of_week: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period_number: number;
  start_time: string;
  end_time: string;
  subject_code: string;
  subject_name: string;
  faculty_name: string;
  room: string;
}

export interface Mark {
  id: number;
  student_id: number;
  subject_code: string;
  subject_name: string;
  semester: number;
  internal_score: number;
  internal_max: number;
  external_score: number;
  external_max: number;
  credits: number;
}

export interface AttendanceRecord {
  id: number;
  student_id: number;
  subject_code: string;
  subject_name: string;
  classes_held: number;
  classes_attended: number;
  last_updated: string;
}

export interface ResultRecord {
  id: number;
  student_id: number;
  semester: number;
  sgpa: number;
  credits_earned: number;
  backlogs: number;
  status: 'Distinction' | 'First Class' | 'Pass' | 'Reappear';
  published_date: string;
  remarks: string;
}

export interface StudyTask {
  id: number;
  student_id: number;
  title: string;
  subject: string;
  due_date: string;
  duration_mins: number;
  priority: 'high' | 'medium' | 'low';
  completed: number;
}

export interface Note {
  id: number;
  student_id: number;
  title: string;
  subject: string;
  language: TutorLanguage;
  content: string;
  updated_at: string;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
  explainTe?: string;
}

export interface Quiz {
  id: number;
  title: string;
  subject: string;
  difficulty: string;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: number;
  quiz_id: number;
  quiz_title: string;
  score: number;
  total: number;
  attempted_at: string;
}

export interface ExamReminder {
  id: number;
  subject: string;
  exam_type: string;
  exam_date: string;
  exam_time: string;
  room: string;
  syllabus_focus: string;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  language: TutorLanguage;
  content: string;
  created_at: string;
}

export interface CodeSnippet {
  id: number;
  title: string;
  language: 'javascript' | 'python' | 'sql' | 'html';
  code: string;
  updated_at: string;
}

export interface DashboardPayload {
  student: Student;
  marks: Mark[];
  attendance: AttendanceRecord[];
  results: ResultRecord[];
  tasks: StudyTask[];
  notes: Note[];
  reminders: ExamReminder[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  chatMessages: ChatMessage[];
  snippets: CodeSnippet[];
  timetable: TimetablePeriod[];
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  timedOut: boolean;
  sqlColumns?: string[];
  sqlRows?: Array<Record<string, unknown>>;
}
