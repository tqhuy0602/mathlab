import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpenCheck, Bot, Bug, Compass, Send, Sparkles, Trash2, Zap } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AI_TUTOR_LIMITS,
  type AiTutorMode,
  type AiTutorResponse,
  type ProblemDetail,
  type Submission,
} from '@mlab/schemas';
import type { RunResult } from '@mlab/engine';
import { api, ApiClientError } from '../../lib/api';
import { MarkdownView } from '../../components/MarkdownView';
import { PremiumGate } from '../../components/PremiumGate';
import { ME_QUERY_KEY } from '../../hooks/useAuth';
import { Badge, Button, Input } from '../../ui';
import styles from './AiTutorPanel.module.css';

interface ChatTurn {
  role: 'user' | 'assistant';
  label: string;
  contentMd: string;
  provider?: AiTutorResponse['provider'];
  tips?: string[];
}

interface AiTutorPanelProps {
  problem: ProblemDetail;
  code: string;
  files: Record<string, string>;
  runResult: RunResult | null;
  latestSubmission: Submission | null;
}

const QUICK_ACTIONS: Array<{
  mode: Exclude<AiTutorMode, 'chat'>;
  label: string;
  description: string;
  icon: typeof Compass;
}> = [
  {
    mode: 'explain',
    label: 'Giải thích thuật toán',
    description: 'Mô hình toán & từng bước giải',
    icon: BookOpenCheck,
  },
  {
    mode: 'hint',
    label: 'Gợi ý hướng giải',
    description: 'Theo code hiện tại, không trừ XP',
    icon: Compass,
  },
  {
    mode: 'debug',
    label: 'Phân tích lỗi',
    description: 'Soi lỗi cú pháp, runtime & test sai',
    icon: Bug,
  },
  {
    mode: 'optimize',
    label: 'Tối ưu MATLAB code',
    description: 'Vector hóa, preallocation & cú pháp gọn',
    icon: Zap,
  },
];

const PROVIDER_LABELS: Record<AiTutorResponse['provider'], string> = {
  ollama: 'AI trên máy',
  gemini: 'Gemini AI',
  openai: 'OpenAI',
  builtin: 'Phân tích tích hợp',
};

export function AiTutorPanel({ isPremium, ...props }: AiTutorPanelProps & { isPremium: boolean }) {
  if (!isPremium) {
    return (
      <PremiumGate
        compact
        featureName="AI Tutor MATLAB"
        headline="Mở khóa AI Tutor ngay trong Workspace"
        description="Nhận giải thích thuật toán, gợi ý theo đúng đoạn code bạn đang viết, chẩn đoán lỗi MATLAB và đề xuất tối ưu vector hóa tức thì mà không bị trừ XP."
        bullets={[
          'Giải thích mô hình toán & hướng tiếp cận của bài toán',
          'Gợi ý hướng giải theo từng bước dựa trên code hiện tại',
          'Phân tích lỗi cú pháp, runtime và tiêu chí chấm chưa đạt',
          'Tối ưu hiệu năng MATLAB (vector hóa, preallocation, hàm dựng sẵn)',
        ]}
      />
    );
  }

  return <AiTutorConversation key={props.problem.slug} {...props} />;
}

