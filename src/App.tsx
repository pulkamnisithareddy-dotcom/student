import { useEffect, useState } from 'react';
import {
  Award,
  BellRing,
  BookOpenCheck,
  CalendarCheck,
  CalendarDays,
  Code2,
  Download,
  FileText,
  HelpCircle,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { apiRequest, setAuthToken } from './api';
import AuthView from './components/AuthView';
import DashboardHome from './components/DashboardHome';
import ProfileView from './components/ProfileView';
import MarksView from './components/MarksView';
import AttendanceView from './components/AttendanceView';
import ResultsView from './components/ResultsView';
import TutorView from './components/TutorView';
import LabView from './components/LabView';
import PlannerView from './components/PlannerView';
import NotesView from './components/NotesView';
import QuizzesView from './components/QuizzesView';
import RemindersView from './components/RemindersView';
import TimetableView from './components/TimetableView';
import FacultyView from './components/FacultyView';
import type {
  AttendanceRecord,
  ChatMessage,
  CodeSnippet,
  DashboardPayload,
  ExamReminder,
  Mark,
  NavSection,
  Note,
  QuizAttempt,
  ResultRecord,
  Student,
  StudyTask,
  TimetablePeriod,
  TutorLanguage,
} from './types';

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  activeClass: string;
  iconClass: string;
}

const PRIMARY_NAV: NavItem[] = [
  {
    id: 'overview',
    label: 'Dashboard',
    icon: LayoutDashboard,
    activeClass: 'bg-slate-100 text-slate-900 font-semibold',
    iconClass: 'text-slate-700',
  },
  {
    id: 'profile',
    label: 'Student Profile',
    icon: UserCircle2,
    activeClass: 'bg-[#fdf2f8] text-[#db2777] font-semibold',
    iconClass: 'text-[#db2777]',
  },
  {
    id: 'marks',
    label: 'Marks',
    icon: BookOpenCheck,
    activeClass: 'bg-[#eff6ff] text-[#2563eb] font-semibold',
    iconClass: 'text-[#2563eb]',
  },
  {
    id: 'attendance',
    label: 'Attendance',
    icon: CalendarCheck,
    activeClass: 'bg-[#fef9c3] text-[#b45309] font-semibold',
    iconClass: 'text-[#b45309]',
  },
  {
    id: 'results',
    label: 'Results',
    icon: Award,
    activeClass: 'bg-[#fef2f2] text-[#dc2626] font-semibold',
    iconClass: 'text-[#dc2626]',
  },
  {
    id: 'periods',
    label: 'Periods',
    icon: CalendarDays,
    activeClass: 'bg-teal-50 text-teal-700 font-semibold',
    iconClass: 'text-teal-700',
  },
  {
    id: 'tutor',
    label: 'Gemini AI Tutor',
    icon: Sparkles,
    activeClass: 'bg-[#f5f3ff] text-[#7c3aed] font-semibold',
    iconClass: 'text-[#7c3aed]',
  },
  {
    id: 'lab',
    label: 'Programming Lab',
    icon: Code2,
    activeClass: 'bg-[#fff7ed] text-[#ea580c] font-semibold',
    iconClass: 'text-[#ea580c]',
  },
];

const FACULTY_NAV_ITEM: NavItem = {
  id: 'faculty',
  label: 'Faculty Desk',
  icon: ShieldCheck,
  activeClass: 'bg-emerald-50 text-emerald-700 font-semibold',
  iconClass: 'text-emerald-700',
};

