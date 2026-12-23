import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  timedOut: boolean;
  sqlColumns?: string[];
  sqlRows?: Array<Record<string, unknown>>;
}

const MAX_OUTPUT = 16384;
const TIMEOUT_MS = 2500;

export async function runJavaScriptIsolated(code: string): Promise<RunResult> {
  const started = Date.now();
  // Execute inside a fresh Node child process with stripped env and node:vm context.
  // No require, process, fs, net, or child_process are injected into the sandbox.
  const harness = `
    const vm = require('node:vm');
    const chunks = [];
    let size = 0;
    process.stdin.on('data', (c) => {
      size += c.length;
      if (size > 65536) process.exit(2);
      chunks.push(c);
    });
    process.stdin.on('end', () => {
      const userCode = Buffer.concat(chunks).toString('utf8');
      const format = (v) => {
        if (typeof v === 'string') return v;
        if (v === undefined) return 'undefined';
        if (v === null) return 'null';
        try { return typeof v === 'object' ? JSON.stringify(v) : String(v); } catch { return String(v); }
      };
      const logs = [];
      const errs = [];
      const sandbox = Object.create(null);
      sandbox.console = Object.freeze({
        log: (...args) => logs.push(args.map(format).join(' ')),
        warn: (...args) => errs.push('[warn] ' + args.map(format).join(' ')),
        error: (...args) => errs.push('[error] ' + args.map(format).join(' ')),
        info: (...args) => logs.push(args.map(format).join(' ')),
      });
      sandbox.Math = Math;
      sandbox.JSON = JSON;
      sandbox.Date = Date;
      sandbox.Array = Array;
      sandbox.Object = Object;
      sandbox.String = String;
      sandbox.Number = Number;
      sandbox.Boolean = Boolean;
      sandbox.Map = Map;
      sandbox.Set = Set;
      sandbox.RegExp = RegExp;
      sandbox.parseInt = parseInt;
      sandbox.parseFloat = parseFloat;
      sandbox.isNaN = isNaN;
      sandbox.isFinite = isFinite;
      const context = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
      try {
        const result = vm.runInContext(userCode, context, { timeout: 2000, filename: 'nishi-lab.js' });
        if (result !== undefined && logs.length === 0) {
          logs.push(format(result));
        }
        process.stdout.write(logs.join('\\n'));
        if (errs.length) process.stderr.write(errs.join('\\n'));
      } catch (err) {
        if (logs.length) process.stdout.write(logs.join('\\n'));
        process.stderr.write(String(err && err.message ? err.name + ': ' + err.message : err));
        process.exit(1);
      }
    });
  `;

  return spawnWithLimits(process.execPath, ['-e', harness], code, started);
}

export async function runPythonIsolated(code: string): Promise<RunResult> {
  const started = Date.now();
  // -I (isolated mode), -S (disable site module), -B (no pyc)
  // Also enforce CPU and memory guardrails inside Python before executing user code.
  const wrapper = `
import sys, io, traceback
try:
    import resource
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
except Exception:
    pass

src = sys.stdin.read(65536)
blocked_hint = None
safe_builtins = {
    'abs': abs, 'all': all, 'any': any, 'bool': bool, 'dict': dict,
    'enumerate': enumerate, 'float': float, 'int': int, 'len': len,
    'list': list, 'max': max, 'min': min, 'pow': pow, 'print': print,
    'range': range, 'reversed': reversed, 'round': round, 'set': set,
    'sorted': sorted, 'str': str, 'sum': sum, 'tuple': tuple, 'zip': zip,
    'map': map, 'filter': filter, 'chr': chr, 'ord': ord, 'bin': bin, 'hex': hex,
    'isinstance': isinstance, 'type': type, 'format': format,
    'ValueError': ValueError, 'TypeError': TypeError, 'ZeroDivisionError': ZeroDivisionError,
    'IndexError': IndexError, 'KeyError': KeyError, 'Exception': Exception,
}
ns = {'__builtins__': safe_builtins, '__name__': '__main__'}
try:
    code_obj = compile(src, 'nishi-lab.py', 'exec')
    exec(code_obj, ns, ns)
except Exception:
    traceback.print_exc(limit=4)
    sys.exit(1)
`;
  return spawnWithLimits('python3', ['-I', '-S', '-B', '-c', wrapper], code, started);
}

