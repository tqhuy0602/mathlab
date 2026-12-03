import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Tabs from '@radix-ui/react-tabs';
import * as Accordion from '@radix-ui/react-accordion';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCode2,
  History,
  Keyboard,
  Lightbulb,
  List,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  MoreHorizontal,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Square,
  Sun,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import { ENGINE_VERSION, type RunResult } from '@mlab/engine';
import { TOPIC_LABELS, VERDICT_LABELS, type Submission } from '@mlab/schemas';
import type { ThemePreference } from '@mlab/ui';
import { api, ApiClientError } from '../lib/api';
import { ME_QUERY_KEY, useMe } from '../hooks/useAuth';
import { MatlabWorkerRunner } from '../lib/matlabRunner';
import { useThemeStore } from '../stores/themeStore';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { Button, IconButton } from '../components/Button';
import { DifficultyBadge, StatusIcon } from '../components/ProblemBadges';
import { EmptyState, Skeleton } from '../components/Feedback';
import { MarkdownView } from '../components/MarkdownView';
import { SplitPane } from '../components/SplitPane';
import { ThemeMenuButton } from '../components/ThemeToggle';
import { toast } from '../components/ToastProvider';
import { MatlabEditor } from '../components/workspace/MatlabEditor';
import { formatMatlabCode } from '../components/workspace/matlabLanguage';
import {
  ConsolePanel,
  type ConsoleTabId,
} from '../components/workspace/ConsolePanel';
import { CheckList, VerdictBanner } from '../components/workspace/GradingView';

const MOBILE_SYMBOLS = [';', '(', ')', '[', ']', '.', '*', '^', "'", ':', '=', '%'];

