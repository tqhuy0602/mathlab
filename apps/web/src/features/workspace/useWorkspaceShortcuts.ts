import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProblemDetail } from '@mlab/schemas';

interface WorkspaceShortcuts {
  problem?: ProblemDetail;
  running: boolean;
  handleRun: () => void;
  handleStop: () => void;
  handleSubmit: () => void;
  toggleFocusMode: () => void;
  toggleConsoleCollapsed: () => void;
  setShortcutsOpen: Dispatch<SetStateAction<boolean>>;
}

export function useWorkspaceShortcuts({
  problem,
  running,
  handleRun,
  handleStop,
  handleSubmit,
  toggleFocusMode,
  toggleConsoleCollapsed,
  setShortcutsOpen,
}: WorkspaceShortcuts) {
  const navigate = useNavigate();

  // Global keyboard shortcuts (SPEC 12)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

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
    setShortcutsOpen,
  ]);
}
