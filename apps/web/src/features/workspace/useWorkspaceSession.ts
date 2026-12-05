import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { EngineError, RunResult } from '@mlab/engine';
import type { Submission } from '@mlab/schemas';
import { toast } from '../../components/ToastProvider';
import type { ConsoleTabId } from '../../components/workspace/ConsolePanel';
import { ME_QUERY_KEY, useMe } from '../../hooks/useAuth';
import { api, ApiClientError } from '../../lib/api';
import { MatlabWorkerRunner } from '../../lib/matlabRunner';
import { useThemeStore } from '../../stores/themeStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useWorkspaceDocument } from './useWorkspaceDocument';
import { useWorkspaceShortcuts } from './useWorkspaceShortcuts';

export type MobileView = 'statement' | 'editor' | 'console';
export type TabletView = 'statement' | 'code';
export type ProblemTab = 'statement' | 'solution' | 'submissions' | 'ai';

export function useWorkspaceSession() {
  const { slug = '' } = useParams();
  const { hash } = useLocation();
  const openTutor = hash === '#ai-tutor';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  // Workspace defaults to dark mode (SPEC 4.1) unless user switches theme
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
    error: problemErrorObj,
  } = useQuery({
    queryKey: ['problem', slug],
    queryFn: () => api.getProblem(slug),
    enabled: Boolean(slug),
    retry: (failureCount, err) =>
      !(err instanceof ApiClientError && (err.status === 403 || err.status === 404)) &&
      failureCount < 1,
  });

  const document = useWorkspaceDocument(slug, problem);
  const { code, files, isHydrated, flushDraft } = document;

  const { data: submissionsList } = useQuery({
    queryKey: ['problem-submissions', slug],
    queryFn: () => api.listProblemSubmissions(slug),
    enabled: Boolean(slug && problem),
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: problemList } = useQuery({
    queryKey: ['problems', 'drawer'],
    queryFn: () => api.listProblems({}),
    enabled: drawerOpen,
    staleTime: 60_000,
  });

  // Left & console panel state
  const [leftTab, setLeftTab] = useState<ProblemTab>(openTutor ? 'ai' : 'statement');
  const [consoleTab, setConsoleTab] = useState<ConsoleTabId>('command');
  const [mobileView, setMobileView] = useState<MobileView>(openTutor ? 'statement' : 'editor');
  const [tabletView, setTabletView] = useState<TabletView>(openTutor ? 'statement' : 'code');
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;

  // Runner & grading state
  const runnerRef = useRef<MatlabWorkerRunner | null>(null);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [scriptDiagnostic, setScriptDiagnostic] = useState<{
    slug: string;
    source: string;
    error: EngineError;
  } | null>(null);
  const [commandTranscript, setCommandTranscript] = useState('');
  const [inputs, setInputs] = useState<string[]>(['']);
  const [submitting, setSubmitting] = useState(false);
  const [latestSubmission, setLatestSubmission] = useState<Submission | null>(null);
  const activeSlugRef = useRef(slug);
  activeSlugRef.current = slug;
  const submitLockRef = useRef(false);
  const submitReqIdRef = useRef(0);

  // Dialogs & widgets
  const [unlockSolutionConfirm, setUnlockSolutionConfirm] = useState(false);
  const [unlockingSolution, setUnlockingSolution] = useState(false);
  const [unlockingHint, setUnlockingHint] = useState<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [subDetailOpen, setSubDetailOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [loadingSubDetail, setLoadingSubDetail] = useState(false);
  const subDetailReqRef = useRef(0);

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
    submitReqIdRef.current++;
    submitLockRef.current = false;
    setSubmitting(false);
    subDetailReqRef.current++;
    setSubDetailOpen(false);
    setSelectedSubmission(null);
    setLoadingSubDetail(false);
    setRunResult(null);
    setScriptDiagnostic(null);
    setCommandTranscript('');
    setLatestSubmission(null);
    setInputs(['']);
    setFocusMode(false);
  }, [slug, setFocusMode]);

  useEffect(() => {
    setLeftTab(openTutor ? 'ai' : 'statement');
    if (openTutor) {
      setMobileView('statement');
      setTabletView('statement');
    }
  }, [slug, openTutor]);

  const showInputTab = useMemo(() => {
    if (problem?.usesInput) return true;
    return /\binput\s*\(/.test(code);
  }, [problem?.usesInput, code]);

  const handleRun = useCallback(async () => {
    const runner = runnerRef.current;
    if (!runner || running) return;

    setRunning(true);
    setScriptDiagnostic(null);
    setConsoleTab('command');
    setConsoleCollapsed(false);
    if (isMobile) setMobileView('console');
    if (isTablet) setTabletView('code');

    const res = await runner.runScript(code, {
      files,
      inputs: showInputTab ? inputs.filter((s) => s.trim().length > 0) : undefined,
    });

    setRunning(false);
    setRunResult(res);
    // Engine positions carry no filename, so only link them to an unambiguous source.
    if (res.error?.kind === 'runtime' && res.error.pos && Object.keys(files).length === 0) {
      setScriptDiagnostic({ slug, source: code, error: res.error });
    }
    setCommandTranscript(res.output || (res.ok ? '(Không có kết quả in ra)' : ''));

    // SPEC 5.3: after Run, open Figure if figures exist, else Command Window
    if (res.figures.length > 0) {
      setConsoleTab('figure');
    } else {
      setConsoleTab('command');
    }
  }, [code, files, inputs, showInputTab, running, setConsoleCollapsed, isMobile, isTablet, slug]);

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
    if (!problem || !isHydrated || submitLockRef.current) return;

    const hasAnyCode =
      code.trim().length > 0 ||
      Object.values(files).some((content) => content.trim().length > 0);
    if (!hasAnyCode) {
      toast({
        title: 'Chưa có mã nguồn để nộp',
        description: 'Hãy viết mã MATLAB trước khi nộp bài.',
        variant: 'warn',
      });
      return;
    }

    submitLockRef.current = true;
    const reqId = ++submitReqIdRef.current;
    const targetSlug = problem.slug;

    setSubmitting(true);
    setConsoleCollapsed(false);
    setConsoleTab('grade');
    if (isMobile) setMobileView('console');
    if (isTablet) setTabletView('code');

    // Lưu ngay bản nháp hiện tại để tránh mất code nếu người dùng chuyển bài ngay sau khi nộp
    void flushDraft();

    try {
      const sub = await api.submit({ slug: targetSlug, code, files });
      const isCurrent = reqId === submitReqIdRef.current && activeSlugRef.current === targetSlug;
      if (isCurrent) {
        setLatestSubmission(sub);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['problem', targetSlug] }),
        queryClient.invalidateQueries({ queryKey: ['problem-submissions', targetSlug] }),
        queryClient.invalidateQueries({ queryKey: ['problems'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics'] }),
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
      ]);

      if (isCurrent && sub.result?.verdict === 'accepted') {
        toast({
          title: sub.xpAwarded > 0 ? `Đúng rồi! +${sub.xpAwarded} XP` : 'Đúng rồi! 10/10 điểm',
          variant: 'ok',
        });
      }
    } catch (err) {
      if (reqId === submitReqIdRef.current && activeSlugRef.current === targetSlug) {
        toast({
          title: 'Không thể nộp bài',
          description: err instanceof ApiClientError ? err.message : 'Vui lòng thử lại sau.',
          variant: 'bad',
        });
      }
    } finally {
      if (reqId === submitReqIdRef.current) {
        submitLockRef.current = false;
        setSubmitting(false);
      }
    }
  }, [
    problem,
    isHydrated,
    code,
    files,
    flushDraft,
    queryClient,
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

  const handleRandomNav = async () => {
    try {
      const list = await api.listProblems({});
      const unlocked = list.items.filter((p) => !p.locked);
      const others = unlocked.filter((p) => p.slug !== slug);
      const pool = others.length > 0 ? others : unlocked;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (picked) navigate(`/problems/${picked.slug}`);
    } catch {
      // ignore
    }
  };

  const closeSubmissionDetail = useCallback(() => {
    subDetailReqRef.current++;
    setSubDetailOpen(false);
    setSelectedSubmission(null);
    setLoadingSubDetail(false);
  }, []);

  const openSubmissionDetail = async (id: string) => {
    const reqId = ++subDetailReqRef.current;
    setSubDetailOpen(true);
    setSelectedSubmission(null);
    setLoadingSubDetail(true);
    try {
      const detail = await api.getSubmission(id);
      if (reqId !== subDetailReqRef.current) return;
      setSelectedSubmission(detail);
    } catch (err) {
      if (reqId !== subDetailReqRef.current) return;
      setSubDetailOpen(false);
      toast({
        title: 'Không thể tải bài nộp',
        description: err instanceof ApiClientError ? err.message : undefined,
        variant: 'bad',
      });
    } finally {
      if (reqId === subDetailReqRef.current) {
        setLoadingSubDetail(false);
      }
    }
  };

  useWorkspaceShortcuts({
    problem,
    running,
    handleRun,
    handleStop,
    handleSubmit,
    toggleFocusMode,
    toggleConsoleCollapsed,
    setShortcutsOpen,
  });

  const openSolutionTab = () => {
    setLeftTab('solution');
    setFocusMode(false);
    if (isMobile) setMobileView('statement');
    if (isTablet) setTabletView('statement');
  };

  const changeMobileView = (view: MobileView) => {
    if (view === 'console') setConsoleCollapsed(false);
    setMobileView(view);
  };

  const loadSubmission = (submission: Submission) => {
    document.loadSubmission(submission);
    closeSubmissionDetail();
  };

  return {
    ...document,
    loadSubmission,
    me,
    navigate,
    problem,
    loadingProblem,
    problemError,
    problemErrorObj,
    submissionsList,
    drawerOpen,
    setDrawerOpen,
    problemList,
    handleRandomNav,
    fontSize,
    setFontSize,
    focusMode,
    toggleFocusMode,
    consoleCollapsed,
    toggleConsoleCollapsed,
    leftTab,
    setLeftTab,
    consoleTab,
    setConsoleTab,
    mobileView,
    changeMobileView,
    tabletView,
    setTabletView,
    isMobile,
    isTablet,
    viewportWidth,
    running,
    runResult,
    runtimeError:
      document.activeFile === 'main.m' &&
      scriptDiagnostic?.slug === slug &&
      scriptDiagnostic.source === code
        ? scriptDiagnostic.error
        : undefined,
    commandTranscript,
    inputs,
    setInputs,
    showInputTab,
    submitting,
    latestSubmission,
    handleRun,
    handleStop,
    handleExecuteCommand,
    handleSubmit,
    unlockSolutionConfirm,
    setUnlockSolutionConfirm,
    unlockingSolution,
    unlockingHint,
    handleUnlockHint,
    handleUnlockSolution,
    openSolutionTab,
    shortcutsOpen,
    setShortcutsOpen,
    subDetailOpen,
    selectedSubmission,
    closeSubmissionDetail,
    loadingSubDetail,
    openSubmissionDetail,
  };
}