function AiTutorConversation({
  problem,
  code,
  files,
  runResult,
  latestSubmission,
}: AiTutorPanelProps) {
  const queryClient = useQueryClient();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [pendingTurn, setPendingTurn] = useState<ChatTurn | null>(null);
  const [error, setError] = useState('');
  const activeRequest = useRef<AbortController | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    const feed = feedRef.current;
    if (feed) feed.scrollTop = feed.scrollHeight;
  }, [turns.length, pendingTurn]);

  const sendRequest = async (mode: AiTutorMode, userLabel: string, customMessage?: string) => {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setError('');

    const userTurn: ChatTurn = {
      role: 'user',
      label: userLabel,
      contentMd: customMessage ?? userLabel,
    };
    setPendingTurn(userTurn);

    const failedChecks =
      latestSubmission?.result?.checks
        .filter((c) => !c.passed)
        .slice(0, AI_TUTOR_LIMITS.failedChecks)
        .map((c) =>
          `${c.label}${c.explanation ? `: ${c.explanation}` : ''}`.slice(
            0,
            AI_TUTOR_LIMITS.failedCheck,
          ),
        ) ?? [];

    const lastError =
      runResult?.error?.message ??
      (latestSubmission?.result?.verdict && latestSubmission.result.verdict !== 'accepted'
        ? latestSubmission.result.message
        : undefined);

    try {
      const res = await api.askAiTutor(
        {
          slug: problem.slug,
          mode,
          code,
          files,
          message: customMessage,
          lastError: lastError?.slice(0, AI_TUTOR_LIMITS.lastError),
          lastVerdict: latestSubmission?.result?.verdict ?? null,
          failedChecks,
          history: turns.slice(-AI_TUTOR_LIMITS.historyTurns).map(({ role, contentMd }) => ({
            role,
            content: contentMd.slice(0, AI_TUTOR_LIMITS.historyMessage),
          })),
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;
      setTurns((prev) => [
        ...prev,
        userTurn,
        {
          role: 'assistant',
          label: res.title,
          contentMd: res.contentMd,
          provider: res.provider,
          tips: res.tips,
        },
      ]);
      if (mode === 'chat') setQuestion('');
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'AI Tutor tạm thời không phản hồi. Vui lòng thử lại.',
      );
      if (err instanceof ApiClientError && err.code === 'PREMIUM_REQUIRED') {
        void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      }
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPendingTurn(null);
    }
  };

  const handleAskSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || pendingTurn) return;
    void sendRequest('chat', 'Câu hỏi của bạn', trimmed);
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <span className={styles.botAvatar} aria-hidden>
            <Sparkles size={15} strokeWidth={2} />
          </span>
          <div>
            <h2>AI Tutor MATLAB</h2>
            <p>Phân tích trực tiếp theo bài #{problem.number} &amp; code của bạn</p>
          </div>
        </div>
        {turns.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 size={14} strokeWidth={1.75} aria-hidden />}
            disabled={pendingTurn !== null}
            onClick={() => {
              setTurns([]);
              setQuestion('');
              setError('');
            }}
          >
            Làm mới
          </Button>
        )}
      </div>

      <div className={styles.quickGrid} role="group" aria-label="Chức năng nhanh AI Tutor">
        {QUICK_ACTIONS.map(({ mode, label, description, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            className={styles.quickCard}
            disabled={pendingTurn !== null}
            onClick={() => void sendRequest(mode, label)}
          >
            <span className={styles.quickIcon} aria-hidden>
              <Icon size={15} strokeWidth={1.9} />
            </span>
            <span className={styles.quickText}>
              <strong>{label}</strong>
              <span>{description}</span>
            </span>
          </button>
        ))}
      </div>

      <div ref={feedRef} className={styles.feed} aria-live="polite">
        {turns.length === 0 && !pendingTurn ? (
          <div className={styles.welcome}>
            <Bot size={26} strokeWidth={1.5} aria-hidden />
            <p>
              Chọn một chế độ ở trên hoặc nhập câu hỏi bên dưới. AI sẽ tự động đọc đề bài, đoạn code
              hiện tại và lỗi chạy gần nhất để hỗ trợ bạn — <strong>không trừ XP</strong>.
            </p>
          </div>
        ) : (
          (pendingTurn ? [...turns, pendingTurn] : turns).map((turn, index) => (
            <article
              key={index}
              className={turn.role === 'user' ? styles.userBubble : styles.assistantCard}
            >
              {turn.role === 'user' ? (
                <p>{turn.contentMd}</p>
              ) : (
                <>
                  <div className={styles.assistantMeta}>
                    <span className={styles.assistantTitle}>
                      <Sparkles size={13} strokeWidth={2} aria-hidden />
                      {turn.label}
                    </span>
                    {turn.provider && (
                      <Badge variant="brand">{PROVIDER_LABELS[turn.provider]}</Badge>
                    )}
                  </div>
                  <div className={styles.assistantBody}>
                    <MarkdownView content={turn.contentMd} />
                  </div>
                  {turn.tips && turn.tips.length > 0 && (
                    <div className={styles.tipsBox}>
                      <strong>Mẹo nhanh:</strong>
                      <ul>
                        {turn.tips.map((tip) => (
                          <li key={tip}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </article>
          ))
        )}

        {pendingTurn && (
          <div className={styles.thinking} role="status">
            <Sparkles size={15} strokeWidth={2} aria-hidden />
            <span>AI Tutor đang chuẩn bị phản hồi...</span>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <form className={styles.composer} onSubmit={handleAskSubmit}>
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Hỏi về thuật toán, lỗi code hoặc hàm MATLAB (vd: meshgrid, fzero)..."
          aria-label="Hỏi AI Tutor"
          maxLength={AI_TUTOR_LIMITS.message}
          disabled={pendingTurn !== null}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={!question.trim() || pendingTurn !== null}
          icon={<Send size={14} strokeWidth={1.9} aria-hidden />}
        >
          Gửi
        </Button>
      </form>
    </div>
  );
}
