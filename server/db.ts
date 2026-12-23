import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'nishi.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roll_number TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      department TEXT NOT NULL,
      semester INTEGER NOT NULL DEFAULT 1,
      phone TEXT DEFAULT '',
      preferred_language TEXT NOT NULL DEFAULT 'bilingual',
      guardian_name TEXT DEFAULT '',
      guardian_phone TEXT DEFAULT '',
      section TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS marks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject_code TEXT NOT NULL,
      subject_name TEXT NOT NULL,
      semester INTEGER NOT NULL,
      internal_score REAL NOT NULL,
      internal_max REAL NOT NULL DEFAULT 40,
      external_score REAL NOT NULL,
      external_max REAL NOT NULL DEFAULT 60,
      credits INTEGER NOT NULL DEFAULT 3,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject_code TEXT NOT NULL,
      subject_name TEXT NOT NULL,
      classes_held INTEGER NOT NULL DEFAULT 0,
      classes_attended INTEGER NOT NULL DEFAULT 0,
      last_updated TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      semester INTEGER NOT NULL,
      sgpa REAL NOT NULL,
      credits_earned INTEGER NOT NULL,
      backlogs INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      published_date TEXT NOT NULL,
      remarks TEXT DEFAULT '',
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      due_date TEXT NOT NULL,
      duration_mins INTEGER NOT NULL DEFAULT 45,
      priority TEXT NOT NULL DEFAULT 'medium',
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      content TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      questions_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      quiz_id INTEGER NOT NULL,
      quiz_title TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      attempted_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exam_reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      exam_type TEXT NOT NULL,
      exam_date TEXT NOT NULL,
      exam_time TEXT NOT NULL,
      room TEXT NOT NULL,
      syllabus_focus TEXT DEFAULT '',
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'bilingual',
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS code_snippets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      language TEXT NOT NULL,
      code TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS timetable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department TEXT NOT NULL,
      semester INTEGER NOT NULL,
      day_of_week TEXT NOT NULL,
      period_number INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      subject_name TEXT NOT NULL,
      faculty_name TEXT NOT NULL,
      room TEXT NOT NULL
    );
  `);

  ensureRoleColumn();
  seedQuizzesIfNeeded();
  seedSampleStudentsIfNeeded();
  seedNisithaIfNeeded();
  seedFacultyAndTimetableIfNeeded();
}

function ensureRoleColumn(): void {
  const cols = db.prepare('PRAGMA table_info(students)').all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === 'role')) {
    db.exec("ALTER TABLE students ADD COLUMN role TEXT NOT NULL DEFAULT 'student';");
  }
  if (!cols.some((c) => c.name === 'section')) {
    db.exec("ALTER TABLE students ADD COLUMN section TEXT DEFAULT '';");
  }
  if (!cols.some((c) => c.name === 'guardian_phone')) {
    db.exec("ALTER TABLE students ADD COLUMN guardian_phone TEXT DEFAULT '';");
  }
}

function seedQuizzesIfNeeded(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM quizzes').get() as { count: number };
  if (row.count > 0) return;

  const insertQuiz = db.prepare(
    'INSERT INTO quizzes (title, subject, difficulty, questions_json) VALUES (?, ?, ?, ?)'
  );

  insertQuiz.run(
    'Data Structures & Complexity',
    'DSA',
    'Intermediate',
    JSON.stringify([
      {
        q: 'What is the worst-case time complexity of binary search on a sorted array of n elements?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        answer: 1,
        explain: 'Each comparison halves the remaining search space, giving logarithmic steps.',
        explainTe: 'ప్రతి పోలికలో శోధించే భాగం సగం అవుతుంది కాబట్టి ఇది O(log n) సమయం తీసుకుంటుంది.'
      },
      {
        q: 'Which data structure follows the LIFO (Last In, First Out) principle?',
        options: ['Queue', 'Min Heap', 'Stack', 'Hash Table'],
        answer: 2,
        explain: 'A stack pushes and pops from the same top end, so the last item added leaves first.',
        explainTe: 'స్టాక్ లో చివరిగా పెట్టిన అంశం మొదట బయటకు వస్తుంది (LIFO).'
      },
      {
        q: 'In a balanced Binary Search Tree (AVL), what is the lookup complexity?',
        options: ['O(log n)', 'O(n)', 'O(n^2)', 'O(1)'],
        answer: 0,
        explain: 'AVL rotations keep the tree height logarithmic in the number of nodes.',
        explainTe: 'AVL చెట్టు సమతుల్యంగా ఉండటం వల్ల ఎత్తు O(log n) గా ఉంటుంది.'
      },
      {
        q: 'Which traversal of a Binary Search Tree yields keys in sorted ascending order?',
        options: ['Preorder', 'Postorder', 'Inorder', 'Level Order'],
        answer: 2,
        explain: 'Inorder visits Left -> Root -> Right, listing BST keys from smallest to largest.',
        explainTe: 'ఇన్‌ఆర్డర్ (Left → Root → Right) విధానంలో విలువలు ఆరోహణ క్రమంలో వస్తాయి.'
      },
      {
        q: 'What is the average time complexity for lookup in a well-sized hash table?',
        options: ['O(log n)', 'O(1)', 'O(n)', 'O(n log n)'],
        answer: 1,
        explain: 'A good hash function maps keys directly to bucket indices in constant average time.',
        explainTe: 'మంచి హ్యాష్ ఫంక్షన్ నేరుగా బకెట్ స్థానాన్ని కనుగొంటుంది కాబట్టి O(1) సమయం పడుతుంది.'
      }
    ])
  );

  insertQuiz.run(
    'DBMS & SQL Essentials',
    'DBMS',
    'Beginner',
    JSON.stringify([
      {
        q: 'Which SQL clause filters grouped aggregate rows after GROUP BY?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        answer: 1,
        explain: 'WHERE filters individual rows before grouping; HAVING filters groups after aggregation.',
        explainTe: 'GROUP BY తర్వాత సమూహాలను వడపోయడానికి HAVING వాడతారు.'
      },
      {
        q: 'What does the "I" stand for in ACID database transactions?',
        options: ['Indexing', 'Integrity', 'Isolation', 'Inheritance'],
        answer: 2,
        explain: 'Isolation guarantees concurrent transactions do not see each other’s partial state.',
        explainTe: 'ACID లో "I" అంటే Isolation — ఒకేసారి జరిగే లావాదేవీలు ఒకదానికొకటి ఆటంకం కలిగించకుండా ఉంటాయి.'
      },
      {
        q: 'Which normal form eliminates transitive dependencies of non-key attributes?',
        options: ['1NF', '2NF', '3NF', 'Unnormalized'],
        answer: 2,
        explain: 'Third Normal Form (3NF) requires non-key attributes to depend only on the primary key.',
        explainTe: '3NF లో నాన్-కీ లక్షణాలు నేరుగా ప్రైమరీ కీ మీద మాత్రమే ఆధారపడతాయి.'
      },
      {
        q: 'Which key uniquely identifies each row and cannot contain NULL values?',
        options: ['Foreign Key', 'Primary Key', 'Composite Alias', 'View Key'],
        answer: 1,
        explain: 'A Primary Key enforces both uniqueness and NOT NULL constraints.',
        explainTe: 'ప్రైమరీ కీ ప్రతి వరుసను ప్రత్యేకంగా గుర్తిస్తుంది మరియు NULL విలువను అనుమతించదు.'
      },
      {
        q: 'What type of JOIN returns all rows from the left table and matched rows from the right?',
        options: ['INNER JOIN', 'CROSS JOIN', 'LEFT OUTER JOIN', 'SELF JOIN'],
        answer: 2,
        explain: 'LEFT OUTER JOIN keeps every left-side row, filling unmatched right columns with NULL.',
        explainTe: 'LEFT JOIN ఎడమ పట్టికలోని అన్ని వరుసలను చూపిస్తుంది.'
      }
    ])
  );

  insertQuiz.run(
    'Java & Spring Boot Core',
    'Java',
    'Intermediate',
    JSON.stringify([
      {
        q: 'Which Spring annotation exposes a class as a REST API controller returning JSON?',
        options: ['@Service', '@Repository', '@RestController', '@Entity'],
        answer: 2,
        explain: '@RestController combines @Controller and @ResponseBody for direct JSON serialization.',
        explainTe: '@RestController నేరుగా JSON ప్రతిస్పందనను అందించే API కంట్రోలర్‌ను సృష్టిస్తుంది.'
      },
      {
        q: 'Which password encoder is recommended by Spring Security for storing user passwords?',
        options: ['Plain text', 'MD5', 'BCryptPasswordEncoder', 'Base64'],
        answer: 2,
        explain: 'BCrypt is a slow, salted adaptive hash designed specifically to resist brute-force attacks.',
        explainTe: 'పాస్‌వర్డ్‌లను సురక్షితంగా దాచడానికి BCryptPasswordEncoder అత్యుత్తమం.'
      },
      {
        q: 'What is Dependency Injection (DI) in Spring Boot?',
        options: [
          'Hardcoding database passwords',
          'Letting the framework supply required collaborator beans automatically',
          'Writing SQL inside HTML files',
          'Compiling Java directly to CSS'
        ],
        answer: 1,
        explain: 'Spring’s IoC container creates and injects dependencies, improving testability and loose coupling.',
        explainTe: 'అవసరమైన ఆబ్జెక్టులను Spring ఫ్రేమ్‌వర్క్ స్వయంగా అందించడాన్ని Dependency Injection అంటారు.'
      },
      {
        q: 'Which HTTP status code indicates a resource was successfully created via POST?',
        options: ['200 OK', '201 Created', '302 Found', '400 Bad Request'],
        answer: 1,
        explain: '201 Created confirms the server persisted a new resource successfully.',
        explainTe: 'కొత్త రికార్డు విజయవంతంగా సృష్టించబడినప్పుడు 201 Created స్టేటస్ కోడ్ వస్తుంది.'
      },
      {
        q: 'Which interface gives CRUD and pagination methods automatically in Spring Data JPA?',
        options: ['HttpServlet', 'JpaRepository', 'Runnable', 'Comparator'],
        answer: 1,
        explain: 'Extending JpaRepository<T, ID> generates save, findById, findAll, and delete methods automatically.',
        explainTe: 'JpaRepository ను విస్తరిస్తే CRUD ఆపరేషన్లు సులభంగా లభిస్తాయి.'
      }
    ])
  );
}

function seedSampleStudentsIfNeeded(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM students').get() as { count: number };
  if (row.count > 0) return;

  const insertStudent = db.prepare(`
    INSERT INTO students (
      roll_number, full_name, email, password_hash, department, semester, phone,
      preferred_language, guardian_name, bio, avatar_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const demoHash = hashPassword('Nishi@2026');

  const ananyaId = Number(
    insertStudent.run(
      '23CSE041',
      'Ananya Reddy',
      'ananya@nishi.edu',
      demoHash,
      'Computer Science & Engineering',
      4,
      '+91 98480 41209',
      'bilingual',
      'Lakshmi Narayana Reddy',
      'Exploring algorithms, backend architecture with Java Spring Boot, and bilingual peer tutoring.',
      '/src/assets/images/avatar_ananya_1797959153119.jpg'
    ).lastInsertRowid
  );

  const rohanId = Number(
    insertStudent.run(
      '23ECE018',
      'Rohan Verma',
      'rohan@nishi.edu',
      demoHash,
      'Electronics & Communication',
      4,
      '+91 98480 88214',
      'en',
      'Suresh Verma',
      'Building embedded systems, signal processing simulations, and competitive C++/Python tools.',
      '/src/assets/images/avatar_rohan_1797959153287.jpg'
    ).lastInsertRowid
  );

  const meeraId = Number(
    insertStudent.run(
      '24AID009',
      'Meera Krishnan',
      'meera@nishi.edu',
      demoHash,
      'AI & Data Science',
      2,
      '+91 98480 73105',
      'te',
      'Kavitha Krishnan',
      'Focusing on applied statistics, SQL analytics, and clear concept notes in Telugu and English.',
      '/src/assets/images/avatar_meera_1797959153771.jpg'
    ).lastInsertRowid
  );

  const insertMark = db.prepare(`
    INSERT INTO marks (student_id, subject_code, subject_name, semester, internal_score, internal_max, external_score, external_max, credits)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const ananyaMarks: Array<[string, string, number, number, number, number]> = [
    ['CS401', 'Design & Analysis of Algorithms', 4, 37, 54, 4],
    ['CS402', 'Database Management Systems', 4, 35, 52, 4],
    ['CS403', 'Operating Systems', 4, 32, 46, 3],
    ['CS404', 'Java & Spring Boot Lab', 4, 39, 55, 3],
    ['CS405', 'Computer Networks', 4, 31, 44, 3],
    ['MA401', 'Discrete Mathematics', 4, 29, 41, 3]
  ];
  for (const [code, name, sem, intl, ext, credits] of ananyaMarks) {
    insertMark.run(ananyaId, code, name, sem, intl, 40, ext, 60, credits);
  }

  const rohanMarks: Array<[string, string, number, number, number, number]> = [
    ['EC401', 'Signals & Systems', 4, 34, 49, 4],
    ['EC402', 'Analog Circuits', 4, 30, 45, 4],
    ['EC403', 'Microcontrollers', 4, 36, 51, 3],
    ['EC404', 'Digital Signal Processing', 4, 33, 47, 3]
  ];
  for (const [code, name, sem, intl, ext, credits] of rohanMarks) {
    insertMark.run(rohanId, code, name, sem, intl, 40, ext, 60, credits);
  }

  const meeraMarks: Array<[string, string, number, number, number, number]> = [
    ['AI201', 'Python for Data Science', 2, 38, 56, 4],
    ['AI202', 'Linear Algebra', 2, 35, 50, 4],
    ['AI203', 'Probability & Statistics', 2, 34, 49, 3],
    ['CS201', 'Data Structures', 2, 33, 48, 4]
  ];
  for (const [code, name, sem, intl, ext, credits] of meeraMarks) {
    insertMark.run(meeraId, code, name, sem, intl, 40, ext, 60, credits);
  }

  const insertAtt = db.prepare(`
    INSERT INTO attendance (student_id, subject_code, subject_name, classes_held, classes_attended)
    VALUES (?, ?, ?, ?, ?)
  `);
  const ananyaAtt: Array<[string, string, number, number]> = [
    ['CS401', 'Design & Analysis of Algorithms', 42, 39],
    ['CS402', 'Database Management Systems', 38, 34],
    ['CS403', 'Operating Systems', 36, 29],
    ['CS404', 'Java & Spring Boot Lab', 28, 27],
    ['CS405', 'Computer Networks', 35, 25], // 71.4% -> triggers real attendance warning!
    ['MA401', 'Discrete Mathematics', 40, 33]
  ];
  for (const [code, name, held, attended] of ananyaAtt) {
    insertAtt.run(ananyaId, code, name, held, attended);
  }
  insertAtt.run(rohanId, 'EC401', 'Signals & Systems', 34, 29);
  insertAtt.run(rohanId, 'EC402', 'Analog Circuits', 32, 27);
  insertAtt.run(rohanId, 'EC403', 'Microcontrollers', 30, 26);
  insertAtt.run(meeraId, 'AI201', 'Python for Data Science', 36, 35);
  insertAtt.run(meeraId, 'AI202', 'Linear Algebra', 34, 30);
  insertAtt.run(meeraId, 'CS201', 'Data Structures', 32, 29);

  const insertResult = db.prepare(`
    INSERT INTO results (student_id, semester, sgpa, credits_earned, backlogs, status, published_date, remarks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertResult.run(ananyaId, 1, 8.42, 20, 0, 'Distinction', '2025-05-18', 'Consistent lab performance');
  insertResult.run(ananyaId, 2, 8.68, 21, 0, 'Distinction', '2025-11-22', 'Top 10% in Programming & Calculus');
  insertResult.run(ananyaId, 3, 8.91, 22, 0, 'Distinction', '2026-05-14', 'Department Honor Roll');
  insertResult.run(ananyaId, 4, 8.76, 20, 0, 'Pass', '2026-11-30', 'Provisional — improve Discrete Math');

  insertResult.run(rohanId, 1, 7.95, 20, 0, 'First Class', '2025-05-18', 'Good circuit fundamentals');
  insertResult.run(rohanId, 2, 8.21, 21, 0, 'Distinction', '2025-11-22', 'Strong microcontroller project');
  insertResult.run(rohanId, 3, 8.34, 22, 0, 'Distinction', '2026-05-14', 'Steady upward trend');

  insertResult.run(meeraId, 1, 9.12, 20, 0, 'Distinction', '2026-05-14', 'Highest GPA in Python Analytics');

  const insertTask = db.prepare(`
    INSERT INTO study_tasks (student_id, title, subject, due_date, duration_mins, priority, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertTask.run(ananyaId, 'Revise Dijkstra & Bellman-Ford shortest paths', 'Algorithms', '2026-12-24', 60, 'high', 0);
  insertTask.run(ananyaId, 'Practice 3NF & BCNF decomposition problems', 'DBMS', '2026-12-25', 45, 'high', 0);
  insertTask.run(ananyaId, 'Build Spring Security JWT filter notes', 'Java Lab', '2026-12-26', 50, 'medium', 1);
  insertTask.run(ananyaId, 'Summarize TCP congestion control phases', 'Networks', '2026-12-27', 40, 'medium', 0);
  insertTask.run(ananyaId, 'Solve past midterm graph coloring questions', 'Discrete Math', '2026-12-29', 75, 'high', 0);

  insertTask.run(rohanId, 'Complete Fourier transform practice set', 'Signals & Systems', '2026-12-25', 60, 'high', 0);
  insertTask.run(meeraId, 'Notebook cleanup for Bayes theorem proofs', 'Probability', '2026-12-24', 45, 'medium', 0);

  const insertNote = db.prepare(`
    INSERT INTO notes (student_id, title, subject, language, content)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertNote.run(
    ananyaId,
    'Binary Search & Divide-and-Conquer',
    'Algorithms',
    'bilingual',
    'English: Binary search works only on sorted data. It checks the middle element and discards half of the array each step, giving O(log n) time.\n\nతెలుగు: బైనరీ సెర్చ్ క్రమబద్ధీకరించిన (sorted) డేటాపై మాత్రమే పనిచేస్తుంది. ప్రతి దశలో మధ్య విలువను పోల్చి సగం జాబితాను వదిలేస్తుంది, కాబట్టి ఇది చాలా వేగంగా O(log n) సమయంలో పూర్తవుతుంది.'
  );
  insertNote.run(
    ananyaId,
    'Spring Boot Layered Architecture',
    'Java & Spring Boot',
    'en',
    'Controller handles HTTP requests and validation -> Service executes business logic and transactions -> Repository (JpaRepository) communicates with SQL database using parameterized queries.'
  );
  insertNote.run(
    ananyaId,
    'ACID Properties Quick Sheet',
    'DBMS',
    'bilingual',
    'Atomicity: All or nothing (పూర్తిగా జరగాలి లేదా అసలు జరగకూడదు).\nConsistency: Rules remain valid (డేటా నియమాలు ఎప్పుడూ సరైనవిగా ఉంటాయి).\nIsolation: Concurrent safety (ఒకేసారి జరిగే లావాదేవీలు వేరుగా ఉంటాయి).\nDurability: Committed data persists (సేవ్ చేసిన డేటా శాశ్వతంగా ఉంటుంది).'
  );
  insertNote.run(
    meeraId,
    'Probability Basics — Telugu Summary',
    'Statistics',
    'te',
    'సంభావ్యత (Probability) ఎప్పుడూ 0 మరియు 1 మధ్య ఉంటుంది. ఒక ఘటన జరిగే అవకాశం = అనుకూల ఫలితాలు / మొత్తం ఫలితాలు.'
  );

  const insertAttempt = db.prepare(`
    INSERT INTO quiz_attempts (student_id, quiz_id, quiz_title, score, total)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertAttempt.run(ananyaId, 1, 'Data Structures & Complexity', 4, 5);
  insertAttempt.run(ananyaId, 2, 'DBMS & SQL Essentials', 5, 5);
  insertAttempt.run(rohanId, 1, 'Data Structures & Complexity', 4, 5);
  insertAttempt.run(meeraId, 2, 'DBMS & SQL Essentials', 5, 5);

  const insertReminder = db.prepare(`
    INSERT INTO exam_reminders (student_id, subject, exam_type, exam_date, exam_time, room, syllabus_focus)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertReminder.run(ananyaId, 'Design & Analysis of Algorithms', 'End Semester', '2027-01-08', '09:30 AM', 'Block B — Hall 204', 'Dynamic Programming, Greedy, NP-Completeness');
  insertReminder.run(ananyaId, 'Database Management Systems', 'End Semester', '2027-01-11', '09:30 AM', 'Block B — Hall 204', 'Normalization, Indexing, Transactions & ACID');
  insertReminder.run(ananyaId, 'Computer Networks', 'Internal Assessment 2', '2027-01-04', '02:00 PM', 'Block C — Lab 108', 'TCP/UDP, Subnetting, Routing Protocols');
  insertReminder.run(ananyaId, 'Java & Spring Boot Lab', 'Practical Viva', '2027-01-15', '10:00 AM', 'CSE Innovation Lab 3', 'REST APIs, Spring Security, JPA Relations');

  insertReminder.run(rohanId, 'Signals & Systems', 'End Semester', '2027-01-09', '09:30 AM', 'ECE Block — Room 302', 'Laplace & Fourier Transforms');
  insertReminder.run(meeraId, 'Linear Algebra', 'Midterm 2', '2027-01-06', '11:00 AM', 'AI Block — Hall 101', 'Eigenvalues, SVD & Vector Spaces');

  const insertSnippet = db.prepare(`
    INSERT INTO code_snippets (student_id, title, language, code)
    VALUES (?, ?, ?, ?)
  `);
  insertSnippet.run(
    ananyaId,
    'Binary Search & Grade Summary',
    'javascript',
    `// Safe isolated JavaScript execution inside Nishi Lab
function binarySearch(arr, target) {
  let lo = 0, hi = arr.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

const scores = [68, 74, 81, 87, 91, 94];
const target = 87;
console.log("Scores:", scores.join(", "));
console.log("Index of", target, "->", binarySearch(scores, target));

const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
console.log("Average:", avg.toFixed(2));`
  );
  insertSnippet.run(
    ananyaId,
    'Top Scorers SQL Query',
    'sql',
    `SELECT s.name, s.department, c.title AS course, m.score
FROM marks m
JOIN students s ON s.id = m.student_id
JOIN courses c ON c.id = m.course_id
WHERE m.score >= 85
ORDER BY m.score DESC;`
  );
  insertSnippet.run(
    ananyaId,
    'Fibonacci Sequence (Python)',
    'python',
    `def fibonacci(n):
    seq = [0, 1]
    for _ in range(2, n):
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

terms = fibonacci(10)
print("First 10 Fibonacci numbers:", terms)
print("Sum:", sum(terms))`
  );

  const insertChat = db.prepare(`
    INSERT INTO chat_messages (student_id, role, language, content)
    VALUES (?, ?, ?, ?)
  `);
  insertChat.run(
    ananyaId,
    'user',
    'bilingual',
    'Explain recursion with a simple example in English and Telugu.'
  );
  insertChat.run(
    ananyaId,
    'assistant',
    'bilingual',
    'English:\nRecursion is when a function calls itself to solve a smaller version of the same problem. Every recursive function needs:\n1. Base case (when to stop)\n2. Recursive step (smaller subproblem)\n\nExample: factorial(4) = 4 × factorial(3) = 4 × 3 × 2 × 1 = 24.\n\nతెలుగు (Telugu):\nరికర్షన్ (Recursion) అంటే ఒక ఫంక్షన్ తనను తాను మళ్లీ పిలుచుకుంటూ ఒక పెద్ద సమస్యను చిన్న సమస్యలుగా విడగొట్టి పరిష్కరించడం.\n1. బేస్ కేస్ (Base case): ఎక్కడ ఆగాలో చెప్పే నియమం.\n2. రికర్సివ్ దశ: సమస్యను చిన్నదిగా చేసే భాగం.\n\nఉదాహరణకు: factorial(4) అంటే 4 × factorial(3), ఇలా 1 వచ్చేవరకు కొనసాగి సమాధానం 24 వస్తుంది.'
  );
}

function seedNisithaIfNeeded(): void {
  const existing = db
    .prepare('SELECT id, roll_number, semester, password_hash, guardian_name, guardian_phone, phone, section FROM students WHERE lower(email) = ?')
    .get('pulkamnisithareddy@gmail.com') as
    | {
        id: number;
        roll_number: string;
        semester: number;
        password_hash: string;
        guardian_name: string;
        guardian_phone: string;
        phone: string;
        section: string;
      }
    | undefined;

  if (existing) {
    if (existing.roll_number === '23CSE001' || existing.semester !== 3) {
      db.prepare(
        `UPDATE students
         SET full_name = ?, roll_number = ?, department = ?, semester = ?, bio = ?, password_hash = ?
         WHERE id = ?`
      ).run(
        'Nishitha Reddy',
        '25471A43AG',
        'B.Tech CSE (AI)',
        3,
        '2nd Year B.Tech CSE (AI) student building Nishi — exploring AI, Machine Learning basics, Java Spring Boot, and bilingual notes in English & Telugu.',
        verifyPassword('Nishi@2026', existing.password_hash) ? hashPassword('12345') : existing.password_hash,
        existing.id
      );

      db.prepare('DELETE FROM marks WHERE student_id = ?').run(existing.id);
      db.prepare('DELETE FROM attendance WHERE student_id = ?').run(existing.id);
      db.prepare('DELETE FROM results WHERE student_id = ?').run(existing.id);
      db.prepare('DELETE FROM exam_reminders WHERE student_id = ?').run(existing.id);
      populateNisithaAcademicData(existing.id);
    }
    if (
      !existing.section ||
      !existing.guardian_phone ||
      existing.guardian_name === 'Pulkam Venkat Reddy' ||
      existing.phone === '+91 98490 22014'
    ) {
      db.prepare(
        `UPDATE students
         SET guardian_name = ?, guardian_phone = ?, phone = ?, section = ?
         WHERE id = ?`
      ).run('Penchalareddy', '9542530724', '8125834160', 'B', existing.id);
    }
    return;
  }

  const insertStudent = db.prepare(`
    INSERT INTO students (
      roll_number, full_name, email, password_hash, department, semester, section, phone,
      preferred_language, guardian_name, guardian_phone, bio, avatar_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const nishiId = Number(
    insertStudent.run(
      '25471A43AG',
      'Nishitha Reddy',
      'pulkamnisithareddy@gmail.com',
      hashPassword('12345'),
      'B.Tech CSE (AI)',
      3,
      'B',
      '8125834160',
      'bilingual',
      'Penchalareddy',
      '9542530724',
      '2nd Year B.Tech CSE (AI) student building Nishi — exploring AI, Machine Learning basics, Java Spring Boot, and bilingual notes in English & Telugu.',
      '/src/assets/images/avatar_nisitha_1797959703155.jpg'
    ).lastInsertRowid
  );

  populateNisithaAcademicData(nishiId);

  const insertTask = db.prepare(`
    INSERT INTO study_tasks (student_id, title, subject, due_date, duration_mins, priority, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertTask.run(nishiId, 'Revise BFS, DFS & A* search heuristics', 'AI Foundations', '2026-12-23', 60, 'high', 0);
  insertTask.run(nishiId, 'Practice Eigenvalues & matrix decomposition', 'Linear Algebra', '2026-12-24', 50, 'high', 0);
  insertTask.run(nishiId, 'Complete NumPy array slicing lab exercises', 'Python for AI', '2026-12-25', 45, 'medium', 1);
  insertTask.run(nishiId, 'Attend next 5 Probability & Statistics classes for 75%+', 'Probability & Statistics', '2026-12-26', 60, 'high', 0);
  insertTask.run(nishiId, 'Solve Linked List & Stack recursion problems', 'Data Structures', '2026-12-28', 45, 'medium', 0);
  insertTask.run(nishiId, 'Revise K-Map simplification & logic gates', 'Digital Logic', '2026-12-30', 55, 'low', 1);

  const insertNote = db.prepare(`
    INSERT INTO notes (student_id, title, subject, language, content)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertNote.run(
    nishiId,
    'Time Complexity Big-O Cheatsheet',
    'Data Structures',
    'bilingual',
    'English:\nO(1) Constant — Hash table lookup\nO(log n) Logarithmic — Binary search\nO(n) Linear — Single loop scan\nO(n log n) — Merge sort & Quick sort (avg)\nO(n²) — Nested loops\n\nతెలుగు (Telugu):\nO(1): డేటా సైజు పెరిగినా సమయం మారదు.\nO(log n): ప్రతి దశలో సగం డేటా తగ్గుతుంది (Binary Search).\nO(n): ప్రతి అంశాన్ని ఒకసారి చూడాలి.\nO(n²): ఒక లూప్‌లో మరో లూప్ ఉంటే వస్తుంది.'
  );
  insertNote.run(
    nishiId,
    'BFS vs DFS in Artificial Intelligence',
    'AI Foundations',
    'bilingual',
    'English:\nBFS uses a Queue and explores level by level — guarantees the shortest path in unweighted graphs.\nDFS uses a Stack (or recursion) and dives deep first — uses less memory.\n\nతెలుగు:\nBFS (Queue) ప్రతి స్థాయిని వరుసగా వెతుకుతుంది కాబట్టి అతి తక్కువ దూరం గల మార్గాన్ని కనుగొంటుంది.\nDFS (Stack) లోతుగా వెళ్లి వెతుకుతుంది మరియు తక్కువ మెమరీ వాడుతుంది.'
  );
  insertNote.run(
    nishiId,
    'Spring Boot REST & JPA Layers',
    'Java & Spring Boot',
    'bilingual',
    'English:\n1. @RestController — Receives HTTP request & validates DTO\n2. @Service — Business logic, BCrypt hashing, transactions\n3. JpaRepository — Safe parameterized SQL queries\n4. @Entity — Maps Java classes to database tables\n\nతెలుగు:\nకంట్రోలర్ అభ్యర్థనను తీసుకుంటుంది, సర్వీస్ లాజిక్ నిర్వహిస్తుంది, రిపాజిటరీ డేటాబేస్‌తో సురక్షితంగా మాట్లాడుతుంది.'
  );
  insertNote.run(
    nishiId,
    'Bayes Theorem Quick Formula',
    'Probability & Statistics',
    'en',
    'P(A | B) = [ P(B | A) * P(A) ] / P(B)\nUsed heavily in Naive Bayes classifiers, spam filtering, and medical diagnosis probability updates.'
  );

  const insertAttempt = db.prepare(`
    INSERT INTO quiz_attempts (student_id, quiz_id, quiz_title, score, total)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertAttempt.run(nishiId, 1, 'Data Structures & Complexity', 5, 5);
  insertAttempt.run(nishiId, 2, 'DBMS & SQL Essentials', 5, 5);
  insertAttempt.run(nishiId, 3, 'Java & Spring Boot Core', 4, 5);

  const insertSnippet = db.prepare(`
    INSERT INTO code_snippets (student_id, title, language, code)
    VALUES (?, ?, ?, ?)
  `);
  insertSnippet.run(
    nishiId,
    'Nishitha SGPA Calculator (JS)',
    'javascript',
    `// Calculate weighted CGPA from semester records
const semesters = [
  { sem: 1, sgpa: 8.85, credits: 20 },
  { sem: 2, sgpa: 9.10, credits: 21 },
];

const totalCredits = semesters.reduce((sum, s) => sum + s.credits, 0);
const weightedSum = semesters.reduce((sum, s) => sum + s.sgpa * s.credits, 0);
console.log("Roll No: 25471A43AG · B.Tech CSE (AI)");
console.log("Cumulative GPA:", (weightedSum / totalCredits).toFixed(2));`
  );
  insertSnippet.run(
    nishiId,
    'AI Heuristic & Palindrome (Python)',
    'python',
    `word = "Nishi"
vowels = [ch for ch in word.lower() if ch in "aeiou"]
print("Student: Nishitha Reddy (25471A43AG)")
print("Vowels in", word, "->", vowels)

# Simple Manhattan distance heuristic used in A* search
def manhattan(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])

print("Heuristic distance (0,0) to (3,4):", manhattan((0, 0), (3, 4)))`
  );
  insertSnippet.run(
    nishiId,
    'Highest Marks Query (SQL)',
    'sql',
    `SELECT s.name, s.department, c.title AS course, m.score
FROM marks m
JOIN students s ON s.id = m.student_id
JOIN courses c ON c.id = m.course_id
ORDER BY m.score DESC
LIMIT 5;`
  );
  insertSnippet.run(
    nishiId,
    'Nishitha Profile Card (HTML/CSS)',
    'html',
    `<style>
  body { font-family: system-ui, sans-serif; background: #fdf2f8; margin: 0; padding: 24px; }
  .card { background: #fff; border: 1px solid #fbcfe8; border-radius: 14px; padding: 22px; max-width: 340px; }
  h2 { margin: 0 0 4px; color: #9d174d; font-size: 20px; }
  .meta { color: #64748b; font-size: 13px; margin: 0 0 12px; font-family: monospace; }
  p { margin: 0; color: #334155; font-size: 14px; line-height: 1.5; }
</style>
<div class="card">
  <h2>Nishitha Reddy</h2>
  <p class="meta">25471A43AG · B.Tech CSE (AI)</p>
  <p>Building Nishi with clean architecture, bilingual study notes, and safe code execution.</p>
</div>`
  );

  const insertChat = db.prepare(`
    INSERT INTO chat_messages (student_id, role, language, content)
    VALUES (?, ?, ?, ?)
  `);
  insertChat.run(
    nishiId,
    'user',
    'bilingual',
    'Explain A* Search Algorithm in simple English and Telugu.'
  );
  insertChat.run(
    nishiId,
    'assistant',
    'bilingual',
    'English:\nA* Search finds the shortest path by combining the actual distance traveled so far (g) with an estimated distance to the goal (h): f(n) = g(n) + h(n).\n\nExample: In Google Maps, g(n) is the road distance already driven, and h(n) is the straight-line estimate remaining.\n\nతెలుగు (Telugu):\nA* Search అల్గారిథమ్ ఇప్పటికే ప్రయాణించిన దూరం g(n) మరియు లక్ష్యానికి అంచనా దూరం h(n) రెండింటినీ కలిపి f(n) = g(n) + h(n) ఆధారంగా అతి తక్కువ దూరం గల మార్గాన్ని కనుగొంటుంది.\n\nSelf-check: What happens to A* when h(n) is always 0?'
  );
}

function populateNisithaAcademicData(nishiId: number): void {
  const insertMark = db.prepare(`
    INSERT INTO marks (student_id, subject_code, subject_name, semester, internal_score, internal_max, external_score, external_max, credits)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const marks: Array<[string, string, number, number, number, number]> = [
    ['AI201', 'Foundations of Artificial Intelligence', 2, 38, 56, 4],
    ['AI202', 'Python for Data Science & AI', 2, 39, 57, 4],
    ['CS201', 'Data Structures', 2, 37, 53, 4],
    ['MA201', 'Linear Algebra & Calculus', 2, 34, 49, 4],
    ['MA202', 'Probability & Statistics', 2, 32, 46, 3],
    ['EC201', 'Digital Logic Design', 2, 35, 50, 3],
  ];
  for (const [code, name, sem, intl, ext, credits] of marks) {
    insertMark.run(nishiId, code, name, sem, intl, 40, ext, 60, credits);
  }

  const insertAtt = db.prepare(`
    INSERT INTO attendance (student_id, subject_code, subject_name, classes_held, classes_attended)
    VALUES (?, ?, ?, ?, ?)
  `);
  const att: Array<[string, string, number, number]> = [
    ['AI201', 'Foundations of Artificial Intelligence', 40, 38],
    ['AI202', 'Python for Data Science & AI', 36, 35],
    ['CS201', 'Data Structures', 42, 39],
    ['MA201', 'Linear Algebra & Calculus', 38, 33],
    ['MA202', 'Probability & Statistics', 35, 25], // 71.4% -> triggers live warning!
    ['EC201', 'Digital Logic Design', 32, 28],
  ];
  for (const [code, name, held, attended] of att) {
    insertAtt.run(nishiId, code, name, held, attended);
  }

  const insertResult = db.prepare(`
    INSERT INTO results (student_id, semester, sgpa, credits_earned, backlogs, status, published_date, remarks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertResult.run(nishiId, 1, 8.85, 20, 0, 'Distinction', '2025-11-22', 'Strong Python & Engineering Math foundation');
  insertResult.run(nishiId, 2, 9.1, 22, 0, 'Distinction', '2026-05-18', 'Top scorer in AI Foundations & Data Structures Lab');
  insertResult.run(nishiId, 3, 9.04, 22, 0, 'Distinction', '2026-11-30', '2nd Year — Strong AI & Statistics performance');

  const insertReminder = db.prepare(`
    INSERT INTO exam_reminders (student_id, subject, exam_type, exam_date, exam_time, room, syllabus_focus)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertReminder.run(nishiId, 'Probability & Statistics', 'Internal Assessment 2', '2027-01-04', '02:00 PM', 'AI Block — Hall 102', 'Bayes Theorem, Normal & Poisson Distributions');
  insertReminder.run(nishiId, 'Foundations of Artificial Intelligence', 'End Semester', '2027-01-08', '09:30 AM', 'Block B — Hall 204', 'BFS, DFS, A* Search, Minimax & Logic');
  insertReminder.run(nishiId, 'Data Structures', 'End Semester', '2027-01-11', '09:30 AM', 'Block B — Hall 204', 'Trees, Graphs, Hashing, Sorting Complexity');
  insertReminder.run(nishiId, 'Python for Data Science & AI', 'Practical Viva', '2027-01-15', '10:00 AM', 'CSE-AI Lab 2', 'NumPy, Pandas, Recursion & File Handling');
}

function seedFacultyAndTimetableIfNeeded(): void {
  const facultyExisting = db
    .prepare('SELECT id FROM students WHERE lower(email) = ?')
    .get('faculty@nishi.edu');
  if (!facultyExisting) {
    db.prepare(
      `INSERT INTO students (
         roll_number, full_name, email, password_hash, department, semester, phone,
         preferred_language, guardian_name, bio, avatar_url, role
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'faculty')`
    ).run(
      'FAC-AI-01',
      'Dr. Srinivas Rao',
      'faculty@nishi.edu',
      hashPassword('Faculty@2026'),
      'B.Tech CSE (AI)',
      3,
      '+91 98481 55020',
      'bilingual',
      '',
      'Faculty Coordinator & Professor, Department of CSE (AI). Authorized to manage student profiles, marks, attendance, results, and class periods.',
      ''
    );
  }

  const ttCount = db.prepare('SELECT COUNT(*) as count FROM timetable').get() as { count: number };
  if (ttCount.count > 0) return;

  const insertPeriod = db.prepare(`
    INSERT INTO timetable (
      department, semester, day_of_week, period_number, start_time, end_time,
      subject_code, subject_name, faculty_name, room
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const slots: Array<[number, string, string]> = [
    [1, '09:15 AM', '10:05 AM'],
    [2, '10:05 AM', '10:55 AM'],
    [3, '11:10 AM', '12:00 PM'],
    [4, '12:00 PM', '12:50 PM'],
    [5, '01:50 PM', '02:40 PM'],
    [6, '02:40 PM', '03:30 PM'],
  ];

  const schedule: Record<string, Array<[string, string, string, string]>> = {
    Monday: [
      ['AI201', 'Foundations of Artificial Intelligence', 'Dr. Srinivas Rao', 'AI-201'],
      ['MA201', 'Linear Algebra & Calculus', 'Prof. Kavitha Devi', 'AI-201'],
      ['CS201', 'Data Structures', 'Prof. Rajesh Kumar', 'AI-201'],
      ['MA202', 'Probability & Statistics', 'Prof. Anitha Nair', 'AI-201'],
      ['AI202', 'Python for AI Lab', 'Dr. Srinivas Rao', 'CSE-AI Lab 2'],
      ['AI202', 'Python for AI Lab', 'Dr. Srinivas Rao', 'CSE-AI Lab 2'],
    ],
    Tuesday: [
      ['CS201', 'Data Structures', 'Prof. Rajesh Kumar', 'AI-201'],
      ['EC201', 'Digital Logic Design', 'Prof. Venkat Reddy', 'AI-201'],
      ['AI201', 'Foundations of Artificial Intelligence', 'Dr. Srinivas Rao', 'AI-201'],
      ['MA201', 'Linear Algebra & Calculus', 'Prof. Kavitha Devi', 'AI-201'],
      ['MA202', 'Probability & Statistics', 'Prof. Anitha Nair', 'AI-201'],
      ['LIB', 'Mentoring & Study Hour', 'Dr. Srinivas Rao', 'Seminar Hall'],
    ],
    Wednesday: [
      ['MA202', 'Probability & Statistics', 'Prof. Anitha Nair', 'AI-201'],
      ['AI201', 'Foundations of Artificial Intelligence', 'Dr. Srinivas Rao', 'AI-201'],
      ['CS201', 'Data Structures Lab', 'Prof. Rajesh Kumar', 'CSE-AI Lab 1'],
      ['CS201', 'Data Structures Lab', 'Prof. Rajesh Kumar', 'CSE-AI Lab 1'],
      ['EC201', 'Digital Logic Design', 'Prof. Venkat Reddy', 'AI-201'],
      ['AI202', 'Python for Data Science & AI', 'Dr. Srinivas Rao', 'AI-201'],
    ],
    Thursday: [
      ['MA201', 'Linear Algebra & Calculus', 'Prof. Kavitha Devi', 'AI-201'],
      ['CS201', 'Data Structures', 'Prof. Rajesh Kumar', 'AI-201'],
      ['EC201', 'Digital Logic Design', 'Prof. Venkat Reddy', 'AI-201'],
      ['AI202', 'Python for Data Science & AI', 'Dr. Srinivas Rao', 'AI-201'],
      ['AI201', 'AI Problem Solving Studio', 'Dr. Srinivas Rao', 'AI-201'],
      ['MA202', 'Probability & Statistics', 'Prof. Anitha Nair', 'AI-201'],
    ],
    Friday: [
      ['EC201', 'Digital Logic Design', 'Prof. Venkat Reddy', 'AI-201'],
      ['MA202', 'Probability & Statistics', 'Prof. Anitha Nair', 'AI-201'],
      ['AI201', 'Foundations of Artificial Intelligence', 'Dr. Srinivas Rao', 'AI-201'],
      ['MA201', 'Linear Algebra & Calculus', 'Prof. Kavitha Devi', 'AI-201'],
      ['CS201', 'Data Structures', 'Prof. Rajesh Kumar', 'AI-201'],
      ['LAB', 'Coding Practice (Nishi Lab)', 'Prof. Rajesh Kumar', 'CSE-AI Lab 2'],
    ],
    Saturday: [
      ['AI202', 'Python for Data Science & AI', 'Dr. Srinivas Rao', 'AI-201'],
      ['CS201', 'Data Structures Revision', 'Prof. Rajesh Kumar', 'AI-201'],
      ['MA201', 'Linear Algebra Tutorial', 'Prof. Kavitha Devi', 'AI-201'],
      ['CLUB', 'AI & Innovation Club', 'Dr. Srinivas Rao', 'Auditorium'],
    ],
  };

  for (const [day, periods] of Object.entries(schedule)) {
    periods.forEach(([code, name, faculty, room], idx) => {
      const [num, start, end] = slots[idx];
      insertPeriod.run('B.Tech CSE (AI)', 3, day, num, start, end, code, name, faculty, room);
    });
  }
}
