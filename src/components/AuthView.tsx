import { useState } from 'react';
import { Download, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api';
import type { Student, TutorLanguage } from '../types';

interface AuthViewProps {
  onAuthenticated: (token: string, student: Student) => void;
}

const DEMO_ACCOUNTS = [
  {
    name: 'Nishitha Reddy',
    meta: 'B.Tech CSE (AI) · 2nd Year · Sec B · 25471A43AG',
    email: 'pulkamnisithareddy@gmail.com',
    password: '12345',
    avatar: '/src/assets/images/avatar_nisitha_1797959703155.jpg',
  },
  {
    name: 'Ananya Reddy',
    meta: 'B.Tech CSE · Sem 4',
    email: 'ananya@nishi.edu',
    password: 'Nishi@2026',
    avatar: '/src/assets/images/avatar_ananya_1797959153119.jpg',
  },
  {
    name: 'Rohan Verma',
    meta: 'B.Tech ECE · Sem 4',
    email: 'rohan@nishi.edu',
    password: 'Nishi@2026',
    avatar: '/src/assets/images/avatar_rohan_1797959153287.jpg',
  },
  {
    name: 'Meera Krishnan',
    meta: 'AI & DS · Sem 2',
    email: 'meera@nishi.edu',
    password: 'Nishi@2026',
    avatar: '/src/assets/images/avatar_meera_1797959153771.jpg',
  },
];

export default function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('pulkamnisithareddy@gmail.com');
  const [password, setPassword] = useState('12345');
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [semester, setSemester] = useState(4);
  const [preferredLanguage, setPreferredLanguage] = useState<TutorLanguage>('bilingual');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; student: Student }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onAuthenticated(res.token, res.student);
      } else {
        const res = await apiRequest<{ token: string; student: Student }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName,
            email,
            password,
            roll_number: rollNumber,
            department,
            semester,
            preferred_language: preferredLanguage,
          }),
        });
        onAuthenticated(res.token, res.student);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate right now.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoSignIn(demoEmail: string, demoPassword: string) {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; student: Student }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      onAuthenticated(res.token, res.student);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] grid lg:grid-cols-12 items-stretch">
      {/* Left editorial photo panel */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-slate-900">
        <img
          src="/src/assets/images/auth_campus_hero_1797959152711.jpg"
          alt="Sunlit university library atrium with study desks"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-slate-950/20" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <div className="text-2xl font-bold tracking-tight font-display">Nishi</div>
          <div className="max-w-md space-y-4">
            <h1 className="text-3xl leading-tight font-bold">
              Your coursework, bilingual tutor, and code lab in one quiet workspace.
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Track marks, attendance, and semester results, practice code in an isolated runner,
              and ask Nishi to explain tricky topics in simple English or Telugu.
            </p>
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
              <span>Profiles</span>
              <span aria-hidden="true">·</span>
              <span>Marks &amp; Results</span>
              <span aria-hidden="true">·</span>
              <span>English &amp; Telugu AI</span>
              <span aria-hidden="true">·</span>
              <span>Programming Lab</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right authentication panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-20">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="lg:hidden text-xl font-bold font-display text-slate-900 mb-2">Nishi</div>
              <h2 className="text-2xl font-bold text-slate-900">
                {mode === 'login' ? 'Sign in to Nishi' : 'Create student account'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {mode === 'login'
                  ? 'Access your academic dashboard, notes, and lab.'
                  : 'Register with your university roll number and email.'}
              </p>
            </div>
          </div>

          <div
            role="tablist"
            className="grid grid-cols-2 p-1 bg-slate-200/70 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Full Name</span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Kavya Nair"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Roll Number</span>
                    <input
                      type="text"
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="e.g. 24CSE082"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <label className="block sm:col-span-2 space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Department</span>
                    <input
                      type="text"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">Semester</span>
                    <select
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>
                          Sem {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">Preferred Tutor Language</span>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value as TutorLanguage)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
                  >
                    <option value="bilingual">English + Telugu (తెలుగు)</option>
                    <option value="en">Simple English</option>
                    <option value="te">Telugu (తెలుగు)</option>
                  </select>
                </label>
              </>
            )}

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Student Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@nishi.edu"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-3.5 pr-11 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {error && (
              <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Sample Accounts */}
          <div className="pt-6 border-t border-slate-200 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">Sample Student Accounts</span>
              <span className="text-xs text-slate-500 font-mono">Click to sign in</span>
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoSignIn(acct.email, acct.password)}
                  className="flex items-center gap-3 w-full p-2.5 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition-colors text-left"
                >
                  <img
                    src={acct.avatar}
                    alt={acct.name}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">{acct.name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {acct.meta} · {acct.email} · {acct.password}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 pr-1">
                    Sign in
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSignIn('faculty@nishi.edu', 'Faculty@2026')}
              className="flex items-center justify-between gap-3 w-full p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-lg hover:border-emerald-400 transition-colors text-left"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-emerald-900">
                  Faculty Portal — Dr. Srinivas Rao
                </div>
                <div className="text-[11px] text-emerald-800/80 font-mono truncate">
                  faculty@nishi.edu · Faculty@2026 (Edit profiles, marks, attendance &amp; periods)
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-900 whitespace-nowrap shrink-0 pr-1">
                Sign in
              </span>
            </button>
          </div>

          {/* Direct Spring Boot ZIP Download */}
          <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Includes full Java Spring Boot + HTML/CSS/JS source</span>
            <a
              href="/api/export/spring-boot-zip"
              className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:text-violet-700 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download ZIP</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
