import { useState } from 'react';
import { CalendarClock, MapPin, Plus, Trash2 } from 'lucide-react';
import type { ExamReminder } from '../types';

interface RemindersViewProps {
  reminders: ExamReminder[];
  onAdd: (payload: {
    subject: string;
    exam_type: string;
    exam_date: string;
    exam_time: string;
    room: string;
    syllabus_focus: string;
  }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

function getDaysLeft(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00`).getTime();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function RemindersView({
  reminders,
  onAdd,
  onDelete,
}: RemindersViewProps) {
  const [subject, setSubject] = useState('');
  const [examType, setExamType] = useState('End Semester');
  const [examDate, setExamDate] = useState('2027-01-12');
  const [examTime, setExamTime] = useState('09:30 AM');
  const [room, setRoom] = useState('Block B — Hall 204');
  const [syllabusFocus, setSyllabusFocus] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim()) return;
    await onAdd({
      subject: subject.trim(),
      exam_type: examType,
      exam_date: examDate,
      exam_time: examTime,
      room: room.trim(),
      syllabus_focus: syllabusFocus.trim(),
    });
    setSubject('');
    setSyllabusFocus('');
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <p className="text-xs font-semibold text-slate-600">Exam Reminders</p>
        <h1 className="text-3xl font-bold text-slate-900 mt-1">Assessment Calendar</h1>
        <p className="text-sm text-slate-600 mt-1">
          Track exam dates, halls, and syllabus focus topics in one schedule.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 grid sm:grid-cols-6 gap-3 items-end"
      >
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-xs font-medium text-slate-700">Subject</span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Operating Systems"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Type</span>
          <select
            value={examType}
            onChange={(e) => setExamType(e.target.value)}
            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option>End Semester</option>
            <option>Midterm</option>
            <option>Internal Assessment</option>
            <option>Practical Viva</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Date</span>
          <input
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Time</span>
          <input
            type="text"
            value={examTime}
            onChange={(e) => setExamTime(e.target.value)}
            placeholder="09:30 AM"
            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Room / Hall</span>
          <input
            type="text"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <label className="block space-y-1 sm:col-span-5">
          <span className="text-xs font-medium text-slate-700">Syllabus Focus</span>
          <input
            type="text"
            value={syllabusFocus}
            onChange={(e) => setSyllabusFocus(e.target.value)}
            placeholder="e.g. Deadlocks, CPU Scheduling, Memory Management"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule</span>
        </button>
      </form>

      <div className="grid md:grid-cols-2 gap-4">
        {reminders.length === 0 ? (
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            No exam reminders added yet.
          </div>
        ) : (
          reminders.map((r) => {
            const days = getDaysLeft(r.exam_date);
            return (
              <div
                key={r.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">{r.exam_type}</div>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">{r.subject}</h2>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-sm font-mono font-bold tabular-nums ${
                        days <= 7 && days >= 0 ? 'text-red-700' : 'text-slate-900'
                      }`}
                    >
                      {days < 0 ? 'Past' : days === 0 ? 'Today' : `${days}d left`}
                    </div>
                  </div>
                </div>

                {r.syllabus_focus && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Focus: {r.syllabus_focus}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {r.exam_date} · {r.exam_time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {r.room}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(r.id)}
                    aria-label={`Delete reminder ${r.subject}`}
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
