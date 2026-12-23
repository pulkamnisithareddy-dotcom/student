import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, DragEvent, KeyboardEvent, MouseEvent } from 'react';
import { Play, Save, Trash2, RotateCcw, ShieldCheck, Ban } from 'lucide-react';
import { apiRequest } from '../api';
import type { CodeSnippet, RunResult } from '../types';

type LabLang = 'javascript' | 'python' | 'sql' | 'html';

interface LabViewProps {
  snippets: CodeSnippet[];
  onSaveSnippet: (title: string, language: LabLang, code: string) => Promise<void>;
  onDeleteSnippet: (id: number) => Promise<void>;
}

const STARTERS: Record<LabLang, { title: string; code: string }> = {
  javascript: {
    title: 'Binary Search (JS)',
    code: `// Safe isolated JavaScript execution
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
console.log("Array:", scores.join(", "));
console.log("Found 87 at index:", binarySearch(scores, 87));`,
  },
  python: {
    title: 'Fibonacci Series (Python)',
    code: `# Runs inside isolated Python mode (-I -S -B) with 2.5s timeout
def fibonacci(n):
    seq = [0, 1]
    for _ in range(2, n):
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

terms = fibonacci(10)
print("First 10 Fibonacci terms:", terms)
print("Total sum:", sum(terms))`,
  },
  sql: {
    title: 'Top Scorers Query (SQL)',
    code: `-- Practice tables: students, courses, marks (ephemeral in-memory SQLite)
SELECT s.name, s.department, c.title AS course, m.score
FROM marks m
JOIN students s ON s.id = m.student_id
JOIN courses c ON c.id = m.course_id
WHERE m.score >= 85
ORDER BY m.score DESC;`,
  },
  html: {
    title: 'Flexbox Study Card (HTML/CSS)',
    code: `<style>
  body { font-family: system-ui, sans-serif; background: #fff7ed; margin: 0; padding: 24px; }
  .card { background: #fff; border: 1px solid #fed7aa; border-radius: 14px; padding: 20px; max-width: 340px; }
  h2 { margin: 0 0 6px; color: #9a3412; font-size: 20px; }
  p { margin: 0 0 14px; color: #475569; font-size: 14px; line-height: 1.5; }
  button { background: #ea580c; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
</style>
<div class="card">
  <h2>Nishi Study Card</h2>
  <p>Edit this HTML & CSS snippet and click Run Code to preview safely.</p>
  <button onclick="document.querySelector('p').textContent='Great job practicing HTML/CSS!'">Check Interaction</button>
</div>`,
  },
};

