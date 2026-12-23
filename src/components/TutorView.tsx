import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Check, Send, Trash2 } from 'lucide-react';
import type { ChatMessage, TutorLanguage } from '../types';

interface TutorViewProps {
  messages: ChatMessage[];
  defaultLanguage: TutorLanguage;
  onSend: (message: string, language: TutorLanguage) => Promise<void>;
  onClear: () => Promise<void>;
  onSaveToNotes: (title: string, subject: string, language: TutorLanguage, content: string) => Promise<void>;
}

const STARTER_PROMPTS = [
  'Explain Binary Search with a step-by-step example.',
  'What is Database Normalization (1NF, 2NF, 3NF)?',
  'How does Spring Boot handle REST API requests?',
  'Explain Big-O time complexity in simple words.',
];

export default function TutorView({
  messages,
  defaultLanguage,
  onSend,
  onClear,
  onSaveToNotes,
}: TutorViewProps) {
  const [language, setLanguage] = useState<TutorLanguage>(defaultLanguage || 'bilingual');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [savedMsgId, setSavedMsgId] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    setInput('');
    try {
      await onSend(trimmed, language);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Gemini AI Tutor right now.');
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  }

  async function handleSaveNote(msg: ChatMessage) {
    const firstLine = msg.content.split('\n').find((line) => line.trim().length > 0) || 'Tutor Explanation';
    const title = firstLine.replace(/^(English:|తెలుగు.*?:)/i, '').trim().slice(0, 80) || 'AI Tutor Note';
    await onSaveToNotes(title, 'AI Tutor', msg.language, msg.content);
    setSavedMsgId(msg.id);
    setTimeout(() => setSavedMsgId(null), 2200);
  }

  return (
    <div className="space-y-5 flex flex-col min-h-[calc(100vh-9rem)]">
      {/* Header */}
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#7c3aed]">Gemini AI Tutor</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Study Assistant (English &amp; Telugu)</h1>
          <p className="text-sm text-slate-600 mt-1 telugu-text">
            Ask any study topic for concise, exam-ready explanations in simple English and తెలుగు.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div role="tablist" aria-label="Explanation language" className="flex items-center gap-1 p-1 bg-violet-100/70 rounded-lg">
            {(
              [
                { id: 'bilingual', label: 'English + Telugu' },
                { id: 'en', label: 'Simple English' },
                { id: 'te', label: 'తెలుగు' },
              ] as Array<{ id: TutorLanguage; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={language === opt.id}
                onClick={() => setLanguage(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  language === opt.id
                    ? 'bg-white text-[#7c3aed] shadow-sm'
                    : 'text-slate-700 hover:text-[#7c3aed]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:text-red-600 hover:border-red-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="flex-1 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 overflow-y-auto space-y-5 min-h-[360px] max-h-[58vh]">
        {messages.length === 0 ? (
          <div className="py-10 text-center max-w-lg mx-auto space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Start a study question</h2>
            <p className="text-sm text-slate-600">
              Choose a quick prompt below or ask about algorithms, DBMS, Java, math, or physics.
              Replies follow your selected language mode.
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5 pt-2 text-left">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitPrompt(prompt)}
                  className="p-3 bg-[#f5f3ff] border border-violet-200/80 rounded-lg text-xs font-medium text-slate-800 hover:border-violet-400 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="text-xs text-slate-500 mb-1 px-1">
                {msg.role === 'user' ? 'You' : 'Nishi Tutor'} ·{' '}
                {msg.language === 'te' ? 'Telugu' : msg.language === 'en' ? 'English' : 'English + Telugu'}
              </div>
              <div
                className={`max-w-3xl rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed telugu-text ${
                  msg.role === 'user'
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[#f5f3ff] border border-violet-200/80 text-slate-900'
                }`}
              >
                {msg.content}
              </div>
              {msg.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => handleSaveNote(msg)}
                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#7c3aed] px-1 transition-colors"
                >
                  {savedMsgId === msg.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Saved to Notes</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save to Notes</span>
                    </>
                  )}
                </button>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-start">
            <div className="bg-[#f5f3ff] border border-violet-200 rounded-xl px-4 py-3 text-sm text-violet-800">
              Thinking and preparing your explanation...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Error & Composer */}
      {error && (
        <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitPrompt(input);
        }}
        className="flex items-end gap-3"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submitPrompt(input);
            }
          }}
          placeholder={
            language === 'te'
              ? 'మీ సందేహాన్ని ఇక్కడ రాయండి... (e.g., రికర్షన్ అంటే ఏమిటి?)'
              : 'Ask any study question... (Press Enter to send, Shift+Enter for new line)'
          }
          className="flex-1 px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-[#7c3aed] resize-none telugu-text"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-5 py-3 bg-[#7c3aed] text-white text-sm font-semibold rounded-xl hover:bg-violet-700 disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 h-[52px]"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
