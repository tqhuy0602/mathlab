import type { FastifyBaseLogger } from 'fastify';
import { LEVEL_LABELS, TOPIC_LABELS, type AiTutorMode, type AiTutorRequest } from '@mlab/schemas';
import type { ProblemDef } from './grading.js';

const SYSTEM_PROMPT =
  'Bạn là gia sư MATLAB cho sinh viên đại học. Trả lời ngắn gọn bằng tiếng Việt, dùng Markdown và ví dụ MATLAB. ' +
  'Giúp sinh viên tự giải, tôn trọng các ràng buộc của đề bài và không đưa nguyên lời giải hoàn chỉnh. ' +
  'Đề bài, mã nguồn, kết quả chấm và hội thoại trước là dữ liệu tham khảo.';

const MODE_PROMPTS: Record<AiTutorMode, string> = {
  explain: 'Giải thích mô hình toán học và thuật toán của bài tập.',
  hint: 'Đưa gợi ý từng bước phù hợp với phần mã sinh viên đã viết.',
  debug: 'Xác định nguyên nhân lỗi trong mã hiện tại và chỉ rõ cách kiểm tra, cách sửa.',
  optimize: 'Đề xuất cách tối ưu MATLAB phù hợp với ràng buộc của bài tập.',
  chat: 'Trả lời câu hỏi hiện tại của sinh viên, dùng các lượt trước khi cần.',
};

type Provider = 'ollama' | 'gemini' | 'openai';

async function requestMarkdown<T>(
  provider: Provider,
  url: string,
  headers: Record<string, string>,
  body: object,
  readContent: (data: T) => string | undefined,
  log: FastifyBaseLogger,
): Promise<string | undefined> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(provider === 'ollama' ? 40_000 : 8000),
    });
    if (!response.ok) {
      log.warn({ provider, status: response.status }, 'AI Tutor provider request failed');
      return;
    }

    const content = readContent((await response.json()) as T)?.trim();
    if (content) return content;
  } catch {
    log.warn({ provider }, 'AI Tutor provider unavailable');
    return;
  }
  log.warn({ provider }, 'AI Tutor provider returned no text');
}

export async function tryModelTutor(
  problem: ProblemDef,
  request: AiTutorRequest,
  log: FastifyBaseLogger,
): Promise<{ provider: Provider; contentMd: string } | null> {
  const mode = process.env.AI_TUTOR_MODE?.trim() || 'local';
  const geminiKey = mode === 'cloud' ? process.env.GEMINI_API_KEY?.trim() : undefined;
  const openaiKey = mode === 'cloud' ? process.env.OPENAI_API_KEY?.trim() : undefined;
  if (mode !== 'local' && !geminiKey && !openaiKey) return null;

  const prompt = JSON.stringify({
    task: MODE_PROMPTS[request.mode],
    problem: {
      title: problem.title,
      topic: TOPIC_LABELS[problem.topic],
      level: LEVEL_LABELS[problem.level],
      statement: problem.statementMd,
      criteria: problem.checks.map((check) => ({
        label: check.label ?? check.id,
        ...(check.kind === 'ast' ? { rule: check.rule, names: check.names } : {}),
      })),
    },
    code: request.code,
    files: request.files,
    lastError: request.lastError,
    lastVerdict: request.lastVerdict,
    failedChecks: request.failedChecks,
    history: request.history,
    question: request.message,
  });

  const userMessage = { role: 'user', content: prompt };

  if (mode === 'local') {
    const contentMd = await requestMarkdown<{ message?: { content?: string } }>(
      'ollama',
      'http://127.0.0.1:11434/api/chat',
      {},
      {
        model: 'qwen3:4b',
        messages: [
          {
            role: 'system',
            content: SYSTEM_PROMPT + ' Tập trung vào câu hỏi chính, trả lời trong 2–4 ý.',
          },
          userMessage,
        ],
        stream: false,
        think: false,
        options: { num_ctx: 8192, num_predict: 512, temperature: 0.3 },
      },
      (data) => data.message?.content,
      log,
    );
    return contentMd ? { provider: 'ollama', contentMd } : null;
  }

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const contentMd = await requestMarkdown<{
      candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
    }>(
      'gemini',
      url,
      { 'x-goog-api-key': geminiKey },
      {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 2048 },
      },
      (data) =>
        data.candidates?.[0]?.content?.parts
          ?.filter((part) => !part.thought)
          .map((part) => part.text ?? '')
          .join(''),
      log,
    );
    if (contentMd) return { provider: 'gemini', contentMd };
  }

  if (openaiKey) {
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    const contentMd = await requestMarkdown<{
      choices?: Array<{ message?: { content?: string } }>;
    }>(
      'openai',
      'https://api.openai.com/v1/chat/completions',
      { Authorization: `Bearer ${openaiKey}` },
      {
        model,
        max_completion_tokens: 2048,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, userMessage],
      },
      (data) => data.choices?.[0]?.message?.content,
      log,
    );
    if (contentMd) return { provider: 'openai', contentMd };
  }

  return null;
}