export default function LabView({
  snippets,
  onSaveSnippet,
  onDeleteSnippet,
}: LabViewProps) {
  const [language, setLanguage] = useState<LabLang>('javascript');
  const [code, setCode] = useState(STARTERS.javascript.code);
  const [snippetTitle, setSnippetTitle] = useState(STARTERS.javascript.title);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [htmlPreview, setHtmlPreview] = useState(STARTERS.html.code);
  const [saveMessage, setSaveMessage] = useState('');
  const [blockedNotice, setBlockedNotice] = useState('');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  function notifyBlocked(action = 'Copy, cut, and paste are disabled in the Programming Lab.') {
    setBlockedNotice(action);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setBlockedNotice(''), 2500);
  }

  function blockClipboard(e: ClipboardEvent<HTMLElement>) {
    e.preventDefault();
    notifyBlocked();
  }

  function blockContextMenu(e: MouseEvent<HTMLElement>) {
    e.preventDefault();
    notifyBlocked('Right-click copy/paste is disabled in the Programming Lab.');
  }

  function blockDragDrop(e: DragEvent<HTMLTextAreaElement>) {
    e.preventDefault();
    notifyBlocked('Drag and drop into the code editor is disabled.');
  }

  function handleEditorKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const key = e.key.toLowerCase();
    const isMod = e.ctrlKey || e.metaKey;
    if ((isMod && (key === 'c' || key === 'x' || key === 'v' || key === 'insert')) || (e.shiftKey && key === 'insert')) {
      e.preventDefault();
      notifyBlocked();
    }
  }

  function switchLanguage(next: LabLang) {
    setLanguage(next);
    setCode(STARTERS[next].code);
    setSnippetTitle(STARTERS[next].title);
    setResult(null);
    if (next === 'html') setHtmlPreview(STARTERS.html.code);
  }

  async function handleRun() {
    if (language === 'html') {
      setHtmlPreview(code);
      setResult({
        stdout: 'Rendered inside sandboxed iframe preview.',
        stderr: '',
        exitCode: 0,
        durationMs: 0,
        timedOut: false,
      });
      return;
    }

    setRunning(true);
    setResult(null);
    try {
      const res = await apiRequest<RunResult>('/lab/run', {
        method: 'POST',
        body: JSON.stringify({ language, code }),
      });
      setResult(res);
    } catch (err) {
      setResult({
        stdout: '',
        stderr: err instanceof Error ? err.message : 'Execution failed.',
        exitCode: 1,
        durationMs: 0,
        timedOut: false,
      });
    } finally {
      setRunning(false);
    }
  }

  async function handleSave() {
    const title = snippetTitle.trim() || `${language.toUpperCase()} Snippet`;
    await onSaveSnippet(title, language, code);
    setSaveMessage('Snippet saved');
    setTimeout(() => setSaveMessage(''), 2200);
  }

  function loadSnippet(s: CodeSnippet) {
    setLanguage(s.language);
    setCode(s.code);
    setSnippetTitle(s.title);
    setResult(null);
    if (s.language === 'html') setHtmlPreview(s.code);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#ea580c]">Programming Lab</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Isolated Code Sandbox</h1>
          <p className="text-sm text-slate-600 mt-1 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#ea580c] shrink-0" />
            <span>Isolated sandbox (2.5s timeout). Type code directly — copy, cut, and paste are disabled.</span>
          </p>
        </div>

        <div role="tablist" aria-label="Programming language" className="flex items-center gap-1 p-1 bg-orange-100/80 rounded-lg">
          {(['javascript', 'python', 'sql', 'html'] as LabLang[]).map((lang) => (
            <button
              key={lang}
              type="button"
              role="tab"
              aria-selected={language === lang}
              onClick={() => switchLanguage(lang)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === lang
                  ? 'bg-white text-[#ea580c] shadow-sm'
                  : 'text-slate-700 hover:text-[#ea580c]'
              }`}
            >
              {lang === 'javascript' ? 'JavaScript' : lang === 'python' ? 'Python' : lang === 'sql' ? 'SQL' : 'HTML/CSS'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Editor + Output Split */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Editor Pane */}
        <div className="lg:col-span-7 flex flex-col bg-[#0f172a] rounded-xl overflow-hidden border border-slate-800">
          <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={snippetTitle}
              onChange={(e) => setSnippetTitle(e.target.value)}
              aria-label="Snippet title"
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none border-b border-transparent focus:border-orange-500 min-w-[160px]"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCode(STARTERS[language].code);
                  setResult(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saveMessage || 'Save'}</span>
              </button>
              <button
                type="button"
                disabled={running}
                onClick={handleRun}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#ea580c] hover:bg-orange-600 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{running ? 'Running...' : 'Run Code'}</span>
              </button>
            </div>
          </div>

          {blockedNotice && (
            <div
              role="status"
              aria-live="polite"
              className="px-4 py-2 bg-orange-950/90 border-b border-orange-800/70 text-xs text-orange-200 flex items-center gap-2"
            >
              <Ban className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>{blockedNotice}</span>
            </div>
          )}

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onCopy={blockClipboard}
            onCut={blockClipboard}
            onPaste={blockClipboard}
            onDrop={blockDragDrop}
            onDragOver={blockDragDrop}
            onContextMenu={blockContextMenu}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            aria-label="Code editor"
            className="flex-1 min-h-[360px] w-full p-4 bg-[#0f172a] text-slate-100 font-mono text-[13px] leading-relaxed focus:outline-none resize-y"
          />
        </div>

        {/* Output Pane */}
        <div className="lg:col-span-5 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              {language === 'html' ? 'Sandboxed Preview' : 'Execution Output'}
            </span>
            {result && language !== 'html' && (
              <span className="font-mono text-slate-500 tabular-nums">
                {result.durationMs} ms · exit {result.exitCode ?? '?'}
              </span>
            )}
          </div>

          {language === 'html' ? (
            <iframe
              title="HTML CSS Live Preview"
              sandbox="allow-scripts"
              srcDoc={htmlPreview}
              className="flex-1 min-h-[360px] w-full bg-white border-0"
            />
          ) : (
            <div className="flex-1 p-4 space-y-4 overflow-auto min-h-[360px]">
              {!result && !running && (
                <p className="text-sm text-slate-500">
                  Click <strong>Run Code</strong> to execute your snippet in isolation and inspect stdout, errors, or SQL query rows.
                </p>
              )}

              {running && (
                <p className="text-sm text-[#ea580c] font-medium">Executing inside isolated sandbox...</p>
              )}

              {result?.stdout && (
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">Output</div>
                  <pre
                    onCopy={blockClipboard}
                    onCut={blockClipboard}
                    onContextMenu={blockContextMenu}
                    className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-xs whitespace-pre-wrap overflow-x-auto select-none"
                  >
                    {result.stdout}
                  </pre>
                </div>
              )}

              {result?.stderr && (
                <div>
                  <div className="text-xs font-medium text-red-700 mb-1">Error</div>
                  <pre
                    onCopy={blockClipboard}
                    onCut={blockClipboard}
                    onContextMenu={blockContextMenu}
                    className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg font-mono text-xs whitespace-pre-wrap overflow-x-auto select-none"
                  >
                    {result.stderr}
                  </pre>
                </div>
              )}

              {result?.sqlColumns && result.sqlRows && result.sqlColumns.length > 0 && (
                <div
                  onCopy={blockClipboard}
                  onCut={blockClipboard}
                  onContextMenu={blockContextMenu}
                  className="overflow-x-auto border border-slate-200 rounded-lg select-none"
                >
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {result.sqlColumns.map((col) => (
                          <th key={col} className="py-2 px-3 font-semibold text-slate-700">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.sqlRows.map((row, idx) => (
                        <tr key={idx}>
                          {result.sqlColumns!.map((col) => (
                            <td key={col} className="py-2 px-3 font-mono text-slate-800 tabular-nums">
                              {String(row[col] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Saved Snippets */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-3">Saved Snippets</h2>
        {snippets.length === 0 ? (
          <p className="text-sm text-slate-500">Save your favorite programs to revisit them anytime.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {snippets.map((s) => (
              <div
                key={s.id}
                className="p-3.5 border border-slate-200 rounded-lg hover:border-orange-300 transition-colors flex items-start justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => loadSnippet(s)}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-sm font-semibold text-slate-900 truncate">{s.title}</div>
                  <div className="text-xs text-[#ea580c] font-mono mt-0.5">{s.language}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSnippet(s.id)}
                  aria-label={`Delete snippet ${s.title}`}
                  className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
