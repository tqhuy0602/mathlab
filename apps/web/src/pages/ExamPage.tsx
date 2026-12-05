import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCode2,
  Play,
  Plus,
  Send,
  Square,
  Timer,
  XCircle,
} from 'lucide-react';
import type { EngineError, RunResult } from '@mlab/engine';
import {
  TOPIC_LABELS,
  VERDICT_LABELS,
  type ExamAnswerDraft,
  type CheckResult,
  type ExamSessionDetail,
} from '@mlab/schemas';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { api, ApiClientError } from '../lib/api';
import { MatlabWorkerRunner } from '../lib/matlabRunner';
import { AppShell } from '../components/AppShell';
import { MarkdownView } from '../components/MarkdownView';
import { toast } from '../components/ToastProvider';
import { FigureCard } from '../components/workspace/FigureCanvas';
import { verdictTone } from '../components/workspace/GradingView';
import gradingStyles from '../components/workspace/GradingView.module.css';
import { MatlabEditor } from '../components/workspace/MatlabEditor';
import { Badge, Button, Card, Dialog, DifficultyBadge, Skeleton, Textarea } from '../ui';
import styles from './exam/ExamPage.module.css';
import { ExamLobby, getExamRating } from './exam/ExamLobby';

const examPointFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

function criterionMaxPoints(checks: readonly { maxScore: number }[], weight: number) {
  // The API rounds each 10-point criterion independently, so their sum can differ from 10.
  const total = checks.reduce((sum, check) => sum + check.maxScore, 0);
  if (!total) return checks.map(() => 0);

  const weightInCents = Math.round(weight * 100);
  const shares = checks.map((check, index) => {
    const exact = (check.maxScore / total) * weightInCents;
    const cents = Math.floor(exact);
    return { index, cents, remainder: exact - cents };
  });
  // Distribute rounding cents to the largest fractional shares so the labels sum to the weight.
  const remaining = weightInCents - shares.reduce((sum, share) => sum + share.cents, 0);
  const byRemainder = [...shares].sort((a, b) => b.remainder - a.remainder);
  for (const share of byRemainder.slice(0, remaining)) share.cents += 1;
  return shares.map((share) => share.cents / 100);
}

function ExamCheckRow({ check, maxPoints }: { check: CheckResult; maxPoints: number }) {
  const hasDiff = check.expected !== undefined || check.actual !== undefined;
  const hasDetails = !check.passed && (hasDiff || Boolean(check.explanation || check.hint));
  const [open, setOpen] = useState(hasDetails);
  const detailId = useId();
  const Icon = check.passed ? CheckCircle2 : XCircle;
  const summary = (
    <>
      <span className={gradingStyles.checkLabel}>
        <Icon size={16} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">{check.passed ? 'Đạt' : 'Chưa đạt'} </span>
        <span>{check.label}</span>
      </span>
      <span className={gradingStyles.checkScore}>
        <span className={gradingStyles.numbers}>
          {check.maxScore === 0
            ? 'Bắt buộc'
            : `${examPointFormat.format((check.score / check.maxScore) * maxPoints)}đ/${examPointFormat.format(maxPoints)}đ`}
        </span>
        {hasDetails && <ChevronDown className={gradingStyles.checkChevron} size={14} strokeWidth={2} aria-hidden />}
      </span>
    </>
  );

  return (
    <li className={gradingStyles.check} data-passed={check.passed}>
      {hasDetails ? (
        <button
          type="button"
          className={gradingStyles.checkSummary}
          aria-expanded={open}
          aria-controls={detailId}
          onClick={() => setOpen((value) => !value)}
        >
          {summary}
        </button>
      ) : (
        <div className={gradingStyles.checkSummary}>{summary}</div>
      )}
      {hasDetails && (
        <div className={gradingStyles.checkDetails} id={detailId} hidden={!open}>
          {check.explanation && <p>{check.explanation}</p>}
          {hasDiff && (
            <div className={gradingStyles.diffGrid}>
              <div className={gradingStyles.diffBox}>
                <h4>Mong đợi</h4>
                <pre tabIndex={0}>{check.expected ?? '—'}</pre>
              </div>
              <div className={gradingStyles.diffBox}>
                <h4>Của bạn</h4>
                <pre tabIndex={0}>{check.actual ?? '—'}</pre>
              </div>
            </div>
          )}
          {check.hint && <p className={gradingStyles.repairHint}>Gợi ý sửa: {check.hint}</p>}
        </div>
      )}
    </li>
  );
}

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