const TOOLS_NAV: NavItem[] = [
  {
    id: 'planner',
    label: 'Study Planner',
    icon: ListTodo,
    activeClass: 'bg-slate-100 text-slate-900 font-semibold',
    iconClass: 'text-slate-700',
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: FileText,
    activeClass: 'bg-slate-100 text-slate-900 font-semibold',
    iconClass: 'text-slate-700',
  },
  {
    id: 'quizzes',
    label: 'Quizzes',
    icon: HelpCircle,
    activeClass: 'bg-slate-100 text-slate-900 font-semibold',
    iconClass: 'text-slate-700',
  },
  {
    id: 'reminders',
    label: 'Exam Reminders',
    icon: BellRing,
    activeClass: 'bg-slate-100 text-slate-900 font-semibold',
    iconClass: 'text-slate-700',
  },
];

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Dashboard',
  faculty: 'Faculty Desk',
  profile: 'Student Profile',
  marks: 'Marks',
  attendance: 'Attendance',
  results: 'Results',
  periods: 'Class Periods',
  tutor: 'Gemini AI Tutor',
  lab: 'Programming Lab',
  planner: 'Study Planner',
  notes: 'Notes',
  quizzes: 'Quizzes',
  reminders: 'Exam Reminders',
};

export default function App() {
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [active, setActive] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function fetchDashboard() {
    setLoading(true);
    setLoadError('');
    try {
      const payload = await apiRequest<DashboardPayload>('/dashboard');
      setData(payload);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (signedIn) {
      fetchDashboard();
    }
  }, [signedIn]);

  function handleAuthenticated(token: string, student: Student) {
    setAuthToken(token);
    setActive(student.role === 'faculty' ? 'faculty' : 'profile');
    setSignedIn(true);
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setData(null);
    setSignedIn(false);
    setMobileMenuOpen(false);
  }

  function navigate(section: NavSection) {
    setActive(section);
    setMobileMenuOpen(false);
  }

  if (!signedIn) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => navigate('overview')}
          className="text-xl font-bold font-display tracking-tight text-slate-900 whitespace-nowrap"
        >
          Nishi
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Academic modules" className="space-y-1">
          {(data?.student.role === 'faculty' ? [FACULTY_NAV_ITEM, ...PRIMARY_NAV] : PRIMARY_NAV).map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  isActive
                    ? item.activeClass
                    : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? item.iconClass : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-200">
          <div className="px-3 mb-2 text-xs font-medium text-slate-500">Study Tools</div>
          <nav aria-label="Study tools" className="space-y-1">
            {TOOLS_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                    isActive
                      ? item.activeClass
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? item.iconClass : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Account footer */}
      <div className="p-3 border-t border-slate-200 shrink-0 space-y-2">
        {data?.student && (
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors text-left"
          >
            {data.student.avatar_url ? (
              <img
                src={data.student.avatar_url}
                alt={data.student.full_name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#db2777] text-white grid place-items-center text-xs font-bold shrink-0">
                {data.student.full_name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {data.student.full_name}
              </div>
              <div className="text-[11px] font-mono text-slate-500 truncate">
                {data.student.roll_number}
              </div>
            </div>
          </button>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 sticky top-0 h-screen shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline">Nishi</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{SECTION_LABELS[active]}</span>
            </div>
          </div>

          <a
            href="/api/export/spring-boot-zip"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Spring Boot ZIP</span>
          </a>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {loading && !data && (
            <div className="py-20 text-center text-sm text-slate-500">
              Loading your Nishi workspace...
            </div>
          )}

          {loadError && (
            <div role="alert" className="p-4 bg-red-50 border border-red-200 text-sm text-red-700 rounded-xl flex items-center justify-between gap-4">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={fetchDashboard}
                className="px-3 py-1.5 bg-white border border-red-200 rounded-lg text-xs font-semibold"
              >
                Retry
              </button>
            </div>
          )}

          {data && active === 'overview' && (
            <DashboardHome
              data={data}
              onNavigate={navigate}
              onToggleTask={async (id) => {
                const updated = await apiRequest<StudyTask>(`/tasks/${id}/toggle`, {
                  method: 'PATCH',
                });
                setData((prev) =>
                  prev
                    ? { ...prev, tasks: prev.tasks.map((t) => (t.id === id ? updated : t)) }
                    : prev
                );
              }}
            />
          )}

          {data && active === 'faculty' && data.student.role === 'faculty' && (
            <FacultyView />
          )}

          {data && active === 'profile' && (
            <ProfileView
              student={data.student}
              canEdit={data.student.role === 'faculty'}
              onSave={async (updates) => {
                const res = await apiRequest<{ student: Student }>('/profile', {
                  method: 'PUT',
                  body: JSON.stringify(updates),
                });
                setData((prev) => (prev ? { ...prev, student: res.student } : prev));
              }}
            />
          )}

          {data && active === 'marks' && (
            <MarksView
              marks={data.marks}
              defaultSemester={data.student.semester}
              canEdit={data.student.role === 'faculty'}
              onAdd={async (payload) => {
                const created = await apiRequest<Mark>('/marks', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) => (prev ? { ...prev, marks: [created, ...prev.marks] } : prev));
              }}
              onDelete={async (id) => {
                await apiRequest(`/marks/${id}`, { method: 'DELETE' });
                setData((prev) =>
                  prev ? { ...prev, marks: prev.marks.filter((m) => m.id !== id) } : prev
                );
              }}
            />
          )}

          {data && active === 'attendance' && (
            <AttendanceView
              records={data.attendance}
              canEdit={data.student.role === 'faculty'}
              onMark={async (id, present) => {
                const updated = await apiRequest<AttendanceRecord>(`/attendance/${id}/mark`, {
                  method: 'PATCH',
                  body: JSON.stringify({ present }),
                });
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        attendance: prev.attendance.map((r) => (r.id === id ? updated : r)),
                      }
                    : prev
                );
              }}
              onAdd={async (payload) => {
                const created = await apiRequest<AttendanceRecord>('/attendance', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) =>
                  prev ? { ...prev, attendance: [...prev.attendance, created] } : prev
                );
              }}
            />
          )}

          {data && active === 'results' && (
            <ResultsView
              results={data.results}
              canEdit={data.student.role === 'faculty'}
              onAdd={async (payload) => {
                const created = await apiRequest<ResultRecord>('/results', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        results: [...prev.results, created].sort((a, b) => a.semester - b.semester),
                      }
                    : prev
                );
              }}
            />
          )}

          {data && active === 'periods' && (
            <TimetableView
              periods={data.timetable || []}
              department={data.student.department}
              semester={data.student.semester}
              canEdit={data.student.role === 'faculty'}
              onAddPeriod={async (payload) => {
                const created = await apiRequest<TimetablePeriod>('/timetable', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) =>
                  prev ? { ...prev, timetable: [...(prev.timetable || []), created] } : prev
                );
              }}
              onDeletePeriod={async (id) => {
                await apiRequest(`/timetable/${id}`, { method: 'DELETE' });
                setData((prev) =>
                  prev
                    ? { ...prev, timetable: (prev.timetable || []).filter((p) => p.id !== id) }
                    : prev
                );
              }}
            />
          )}

          {data && active === 'tutor' && (
            <TutorView
              messages={data.chatMessages}
              defaultLanguage={data.student.preferred_language}
              onSend={async (message, language) => {
                const res = await apiRequest<{
                  userMessage: ChatMessage;
                  assistantMessage: ChatMessage;
                }>('/tutor/chat', {
                  method: 'POST',
                  body: JSON.stringify({ message, language }),
                });
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        chatMessages: [...prev.chatMessages, res.userMessage, res.assistantMessage],
                      }
                    : prev
                );
              }}
              onClear={async () => {
                await apiRequest('/tutor/history', { method: 'DELETE' });
                setData((prev) => (prev ? { ...prev, chatMessages: [] } : prev));
              }}
              onSaveToNotes={async (title, subject, language, content) => {
                const created = await apiRequest<Note>('/notes', {
                  method: 'POST',
                  body: JSON.stringify({ title, subject, language, content }),
                });
                setData((prev) => (prev ? { ...prev, notes: [created, ...prev.notes] } : prev));
              }}
            />
          )}

          {data && active === 'lab' && (
            <LabView
              snippets={data.snippets}
              onSaveSnippet={async (title, language, code) => {
                const created = await apiRequest<CodeSnippet>('/lab/snippets', {
                  method: 'POST',
                  body: JSON.stringify({ title, language, code }),
                });
                setData((prev) =>
                  prev ? { ...prev, snippets: [created, ...prev.snippets] } : prev
                );
              }}
              onDeleteSnippet={async (id) => {
                await apiRequest(`/lab/snippets/${id}`, { method: 'DELETE' });
                setData((prev) =>
                  prev ? { ...prev, snippets: prev.snippets.filter((s) => s.id !== id) } : prev
                );
              }}
            />
          )}

          {data && active === 'planner' && (
            <PlannerView
              tasks={data.tasks}
              onAdd={async (payload) => {
                const created = await apiRequest<StudyTask>('/tasks', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) => (prev ? { ...prev, tasks: [created, ...prev.tasks] } : prev));
              }}
              onToggle={async (id) => {
                const updated = await apiRequest<StudyTask>(`/tasks/${id}/toggle`, {
                  method: 'PATCH',
                });
                setData((prev) =>
                  prev
                    ? { ...prev, tasks: prev.tasks.map((t) => (t.id === id ? updated : t)) }
                    : prev
                );
              }}
              onDelete={async (id) => {
                await apiRequest(`/tasks/${id}`, { method: 'DELETE' });
                setData((prev) =>
                  prev ? { ...prev, tasks: prev.tasks.filter((t) => t.id !== id) } : prev
                );
              }}
            />
          )}

          {data && active === 'notes' && (
            <NotesView
              notes={data.notes}
              onCreate={async (payload) => {
                const created = await apiRequest<Note>('/notes', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) => (prev ? { ...prev, notes: [created, ...prev.notes] } : prev));
                return created;
              }}
              onUpdate={async (id, payload: { title: string; subject: string; language: TutorLanguage; content: string }) => {
                const updated = await apiRequest<Note>(`/notes/${id}`, {
                  method: 'PUT',
                  body: JSON.stringify(payload),
                });
                setData((prev) =>
                  prev ? { ...prev, notes: prev.notes.map((n) => (n.id === id ? updated : n)) } : prev
                );
              }}
              onDelete={async (id) => {
                await apiRequest(`/notes/${id}`, { method: 'DELETE' });
                setData((prev) =>
                  prev ? { ...prev, notes: prev.notes.filter((n) => n.id !== id) } : prev
                );
              }}
            />
          )}

          {data && active === 'quizzes' && (
            <QuizzesView
              quizzes={data.quizzes}
              attempts={data.quizAttempts}
              onSubmitQuiz={async (quizId, answers) => {
                const res = await apiRequest<{
                  attempt: QuizAttempt;
                  score: number;
                  total: number;
                }>('/quizzes/submit', {
                  method: 'POST',
                  body: JSON.stringify({ quiz_id: quizId, answers }),
                });
                setData((prev) =>
                  prev
                    ? { ...prev, quizAttempts: [res.attempt, ...prev.quizAttempts] }
                    : prev
                );
                return { score: res.score, total: res.total };
              }}
            />
          )}

          {data && active === 'reminders' && (
            <RemindersView
              reminders={data.reminders}
              onAdd={async (payload) => {
                const created = await apiRequest<ExamReminder>('/reminders', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        reminders: [...prev.reminders, created].sort((a, b) =>
                          a.exam_date.localeCompare(b.exam_date)
                        ),
                      }
                    : prev
                );
              }}
              onDelete={async (id) => {
                await apiRequest(`/reminders/${id}`, { method: 'DELETE' });
                setData((prev) =>
                  prev
                    ? { ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }
                    : prev
                );
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
