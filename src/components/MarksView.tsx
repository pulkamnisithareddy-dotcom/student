import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Mark } from '../types';

interface MarksViewProps {
  marks: Mark[];
  defaultSemester: number;
  canEdit: boolean;
  onAdd: (payload: {
    subject_code: string;
    subject_name: string;
    semester: number;
    internal_score: number;
    external_score: number;
    credits: number;
  }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

function letterGrade(percent: number): string {
  if (percent >= 90) return 'O';
  if (percent >= 80) return 'A+';
  if (percent >= 70) return 'A';
  if (percent >= 60) return 'B+';
  if (percent >= 50) return 'B';
  return 'C';
}

export default function MarksView({
  marks,
  defaultSemester,
  canEdit,
  onAdd,
  onDelete,
}: MarksViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [semester, setSemester] = useState(defaultSemester);
  const [internalScore, setInternalScore] = useState(32);
  const [externalScore, setExternalScore] = useState(48);
  const [credits, setCredits] = useState(3);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const avgPercent =
    marks.length > 0
      ? marks.reduce(
          (sum, m) =>
            sum + ((m.internal_score + m.external_score) / (m.internal_max + m.external_max)) * 100,
          0
        ) / marks.length
      : 0;
  const totalCredits = marks.reduce((s, m) => s + m.credits, 0);

  const chartData = marks.map((m) => ({
    code: m.subject_code,
    Internal: m.internal_score,
    External: m.external_score,
  }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onAdd({
        subject_code: subjectCode,
        subject_name: subjectName,
        semester,
        internal_score: internalScore,
        external_score: externalScore,
        credits,
      });
      setSubjectCode('');
      setSubjectName('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add mark.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2563eb]">Marks</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Subject Scores &amp; Grades</h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Average: {avgPercent.toFixed(1)}% · {marks.length} subjects · {totalCredits} total credits
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563eb] text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Close Form' : 'Add Subject Mark'}</span>
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-500">Managed by Faculty</span>
        )}
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#eff6ff] border border-blue-200 rounded-xl p-5 grid sm:grid-cols-6 gap-4 items-end"
        >
          <label className="block space-y-1 sm:col-span-1">
            <span className="text-xs font-medium text-slate-700">Code</span>
            <input
              type="text"
              required
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              placeholder="CS406"
              className="w-full px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm font-mono"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-700">Subject Name</span>
            <input
              type="text"
              required
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Software Engineering"
              className="w-full px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Internal (/40)</span>
            <input
              type="number"
              min={0}
              max={40}
              step={0.5}
              required
              value={internalScore}
              onChange={(e) => setInternalScore(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">External (/60)</span>
            <input
              type="number"
              min={0}
              max={60}
              step={0.5}
              required
              value={externalScore}
              onChange={(e) => setExternalScore(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-blue-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <div className="flex gap-2">
            <label className="block space-y-1 w-20">
              <span className="text-xs font-medium text-slate-700">Credits</span>
              <input
                type="number"
                min={1}
                max={6}
                value={credits}
                onChange={(e) => setCredits(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-white border border-blue-200 rounded-lg text-sm tabular-nums"
              />
            </label>
            <label className="block space-y-1 w-20">
              <span className="text-xs font-medium text-slate-700">Sem</span>
              <input
                type="number"
                min={1}
                max={8}
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-white border border-blue-200 rounded-lg text-sm tabular-nums"
              />
            </label>
          </div>
          {error && (
            <div className="sm:col-span-6 text-xs text-red-700">{error}</div>
          )}
          <div className="sm:col-span-6 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#2563eb] text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Mark'}
            </button>
          </div>
        </form>
      )}

      {/* Chart */}
      {chartData.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Internal vs External Breakdown</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="code" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Internal" stackId="a" fill="#93c5fd" radius={[0, 0, 0, 0]} maxBarSize={44} />
                <Bar dataKey="External" stackId="a" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Marks Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4 text-right">Internal</th>
                <th className="py-3 px-4 text-right">External</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Credits</th>
                <th className="py-3 px-4 text-right">Grade</th>
                <th className="py-3 px-4 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {marks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No subject marks recorded yet.
                  </td>
                </tr>
              ) : (
                marks.map((m) => {
                  const total = m.internal_score + m.external_score;
                  const max = m.internal_max + m.external_max;
                  const pct = (total / max) * 100;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-[#2563eb]">{m.subject_code}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{m.subject_name}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                        {m.internal_score}/{m.internal_max}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                        {m.external_score}/{m.external_max}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900">
                        {total}/{max}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-600">{m.credits}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#2563eb]">
                        {letterGrade(pct)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onDelete(m.id)}
                            aria-label={`Delete ${m.subject_name}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
