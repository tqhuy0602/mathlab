import { create } from 'zustand';
import {
  applyTheme,
  getStoredTheme,
  resolveTheme,
  setStoredTheme,
  type ResolvedTheme,
  type ThemePreference,
} from '@mlab/ui';

interface ThemeState {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  workspaceOverride: ResolvedTheme | null;
  setPreference: (pref: ThemePreference) => void;
  setWorkspaceOverride: (theme: ResolvedTheme | null) => void;
  syncFromSystem: () => void;
}

const initialPref = getStoredTheme();
const initialResolved = resolveTheme(initialPref);

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: initialPref,
  resolved: initialResolved,
  workspaceOverride: null,

  setPreference: (pref) => {
    setStoredTheme(pref);
    const resolved = resolveTheme(pref);
    const override = get().workspaceOverride;
    applyTheme(override ?? resolved);
    set({ preference: pref, resolved });
  },

  setWorkspaceOverride: (override) => {
    const resolved = get().resolved;
    applyTheme(override ?? resolved);
    set({ workspaceOverride: override });
  },

  syncFromSystem: () => {
    const { preference, workspaceOverride } = get();
    const resolved = resolveTheme(preference);
    applyTheme(workspaceOverride ?? resolved);
    set({ resolved });
  },
}));