type ExamDraftQueue = {
  pending: Map<string, ExamAnswerDraft>;
  lastSave: Promise<void>;
};

function hasEditedAnswer(
  question: ExamSessionDetail['questions'][number],
  answer?: ExamAnswerDraft,
) {
  if (!answer) return false;
  return (
    answer.code !== question.starter ||
    question.functionFiles.some(
      (name) => (answer.files[name] ?? '') !== (question.starterFiles?.[name] ?? ''),
    )
  );
}

export function ExamPage() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const { examId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const isPremium = Boolean(me?.isPremium);

  const [activeExam, setActiveExam] = useState<ExamSessionDetail | null>(null);
  const [roomError, setRoomError] = useState('');
  const [roomRetry, setRoomRetry] = useState(0);

  // Active exam room state
  const requestedQuestion = Number(searchParams.get('q') ?? 1);
  const qIndex =
    Number.isInteger(requestedQuestion) &&
    requestedQuestion >= 1 &&
    requestedQuestion <= (activeExam?.questions.length ?? 0)
      ? requestedQuestion - 1
      : 0;
  const [activeFile, setActiveFile] = useState('main.m');
  const [answers, setAnswers] = useState<Record<string, ExamAnswerDraft>>({});
  const answersRef = useRef<Record<string, ExamAnswerDraft>>({});
  answersRef.current = answers;
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(0);

  // Local MATLAB execution inside exam room
  const runnerRef = useRef<MatlabWorkerRunner | null>(null);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runDiagnostic, setRunDiagnostic] = useState<{
    slug: string;
    source: string;
    error: EngineError;
  } | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const autoSubmittedRef = useRef<string | null>(null);
  const submitLock = useRef(false);
  const deadline = useRef(0);
  const drafts = useRef<ExamDraftQueue>({ pending: new Map(), lastSave: Promise.resolve() });
  const warnedAt = useRef(new Set<number>());
  const runVersion = useRef(0);
  const [inputsBySlug, setInputsBySlug] = useState<Record<string, string>>({});

  const stopRun = useCallback(() => {
    runVersion.current++;
    runnerRef.current?.stop();
    setRunning(false);
    setRunResult(null);
    setRunDiagnostic(null);
  }, []);

  const {
    data: history,
    isLoading: loadingHistory,
    isError: historyError,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ['exams'],
    queryFn: () => api.listExams(),
    enabled: isPremium,
  });

  useEffect(() => {
    const runner = new MatlabWorkerRunner();
    runnerRef.current = runner;
    return () => {
      runner.dispose();
      runnerRef.current = null;
    };
  }, []);

  const openExamSession = useCallback(
    (detail: ExamSessionDetail) => {
      setActiveExam(detail);
      setAnswers(detail.answers);
      answersRef.current = detail.answers;
      setActiveFile('main.m');
      setInputsBySlug({});
      stopRun();
      setSaveState('idle');
      setSaveError('');
      drafts.current = { pending: new Map(), lastSave: Promise.resolve() };
      autoSubmittedRef.current = null;
      const left = Math.max(0, Date.parse(detail.endsAt) - Date.parse(detail.serverNow));
      const leftSec = Math.ceil(left / 1000);
      deadline.current = performance.now() + left;
      setRemainingSec(leftSec);
      // Đánh dấu trước các mốc cảnh báo đã trôi qua khi mở lại phòng thi đang dở
      warnedAt.current = new Set([60, 300, 600].filter((sec) => leftSec <= sec));
    },
    [stopRun],
  );

  useEffect(() => {
    setRoomError('');
    if (!examId) {
      setActiveExam(null);
      return;
    }
    if (!isPremium || activeExam?.id === examId) return;

    let cancelled = false;
    void api
      .getExam(examId)
      .then((detail) => {
        if (!cancelled) openExamSession(detail);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setRoomError(err instanceof ApiClientError ? err.message : 'Không thể tải bài thi.');
      });
    return () => {
      cancelled = true;
    };
  }, [examId, activeExam?.id, isPremium, openExamSession, roomRetry]);

  useEffect(() => {
    setActiveFile('main.m');
    stopRun();
  }, [qIndex, stopRun]);

  const handleStartExam = (detail: ExamSessionDetail) => {
    openExamSession(detail);
    navigate(`/exam/${detail.id}`);
    void refetchHistory();
    toast({ title: 'Đã bắt đầu bài thi', variant: 'ok' });
  };

  const currentQuestion = activeExam?.questions[qIndex] ?? null;

  const applySubmittedExam = useCallback(
    (graded: ExamSessionDetail, auto: boolean) => {
      drafts.current.pending.clear();
      setConfirmSubmitOpen(false);
      setSaveState('idle');
      setSaveError('');
      setActiveExam(graded);
      setAnswers(graded.answers);
      answersRef.current = graded.answers;
      void Promise.all([
        refetchHistory(),
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
      ]);
      toast({
        title: auto ? 'Hết giờ. Bài thi đã được chấm.' : 'Đã nộp và chấm bài thi',
        description: `Tổng điểm ${graded.totalScore ?? 0}/${graded.maxScore}`,
        variant: 'ok',
      });
    },
    [queryClient, refetchHistory],
  );

  const flushDrafts = useCallback(
    (id: string, queue = drafts.current) => {
      const save = queue.lastSave.then(async () => {
        if (queue.pending.size === 0) return;
        if (queue === drafts.current) {
          setSaveState('saving');
          setSaveError('');
        }
        try {
          for (const [slug, draft] of [...queue.pending]) {
            await api.saveExamDraft(id, { slug, ...draft });
            if (queue.pending.get(slug) === draft) queue.pending.delete(slug);
          }
          if (queue === drafts.current) setSaveState(queue.pending.size ? 'idle' : 'saved');
        } catch (error) {
          if (
            error instanceof ApiClientError &&
            ['EXAM_CLOSED', 'EXAM_SUBMITTED'].includes(error.code)
          ) {
            queue.pending.clear();
            if (queue === drafts.current && !submitLock.current) {
              deadline.current = performance.now();
              setRemainingSec(0);
              void api
                .getExam(id)
                .then((detail) => {
                  if (detail.status === 'submitted') {
                    applySubmittedExam(detail, true);
                  }
                })
                .catch(() => {});
            }
          } else if (queue === drafts.current) {
            setSaveState('error');
            setSaveError(
              error instanceof ApiClientError
                ? error.message
                : 'Chưa lưu được bản nháp.',
            );
          }
          throw error;
        }
      });
      queue.lastSave = save.catch(() => {});
      return save;
    },
    [applySubmittedExam],
  );

  const activeRoomId =
    activeExam?.status === 'in_progress' && activeExam.id === examId ? examId : null;

  useEffect(() => {
    if (!activeRoomId) return;
    const queue = drafts.current;
    const autosave = window.setInterval(() => {
      if (queue.pending.size && !submitLock.current && performance.now() < deadline.current) {
        void flushDrafts(activeRoomId, queue).catch(() => {});
      }
    }, 5000);
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (queue.pending.size) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      window.clearInterval(autosave);
      window.removeEventListener('beforeunload', beforeUnload);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (queue.pending.size && !submitLock.current)
        void flushDrafts(activeRoomId, queue).catch(() => {});
    };
  }, [activeRoomId, flushDrafts]);

  const returnToLobby = async () => {
    if (activeRoomId && performance.now() < deadline.current) {
      try {
        await flushDrafts(activeRoomId);
      } catch (error) {
        toast({
          title: 'Chưa lưu được bản nháp',
          description:
            error instanceof ApiClientError
              ? error.message
              : 'Hãy thử lại trước khi rời phòng thi.',
          variant: 'bad',
        });
        return;
      }
    }
    stopRun();
    setActiveExam(null);
    void refetchHistory();
    navigate('/exam');
  };

  const handleSubmitExam = useCallback(
    async (auto = false) => {
      if (!activeRoomId || submitLock.current) return;
      submitLock.current = true;
      setSubmitting(true);
      setConfirmSubmitOpen(false);
      stopRun();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      try {
        try {
          await flushDrafts(activeRoomId);
        } catch (error) {
          const closedOnServer =
            error instanceof ApiClientError &&
            ['EXAM_CLOSED', 'EXAM_SUBMITTED'].includes(error.code);
          if (!auto && !closedOnServer) {
            throw error;
          }
        }
        const graded = await api.submitExam(activeRoomId);
        applySubmittedExam(graded, auto);
      } catch (err) {
        toast({
          title: 'Không thể nộp bài thi',
          description: err instanceof ApiClientError ? err.message : 'Hãy thử nộp lại.',
          variant: 'bad',
        });
      } finally {
        submitLock.current = false;
        setSubmitting(false);
      }
    },
    [activeRoomId, flushDrafts, applySubmittedExam, stopRun],
  );

  useEffect(() => {
    if (!activeRoomId) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000));
      setRemainingSec(left);
      if (left === 0 && autoSubmittedRef.current !== activeRoomId && !submitLock.current) {
        autoSubmittedRef.current = activeRoomId;
        void handleSubmitExam(true);
      }
      if (left > 0) {
        const crossed = [60, 300, 600].find(
          (seconds) => left <= seconds && !warnedAt.current.has(seconds),
        );
        if (crossed) {
          for (const sec of [60, 300, 600]) {
            if (sec >= crossed) warnedAt.current.add(sec);
          }
          toast({
            title:
              crossed === 60
                ? 'Còn dưới 1 phút làm bài'
                : `Còn ${crossed / 60} phút làm bài`,
            variant: 'warn',
          });
        }
      }
    };
    const syncClock = async () => {
      if (document.hidden) return;
      try {
        const detail = await api.getExam(activeRoomId);
        if (cancelled) return;
        if (detail.status === 'submitted') {
          applySubmittedExam(detail, true);
          return;
        }
        deadline.current =
          performance.now() + (Date.parse(detail.endsAt) - Date.parse(detail.serverNow));
        tick();
      } catch {
        // Continue from the last server time while offline.
      }
    };
    let cancelled = false;
    tick();
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', syncClock);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncClock);
    };
  }, [activeRoomId, handleSubmitExam, applySubmittedExam]);

  // Esc dừng chạy mã MATLAB đang chạy trong phòng thi
  useEffect(() => {
    if (!running || confirmSubmitOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        stopRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [running, confirmSubmitOpen, stopRun]);

  const currentDraft: ExamAnswerDraft = useMemo(() => {
    if (!currentQuestion) return { code: '', files: {} };
    return (
      answers[currentQuestion.slug] ?? {
        code: currentQuestion.starter,
        files: { ...(currentQuestion.starterFiles ?? {}) },
      }
    );
  }, [answers, currentQuestion]);

  const currentInputs = currentQuestion ? (inputsBySlug[currentQuestion.slug] ?? '') : '';
  const showExamInputs = Boolean(
    currentQuestion &&
      (currentQuestion.usesInput || /\binput\s*\(/.test(currentDraft.code)),
  );

  const currentEditorValue =
    activeFile === 'main.m' ? currentDraft.code : (currentDraft.files[activeFile] ?? '');

  const handleCodeChange = (nextValue: string) => {
    if (
      !activeRoomId ||
      !currentQuestion ||
      submitLock.current ||
      performance.now() >= deadline.current
    )
      return;
    const slug = currentQuestion.slug;
    const baseDraft = answersRef.current[slug] ?? {
      code: currentQuestion.starter,
      files: { ...(currentQuestion.starterFiles ?? {}) },
    };
    const nextDraft: ExamAnswerDraft =
      activeFile === 'main.m'
        ? { ...baseDraft, code: nextValue }
        : { ...baseDraft, files: { ...baseDraft.files, [activeFile]: nextValue } };

    answersRef.current = { ...answersRef.current, [slug]: nextDraft };
    drafts.current.pending.set(slug, nextDraft);
    setAnswers((prev) => ({ ...prev, [slug]: nextDraft }));
    setSaveState('idle');
    setSaveError('');

    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void flushDrafts(activeRoomId).catch(() => {});
    }, 500);
  };

  const handleSelectQuestion = (idx: number) => {
    if (!activeRoomId || idx === qIndex) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!submitLock.current && performance.now() < deadline.current) {
      void flushDrafts(activeRoomId).catch(() => {});
    }
    setSearchParams({ q: String(idx + 1) }, { replace: true });
  };

  const handleRunCode = useCallback(async () => {
    const runner = runnerRef.current;
    if (
      !runner ||
      running ||
      !currentQuestion ||
      submitLock.current ||
      performance.now() >= deadline.current
    )
      return;
    const version = ++runVersion.current;
    setRunning(true);
    setRunDiagnostic(null);
    try {
      const res = await runner.runScript(currentDraft.code, {
        files: currentDraft.files,
        inputs: currentInputs.split('\n').filter((value) => value.trim()),
      });
      if (version === runVersion.current) {
        setRunResult(res);
        if (
          res.error?.kind === 'runtime' &&
          res.error.pos &&
          currentQuestion.functionFiles.length === 0
        ) {
          setRunDiagnostic({
            slug: currentQuestion.slug,
            source: currentDraft.code,
            error: res.error,
          });
        }
      }
    } catch {
      if (version === runVersion.current)
        toast({ title: 'Không thể chạy mã MATLAB', variant: 'bad' });
    } finally {
      if (version === runVersion.current) setRunning(false);
    }
  }, [running, currentQuestion, currentDraft, currentInputs]);

  if (!isPremium || !examId) {
    return (
      <ExamLobby
        isPremium={isPremium}
        history={history}
        loading={loadingHistory}
        failed={historyError}
        onRetry={() => void refetchHistory()}
        onStart={handleStartExam}
      />
    );
  }

  if (examId && activeExam?.id !== examId) {
    return (
      <AppShell>
        <Button variant="ghost" onClick={() => navigate('/exam')}>
          Về sảnh Thi thử
        </Button>
        {roomError ? (
          <div role="alert">
            <p>{roomError}</p>
            <Button onClick={() => setRoomRetry((count) => count + 1)}>Thử lại</Button>
          </div>
        ) : (
          <Skeleton height={180} />
        )}
      </AppShell>
    );
  }

  // 2. Active Exam Room (in_progress)
  if (activeExam && activeExam.status === 'in_progress' && currentQuestion) {
    const filenames = ['main.m', ...currentQuestion.functionFiles];
    const maxPoints = criterionMaxPoints(currentQuestion.publicChecks, currentQuestion.weight);
    const modifiedCount = activeExam.questions.filter((q) =>
      hasEditedAnswer(q, answers[q.slug]),
    ).length;
    const isUrgent = remainingSec <= 180;
    const isWarn = !isUrgent && remainingSec <= 600;

    return (
      <AppShell mainClassName={styles.roomShell}>
        <div className={styles.roomBar}>
          <div className={styles.roomBarLeft}>
            <Button
              size="sm"
              variant="ghost"
              icon={<ArrowLeft size={15} strokeWidth={1.75} aria-hidden />}
              disabled={submitting}
              onClick={() => void returnToLobby()}
            >
              Sảnh thi
            </Button>
            <strong className={styles.roomTitle}>{activeExam.title}</strong>
          </div>

          <div className={styles.questionNav} role="tablist" aria-label="Danh sách câu hỏi">
            {activeExam.questions.map((q, idx) => {
              const hasWork = hasEditedAnswer(q, answers[q.slug]);
              return (
                <button
                  key={q.slug}
                  type="button"
                  role="tab"
                  aria-selected={idx === qIndex}
                  className={
                    idx === qIndex
                      ? `${styles.qPill} ${styles.qPillActive}`
                      : hasWork
                        ? `${styles.qPill} ${styles.qPillDone}`
                        : styles.qPill
                  }
                  onClick={() => handleSelectQuestion(idx)}
                >
                  Câu {idx + 1}
                  <span className={styles.qWeight}>({examPointFormat.format(q.weight)}đ)</span>
                </button>
              );
            })}
          </div>

          <div className={styles.roomBarRight}>
            <div
              className={
                isUrgent
                  ? `${styles.timer} ${styles.timerUrgent}`
                  : isWarn
                    ? `${styles.timer} ${styles.timerWarn}`
                    : styles.timer
              }
              aria-live="off"
              title="Thời gian còn lại (đồng bộ máy chủ)"
            >
              <Timer size={16} strokeWidth={2} aria-hidden />
              <span className="font-mono tabular-nums">{formatCountdown(remainingSec)}</span>
            </div>

            <Button
              variant="primary"
              size="sm"
              loading={submitting}
              icon={<Send size={14} strokeWidth={1.85} aria-hidden />}
              onClick={() =>
                remainingSec === 0 ? void handleSubmitExam(true) : setConfirmSubmitOpen(true)
              }
            >
              {remainingSec === 0 ? 'Chấm bài đã lưu' : 'Nộp bài thi'}
            </Button>
          </div>
        </div>

        <div className={styles.roomGrid}>
          <Card className={styles.statementCard}>
            <div className={styles.qHeader}>
              <div>
                <div className={styles.qMeta}>
                  <Badge variant="brand">
                    Câu {qIndex + 1} / {activeExam.questions.length}
                  </Badge>
                  <Badge>{TOPIC_LABELS[currentQuestion.topic]}</Badge>
                  <DifficultyBadge level={currentQuestion.level} />
                  <span className={styles.weightLabel}>
                    Trọng số: <strong>{examPointFormat.format(currentQuestion.weight)} điểm</strong>
                  </span>
                </div>
                <h2>
                  {currentQuestion.number}. {currentQuestion.title}
                </h2>
              </div>
            </div>

            <div className={styles.qBody}>
              <MarkdownView content={currentQuestion.statementMd} />
              {currentQuestion.expectedMd && (
                <div className={styles.expectedBox}>
                  <h3>Kết quả mong đợi</h3>
                  <MarkdownView content={currentQuestion.expectedMd} />
                </div>
              )}
              {currentQuestion.publicChecks.length > 0 && (
                <div className={styles.rubricBox}>
                  <h3>Tiêu chí chấm ({currentQuestion.publicChecks.length})</h3>
                  <ul>
                    {currentQuestion.publicChecks.map((c, index) => (
                      <li key={c.id}>
                        <span>{c.label}</span>
                        <span className="font-mono tabular-nums">
                          {c.maxScore === 0 ? 'Bắt buộc' : `${examPointFormat.format(maxPoints[index]!)}đ`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>

          <div className={styles.editorColumn}>
            <Card padding="none" className={styles.editorCard}>
              <div className={styles.editorToolbar}>
                <div className={styles.fileTabs} role="tablist" aria-label="Tệp mã nguồn">
                  {filenames.map((fname) => (
                    <button
                      key={fname}
                      type="button"
                      role="tab"
                      aria-selected={activeFile === fname}
                      className={
                        activeFile === fname
                          ? `${styles.fileTab} ${styles.fileTabActive}`
                          : styles.fileTab
                      }
                      onClick={() => setActiveFile(fname)}
                    >
                      <FileCode2 size={14} strokeWidth={1.75} aria-hidden />
                      {fname}
                    </button>
                  ))}
                </div>

                <div className={styles.editorActions}>
                  <span className={styles.saveStatus} role="status" title={saveError || undefined}>
                    {saveState === 'error'
                      ? saveError || 'Chưa lưu được bản nháp'
                      : saveState === 'saving'
                        ? 'Đang lưu...'
                        : saveState === 'saved'
                          ? 'Đã lưu nháp'
                          : ''}
                  </span>
                  {saveState === 'error' && !submitting && remainingSec > 0 && activeRoomId && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void flushDrafts(activeRoomId).catch(() => {})}
                    >
                      Lưu lại
                    </Button>
                  )}
                  {running ? (
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<Square size={13} aria-hidden />}
                      onClick={stopRun}
                    >
                      Dừng
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Play size={13} aria-hidden />}
                      disabled={submitting || remainingSec === 0}
                      onClick={() => void handleRunCode()}
                    >
                      Chạy thử
                    </Button>
                  )}
                </div>
              </div>

              <div className={styles.editorWrap}>
                <MatlabEditor
                  key={`${currentQuestion.slug}:${activeFile}`}
                  value={currentEditorValue}
                  onChange={handleCodeChange}
                  readOnly={submitting || remainingSec === 0}
                  runtimeError={
                    activeFile === 'main.m' &&
                    runDiagnostic?.slug === currentQuestion.slug &&
                    runDiagnostic.source === currentDraft.code
                      ? runDiagnostic.error
                      : undefined
                  }
                  onRun={() => void handleRunCode()}
                />
              </div>
            </Card>

            <Card className={styles.outputCard}>
              <div className={styles.outputHeader}>
                <strong>Command Window &amp; Đồ thị chạy thử</strong>
                {runResult && (
                  <span className="font-mono tabular-nums">
                    {runResult.ok ? 'OK' : 'Có lỗi'} · {Math.round(runResult.durationMs)} ms
                  </span>
                )}
              </div>
              {showExamInputs && currentQuestion && (
                <Textarea
                  aria-label="Dữ liệu đầu vào MATLAB"
                  placeholder="Nhập mỗi giá trị input trên một dòng"
                  rows={2}
                  value={currentInputs}
                  onChange={(event) =>
                    setInputsBySlug((prev) => ({
                      ...prev,
                      [currentQuestion.slug]: event.target.value,
                    }))
                  }
                />
              )}
              {!runResult ? (
                <p className={styles.outputPlaceholder}>
                  Nhấn <strong>Chạy thử</strong> (hoặc <kbd>Ctrl+Enter</kbd>) để kiểm tra đầu ra
                  MATLAB trước khi nộp bài thi.
                </p>
              ) : (
                <div className={styles.outputBody}>
                  {runResult.error && (
                    <div className={styles.errorBox} role="alert">
                      <AlertTriangle size={15} strokeWidth={2} aria-hidden />
                      <span>{runResult.error.message}</span>
                    </div>
                  )}
                  {runResult.output && <pre className={styles.consolePre}>{runResult.output}</pre>}
                  {!runResult.error && !runResult.output && runResult.figures.length === 0 && (
                    <p className={styles.outputPlaceholder}>
                      Chạy xong (không có kết quả in ra Command Window).
                    </p>
                  )}
                  {runResult.figures.length > 0 && (
                    <div className={styles.figureGrid}>
                      {runResult.figures.map((fig) => (
                        <FigureCard key={fig.id} figure={fig} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>

        <Dialog.Root open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
          <Dialog.Content
            title="Xác nhận nộp bài thi?"
            description={`Bạn đã chỉnh sửa ${modifiedCount}/${activeExam.questions.length} câu hỏi và còn ${formatCountdown(remainingSec)}. Hệ thống sẽ chấm tự động tất cả câu hỏi ngay sau khi nộp.`}
          >
            <Dialog.Footer>
              <Dialog.Close asChild>
                <Button variant="ghost">Làm tiếp</Button>
              </Dialog.Close>
              <Button
                variant="primary"
                loading={submitting}
                onClick={() => void handleSubmitExam(false)}
              >
                Nộp bài &amp; Chấm điểm
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </AppShell>
    );
  }

  // 3. Graded Exam Results view
  if (activeExam && activeExam.status === 'submitted') {
    const score = activeExam.totalScore ?? 0;
    const rating = getExamRating(score);
    const submittedAt = Date.parse(activeExam.submittedAt ?? activeExam.endsAt);
    const elapsedSeconds = Math.max(
      0,
      Math.floor((submittedAt - Date.parse(activeExam.startedAt)) / 1000),
    );
    const gradingError = activeExam.results?.some((item) => item.verdict === 'system_error');

    return (
      <AppShell>
        <div className={styles.resultTop}>
          <Button
            size="sm"
            variant="ghost"
            icon={<ArrowLeft size={15} strokeWidth={1.75} aria-hidden />}
            onClick={() => void returnToLobby()}
          >
            Về sảnh Thi thử
          </Button>
        </div>

        <Card className={styles.scoreHero}>
          <div className={styles.scoreLeft}>
            <Badge variant={gradingError ? 'warn' : rating.variant}>
              {gradingError ? 'Có câu chưa chấm được' : rating.label}
            </Badge>
            <h1>{activeExam.title}</h1>
            <p>
              {submittedAt >= Date.parse(activeExam.endsAt) ? 'Tự nộp lúc ' : 'Nộp lúc '}
              <strong>{formatDateTime(activeExam.submittedAt ?? activeExam.endsAt)}</strong>
              {' · Thời gian làm '}
              {formatCountdown(elapsedSeconds)}
            </p>
            <div className={styles.resultActions}>
              <Button
                variant="primary"
                icon={<Plus size={15} strokeWidth={1.85} aria-hidden />}
                onClick={() => void returnToLobby()}
              >
                Tạo đề thi mới
              </Button>
              <Button
                icon={<BarChart3 size={15} strokeWidth={1.75} aria-hidden />}
                onClick={() => navigate('/analytics')}
              >
                Xem Phân tích học tập
              </Button>
            </div>
          </div>
          <div className={styles.scoreBox}>
            <span className={styles.scoreBig}>{score}</span>
            <span className={styles.scoreMax}>/ {activeExam.maxScore} điểm</span>
          </div>
        </Card>

        <section className={styles.resultList} aria-label="Chi tiết chấm từng câu">
          {(activeExam.results ?? []).map((item, idx) => (
            <Card key={item.slug} className={styles.resultCard}>
              <div className={styles.resultCardHead}>
                <div>
                  <div className={styles.qMeta}>
                    <Badge variant="brand">Câu {idx + 1}</Badge>
                    <Badge>{TOPIC_LABELS[item.topic]}</Badge>
                    <DifficultyBadge level={item.level} />
                    <Badge variant={verdictTone(item.verdict)}>
                      {VERDICT_LABELS[item.verdict]}
                    </Badge>
                  </div>
                  <h3>
                    {item.number}. {item.title}
                  </h3>
                  <p className={styles.resultMsg}>{item.message}</p>
                </div>
                <div className={styles.resultRight}>
                  <div className={styles.qScore}>
                    <span className="font-mono tabular-nums">
                      {examPointFormat.format(item.weightedScore)} / {examPointFormat.format(item.weight)}
                    </span>
                    <small>điểm câu</small>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<ExternalLink size={14} strokeWidth={1.75} aria-hidden />}
                    onClick={() => navigate(`/problems/${item.slug}#ai-tutor`)}
                  >
                    Luyện lại + AI Tutor
                  </Button>
                </div>
              </div>

              {item.checks.length > 0 && (
                <ul role="list" aria-label="Tiêu chí chấm" className={gradingStyles.checkList}>
                  {criterionMaxPoints(item.checks, item.weight).map((maxPoints, index) => {
                    const check = item.checks[index]!;
                    return <ExamCheckRow key={check.id} check={check} maxPoints={maxPoints} />;
                  })}
                </ul>
              )}
              {activeExam.answers[item.slug] && (
                <details className={styles.submittedAnswer}>
                  <summary>Xem mã đã nộp</summary>
                  {Object.entries({
                    ...activeExam.answers[item.slug]?.files,
                    'main.m': activeExam.answers[item.slug]?.code,
                  })
                    .sort(([a], [b]) =>
                      a === 'main.m' ? -1 : b === 'main.m' ? 1 : a.localeCompare(b),
                    )
                    .map(([name, code]) => (
                      <div key={name}>
                        <strong>{name}</strong>
                        <pre>
                          <code>{code || '(Trống)'}</code>
                        </pre>
                      </div>
                    ))}
                </details>
              )}
            </Card>
          ))}
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <p>Đề thi này hiện không còn câu hỏi trong ngân hàng bài tập.</p>
      <Button onClick={() => navigate('/exam')}>Về sảnh Thi thử</Button>
    </AppShell>
  );
}
