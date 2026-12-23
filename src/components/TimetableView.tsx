import { useState } from 'react';
import { Clock, MapPin, Plus, Trash2, User } from 'lucide-react';
import type { TimetablePeriod } from '../types';

interface TimetableViewProps {
  periods: TimetablePeriod[];
  department: string;
  semester: number;
  canEdit: boolean;
  onAddPeriod: (payload: {
    department: string;
    semester: number;
    day_of_week: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
    period_number: number;
    start_time: string;
    end_time: string;
    subject_code: string;
    subject_name: string;
    faculty_name: string;
    room: string;
  }) => Promise<void>;
  onDeletePeriod: (id: number) => Promise<void>;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

function getDefaultDay(): (typeof DAYS)[number] {
  const dayIndex = new Date().getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  if (dayIndex >= 1 && dayIndex <= 6) return DAYS[dayIndex - 1];
  return 'Monday';
}

export default function TimetableView({
  periods,
  department,
  semester,
  canEdit,
  onAddPeriod,
  onDeletePeriod,
}: TimetableViewProps) {
  const [selectedDay, setSelectedDay] = useState<(typeof DAYS)[number]>(getDefaultDay());
  const [showForm, setShowForm] = useState(false);
  const [periodNumber, setPeriodNumber] = useState(1);
  const [startTime, setStartTime] = useState('09:15 AM');
  const [endTime, setEndTime] = useState('10:05 AM');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [facultyName, setFacultyName] = useState('Dr. Srinivas Rao');
  const [room, setRoom] = useState('AI-201');
  const [saving, setSaving] = useState(false);

  const dayPeriods = periods
    .filter((p) => p.day_of_week === selectedDay)
    .sort((a, b) => a.period_number - b.period_number);

  const todayName = getDefaultDay();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddPeriod({
        department,
        semester,
        day_of_week: selectedDay,
        period_number: periodNumber,
        start_time: startTime,
        end_time: endTime,
        subject_code: subjectCode,
        subject_name: subjectName,
        faculty_name: facultyName,
        room,
      });
      setSubjectCode('');
      setSubjectName('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-teal-700">Class Periods</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Weekly Timetable</h1>
          <p className="text-sm text-slate-600 mt-1">
            {department} · Semester {semester} · Daily periods, timings, faculty, and classrooms
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-700 text-white text-sm font-semibold rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Close Form' : 'Add Period'}</span>
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="text-xs text-slate-600 bg-slate-100/80 border border-slate-200 rounded-lg px-4 py-2.5">
          View-only timetable. Period timings and faculty assignments are managed by Faculty.
        </div>
      )}

      {/* Day Switcher */}
      <div role="tablist" aria-label="Day of week" className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg w-fit">
        {DAYS.map((day) => {
          const isToday = day === todayName;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={selectedDay === day}
              onClick={() => setSelectedDay(day)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedDay === day
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {day.slice(0, 3)}
              {isToday ? ' · Today' : ''}
            </button>
          );
        })}
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-teal-50/60 border border-teal-200 rounded-xl p-5 grid sm:grid-cols-6 gap-3 items-end"
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Period #</span>
            <input
              type="number"
              min={1}
              max={8}
              value={periodNumber}
              onChange={(e) => setPeriodNumber(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Start</span>
            <input
              type="text"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">End</span>
            <input
              type="text"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Code</span>
            <input
              type="text"
              required
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              placeholder="AI201"
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm font-mono"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-700">Subject Name</span>
            <input
              type="text"
              required
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Machine Learning Foundations"
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm"
            />
          </label>
          <label className="block space-y-1 sm:col-span-3">
            <span className="text-xs font-medium text-slate-700">Faculty Name</span>
            <input
              type="text"
              required
              value={facultyName}
              onChange={(e) => setFacultyName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm"
            />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-700">Room / Lab</span>
            <input
              type="text"
              required
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-teal-200 rounded-lg text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-teal-700 text-white text-sm font-semibold rounded-lg hover:bg-teal-800"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </form>
      )}

      {/* Selected Day Periods List */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">{selectedDay} Schedule</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {dayPeriods.length} period{dayPeriods.length === 1 ? '' : 's'}
          </span>
        </div>
        {dayPeriods.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No periods scheduled for {selectedDay}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dayPeriods.map((period) => (
              <div
                key={period.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-20 shrink-0">
                    <div className="text-xs font-semibold text-teal-700 tabular-nums">
                      Period {period.period_number}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{period.start_time}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 pl-4 tabular-nums">
                      to {period.end_time}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {period.subject_name}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-mono text-teal-800">{period.subject_code}</span>
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {period.faculty_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {period.room}
                      </span>
                    </div>
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeletePeriod(period.id)}
                    aria-label={`Delete period ${period.subject_name}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 self-end sm:self-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
