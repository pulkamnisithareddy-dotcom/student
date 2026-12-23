import { useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import type { StudyTask } from '../types';

interface PlannerViewProps {
  tasks: StudyTask[];
  onAdd: (payload: {
    title: string;
    subject: string;
    due_date: string;
    duration_mins: number;
    priority: 'high' | 'medium' | 'low';
  }) => Promise<void>;
  onToggle: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function PlannerView({
  tasks,
  onAdd,
  onToggle,
  onDelete,
}: PlannerViewProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [durationMins, setDurationMins] = useState(45);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');

  const visible = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return Boolean(t.completed);
    return true;
  });

  const pendingMinutes = tasks
    .filter((t) => !t.completed)
    .reduce((sum, t) => sum + t.duration_mins, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;
    await onAdd({
      title: title.trim(),
      subject: subject.trim(),
      due_date: dueDate,
      duration_mins: durationMins,
      priority,
    });
    setTitle('');
    setSubject('');
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-600">Study Planner</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Daily Revision Schedule</h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {tasks.filter((t) => !t.completed).length} remaining tasks · {(pendingMinutes / 60).toFixed(1)} hours planned
          </p>
        </div>

        <div role="tablist" className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['all', 'pending', 'completed'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 grid sm:grid-cols-6 gap-3 items-end"
      >
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-xs font-medium text-slate-700">Task</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Revise Dynamic Programming problems"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Subject</span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Algorithms"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Due Date</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Mins</span>
            <input
              type="number"
              min={10}
              max={360}
              value={durationMins}
              onChange={(e) => setDurationMins(Number(e.target.value))}
              className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Priority</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'high' | 'medium' | 'low')}
              className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {visible.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No study tasks in this view.
          </div>
        ) : (
          visible.map((task) => (
            <div key={task.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/60">
              <button
                type="button"
                onClick={() => onToggle(task.id)}
                className="flex items-start gap-3 text-left min-w-0 flex-1"
              >
                {task.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400 hover:text-slate-700 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <div
                    className={`text-sm font-semibold ${
                      task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {task.subject} · {task.duration_mins} mins · Due {task.due_date}
                  </div>
                </div>
              </button>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-xs font-medium capitalize ${
                    task.priority === 'high'
                      ? 'text-red-700'
                      : task.priority === 'medium'
                        ? 'text-amber-700'
                        : 'text-slate-500'
                  }`}
                >
                  {task.priority}
                </span>
                <button
                  type="button"
                  onClick={() => onDelete(task.id)}
                  aria-label={`Delete task ${task.title}`}
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
