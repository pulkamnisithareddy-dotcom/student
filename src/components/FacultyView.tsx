import { useEffect, useState } from 'react';
import { Check, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest } from '../api';
import type { AttendanceRecord, Mark, ResultRecord, Student, TutorLanguage } from '../types';

interface SelectedBundle {
  student: Student;
  marks: Mark[];
  attendance: AttendanceRecord[];
  results: ResultRecord[];
}

export default function FacultyView() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [bundle, setBundle] = useState<SelectedBundle | null>(null);
  const [tab, setTab] = useState<'profile' | 'marks' | 'attendance' | 'results'>('profile');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Editable profile fields
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState(3);
  const [section, setSection] = useState('');
  const [phone, setPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [lang, setLang] = useState<TutorLanguage>('bilingual');
  const [bio, setBio] = useState('');

  // Mark form
  const [mCode, setMCode] = useState('');
  const [mName, setMName] = useState('');
  const [mInternal, setMInternal] = useState(34);
  const [mExternal, setMExternal] = useState(50);
  const [mCredits, setMCredits] = useState(3);

  // Result form
  const [rSem, setRSem] = useState(4);
  const [rSgpa, setRSgpa] = useState(8.8);
  const [rCredits, setRCredits] = useState(20);
  const [rBacklogs, setRBacklogs] = useState(0);
  const [rStatus, setRStatus] = useState<'Distinction' | 'First Class' | 'Pass' | 'Reappear'>('Distinction');
  const [rDate, setRDate] = useState(new Date().toISOString().slice(0, 10));
  const [rRemarks, setRRemarks] = useState('');

  useEffect(() => {
    apiRequest<{ students: Student[] }>('/faculty/students')
      .then((res) => {
        setStudents(res.students);
        const nishitha = res.students.find((s) => s.email === 'pulkamnisithareddy@gmail.com');
        const initial = nishitha || res.students[0];
        if (initial) setSelectedId(initial.id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load students.'));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    apiRequest<SelectedBundle>(`/faculty/students/${selectedId}`)
      .then((data) => {
        setBundle(data);
        setFullName(data.student.full_name);
        setRollNumber(data.student.roll_number);
        setDepartment(data.student.department);
        setSemester(data.student.semester);
        setSection(data.student.section || '');
        setPhone(data.student.phone || '');
        setGuardianName(data.student.guardian_name || '');
        setGuardianPhone(data.student.guardian_phone || '');
        setLang(data.student.preferred_language);
        setBio(data.student.bio || '');
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load student record.'));
  }, [selectedId]);

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2500);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setError('');
    try {
      const res = await apiRequest<{ student: Student }>(`/faculty/students/${selectedId}/profile`, {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName,
          roll_number: rollNumber,
          department,
          semester,
          section,
          phone,
          guardian_name: guardianName,
          guardian_phone: guardianPhone,
          preferred_language: lang,
          bio,
        }),
      });
      setBundle((prev) => (prev ? { ...prev, student: res.student } : prev));
      setStudents((prev) => prev.map((s) => (s.id === res.student.id ? res.student : s)));
      flash('Student profile updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function addMark(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !bundle) return;
    const created = await apiRequest<Mark>('/marks', {
      method: 'POST',
      body: JSON.stringify({
        student_id: selectedId,
        subject_code: mCode,
        subject_name: mName,
        semester: bundle.student.semester,
        internal_score: mInternal,
        external_score: mExternal,
        credits: mCredits,
      }),
    });
    setBundle((prev) => (prev ? { ...prev, marks: [created, ...prev.marks] } : prev));
    setMCode('');
    setMName('');
    flash('Mark recorded');
  }

  async function deleteMark(id: number) {
    await apiRequest(`/marks/${id}`, { method: 'DELETE' });
    setBundle((prev) => (prev ? { ...prev, marks: prev.marks.filter((m) => m.id !== id) } : prev));
    flash('Mark removed');
  }

  async function markAttendance(id: number, present: boolean) {
    const updated = await apiRequest<AttendanceRecord>(`/attendance/${id}/mark`, {
      method: 'PATCH',
      body: JSON.stringify({ present }),
    });
    setBundle((prev) =>
      prev
        ? { ...prev, attendance: prev.attendance.map((a) => (a.id === id ? updated : a)) }
        : prev
    );
    flash(present ? 'Marked present' : 'Marked absent');
  }

  async function addResult(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    const created = await apiRequest<ResultRecord>('/results', {
      method: 'POST',
      body: JSON.stringify({
        student_id: selectedId,
        semester: rSem,
        sgpa: rSgpa,
        credits_earned: rCredits,
        backlogs: rBacklogs,
        status: rStatus,
        published_date: rDate,
        remarks: rRemarks,
      }),
    });
    setBundle((prev) =>
      prev
        ? { ...prev, results: [...prev.results, created].sort((a, b) => a.semester - b.semester) }
        : prev
    );
    setRRemarks('');
    flash('Result published');
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Faculty Administration</span>
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Student Records Console</h1>
          <p className="text-sm text-slate-600 mt-1">
            Only faculty accounts can modify student profiles, marks, attendance, and semester results.
          </p>
        </div>

        {notice && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Student Picker */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-700">
            Select Student ({students.length})
          </div>
          <div className="divide-y divide-slate-100">
            {students.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full p-3.5 text-left transition-colors ${
                  selectedId === s.id ? 'bg-emerald-50/80' : 'hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900">{s.full_name}</div>
                <div className="text-xs text-slate-500 mt-0.5 font-mono">
                  {s.roll_number} · {s.department} · Sem {s.semester}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Active Student Editor */}
        {bundle && (
          <section className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
              {(['profile', 'marks', 'attendance', 'results'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                    tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {tab === 'profile' && (
              <form onSubmit={saveProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Full Name</span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Roll Number</span>
                    <input
                      type="text"
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </label>
                </div>
                <div className="grid sm:grid-cols-4 gap-4">
                  <label className="block sm:col-span-2 space-y-1">
                    <span className="text-xs font-medium text-slate-700">Department / Branch</span>
                    <input
                      type="text"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Semester</span>
                    <select
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>Sem {s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Section</span>
                    <input
                      type="text"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      placeholder="B"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Student Phone</span>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Father's / Guardian Name</span>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Father's / Guardian Number</span>
                    <input
                      type="text"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Bio</span>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Student Profile</span>
                  </button>
                </div>
              </form>
            )}

            {tab === 'marks' && (
              <div className="space-y-4">
                <form onSubmit={addMark} className="bg-white border border-slate-200 rounded-xl p-4 grid sm:grid-cols-6 gap-2.5 items-end">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Code</span>
                    <input required value={mCode} onChange={(e) => setMCode(e.target.value)} placeholder="AI301" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-mono" />
                  </label>
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="text-xs text-slate-600">Subject</span>
                    <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="Machine Learning" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Int /40</span>
                    <input type="number" min={0} max={40} value={mInternal} onChange={(e) => setMInternal(Number(e.target.value))} className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs tabular-nums" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Ext /60</span>
                    <input type="number" min={0} max={60} value={mExternal} onChange={(e) => setMExternal(Number(e.target.value))} className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs tabular-nums" />
                  </label>
                  <button type="submit" className="px-3 py-2 bg-[#2563eb] text-white text-xs font-semibold rounded-lg hover:bg-blue-700">
                    Add Mark
                  </button>
                </form>

                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {bundle.marks.map((m) => (
                    <div key={m.id} className="px-4 py-3 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-mono text-xs text-[#2563eb] mr-2">{m.subject_code}</span>
                        <span className="font-medium text-slate-900">{m.subject_name}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono text-xs tabular-nums text-slate-700">
                          {m.internal_score} + {m.external_score} = {m.internal_score + m.external_score}
                        </span>
                        <button type="button" onClick={() => deleteMark(m.id)} className="text-slate-400 hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'attendance' && (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {bundle.attendance.map((a) => {
                  const pct = a.classes_held > 0 ? (a.classes_attended / a.classes_held) * 100 : 100;
                  return (
                    <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-slate-900">{a.subject_name}</div>
                        <div className="text-xs font-mono text-slate-500 tabular-nums">
                          {a.subject_code} · {a.classes_attended}/{a.classes_held} ({pct.toFixed(1)}%)
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => markAttendance(a.id, true)}
                          className="px-3 py-1.5 text-xs font-medium bg-amber-100 text-amber-900 hover:bg-amber-200 rounded-md"
                        >
                          + Present
                        </button>
                        <button
                          type="button"
                          onClick={() => markAttendance(a.id, false)}
                          className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md"
                        >
                          + Absent
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'results' && (
              <div className="space-y-4">
                <form onSubmit={addResult} className="bg-white border border-slate-200 rounded-xl p-4 grid sm:grid-cols-6 gap-2.5 items-end">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Sem</span>
                    <input type="number" min={1} max={8} value={rSem} onChange={(e) => setRSem(Number(e.target.value))} className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">SGPA</span>
                    <input type="number" step={0.01} min={0} max={10} value={rSgpa} onChange={(e) => setRSgpa(Number(e.target.value))} className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Credits</span>
                    <input type="number" value={rCredits} onChange={(e) => setRCredits(Number(e.target.value))} className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Status</span>
                    <select value={rStatus} onChange={(e) => setRStatus(e.target.value as 'Distinction' | 'First Class' | 'Pass' | 'Reappear')} className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs">
                      <option value="Distinction">Distinction</option>
                      <option value="First Class">First Class</option>
                      <option value="Pass">Pass</option>
                      <option value="Reappear">Reappear</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">Date</span>
                    <input type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs" />
                  </label>
                  <button type="submit" className="px-3 py-2 bg-[#dc2626] text-white text-xs font-semibold rounded-lg hover:bg-red-700">
                    Publish
                  </button>
                </form>

                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {bundle.results.map((r) => (
                    <div key={r.id} className="px-4 py-3 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-900">Semester {r.semester}</span>
                      <span className="font-mono text-[#dc2626] font-semibold tabular-nums">
                        SGPA {r.sgpa.toFixed(2)} · {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
