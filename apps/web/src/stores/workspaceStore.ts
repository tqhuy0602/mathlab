import { create } from 'zustand';

interface WorkspacePrefsState {
  fontSize: number;
  focusMode: boolean;
  consoleCollapsed: boolean;
  setFontSize: (size: number) => void;
  toggleFocusMode: () => void;
  setFocusMode: (value: boolean) => void;
  toggleConsoleCollapsed: () => void;
  setConsoleCollapsed: (value: boolean) => void;
}

const FONT_SIZE_KEY = 'mlab_editor_font_size';

function loadFontSize(): number {
  if (typeof window === 'undefined') return 13.5;
  try {
    const raw = Number(window.localStorage.getItem(FONT_SIZE_KEY));
    if (Number.isFinite(raw) && raw >= 11 && raw <= 20) return raw;
  } catch {
    // ignore
  }
  return 13.5;
}

export const useWorkspaceStore = create<WorkspacePrefsState>((set) => ({
  fontSize: loadFontSize(),
  focusMode: false,
  consoleCollapsed: false,

  setFontSize: (size) => {
    const clamped = Math.min(20, Math.max(11, size));
    try {
      window.localStorage.setItem(FONT_SIZE_KEY, String(clamped));
    } catch {
      // ignore
    }
    set({ fontSize: clamped });
  },

  toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),
  setFocusMode: (value) => set({ focusMode: value }),
  toggleConsoleCollapsed: () => set((s) => ({ consoleCollapsed: !s.consoleCollapsed })),
  setConsoleCollapsed: (value) => set({ consoleCollapsed: value }),
}));