export function runSqlIsolated(sql: string): RunResult {
  const started = Date.now();
  const mem = new DatabaseSync(':memory:');
  try {
    mem.exec(`
      CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, department TEXT, semester INTEGER, cgpa REAL);
      INSERT INTO students VALUES (1, 'Ananya Reddy', 'CSE', 4, 8.76);
      INSERT INTO students VALUES (2, 'Rohan Verma', 'ECE', 4, 8.34);
      INSERT INTO students VALUES (3, 'Meera Krishnan', 'AI & DS', 2, 9.12);
      INSERT INTO students VALUES (4, 'Karthik Rao', 'CSE', 6, 8.58);
      INSERT INTO students VALUES (5, 'Sneha Patel', 'IT', 4, 8.95);

      CREATE TABLE courses (id INTEGER PRIMARY KEY, code TEXT, title TEXT, credits INTEGER);
      INSERT INTO courses VALUES (1, 'CS401', 'Algorithms', 4);
      INSERT INTO courses VALUES (2, 'CS402', 'DBMS', 4);
      INSERT INTO courses VALUES (3, 'CS404', 'Java Spring Boot', 3);
      INSERT INTO courses VALUES (4, 'AI201', 'Python Analytics', 4);

      CREATE TABLE marks (id INTEGER PRIMARY KEY, student_id INTEGER, course_id INTEGER, score INTEGER);
      INSERT INTO marks VALUES (1, 1, 1, 91);
      INSERT INTO marks VALUES (2, 1, 2, 87);
      INSERT INTO marks VALUES (3, 1, 3, 94);
      INSERT INTO marks VALUES (4, 2, 1, 79);
      INSERT INTO marks VALUES (5, 3, 4, 96);
      INSERT INTO marks VALUES (6, 4, 2, 84);
      INSERT INTO marks VALUES (7, 5, 3, 90);
      INSERT INTO marks VALUES (8, 5, 1, 88);
    `);

    const trimmed = sql.trim();
    if (!trimmed) {
      return {
        stdout: 'Enter a SQL statement to execute against the practice database.',
        stderr: '',
        exitCode: 0,
        durationMs: Date.now() - started,
        timedOut: false,
      };
    }

    // Block ATTACH/LOAD_EXTENSION statements for defense in depth
    if (/\b(attach|pragma|load_extension)\b/i.test(trimmed)) {
      return {
        stdout: '',
        stderr: 'Blocked command: practice sandbox only allows standard SQL statements (SELECT, INSERT, UPDATE, DELETE, CREATE TABLE).',
        exitCode: 1,
        durationMs: Date.now() - started,
        timedOut: false,
      };
    }

    const statements = trimmed.split(';').map((s) => s.trim()).filter(Boolean);
    let lastRows: Array<Record<string, unknown>> | undefined;
    let lastCols: string[] | undefined;
    const notes: string[] = [];

    for (const stmt of statements) {
      const prepared = mem.prepare(stmt);
      if (/^(select|with|explain)\b/i.test(stmt)) {
        const rows = prepared.all() as Array<Record<string, unknown>>;
        lastRows = rows.slice(0, 100);
        lastCols = rows.length > 0 ? Object.keys(rows[0]) : [];
        notes.push(`Returned ${rows.length} row${rows.length === 1 ? '' : 's'}.`);
      } else {
        const info = prepared.run();
        notes.push(`Statement applied (${Number(info.changes)} row${Number(info.changes) === 1 ? '' : 's'} affected).`);
      }
    }

    return {
      stdout: notes.join('\n'),
      stderr: '',
      exitCode: 0,
      durationMs: Date.now() - started,
      timedOut: false,
      sqlColumns: lastCols,
      sqlRows: lastRows,
    };
  } catch (err) {
    return {
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
      exitCode: 1,
      durationMs: Date.now() - started,
      timedOut: false,
    };
  } finally {
    mem.close();
  }
}

function spawnWithLimits(
  cmd: string,
  args: string[],
  stdinPayload: string,
  started: number
): Promise<RunResult> {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const child = spawn(cmd, args, {
      env: {},
      cwd: '/tmp',
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, TIMEOUT_MS);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT) {
        stdout += chunk.toString('utf8').slice(0, MAX_OUTPUT - stdout.length);
      }
    });
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT) {
        stderr += chunk.toString('utf8').slice(0, MAX_OUTPUT - stderr.length);
      }
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: `Execution failed: ${err.message}`,
        exitCode: 1,
        durationMs: Date.now() - started,
        timedOut: false,
      });
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout: stdout.trimEnd(),
        stderr: timedOut ? 'Execution timed out after 2.5 seconds (infinite loop protection).' : stderr.trimEnd(),
        exitCode: timedOut ? 124 : code,
        durationMs: Date.now() - started,
        timedOut,
      });
    });

    child.stdin.write(stdinPayload);
    child.stdin.end();
  });
}
