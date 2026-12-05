import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProblemDetail, Submission } from '@mlab/schemas';
import { toast } from '../../components/ToastProvider';
import { formatMatlabCode } from '../../components/workspace/matlabLanguage';
import { api } from '../../lib/api';

function starterFileFallback(fname: string): string {
  return `function out = ${fname.replace(/\.m$/, '')}()\n    \nend\n`;
}

export function useWorkspaceDocument(slug: string, problem: ProblemDetail | undefined) {
  const queryClient = useQueryClient();
  const { data: draft, isFetched: draftFetched } = useQuery({
    queryKey: ['draft', slug],
    queryFn: () => api.getDraft(slug),
    enabled: Boolean(slug && problem),
  });

  const [code, setCode] = useState('');
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState<string>('main.m');
  const [draftState, setDraftState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [hydratedSlug, setHydratedSlug] = useState<string | null>(null);
  const hydratedSlugRef = useRef<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const latestDocRef = useRef({ slug, code, files, draftState });
  latestDocRef.current = { slug, code, files, draftState };

  const dirtySnapshotRef = useRef<{
    slug: string;
    code: string;
    files: Record<string, string>;
  } | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Flush unsaved draft when switching problems or unmounting workspace
  useEffect(() => {
    const currentSlug = slug;
    return () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      const snap = dirtySnapshotRef.current;
      if (snap && snap.slug === currentSlug) {
        dirtySnapshotRef.current = null;
        queryClient.setQueryData(['draft', snap.slug], {
          code: snap.code,
          files: snap.files,
        });
        void api.saveDraft(snap.slug, { code: snap.code, files: snap.files }).catch(() => {});
      }
    };
  }, [slug, queryClient]);

  useEffect(() => {
    hydratedSlugRef.current = null;
    setHydratedSlug(null);
    setActiveFile('main.m');
    setDraftState('saved');
  }, [slug]);

  // Hydrate code & files from draft / starter once loaded
  useEffect(() => {
    if (!problem || !draftFetched || hydratedSlugRef.current === problem.slug) return;
    hydratedSlugRef.current = problem.slug;
    setHydratedSlug(problem.slug);

    const initialFiles: Record<string, string> = {};
    for (const fname of problem.functionFiles) {
      initialFiles[fname] =
        draft?.files?.[fname] ?? problem.starterFiles?.[fname] ?? starterFileFallback(fname);
    }
    if (draft?.files) {
      for (const [k, v] of Object.entries(draft.files)) {
        initialFiles[k] = v;
      }
    }

    dirtySnapshotRef.current = null;
    setCode(draft?.code ?? problem.starter);
    setFiles(initialFiles);
    setDraftState('saved');
  }, [problem, draft, draftFetched]);

  const flushDraft = useCallback(async () => {
    const targetSlug = problem?.slug;
    if (!targetSlug || hydratedSlugRef.current !== targetSlug) return;
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const { code: currentCode, files: currentFiles } = latestDocRef.current;
    const snapBefore = dirtySnapshotRef.current;
    setDraftState('saving');
    try {
      await api.saveDraft(targetSlug, { code: currentCode, files: currentFiles });
      queryClient.setQueryData(['draft', targetSlug], { code: currentCode, files: currentFiles });
      if (dirtySnapshotRef.current === snapBefore) {
        dirtySnapshotRef.current = null;
      }
      if (latestDocRef.current.slug === targetSlug) {
        setDraftState(dirtySnapshotRef.current ? 'dirty' : 'saved');
      }
    } catch {
      if (latestDocRef.current.slug === targetSlug) {
        setDraftState('dirty');
      }
    }
  }, [problem?.slug, queryClient]);

  // Debounced draft auto-save
  useEffect(() => {
    if (!problem || hydratedSlugRef.current !== problem.slug) return;
    if (draftState !== 'dirty') return;

    const targetSlug = problem.slug;
    const snap = { slug: targetSlug, code, files };
    dirtySnapshotRef.current = snap;

    saveTimerRef.current = setTimeout(async () => {
      saveTimerRef.current = null;
      setDraftState('saving');
      try {
        await api.saveDraft(targetSlug, { code, files });
        queryClient.setQueryData(['draft', targetSlug], { code, files });
        if (dirtySnapshotRef.current === snap) {
          dirtySnapshotRef.current = null;
        }
        if (latestDocRef.current.slug === targetSlug) {
          setDraftState(dirtySnapshotRef.current ? 'dirty' : 'saved');
        }
      } catch {
        if (latestDocRef.current.slug === targetSlug) {
          setDraftState('dirty');
        }
      }
    }, 1500);

    return () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [problem, code, files, draftState, queryClient]);

  const currentFileValue = activeFile === 'main.m' ? code : (files[activeFile] ?? '');
  const isHydrated = Boolean(problem && hydratedSlug === problem.slug);

  const handleCodeChange = useCallback(
    (next: string) => {
      const targetSlug = latestDocRef.current.slug;
      if (activeFile === 'main.m') {
        setCode(next);
        if (targetSlug && hydratedSlugRef.current === targetSlug) {
          dirtySnapshotRef.current = {
            slug: targetSlug,
            code: next,
            files: latestDocRef.current.files,
          };
        }
      } else {
        const nextFiles = { ...latestDocRef.current.files, [activeFile]: next };
        setFiles(nextFiles);
        if (targetSlug && hydratedSlugRef.current === targetSlug) {
          dirtySnapshotRef.current = {
            slug: targetSlug,
            code: latestDocRef.current.code,
            files: nextFiles,
          };
        }
      }
      setDraftState('dirty');
    },
    [activeFile],
  );

  const handleResetStarter = () => {
    if (!problem) return;
    setCode(problem.starter);
    const resetFiles: Record<string, string> = {};
    for (const fname of problem.functionFiles) {
      resetFiles[fname] = problem.starterFiles?.[fname] ?? starterFileFallback(fname);
    }
    setFiles(resetFiles);
    dirtySnapshotRef.current = { slug: problem.slug, code: problem.starter, files: resetFiles };
    setDraftState('dirty');
    setResetConfirmOpen(false);
    toast({ title: 'Đã khôi phục mã nguồn ban đầu' });
  };

  const handleFormat = () => {
    handleCodeChange(formatMatlabCode(currentFileValue));
  };

  const loadSubmission = (submission: Submission) => {
    setCode(submission.code);
    const nextFiles: Record<string, string> = {};
    if (problem) {
      for (const fname of problem.functionFiles) {
        nextFiles[fname] =
          submission.files[fname] ?? problem.starterFiles?.[fname] ?? starterFileFallback(fname);
      }
    }
    for (const [k, v] of Object.entries(submission.files)) {
      nextFiles[k] = v;
    }
    setFiles(nextFiles);
    if (problem) {
      dirtySnapshotRef.current = { slug: problem.slug, code: submission.code, files: nextFiles };
    }
    setDraftState('dirty');
    toast({ title: 'Đã đưa mã vào trình soạn thảo' });
  };

  return {
    code,
    files,
    activeFile,
    setActiveFile,
    currentFileValue,
    draftState,
    isHydrated,
    flushDraft,
    cursor,
    setCursor,
    handleCodeChange,
    handleFormat,
    handleResetStarter,
    resetConfirmOpen,
    setResetConfirmOpen,
    loadSubmission,
  };
}
