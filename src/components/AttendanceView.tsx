import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AttendanceRecord } from '../types';

interface AttendanceViewProps {
  records: AttendanceRecord[];
  canEdit: boolean;
  onMark: (id: number, present: boolean) => Promise<void>;
  onAdd: (payload: {
    subject_code: string;
    subject_name: string;
    classes_held: number;
    classes_attended: number;
  }) => Promise<void>;
}

function classesNeededFor75(attended: number, held: number): number {
  if (held === 0 || attended / held >= 0.75) return 0;
  // Solve (attended + x) / (held + x) >= 0.75 -> x >= 3*held - 4*attended
  return Math.max(0, Math.ceil(3 * held - 4 * attended));
}

export default function AttendanceView({ records, canEdit, onMark, onAdd }: AttendanceViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [held, setHeld] = useState(10);
  const [attended, setAttended] = useState(8);
  const [busyId, setBusyId] = useState<number | null>(null);

  const totalHeld = records.reduce((s, r) => s + r.classes_held, 0);
  const totalAttended = records.reduce((s, r) => s + r.classes_attended, 0);
  const overall = totalHeld > 0 ? (totalAttended / totalHeld) * 100 : 0;

  const chartData = records.map((r) => ({
    code: r.subject_code,
    pct: r.classes_held > 0 ? Number(((r.classes_attended / r.classes_held) * 100).toFixed(1)) : 0,
  }));

  async function handleQuickMark(id: number, present: boolean) {
    setBusyId(id);
    try {
      await onMark(id, present);
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await onAdd({
      subject_code: code,
      subject_name: name,
      classes_held: held,
      classes_attended: attended,
    });
    setCode('');
    setName('');
    setShowForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#b45309]">Attendance</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Class Presence Tracker</h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Overall: {overall.toFixed(1)}% ({totalAttended} of {totalHeld} classes attended) · Minimum target 75%
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#eab308] text-slate-950 text-sm font-semibold rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Close Form' : 'Add Subject'}</span>
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-500">Updated by Faculty</span>
        )}
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-[#fef9c3]/50 border border-amber-300 rounded-xl p-5 grid sm:grid-cols-5 gap-4 items-end"
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-800">Code</span>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CS406"
              className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-sm font-mono"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-800">Subject Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Computer Graphics"
              className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-800">Held</span>
              <input
                type="number"
                min={0}
                value={held}
                onChange={(e) => setHeld(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-white border border-amber-300 rounded-lg text-sm tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-800">Attended</span>
              <input
                type="number"
                min={0}
                value={attended}
                onChange={(e) => setAttended(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-white border border-amber-300 rounded-lg text-sm tabular-nums"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800"
          >
            Save
          </button>
        </form>
      )}

      {chartData.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-base font-semibold text-slate-900">Attendance Percentage by Subject</h2>
            <span className="text-xs text-slate-500">Dashed line shows 75% exam eligibility requirement</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="code" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Attendance']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine y={75} stroke="#b45309" strokeDasharray="5 4" />
                <Bar dataKey="pct" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.code}
                      fill={entry.pct < 75 ? '#dc2626' : '#eab308'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4 text-right">Attended</th>
                <th className="py-3 px-4 text-right">Percent</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Log Today&apos;s Class</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {records.map((r) => {
                const pct = r.classes_held > 0 ? (r.classes_attended / r.classes_held) * 100 : 100;
                const below = pct < 75;
                const needed = classesNeededFor75(r.classes_attended, r.classes_held);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{r.subject_name}</div>
                      <div className="text-xs font-mono text-slate-500">{r.subject_code}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">
                      {r.classes_attended}/{r.classes_held}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-slate-900">
                      {pct.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4">
                      {below ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>At Risk · Attend next {needed}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>On Track</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {canEdit ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleQuickMark(r.id, true)}
                            className="px-2.5 py-1 text-xs font-medium rounded-md bg-amber-100 text-amber-900 hover:bg-amber-200 disabled:opacity-50 whitespace-nowrap"
                          >
                            + Present
                          </button>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleQuickMark(r.id, false)}
                            className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 whitespace-nowrap"
                          >
                            + Absent
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Read-only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
