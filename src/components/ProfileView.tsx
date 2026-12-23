import { useState, useEffect } from 'react';
import { Save, Check } from 'lucide-react';
import type { Student, TutorLanguage } from '../types';

interface ProfileViewProps {
  student: Student;
  canEdit: boolean;
  onSave: (updates: {
    full_name: string;
    department: string;
    semester: number;
    section: string;
    phone: string;
    preferred_language: TutorLanguage;
    guardian_name: string;
    guardian_phone: string;
    bio: string;
  }) => Promise<void>;
}

export default function ProfileView({ student, canEdit, onSave }: ProfileViewProps) {
  const [fullName, setFullName] = useState(student.full_name);
  const [department, setDepartment] = useState(student.department);
  const [semester, setSemester] = useState(student.semester);
  const [section, setSection] = useState(student.section || '');
  const [phone, setPhone] = useState(student.phone || '');
  const [guardianName, setGuardianName] = useState(student.guardian_name || '');
  const [guardianPhone, setGuardianPhone] = useState(student.guardian_phone || '');
  const [preferredLanguage, setPreferredLanguage] = useState<TutorLanguage>(
    student.preferred_language || 'bilingual'
  );
  const [bio, setBio] = useState(student.bio || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFullName(student.full_name);
    setDepartment(student.department);
    setSemester(student.semester);
    setSection(student.section || '');
    setPhone(student.phone || '');
    setGuardianName(student.guardian_name || '');
    setGuardianPhone(student.guardian_phone || '');
    setPreferredLanguage(student.preferred_language || 'bilingual');
    setBio(student.bio || '');
  }, [student]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice(false);
    try {
      await onSave({
        full_name: fullName,
        department,
        semester,
        section,
        phone,
        preferred_language: preferredLanguage,
        guardian_name: guardianName,
        guardian_phone: guardianPhone,
        bio,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  const initials = student.full_name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#db2777]">Student Profile</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Academic Identity</h1>
        </div>
        <span className="text-xs font-mono text-slate-600 tabular-nums">{student.roll_number}</span>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Identity Summary */}
        <section className="lg:col-span-4 bg-[#fdf2f8] border border-pink-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            {student.avatar_url ? (
              <img
                src={student.avatar_url}
                alt={student.full_name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#db2777] text-white grid place-items-center text-xl font-bold shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">{student.full_name}</h2>
              <p className="text-xs text-slate-600 truncate">{student.email}</p>
              <p className="text-xs font-medium text-[#db2777] mt-1">
                {(() => {
                  const yr = Math.ceil(student.semester / 2);
                  const suffix = yr === 1 ? 'st' : yr === 2 ? 'nd' : yr === 3 ? 'rd' : 'th';
                  return `${yr}${suffix} Year · Semester ${student.semester}`;
                })()}
              </p>
            </div>
          </div>

          <dl className="space-y-3 pt-4 border-t border-pink-200/80 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">Roll Number</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">{student.roll_number}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">Department</dt>
              <dd className="font-medium text-slate-900 text-right">{student.department}</dd>
            </div>
            {student.section && (
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Section</dt>
                <dd className="font-medium text-slate-900">Section {student.section}</dd>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">Tutor Language</dt>
              <dd className="font-medium text-slate-900">
                {student.preferred_language === 'te'
                  ? 'Telugu (తెలుగు)'
                  : student.preferred_language === 'en'
                    ? 'Simple English'
                    : 'English + Telugu'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Details Panel (Read-only for Students, Editable for Faculty) */}
        {!canEdit ? (
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="text-xs text-slate-700 bg-pink-50/70 border border-pink-200 rounded-lg px-4 py-2.5">
              Student profile details are locked and managed by Faculty. Contact your class coordinator for any corrections.
            </div>

            <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Full Name</dt>
                <dd className="mt-1 font-semibold text-slate-900">{student.full_name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Roll Number</dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900">{student.roll_number}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Department / Branch</dt>
                <dd className="mt-1 font-medium text-slate-900">{student.department}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Year &amp; Semester</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {(() => {
                    const yr = Math.ceil(student.semester / 2);
                    const suffix = yr === 1 ? 'st' : yr === 2 ? 'nd' : yr === 3 ? 'rd' : 'th';
                    return `${yr}${suffix} Year · Semester ${student.semester}`;
                  })()}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Section</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {student.section ? `Section ${student.section}` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Student Email</dt>
                <dd className="mt-1 font-medium text-slate-900">{student.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Phone Number</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">{student.phone || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Father's / Guardian Name</dt>
                <dd className="mt-1 font-medium text-slate-900">{student.guardian_name || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Father's / Guardian Number</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">{student.guardian_phone || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">AI Tutor Language</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {student.preferred_language === 'te'
                    ? 'Telugu (తెలుగు)'
                    : student.preferred_language === 'en'
                      ? 'Simple English'
                      : 'English + Telugu'}
                </dd>
              </div>
              <div className="sm:col-span-2 pt-3 border-t border-slate-100">
                <dt className="text-xs font-medium text-slate-500">Bio &amp; Focus</dt>
                <dd className="mt-1 text-slate-700 leading-relaxed">{student.bio || '—'}</dd>
              </div>
            </dl>
          </section>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Full Name</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Phone Number</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98480 00000"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <label className="block sm:col-span-2 space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Department</span>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Semester</span>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Section</span>
              <input
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="B"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Father's / Guardian Name</span>
              <input
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Father's / Guardian Number</span>
              <input
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="9542530724"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">AI Tutor Language Preference</span>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as TutorLanguage)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
            >
              <option value="bilingual">English + Telugu (తెలుగు)</option>
              <option value="en">Simple English</option>
              <option value="te">Telugu (తెలుగు)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Learning Bio &amp; Goals</span>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-600/25 focus:border-[#db2777]"
            />
          </label>

          {error && (
            <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <span className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1.5">
              {savedNotice && (
                <>
                  <Check className="w-4 h-4" />
                  <span>Profile saved</span>
                </>
              )}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#db2777] text-white text-sm font-semibold rounded-lg hover:bg-pink-700 disabled:opacity-60 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
