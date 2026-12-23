import { useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import type { Quiz, QuizAttempt } from '../types';

interface QuizzesViewProps {
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  onSubmitQuiz: (quizId: number, answers: number[]) => Promise<{ score: number; total: number }>;
}

export default function QuizzesView({
  quizzes,
  attempts,
  onSubmitQuiz,
}: QuizzesViewProps) {
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function startQuiz(quiz: Quiz) {
    setActiveQuiz(quiz);
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setResult(null);
  }

  async function handleFinish() {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const res = await onSubmitQuiz(activeQuiz.id, answers);
      setResult(res);
    } finally {
      setSubmitting(false);
    }
  }

  if (activeQuiz) {
    const answeredCount = answers.filter((a) => a >= 0).length;
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => setActiveQuiz(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to quizzes</span>
            </button>
            <h1 className="text-2xl font-bold text-slate-900">{activeQuiz.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeQuiz.subject} · {activeQuiz.difficulty} · {answeredCount}/{activeQuiz.questions.length} answered
            </p>
          </div>
          {result && (
            <div className="text-right">
              <div className="text-xs text-slate-500">Your Score</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.score}/{result.total}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {activeQuiz.questions.map((q, qIdx) => {
            const picked = answers[qIdx];
            const showReview = result !== null;
            return (
              <div key={qIdx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  {qIdx + 1}. {q.q}
                </h2>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isRight = q.answer === optIdx;
                    let cls =
                      'border-slate-200 bg-white text-slate-800 hover:border-slate-400';
                    if (showReview) {
                      if (isRight) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                      else if (isPicked && !isRight) cls = 'border-red-400 bg-red-50 text-red-900';
                    } else if (isPicked) {
                      cls = 'border-slate-900 bg-slate-900 text-white';
                    }
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={showReview}
                        onClick={() => {
                          setAnswers((prev) => {
                            const next = [...prev];
                            next[qIdx] = optIdx;
                            return next;
                          });
                        }}
                        className={`px-3.5 py-2.5 text-left text-sm border rounded-lg transition-colors flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>{opt}</span>
                        {showReview && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        {showReview && isPicked && !isRight && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {showReview && (
                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                    <p>{q.explain}</p>
                    {q.explainTe && <p className="telugu-text text-slate-700">{q.explainTe}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-3">
          {result ? (
            <button
              type="button"
              onClick={() => startQuiz(activeQuiz)}
              className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800"
            >
              Retake Quiz
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || answeredCount === 0}
              onClick={handleFinish}
              className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <p className="text-xs font-semibold text-slate-600">Quizzes</p>
        <h1 className="text-3xl font-bold text-slate-900 mt-1">Practice Assessments</h1>
        <p className="text-sm text-slate-600 mt-1">
          Instant scoring with step-by-step explanations in English and Telugu.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {quizzes.map((quiz) => (
          <div
            key={quiz.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="text-xs text-slate-500">
                {quiz.subject} · {quiz.difficulty}
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">{quiz.title}</h2>
              <p className="text-xs text-slate-600 mt-1.5 tabular-nums">
                {quiz.questions.length} multiple-choice questions
              </p>
            </div>
            <button
              type="button"
              onClick={() => startQuiz(quiz)}
              className="w-full py-2 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800"
            >
              Start Quiz
            </button>
          </div>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-semibold text-slate-900">
          Recent Attempts
        </div>
        {attempts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Complete a quiz above to see your score history.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Quiz</th>
                  <th className="py-2.5 px-5 text-right">Score</th>
                  <th className="py-2.5 px-5 text-right">Percent</th>
                  <th className="py-2.5 px-5 text-right">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-5 font-medium text-slate-900">{a.quiz_title}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-800">
                      {a.score}/{a.total}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600">
                      {Math.round((a.score / Math.max(1, a.total)) * 100)}%
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500 tabular-nums">
                      {a.attempted_at.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
