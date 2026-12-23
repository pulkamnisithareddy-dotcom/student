import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ResultRecord } from '../types';

interface ResultsViewProps {
  results: ResultRecord[];
  canEdit: boolean;
  onAdd: (payload: {
    semester: number;
    sgpa: number;
    credits_earned: number;
    backlogs: number;
    status: 'Distinction' | 'First Class' | 'Pass' | 'Reappear';
    published_date: string;
    remarks: string;
  }) => Promise<void>;
}

export default function ResultsView({ results, canEdit, onAdd }: ResultsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [semester, setSemester] = useState(Math.min(8, (results[results.length - 1]?.semester || 0) + 1));
  const [sgpa, setSgpa] = useState(8.5);
  const [creditsEarned, setCreditsEarned] = useState(20);
  const [backlogs, setBacklogs] = useState(0);
  const [status, setStatus] = useState<'Distinction' | 'First Class' | 'Pass' | 'Reappear'>('Distinction');
  const [publishedDate, setPublishedDate] = useState(new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');

  const totalCredits = results.reduce((s, r) => s + r.credits_earned, 0);
  const totalBacklogs = results.reduce((s, r) => s + r.backlogs, 0);
  const weightedCgpa =
    totalCredits > 0
      ? results.reduce((s, r) => s + r.sgpa * r.credits_earned, 0) / totalCredits
      : 0;

  const chartData = results.map((r) => ({
    name: `Sem ${r.semester}`,
    SGPA: r.sgpa,
  }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onAdd({
      semester,
      sgpa,
      credits_earned: creditsEarned,
      backlogs,
      status,
      published_date: publishedDate,
      remarks,
    });
    setRemarks('');
    setShowForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#dc2626]">Results</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Semester Transcript &amp; CGPA</h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Weighted CGPA: {weightedCgpa.toFixed(2)} · {totalCredits} credits earned · {totalBacklogs} backlogs
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#dc2626] text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Close Form' : 'Record Result'}</span>
          </button>
        ) : (
          <span className="text-xs font-medium text-slate-500">Published by Faculty</span>
        )}
      </div>

      {/* Key Totals */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-[#fef2f2] border border-red-200 rounded-xl p-5">
          <div className="text-xs font-semibold text-[#dc2626]">Cumulative GPA</div>
          <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {results.length > 0 ? weightedCgpa.toFixed(2) : '—'}
          </div>
          <div className="text-xs text-slate-600 mt-1">Credit-weighted across {results.length} semesters</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-600">Credits Earned</div>
          <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{totalCredits}</div>
          <div className="text-xs text-slate-500 mt-1">Completed toward graduation</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-600">Active Backlogs</div>
          <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{totalBacklogs}</div>
          <div className="text-xs text-slate-500 mt-1">
            {totalBacklogs === 0 ? 'All cleared' : 'Action needed on reappear exams'}
          </div>
        </div>
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#fef2f2]/60 border border-red-200 rounded-xl p-5 grid sm:grid-cols-6 gap-4 items-end"
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Semester</span>
            <input
              type="number"
              min={1}
              max={8}
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-red-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">SGPA (0–10)</span>
            <input
              type="number"
              min={0}
              max={10}
              step={0.01}
              value={sgpa}
              onChange={(e) => setSgpa(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-red-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Credits</span>
            <input
              type="number"
              min={1}
              max={36}
              value={creditsEarned}
              onChange={(e) => setCreditsEarned(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-red-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Backlogs</span>
            <input
              type="number"
              min={0}
              max={10}
              value={backlogs}
              onChange={(e) => setBacklogs(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-red-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Standing</span>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'Distinction' | 'First Class' | 'Pass' | 'Reappear')
              }
              className="w-full px-2.5 py-2 bg-white border border-red-200 rounded-lg text-sm"
            >
              <option value="Distinction">Distinction</option>
              <option value="First Class">First Class</option>
              <option value="Pass">Pass</option>
              <option value="Reappear">Reappear</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Date</span>
            <input
              type="date"
              value={publishedDate}
              onChange={(e) => setPublishedDate(e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-red-200 rounded-lg text-sm"
            />
          </label>
          <label className="block space-y-1 sm:col-span-5">
            <span className="text-xs font-medium text-slate-700">Remarks</span>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional note on semester performance"
              className="w-full px-3 py-2 bg-white border border-red-200 rounded-lg text-sm"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 bg-[#dc2626] text-white text-sm font-semibold rounded-lg hover:bg-red-700"
          >
            Save
          </button>
        </form>
      )}

      {chartData.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">SGPA Progression</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="sgpaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[5, 10]} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="SGPA"
                  stroke="#dc2626"
                  strokeWidth={2.5}
                  fill="url(#sgpaFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Semester</th>
                <th className="py-3 px-4 text-right">SGPA</th>
                <th className="py-3 px-4 text-right">Credits</th>
                <th className="py-3 px-4 text-right">Backlogs</th>
                <th className="py-3 px-4">Standing</th>
                <th className="py-3 px-4">Published</th>
                <th className="py-3 px-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-4 font-semibold text-slate-900">Semester {r.semester}</td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#dc2626] tabular-nums">
                    {r.sgpa.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">{r.credits_earned}</td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">{r.backlogs}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">{r.status}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums">{r.published_date}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{r.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
