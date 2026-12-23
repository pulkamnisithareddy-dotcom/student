import { GoogleGenAI } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export type TutorLanguage = 'en' | 'te' | 'bilingual';

export interface HistoryItem {
  role: string;
  content: string;
}

export async function askNishiTutor(params: {
  message: string;
  language: TutorLanguage;
  history: HistoryItem[];
  studentName: string;
  department: string;
}): Promise<string> {
  const ai = getGeminiClient();

  const langRule =
    params.language === 'te'
      ? 'Respond clearly in natural, simple Telugu (తెలుగు script) that a university student can easily read. Keep standard technical terms like Binary Search, API, SQL, JVM, or O(log n) in English parentheses where helpful.'
      : params.language === 'en'
        ? 'Respond in crisp, simple, friendly English suitable for an undergraduate student. Use concrete examples and short bullet points.'
        : 'Respond in TWO clearly labeled sections: first "English:" with a clear, simple explanation and concrete example; then "తెలుగు (Telugu):" with the same explanation in natural, simple Telugu script (తెలుగు) keeping technical terms in parentheses when helpful.';

  const systemInstruction = `You are Nishi, a patient and practical study tutor helping ${params.studentName} (${params.department}).
${langRule}
Rules:
- Keep answers structured, concise, and exam-ready (no fluff, no filler openings).
- If explaining code or math, include one tiny worked example.
- End with one short self-check question the student can try.`;

  const inputSteps = [
    ...params.history.slice(-8).map((item) =>
      item.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: item.content }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: item.content }],
          }
    ),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: params.message }],
    },
  ];

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: inputSteps,
    system_instruction: systemInstruction,
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI tutor returned an empty response. Please try rephrasing your question.');
  }
  return text;
}
