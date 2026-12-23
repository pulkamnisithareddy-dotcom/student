import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Circle,
  Code2,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardPayload, NavSection } from '../types';

interface DashboardHomeProps {
  data: DashboardPayload;
  onNavigate: (section: NavSection) => void;
  onToggleTask: (taskId: number) => Promise<void>;
}

function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00`).getTime();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function DashboardHome({
  data,
  onNavigate,
  onToggleTask,
}: DashboardHomeProps) {
  const { student, marks, attendance, results, tasks, reminders } = data;

  const avgMarks =
    marks.length > 0
      ? marks.reduce((sum, m) => sum + ((m.internal_score + m.external_score) / (m.internal_max + m.external_max)) * 100, 0) /
        marks.length
      : 0;

  const totalHeld = attendance.reduce((s, a) => s + a.classes_held, 0);
  const totalAttended = attendance.reduce((s, a) => s + a.classes_attended, 0);
  const overallAtt = totalHeld > 0 ? (totalAttended / totalHeld) * 100 : 0;
  const lowAttCount = attendance.filter(
    (a) => a.classes_held > 0 && (a.classes_attended / a.classes_held) * 100 < 75
  ).length;

  const latestResult = results[results.length - 1];
  const cgpa =
    results.length > 0
      ? results.reduce((sum, r) => sum + r.sgpa, 0) / results.length
      : 0;

  const marksChartData = marks.slice(0, 6).map((m) => ({
    code: m.subject_code,
    score: Math.round(m.internal_score + m.external_score),
  }));

  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 4);
  const upcomingExams = reminders.slice(0, 3);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayLabel = dayNames[new Date().getDay()] === 'Sunday' ? 'Monday' : dayNames[new Date().getDay()];
  const todayPeriods = (data.timetable || [])
    .filter((p) => p.day_of_week === todayLabel)
    .sort((a, b) => a.period_number - b.period_number);

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Welcome back, {student.full_name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {student.roll_number} · {student.department}
            {student.section ? ` · Section ${student.section}` : ''} · Semester {student.semester}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('tutor')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#7c3aed] text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>Ask AI Tutor</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#fff7ed] text-[#ea580c] border border-orange-200 hover:bg-orange-100/70 transition-colors whitespace-nowrap shrink-0"
          >
            <Code2 className="w-4 h-4" />
            <span>Open Lab</span>
          </button>
        </div>
      </div>

      {/* 4 Color-Coded Module Summary Strip */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-left p-5 bg-white border border-pink-200/80 rounded-xl hover:border-pink-400 transition-colors group"
        >
          <div className="text-xs font-semibold text-[#db2777]">Student Profile</div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            Sem {student.semester}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span className="truncate">{student.roll_number}</span>
            <ArrowRight className="w-3.5 h-3.5 text-pink-500 opacity-70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('marks')}
          className="text-left p-5 bg-white border border-blue-200/80 rounded-xl hover:border-blue-400 transition-colors group"
        >
          <div className="text-xs font-semibold text-[#2563eb]">Marks Average</div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {marks.length > 0 ? `${avgMarks.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span>{marks.length} subjects recorded</span>
            <ArrowRight className="w-3.5 h-3.5 text-blue-500 opacity-70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="text-left p-5 bg-white border border-amber-200 rounded-xl hover:border-amber-400 transition-colors group"
        >
          <div className="text-xs font-semibold text-[#b45309]">Attendance</div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {totalHeld > 0 ? `${overallAtt.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span className={lowAttCount > 0 ? 'text-amber-800 font-medium' : ''}>
              {lowAttCount > 0 ? `${lowAttCount} subject below 75%` : 'All subjects on track'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-amber-600 opacity-70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('results')}
          className="text-left p-5 bg-white border border-red-200/80 rounded-xl hover:border-red-400 transition-colors group"
        >
          <div className="text-xs font-semibold text-[#dc2626]">Results &amp; CGPA</div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {results.length > 0 ? cgpa.toFixed(2) : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span>
              {latestResult ? `Latest Sem ${latestResult.semester}: ${latestResult.sgpa.toFixed(2)}` : 'No results yet'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-red-500 opacity-70 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
        </button>
      </div>

      {/* Today's Periods Strip */}
      {todayPeriods.length > 0 && (
        <section className="bg-white border border-teal-200/80 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-teal-700 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">
                {dayNames[new Date().getDay()] === 'Sunday' ? 'Monday Periods Preview' : `Today's Periods (${todayLabel})`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('periods')}
              className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0"
            >
              View full weekly timetable
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
            {todayPeriods.map((p) => (
              <div key={p.id} className="p-3 bg-teal-50/50 border border-teal-100 rounded-lg min-w-0">
                <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-teal-700 tabular-nums">
                  <span>P{p.period_number}</span>
                  <span className="text-slate-500 font-normal truncate">{p.start_time}</span>
                </div>
                <div className="text-xs font-semibold text-slate-900 truncate mt-1" title={p.subject_name}>
                  {p.subject_name}
                </div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5">{p.room}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main 2-column row */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Marks Snapshot Chart */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Subject Scores Overview</h2>
              <p className="text-xs text-slate-500 mt-0.5">Combined internal and external marks out of 100</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('marks')}
              className="text-xs font-medium text-[#2563eb] hover:underline whitespace-nowrap shrink-0"
            >
              View full marks
            </button>
          </div>
          {marksChartData.length === 0 ? (
            <div className="flex-1 grid place-items-center py-12 text-sm text-slate-500">
              No marks added yet. Add your first subject score in Marks.
            </div>
          ) : (
            <div className="h-64 w-full mt-auto">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marksChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="code" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#eff6ff' }}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="score" name="Total Score" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Upcoming Exams */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Upcoming Exams</h2>
              <p className="text-xs text-slate-500 mt-0.5">Scheduled assessments and halls</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="text-xs font-medium text-slate-700 hover:underline whitespace-nowrap shrink-0"
            >
              Manage all
            </button>
          </div>
          {upcomingExams.length === 0 ? (
            <div className="flex-1 grid place-items-center py-10 text-sm text-slate-500">
              No exam reminders scheduled.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingExams.map((exam) => {
                const days = daysUntil(exam.exam_date);
                return (
                  <div key={exam.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{exam.subject}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {exam.exam_date} · {exam.exam_time} · {exam.room}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-medium tabular-nums text-slate-700 whitespace-nowrap shrink-0">
                      {days < 0 ? 'Done' : days === 0 ? 'Today' : `${days}d left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom row: Study Planner Snapshot + Bilingual AI & Lab Callouts */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Active Study Tasks</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-slate-700 hover:underline whitespace-nowrap shrink-0"
            >
              Open study planner
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">All study tasks are completed. Nice work!</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingTasks.map((task) => (
                <div key={task.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-start gap-3 text-left min-w-0 flex-1 group"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 group-hover:text-slate-700 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{task.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {task.subject} · {task.duration_mins} min · Due {task.due_date}
                      </div>
                    </div>
                  </button>
                  <span className="text-xs font-medium text-slate-600 capitalize whitespace-nowrap shrink-0">
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="lg:col-span-5 grid gap-4">
          <button
            type="button"
            onClick={() => onNavigate('tutor')}
            className="p-5 bg-[#f5f3ff] border border-violet-200 rounded-xl text-left hover:border-violet-400 transition-colors"
          >
            <div className="text-xs font-semibold text-[#7c3aed]">Gemini AI Tutor</div>
            <div className="mt-1.5 text-base font-semibold text-slate-900">
              Explain any topic in English &amp; Telugu
            </div>
            <p className="mt-1 text-xs text-slate-600 telugu-text">
              క్లిష్టమైన పాఠాలను సులభమైన ఇంగ్లీష్ మరియు తెలుగులో నేర్చుకోండి.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="p-5 bg-[#fff7ed] border border-orange-200 rounded-xl text-left hover:border-orange-400 transition-colors"
          >
            <div className="text-xs font-semibold text-[#ea580c]">Programming Lab</div>
            <div className="mt-1.5 text-base font-semibold text-slate-900">
              Practice JavaScript, Python, SQL &amp; HTML
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Isolated code runner with strict timeout limits and saved student snippets.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