const SHORTCUT_ITEMS: Array<{ keys: string; desc: string }> = [
  { keys: 'Ctrl/⌘ Enter', desc: 'Chạy mã trong trình duyệt' },
  { keys: 'Ctrl/⌘ Shift Enter', desc: 'Nộp bài chấm trên máy chủ' },
  { keys: 'Esc', desc: 'Dừng chạy / đóng hộp thoại' },
  { keys: 'Ctrl/⌘ /', desc: 'Bật/tắt chú thích (%)' },
  { keys: 'Ctrl/⌘ Shift F', desc: 'Định dạng code' },
  { keys: 'Alt ← / Alt →', desc: 'Bài trước / bài sau' },
  { keys: 'F11', desc: 'Chế độ tập trung' },
  { keys: 'Ctrl/⌘ J', desc: 'Thu gọn / mở console' },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ProblemWorkspacePage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  // Workspace defaults to dark mode (SPEC 4.1) unless user switches theme
  const themePreference = useThemeStore((s) => s.preference);
  const setThemePreference = useThemeStore((s) => s.setPreference);
  const setWorkspaceOverride = useThemeStore((s) => s.setWorkspaceOverride);
  useEffect(() => {
    setWorkspaceOverride('dark');
    return () => setWorkspaceOverride(null);
  }, [setWorkspaceOverride]);

  const fontSize = useWorkspaceStore((s) => s.fontSize);
  const setFontSize = useWorkspaceStore((s) => s.setFontSize);
  const focusMode = useWorkspaceStore((s) => s.focusMode);
  const toggleFocusMode = useWorkspaceStore((s) => s.toggleFocusMode);
  const setFocusMode = useWorkspaceStore((s) => s.setFocusMode);
  const consoleCollapsed = useWorkspaceStore((s) => s.consoleCollapsed);
  const toggleConsoleCollapsed = useWorkspaceStore((s) => s.toggleConsoleCollapsed);
  const setConsoleCollapsed = useWorkspaceStore((s) => s.setConsoleCollapsed);

  // Queries
  const {
    data: problem,
    isLoading: loadingProblem,
    isError: problemError,
  } = useQuery({
    queryKey: ['problem', slug],
    queryFn: () => api.getProblem(slug),
    enabled: Boolean(slug),
  });

  const { data: draft, isFetched: draftFetched } = useQuery({
    queryKey: ['draft', slug],
    queryFn: () => api.getDraft(slug),
    enabled: Boolean(slug),
  });

  const { data: submissionsList, refetch: refetchSubmissions } = useQuery({
    queryKey: ['problem-submissions', slug],
    queryFn: () => api.listProblemSubmissions(slug),
    enabled: Boolean(slug),
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: problemList } = useQuery({
    queryKey: ['problems', 'drawer'],
    queryFn: () => api.listProblems({}),
    enabled: drawerOpen,
    staleTime: 60_000,
  });

  // Editor state
  const [code, setCode] = useState('');
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState<string>('main.m');
  const [draftState, setDraftState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const hydratedSlugRef = useRef<string | null>(null);
  const insertSymbolRef = useRef<((text: string) => void) | null>(null);

  // Left & console panel state
  const [leftTab, setLeftTab] = useState<'statement' | 'solution' | 'submissions'>('statement');
  const [consoleTab, setConsoleTab] = useState<ConsoleTabId>('command');
  const [mobileView, setMobileView] = useState<'statement' | 'editor' | 'console'>('editor');
  const [tabletView, setTabletView] = useState<'statement' | 'code'>('code');
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;

  // Runner & grading state
  const runnerRef = useRef<MatlabWorkerRunner | null>(null);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [commandTranscript, setCommandTranscript] = useState('');
  const [inputs, setInputs] = useState<string[]>(['']);
  const [submitting, setSubmitting] = useState(false);
  const [latestSubmission, setLatestSubmission] = useState<Submission | null>(null);

  // Dialogs & widgets
  const [unlockSolutionConfirm, setUnlockSolutionConfirm] = useState(false);
  const [unlockingSolution, setUnlockingSolution] = useState(false);
  const [unlockingHint, setUnlockingHint] = useState<number | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [loadingSubDetail, setLoadingSubDetail] = useState(false);

  // Optional stopwatch timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Responsive listener
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Worker lifecycle
  useEffect(() => {
    const runner = new MatlabWorkerRunner();
    runnerRef.current = runner;
    return () => {
      runner.dispose();
      runnerRef.current = null;
    };
  }, []);

  // Reset per-problem UI state on slug change
  useEffect(() => {
    hydratedSlugRef.current = null;
    setActiveFile('main.m');
    setLeftTab('statement');
    setRunResult(null);
    setCommandTranscript('');
    setLatestSubmission(null);
    setInputs(['']);
    setDraftState('saved');
    setFocusMode(false);
  }, [slug, setFocusMode]);

  // Hydrate code & files from draft / starter once loaded
  useEffect(() => {
    if (!problem || !draftFetched || hydratedSlugRef.current === problem.slug) return;
    hydratedSlugRef.current = problem.slug;

    const initialFiles: Record<string, string> = {};
    for (const fname of problem.functionFiles) {
      initialFiles[fname] = draft?.files?.[fname] ?? `function out = ${fname.replace(/\.m$/, '')}()\n    \nend\n`;
    }
    if (draft?.files) {
      for (const [k, v] of Object.entries(draft.files)) {
        initialFiles[k] = v;
      }
    }

    setCode(draft?.code ?? problem.starter);
    setFiles(initialFiles);
    setDraftState('saved');
  }, [problem, draft, draftFetched]);

  // Debounced draft auto-save
  useEffect(() => {
    if (!problem || hydratedSlugRef.current !== problem.slug) return;
    if (draftState !== 'dirty') return;

    const timer = setTimeout(async () => {
      setDraftState('saving');
      try {
        await api.saveDraft(problem.slug, { code, files });
        setDraftState('saved');
      } catch {
        setDraftState('dirty');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [problem, code, files, draftState]);

  const currentFileValue = activeFile === 'main.m' ? code : (files[activeFile] ?? '');

  const handleCodeChange = useCallback(
    (next: string) => {
      if (activeFile === 'main.m') {
        setCode(next);
      } else {
        setFiles((prev) => ({ ...prev, [activeFile]: next }));
      }
      setDraftState('dirty');
    },
    [activeFile],
  );

  const showInputTab = useMemo(() => {
    if (problem?.usesInput) return true;
    return /\binput\s*\(/.test(code);
  }, [problem?.usesInput, code]);

  const handleRun = useCallback(async () => {
    const runner = runnerRef.current;
    if (!runner || running) return;

    setRunning(true);
    setConsoleCollapsed(false);
    if (isMobile) setMobileView('console');
    if (isTablet) setTabletView('code');

    const res = await runner.runScript(code, {
      files,
      inputs: showInputTab ? inputs.filter((s) => s.trim().length > 0) : undefined,
    });

    setRunning(false);
    setRunResult(res);
    setCommandTranscript(res.output || (res.ok ? '(Không có kết quả in ra)' : ''));

    // SPEC 5.3: after Run, open Figure if figures exist, else Command Window
    if (res.figures.length > 0) {
      setConsoleTab('figure');
    } else {
      setConsoleTab('command');
    }
  }, [code, files, inputs, showInputTab, running, setConsoleCollapsed, isMobile, isTablet]);

  const handleStop = useCallback(() => {
    runnerRef.current?.stop();
    setRunning(false);
  }, []);

  const handleExecuteCommand = useCallback(
    async (cmd: string) => {
      const runner = runnerRef.current;
      if (!runner || running) return;
      setRunning(true);
      const res = await runner.runCommand(cmd, { files });
      setRunning(false);
      setRunResult(res);
      setCommandTranscript((prev) => {
        const prefix = prev ? `${prev}\n` : '';
        const body = res.error ? res.error.message : res.output;
        return `${prefix}>> ${cmd}\n${body}`.trimEnd();
      });
    },
    [files, running],
  );

  const handleSubmit = useCallback(async () => {
    if (!problem || submitting) return;
    setSubmitting(true);
    setConsoleCollapsed(false);
    setConsoleTab('grade');
    if (isMobile) setMobileView('console');
    if (isTablet) setTabletView('code');

    try {
      const sub = await api.submit({ slug: problem.slug, code, files });
      setLatestSubmission(sub);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['problem', problem.slug] }),
        queryClient.invalidateQueries({ queryKey: ['problems'] }),
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        refetchSubmissions(),
      ]);

      if (sub.result?.verdict === 'accepted') {
        toast({
          title:
            sub.xpAwarded > 0
              ? `Đúng rồi! +${sub.xpAwarded} XP`
              : 'Đúng rồi! 10/10 điểm',
          variant: 'ok',
        });
      }
    } catch (err) {
      toast({
        title: 'Không thể nộp bài',
        description:
          err instanceof ApiClientError ? err.message : 'Vui lòng thử lại sau.',
        variant: 'bad',
      });
    } finally {
      setSubmitting(false);
    }
  }, [
    problem,
    submitting,
    code,
    files,
    queryClient,
    refetchSubmissions,
    setConsoleCollapsed,
    isMobile,
    isTablet,
  ]);

  const handleUnlockHint = async (level: 1 | 2 | 3) => {
    if (!problem) return;
    setUnlockingHint(level);
    try {
      await api.unlockHint(problem.slug, level);
      await queryClient.invalidateQueries({ queryKey: ['problem', problem.slug] });
      toast({ title: `Đã mở Gợi ý ${level}`, variant: 'default' });
    } catch (err) {
      toast({
        title: 'Không thể mở gợi ý',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setUnlockingHint(null);
    }
  };

  const handleUnlockSolution = async () => {
    if (!problem) return;
    setUnlockingSolution(true);
    try {
      await api.unlockSolution(problem.slug);
      await queryClient.invalidateQueries({ queryKey: ['problem', problem.slug] });
      setUnlockSolutionConfirm(false);
      toast({ title: 'Đã mở lời giải mẫu', variant: 'default' });
    } catch (err) {
      toast({
        title: 'Không thể mở lời giải',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setUnlockingSolution(false);
    }
  };

  const handleResetStarter = () => {
    if (!problem) return;
    setCode(problem.starter);
    const resetFiles: Record<string, string> = {};
    for (const fname of problem.functionFiles) {
      resetFiles[fname] = `function out = ${fname.replace(/\.m$/, '')}()\n    \nend\n`;
    }
    setFiles(resetFiles);
    setDraftState('dirty');
    setResetConfirmOpen(false);
    toast({ title: 'Đã khôi phục mã nguồn ban đầu' });
  };

  const handleFormat = () => {
    handleCodeChange(formatMatlabCode(currentFileValue));
  };

  const handleRandomNav = async () => {
    try {
      const list = await api.listProblems({});
      const others = list.items.filter((p) => p.slug !== slug);
      const pool = others.length > 0 ? others : list.items;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (picked) navigate(`/problems/${picked.slug}`);
    } catch {
      // ignore
    }
  };

  const openSubmissionDetail = async (id: string) => {
    setLoadingSubDetail(true);
    try {
      const detail = await api.getSubmission(id);
      setSelectedSubmission(detail);
    } catch (err) {
      toast({
        title: 'Không thể tải bài nộp',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      setLoadingSubDetail(false);
    }
  };

  // Global keyboard shortcuts (SPEC 12)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) {
          void handleSubmit();
        } else {
          void handleRun();
        }
        return;
      }

      if (e.key === 'Escape' && running) {
        e.preventDefault();
        handleStop();
        return;
      }

      if (e.key === 'F11') {
        e.preventDefault();
        toggleFocusMode();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        toggleConsoleCollapsed();
        return;
      }

      if (e.altKey && e.key === 'ArrowLeft' && problem?.prevSlug) {
        e.preventDefault();
        navigate(`/problems/${problem.prevSlug}`);
        return;
      }

      if (e.altKey && e.key === 'ArrowRight' && problem?.nextSlug) {
        e.preventDefault();
        navigate(`/problems/${problem.nextSlug}`);
        return;
      }

      if (e.key === '?' && !inInput) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleRun,
    handleSubmit,
    handleStop,
    running,
    toggleFocusMode,
    toggleConsoleCollapsed,
    problem?.prevSlug,
    problem?.nextSlug,
    navigate,
  ]);

  if (loadingProblem) {
    return (
      <div className="workspace-root" style={{ padding: 24, gap: 16 }}>
        <Skeleton height={40} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 16, flex: 1 }}>
          <Skeleton height="100%" />
          <Skeleton height="100%" />
        </div>
      </div>
    );
  }

  if (problemError || !problem) {
    return (
      <div className="workspace-root" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <EmptyState
          icon={<BookOpen size={30} strokeWidth={1.5} />}
          title="Không tìm thấy bài tập"
          description="Bài tập có thể đã bị xóa hoặc đường dẫn không đúng."
          action={
            <Button variant="primary" onClick={() => navigate('/problems')}>
              Về ngân hàng bài
            </Button>
          }
        />
      </div>
    );
  }

  const fileNames = ['main.m', ...problem.functionFiles];

  const leftPanel = (
    <Tabs.Root
      value={leftTab}
      onValueChange={(v) => setLeftTab(v as typeof leftTab)}
      className="pane-surface"
    >
      <Tabs.List className="tabs-list">
        <Tabs.Trigger value="statement" className="tabs-trigger">
          <BookOpen size={14} strokeWidth={1.75} />
          Đề bài
        </Tabs.Trigger>
        <Tabs.Trigger value="solution" className="tabs-trigger">
          {problem.solutionMd ? (
            <Lightbulb size={14} strokeWidth={1.75} />
          ) : (
            <Lock size={14} strokeWidth={1.75} />
          )}
          Lời giải
        </Tabs.Trigger>
        <Tabs.Trigger value="submissions" className="tabs-trigger">
          <History size={14} strokeWidth={1.75} />
          Bài nộp
          {submissionsList && submissionsList.length > 0 && (
            <span className="tabs-badge">{submissionsList.length}</span>
          )}
        </Tabs.Trigger>
      </Tabs.List>

      <div className="pane-scroll">
        {/* Đề bài */}
        <Tabs.Content value="statement">
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <StatusIcon status={problem.status} />
              <h1 style={{ margin: 0, fontSize: 20, lineHeight: '28px', fontWeight: 700 }}>
                {problem.number}. {problem.title}
              </h1>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <DifficultyBadge level={problem.level} />
              <span className="badge badge-neutral">{TOPIC_LABELS[problem.topic]}</span>
              {problem.source && (
                <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>
                  {problem.source}
                </span>
              )}
              {problem.bestScore !== null && (
                <span className="badge badge-ok tabular-nums">
                  Điểm cao nhất: {problem.bestScore}/10
                </span>
              )}
            </div>
          </div>

          <MarkdownView content={problem.statementMd} />

          {/* Kết quả mong đợi & Gợi ý 1..3 */}
          <div style={{ marginTop: 20 }}>
            <Accordion.Root type="multiple" defaultValue={['expected']}>
              {problem.expectedMd && (
                <Accordion.Item value="expected" className="accordion-item">
                  <Accordion.Header style={{ margin: 0 }}>
                    <Accordion.Trigger className="accordion-trigger">
                      <span>Kết quả mong đợi</span>
                      <ChevronDown size={15} strokeWidth={1.75} />
                    </Accordion.Trigger>
                  </Accordion.Header>
                  <Accordion.Content className="accordion-content">
                    <MarkdownView content={problem.expectedMd} />
                  </Accordion.Content>
                </Accordion.Item>
              )}

              {problem.hints.map((hint, idx) => {
                const prevUnlocked = idx === 0 || Boolean(problem.hints[idx - 1]?.unlocked);
                return (
                  <Accordion.Item
                    key={hint.level}
                    value={`hint-${hint.level}`}
                    className="accordion-item"
                  >
                    <Accordion.Header style={{ margin: 0 }}>
                      <Accordion.Trigger className="accordion-trigger">
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {hint.unlocked ? (
                            <Lightbulb size={14} strokeWidth={1.75} style={{ color: 'var(--warn)' }} />
                          ) : (
                            <Lock size={14} strokeWidth={1.75} style={{ color: 'var(--text-3)' }} />
                          )}
                          <span>
                            Gợi ý {hint.level} · {hint.title}
                          </span>
                          {!hint.unlocked && (
                            <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>
                              (−20% XP)
                            </span>
                          )}
                        </span>
                        <ChevronDown size={15} strokeWidth={1.75} />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="accordion-content">
                      {hint.unlocked && hint.body ? (
                        <MarkdownView content={hint.body} />
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ color: 'var(--text-2)' }}>
                            {prevUnlocked
                              ? 'Mở gợi ý này sẽ giảm 20% XP nhận được khi giải đúng lần đầu (sàn 40%).'
                              : `Bạn cần mở Gợi ý ${hint.level - 1} trước.`}
                          </div>
                          <div>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={!prevUnlocked}
                              loading={unlockingHint === hint.level}
                              onClick={() => handleUnlockHint(hint.level)}
                            >
                              Mở Gợi ý {hint.level}
                            </Button>
                          </div>
                        </div>
                      )}
                    </Accordion.Content>
                  </Accordion.Item>
                );
              })}
            </Accordion.Root>
          </div>

          {/* Public checks overview */}
          {problem.publicChecks.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <h2 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 8px 0', color: 'var(--text-2)' }}>
                Tiêu chí chấm ({problem.publicChecks.length})
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {problem.publicChecks.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--surface-2)',
                      fontSize: 13,
                    }}
                  >
                    <span>{c.label}</span>
                    <span className="font-mono tabular-nums" style={{ color: 'var(--text-2)', fontSize: 12 }}>
                      {c.maxScore} điểm
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Tabs.Content>

        {/* Lời giải */}
        <Tabs.Content value="solution">
          {problem.solutionMd ? (
            <div>
              {problem.solutionSeen && problem.status !== 'solved' && (
                <div className="alert alert-warn" style={{ marginBottom: 14 }}>
                  Bạn đã mở lời giải trước khi giải đúng nên bài này sẽ không được cộng XP.
                </div>
              )}
              <MarkdownView content={problem.solutionMd} />
            </div>
          ) : (
            <EmptyState
              icon={<Lock size={28} strokeWidth={1.5} />}
              title="Lời giải đang khóa"
              description="Xem lời giải thì bài này không được cộng XP. Thử mở thêm một gợi ý trước nhé?"
              action={
                <Button
                  variant="secondary"
                  onClick={() => setUnlockSolutionConfirm(true)}
                >
                  Xem lời giải
                </Button>
              }
            />
          )}
        </Tabs.Content>

        {/* Bài nộp */}
        <Tabs.Content value="submissions">
          {!submissionsList || submissionsList.length === 0 ? (
            <EmptyState
              icon={<History size={28} strokeWidth={1.5} />}
              title="Chưa có lượt nộp nào"
              description="Nhấn Nộp bài để lưu lịch sử chấm của bạn tại đây."
            />
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Kết quả</th>
                    <th>Điểm</th>
                  </tr>
                </thead>
                <tbody>
                  {submissionsList.map((s) => {
                    const cls =
                      s.verdict === 'accepted'
                        ? 'badge-ok'
                        : s.verdict === 'partial' || s.verdict === 'requirement'
                          ? 'badge-warn'
                          : 'badge-bad';
                    return (
                      <tr
                        key={s.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => openSubmissionDetail(s.id)}
                      >
                        <td className="font-mono tabular-nums" style={{ color: 'var(--text-2)' }}>
                          {formatDateTime(s.createdAt)}
                        </td>
                        <td>
                          {s.verdict ? (
                            <span className={`badge ${cls}`}>
                              {VERDICT_LABELS[s.verdict]}
                            </span>
                          ) : (
                            <span className="badge badge-neutral">Đang chấm</span>
                          )}
                        </td>
                        <td className="font-mono tabular-nums" style={{ fontWeight: 600 }}>
                          {s.score !== null ? `${s.score}/10` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Tabs.Content>
      </div>
    </Tabs.Root>
  );

  const editorPanel = (
    <div className="pane-surface">
      <div className="editor-header">
        <div className="file-tabs" role="tablist" aria-label="Tệp mã nguồn">
          {fileNames.map((fname) => (
            <button
              key={fname}
              type="button"
              role="tab"
              aria-selected={activeFile === fname}
              className={`file-tab ${activeFile === fname ? 'file-tab-active' : ''}`}
              onClick={() => setActiveFile(fname)}
            >
              <FileCode2 size={14} strokeWidth={1.75} />
              {fname}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <IconButton
            aria-label="Định dạng code"
            tooltip="Định dạng code (Ctrl Shift F)"
            size="sm"
            onClick={handleFormat}
          >
            <Sparkles size={15} strokeWidth={1.75} />
          </IconButton>
          <IconButton
            aria-label="Khôi phục code ban đầu"
            tooltip="Làm lại từ đầu"
            size="sm"
            onClick={() => setResetConfirmOpen(true)}
          >
            <RotateCcw size={15} strokeWidth={1.75} />
          </IconButton>
          <IconButton
            aria-label={focusMode ? 'Thoát chế độ tập trung' : 'Chế độ tập trung'}
            tooltip="Chế độ tập trung (F11)"
            size="sm"
            onClick={toggleFocusMode}
          >
            {focusMode ? (
              <Minimize2 size={15} strokeWidth={1.75} />
            ) : (
              <Maximize2 size={15} strokeWidth={1.75} />
            )}
          </IconButton>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="icon-btn icon-btn-sm"
                aria-label="Tùy chọn editor"
              >
                <MoreHorizontal size={16} strokeWidth={1.75} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="dropdown-content" align="end" sideOffset={6}>
                <DropdownMenu.Label className="dropdown-label">
                  Cỡ chữ ({fontSize}px)
                </DropdownMenu.Label>
                <DropdownMenu.Item
                  className="dropdown-item"
                  onSelect={() => setFontSize(fontSize + 1)}
                >
                  Tăng cỡ chữ
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="dropdown-item"
                  onSelect={() => setFontSize(fontSize - 1)}
                >
                  Giảm cỡ chữ
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="dropdown-separator" />
                <DropdownMenu.Item
                  className="dropdown-item"
                  onSelect={() => setShortcutsOpen(true)}
                >
                  <Keyboard size={14} strokeWidth={1.75} />
                  Phím tắt (?)
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      <MatlabEditor
        value={currentFileValue}
        onChange={handleCodeChange}
        fontSize={fontSize}
        onCursorChange={setCursor}
        onRun={() => void handleRun()}
        onSubmit={() => void handleSubmit()}
        insertSymbolRef={insertSymbolRef}
      />

      <div className="mobile-symbol-bar" aria-label="Phím ký hiệu MATLAB">
        {MOBILE_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            className="mobile-symbol-btn"
            onClick={() => insertSymbolRef.current?.(sym)}
          >
            {sym}
          </button>
        ))}
      </div>
    </div>
  );

  const consolePanel = (
    <ConsolePanel
      activeTab={consoleTab}
      onTabChange={setConsoleTab}
      runResult={runResult}
      commandTranscript={commandTranscript}
      onExecuteCommand={(cmd) => void handleExecuteCommand(cmd)}
      running={running}
      submission={latestSubmission}
      submitting={submitting}
      figures={runResult?.figures ?? []}
      workspace={runResult?.workspace ?? []}
      showInputTab={showInputTab}
      inputs={inputs}
      onInputsChange={setInputs}
      collapsed={consoleCollapsed}
      onToggleCollapsed={toggleConsoleCollapsed}
      nextSlug={problem.nextSlug}
      onGoNext={
        problem.nextSlug ? () => navigate(`/problems/${problem.nextSlug}`) : undefined
      }
      onOpenSolution={() => {
        setLeftTab('solution');
        if (isMobile) setMobileView('statement');
        if (isTablet) setTabletView('statement');
      }}
    />
  );

  const rightPanel = (
    <SplitPane
      direction="vertical"
      storageKey="mlab_split_v"
      defaultRatio={0.62}
      minRatio={0.25}
      maxRatio={0.85}
      first={editorPanel}
      second={consolePanel}
      secondCollapsed={consoleCollapsed}
    />
  );

  return (
    <div className="workspace-root">
      {/* Top 48px bar (hidden in focusMode) */}
      {!focusMode && (
        <header className="workspace-topbar">
          <div className="workspace-topbar-left">
            <Link
              to="/problems"
              className="brand-link"
              style={{ marginRight: 0 }}
              aria-label="Về ngân hàng bài"
            >
              <span className="brand-mark" aria-hidden="true">
                <Terminal size={15} strokeWidth={2} />
              </span>
            </Link>

            {isMobile ? (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    aria-label="Menu điều hướng bài tập"
                  >
                    <MoreHorizontal size={18} strokeWidth={1.75} />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className="dropdown-content"
                    align="start"
                    sideOffset={6}
                  >
                    <DropdownMenu.Item
                      className="dropdown-item"
                      onSelect={() => setDrawerOpen(true)}
                    >
                      <List size={15} strokeWidth={1.75} />
                      Danh sách bài
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className="dropdown-item"
                      disabled={!problem.prevSlug}
                      onSelect={() =>
                        problem.prevSlug && navigate(`/problems/${problem.prevSlug}`)
                      }
                    >
                      <ChevronLeft size={15} strokeWidth={1.75} />
                      Bài trước
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className="dropdown-item"
                      disabled={!problem.nextSlug}
                      onSelect={() =>
                        problem.nextSlug && navigate(`/problems/${problem.nextSlug}`)
                      }
                    >
                      <ChevronRight size={15} strokeWidth={1.75} />
                      Bài tiếp theo
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className="dropdown-item"
                      onSelect={() => void handleRandomNav()}
                    >
                      <Shuffle size={15} strokeWidth={1.75} />
                      Bài ngẫu nhiên
                    </DropdownMenu.Item>
                    <DropdownMenu.Separator className="dropdown-separator" />
                    <DropdownMenu.Label className="dropdown-label">
                      Giao diện
                    </DropdownMenu.Label>
                    {(
                      [
                        { value: 'light', label: 'Sáng', icon: Sun },
                        { value: 'dark', label: 'Tối', icon: Moon },
                        { value: 'system', label: 'Theo hệ thống', icon: Monitor },
                      ] as Array<{ value: ThemePreference; label: string; icon: typeof Sun }>
                    ).map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <DropdownMenu.Item
                          key={opt.value}
                          className="dropdown-item"
                          onSelect={() => {
                            setWorkspaceOverride(null);
                            setThemePreference(opt.value);
                          }}
                        >
                          <Icon size={15} strokeWidth={1.75} />
                          <span style={{ flex: 1 }}>{opt.label}</span>
                          {themePreference === opt.value && (
                            <Check size={14} strokeWidth={2} />
                          )}
                        </DropdownMenu.Item>
                      );
                    })}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<List size={15} strokeWidth={1.75} />}
                  onClick={() => setDrawerOpen(true)}
                >
                  Danh sách
                </Button>

                <IconButton
                  aria-label="Bài trước"
                  tooltip="Bài trước (Alt ←)"
                  size="sm"
                  disabled={!problem.prevSlug}
                  onClick={() =>
                    problem.prevSlug && navigate(`/problems/${problem.prevSlug}`)
                  }
                >
                  <ChevronLeft size={16} strokeWidth={1.75} />
                </IconButton>

                <IconButton
                  aria-label="Bài tiếp theo"
                  tooltip="Bài tiếp theo (Alt →)"
                  size="sm"
                  disabled={!problem.nextSlug}
                  onClick={() =>
                    problem.nextSlug && navigate(`/problems/${problem.nextSlug}`)
                  }
                >
                  <ChevronRight size={16} strokeWidth={1.75} />
                </IconButton>

                <IconButton
                  aria-label="Chọn bài ngẫu nhiên"
                  tooltip="Bài ngẫu nhiên"
                  size="sm"
                  onClick={() => void handleRandomNav()}
                >
                  <Shuffle size={15} strokeWidth={1.75} />
                </IconButton>

                {/* Tablet 768–1023px: Đề bài / Code tab switcher in top bar (SPEC 5.3) */}
                {isTablet && (
                  <div
                    className="workspace-tablet-switch"
                    role="tablist"
                    aria-label="Chuyển Đề bài và Code"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tabletView === 'statement'}
                      className={`workspace-tablet-tab ${
                        tabletView === 'statement' ? 'active' : ''
                      }`}
                      onClick={() => setTabletView('statement')}
                    >
                      Đề bài
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tabletView === 'code'}
                      className={`workspace-tablet-tab ${
                        tabletView === 'code' ? 'active' : ''
                      }`}
                      onClick={() => setTabletView('code')}
                    >
                      Code
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="workspace-topbar-center">
            {running ? (
              <Button
                size="sm"
                variant="danger"
                icon={<Square size={13} strokeWidth={2} />}
                onClick={handleStop}
              >
                Dừng
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                icon={<Play size={14} strokeWidth={1.75} />}
                onClick={() => void handleRun()}
                title="Chạy trong trình duyệt (Ctrl Enter)"
              >
                Chạy
              </Button>
            )}

            <Button
              size="sm"
              variant="primary"
              loading={submitting}
              icon={<Send size={14} strokeWidth={1.75} />}
              onClick={() => void handleSubmit()}
              title="Nộp bài chấm trên máy chủ (Ctrl Shift Enter)"
            >
              Nộp bài
            </Button>
          </div>

          {!isMobile && (
            <div className="workspace-topbar-right">
              <button
                type="button"
                className="stat-pill"
                style={{ border: '1px solid var(--border)', cursor: 'pointer' }}
                onClick={() => setTimerRunning((v) => !v)}
                onDoubleClick={() => {
                  setTimerRunning(false);
                  setElapsedSec(0);
                }}
                title="Bấm để bật/tạm dừng đồng hồ, nhấp đúp để đặt lại"
                aria-label="Đồng hồ bấm giờ"
              >
                <Clock size={13} strokeWidth={1.75} />
                {formatTimer(elapsedSec)}
              </button>

              {me && !isTablet && (
                <span className="stat-pill stat-pill-brand">
                  <Zap size={13} strokeWidth={1.75} />
                  {me.xp} XP
                </span>
              )}

              <ThemeMenuButton />
            </div>
          )}
        </header>
      )}

      {/* Mobile < 768px: 3-tab switcher (Đề · Code · Kết quả) per SPEC 5.3 */}
      {isMobile && (
        <div className="workspace-mobile-tabs" role="tablist" aria-label="Chuyển vùng làm việc">
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'statement'}
            className={`workspace-mobile-tab ${mobileView === 'statement' ? 'active' : ''}`}
            onClick={() => setMobileView('statement')}
          >
            Đề
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'editor'}
            className={`workspace-mobile-tab ${mobileView === 'editor' ? 'active' : ''}`}
            onClick={() => setMobileView('editor')}
          >
            Code
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'console'}
            className={`workspace-mobile-tab ${mobileView === 'console' ? 'active' : ''}`}
            onClick={() => {
              setConsoleCollapsed(false);
              setMobileView('console');
            }}
          >
            Kết quả
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="workspace-body">
        {isMobile ? (
          <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            {mobileView === 'statement' && leftPanel}
            {mobileView === 'editor' && editorPanel}
            {mobileView === 'console' && consolePanel}
          </div>
        ) : isTablet ? (
          <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            {tabletView === 'statement' ? leftPanel : rightPanel}
          </div>
        ) : focusMode ? (
          rightPanel
        ) : (
          <SplitPane
            direction="horizontal"
            storageKey="mlab_split_h"
            defaultRatio={0.42}
            minRatio={0.25}
            maxRatio={0.65}
            first={leftPanel}
            second={rightPanel}
          />
        )}
      </div>

      {/* Bottom 24px Status Bar */}
      <footer className="workspace-statusbar">
        <div className="workspace-statusbar-group">
          <span>
            {draftState === 'saving'
              ? 'Đang lưu nháp...'
              : draftState === 'dirty'
                ? 'Chưa lưu nháp'
                : 'Đã lưu nháp'}
          </span>
          <span className="tabular-nums">
            Dòng {cursor.line}, Cột {cursor.col}
          </span>
        </div>
        <div className="workspace-statusbar-group">
          <span>Engine {ENGINE_VERSION}</span>
          {runResult && (
            <span className="tabular-nums">Chạy {Math.round(runResult.durationMs)} ms</span>
          )}
        </div>
      </footer>

      {/* Problem List Drawer */}
      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="drawer-content" aria-describedby={undefined}>
            <div
              className="dialog-header"
              style={{
                padding: '14px 16px',
                marginBottom: 0,
                borderBottom: '1px solid var(--border)',
              }}
            >
              <Dialog.Title className="dialog-title" style={{ fontSize: 16 }}>
                Danh sách bài tập
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
              {(problemList?.items ?? []).map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  className="dropdown-item"
                  style={{
                    width: '100%',
                    border: 'none',
                    background:
                      item.slug === problem.slug ? 'var(--link-soft)' : 'transparent',
                    textAlign: 'left',
                    marginBottom: 2,
                  }}
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate(`/problems/${item.slug}`);
                  }}
                >
                  <StatusIcon status={item.status} />
                  <span style={{ flex: 1, fontWeight: item.slug === problem.slug ? 600 : 400 }}>
                    {item.number}. {item.title}
                  </span>
                  <DifficultyBadge level={item.level} />
                </button>
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Unlock Solution Confirmation */}
      <Dialog.Root open={unlockSolutionConfirm} onOpenChange={setUnlockSolutionConfirm}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Mở lời giải mẫu?</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Xem lời giải thì bài này không được cộng XP. Thử mở thêm một gợi ý trước nhé?
            </Dialog.Description>
            <div className="dialog-footer">
              <Dialog.Close asChild>
                <Button variant="ghost">Quay lại làm tiếp</Button>
              </Dialog.Close>
              <Button
                variant="primary"
                loading={unlockingSolution}
                onClick={() => void handleUnlockSolution()}
              >
                Vẫn xem lời giải
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Reset Starter Confirmation */}
      <Dialog.Root open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Khôi phục mã ban đầu?</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="dialog-desc">
              Mã bạn đang viết sẽ bị thay bằng khung mã ban đầu của bài tập này.
            </Dialog.Description>
            <div className="dialog-footer">
              <Dialog.Close asChild>
                <Button variant="ghost">Hủy</Button>
              </Dialog.Close>
              <Button variant="danger" onClick={handleResetStarter}>
                Khôi phục
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Shortcuts Dialog */}
      <Dialog.Root open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content" aria-describedby={undefined}>
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Phím tắt</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SHORTCUT_ITEMS.map((item) => (
                <div
                  key={item.keys}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 13,
                    padding: '4px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <span>{item.desc}</span>
                  <span className="kbd">{item.keys}</span>
                </div>
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Submission Detail Dialog */}
      <Dialog.Root
        open={selectedSubmission !== null || loadingSubDetail}
        onOpenChange={(open) => {
          if (!open) setSelectedSubmission(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content
            className="dialog-content dialog-content-lg"
            aria-describedby={undefined}
          >
            <div className="dialog-header">
              <Dialog.Title className="dialog-title">Chi tiết lần nộp</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Đóng">
                  <X size={17} strokeWidth={1.75} />
                </button>
              </Dialog.Close>
            </div>
            {loadingSubDetail ? (
              <Skeleton height={120} />
            ) : (
              selectedSubmission && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {selectedSubmission.result && (
                    <>
                      <VerdictBanner
                        result={selectedSubmission.result}
                        xpAwarded={selectedSubmission.xpAwarded}
                      />
                      <CheckList checks={selectedSubmission.result.checks} />
                    </>
                  )}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 600 }}>Mã đã nộp</span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setCode(selectedSubmission.code);
                          setFiles((prev) => ({ ...prev, ...selectedSubmission.files }));
                          setDraftState('dirty');
                          setSelectedSubmission(null);
                          toast({ title: 'Đã đưa mã vào editor' });
                        }}
                      >
                        Mở trong editor
                      </Button>
                    </div>
                    <pre
                      className="console-output"
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        maxHeight: 240,
                        overflow: 'auto',
                      }}
                    >
                      {selectedSubmission.code}
                    </pre>
                  </div>
                </div>
              )
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
