import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ProblemDetail, Submission } from '@mlab/schemas';
import { toast } from '../../components/ToastProvider';
import { formatMatlabCode } from '../../components/workspace/matlabLanguage';
import { api } from '../../lib/api';

export function useWorkspaceDocument(slug: string, problem: ProblemDetail | undefined) {
  const { data: draft, isFetched: draftFetched } = useQuery({
    queryKey: ['draft', slug],
    queryFn: () => api.getDraft(slug),
    enabled: Boolean(slug),
  });

  const [code, setCode] = useState('');
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState<string>('main.m');
  const [draftState, setDraftState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const hydratedSlugRef = useRef<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    hydratedSlugRef.current = null;
    setActiveFile('main.m');
    setDraftState('saved');
  }, [slug]);

  // Hydrate code & files from draft / starter once loaded
  useEffect(() => {
    if (!problem || !draftFetched || hydratedSlugRef.current === problem.slug) return;
    hydratedSlugRef.current = problem.slug;

    const initialFiles: Record<string, string> = {};
    for (const fname of problem.functionFiles) {
      initialFiles[fname] =
        draft?.files?.[fname] ?? `function out = ${fname.replace(/\.m$/, '')}()\n    \nend\n`;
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

  const loadSubmission = (submission: Submission) => {
    setCode(submission.code);
    setFiles((prev) => ({ ...prev, ...submission.files }));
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
