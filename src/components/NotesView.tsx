import { useState } from 'react';
import { Plus, Save, Search, Trash2 } from 'lucide-react';
import type { Note, TutorLanguage } from '../types';

interface NotesViewProps {
  notes: Note[];
  onCreate: (payload: {
    title: string;
    subject: string;
    language: TutorLanguage;
    content: string;
  }) => Promise<Note>;
  onUpdate: (
    id: number,
    payload: {
      title: string;
      subject: string;
      language: TutorLanguage;
      content: string;
    }
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function NotesView({
  notes,
  onCreate,
  onUpdate,
  onDelete,
}: NotesViewProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | 'new'>(notes[0]?.id ?? 'new');
  const [title, setTitle] = useState(notes[0]?.title ?? '');
  const [subject, setSubject] = useState(notes[0]?.subject ?? '');
  const [language, setLanguage] = useState<TutorLanguage>(notes[0]?.language ?? 'bilingual');
  const [content, setContent] = useState(notes[0]?.content ?? '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(query.toLowerCase()) ||
      n.subject.toLowerCase().includes(query.toLowerCase()) ||
      n.content.toLowerCase().includes(query.toLowerCase())
  );

  function selectNote(note: Note) {
    setSelectedId(note.id);
    setTitle(note.title);
    setSubject(note.subject);
    setLanguage(note.language);
    setContent(note.content);
    setStatusMsg('');
  }

  function startNewNote() {
    setSelectedId('new');
    setTitle('');
    setSubject('');
    setLanguage('bilingual');
    setContent('');
    setStatusMsg('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subject: subject.trim() || 'General',
        language,
        content: content.trim(),
      };
      if (selectedId === 'new') {
        const created = await onCreate(payload);
        setSelectedId(created.id);
      } else {
        await onUpdate(selectedId, payload);
      }
      setStatusMsg('Saved');
      setTimeout(() => setStatusMsg(''), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    await onDelete(id);
    if (selectedId === id) {
      startNewNote();
    }
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-600">Notes</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Study Notebook</h1>
          <p className="text-sm text-slate-600 mt-1">
            Keep concise English and Telugu revision sheets synced to your account.
          </p>
        </div>
        <button
          type="button"
          onClick={startNewNote}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar list */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>
          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No matching notes found.</div>
            ) : (
              filtered.map((note) => (
                <div
                  key={note.id}
                  className={`p-3.5 flex items-start justify-between gap-2 transition-colors ${
                    selectedId === note.id ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectNote(note)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="text-sm font-semibold text-slate-900 truncate">{note.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {note.subject} · {note.language === 'te' ? 'Telugu' : note.language === 'en' ? 'English' : 'Bilingual'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(note.id)}
                    aria-label={`Delete note ${note.title}`}
                    className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Note Editor */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. ACID Properties Quick Sheet"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as TutorLanguage)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="bilingual">English + Telugu</option>
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. DBMS, Algorithms, Java"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Content</span>
            <textarea
              rows={11}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your revision notes in English, Telugu, or both..."
              className="w-full px-3.5 py-3 border border-slate-300 rounded-lg text-sm leading-relaxed telugu-text focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium text-emerald-700">{statusMsg}</span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : selectedId === 'new' ? 'Create Note' : 'Update Note'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
