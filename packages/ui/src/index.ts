export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'mlab_theme';

export const DESIGN_TOKENS = {
  colors: {
    light: {
      bg: '#F6F7F9',
      surface1: '#FFFFFF',
      surface2: '#F0F2F5',
      surface3: '#E6E9EE',
      border: '#E1E5EB',
      text1: '#141A23',
      text2: '#586374',
      text3: '#8A94A3',
      brand: '#D9600F',
      brandSoft: '#FFF1E6',
      link: '#0B63B6',
      linkSoft: '#E6F0FB',
      ok: '#11806A',
      warn: '#B26B00',
      bad: '#C2332B',
      easy: '#0E8F7E',
      medium: '#B97A0B',
      hard: '#C8372D',
    },
    dark: {
      bg: '#0E1116',
      surface1: '#151922',
      surface2: '#1C212B',
      surface3: '#242A36',
      border: '#2B3240',
      text1: '#E7EAF0',
      text2: '#A3ACBA',
      text3: '#737D8C',
      brand: '#FF8A3D',
      brandSoft: '#2D1D10',
      link: '#5AA9EF',
      linkSoft: '#14283C',
      ok: '#3CC7A4',
      warn: '#F5B544',
      bad: '#FF6B5E',
      easy: '#2EC4A6',
      medium: '#F5B544',
      hard: '#FF6B5E',
    },
  },
  spacing: {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    14: 56,
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 14,
    pill: 999,
  },
  motion: {
    fastMs: 120,
    medMs: 200,
    slowMs: 320,
  },
} as const;

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  return pref === 'system' ? getSystemTheme() : pref;
}

export function getStoredTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'system';
}

export function setStoredTheme(pref: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // ignore storage errors
  }
}

export function applyTheme(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', resolved);
}
