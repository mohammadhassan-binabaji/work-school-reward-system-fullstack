import { computed, readonly, ref } from 'vue';
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';

interface SystemChromePlugin {
  applyTheme(options: {
    isLight: boolean;
    statusBarColor: string;
    navigationBarColor: string;
  }): Promise<void>;
}

const SystemChrome = registerPlugin<SystemChromePlugin>('SystemChrome');

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'novin_student_theme_mode';
export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  dark: '#0B0E14',
  light: '#F4F8FD',
};
export const THEME_NAV_BAR_COLORS: Record<ResolvedTheme, string> = {
  dark: '#121722',
  light: '#FFFFFF',
};

const themeMode = ref<ThemeMode>('dark');
const systemPrefersLight = ref(false);
let mediaQuery: MediaQueryList | null = null;
let mediaListener: ((event: MediaQueryListEvent) => void) | null = null;
let initialized = false;

function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'dark' || value === 'light' || value === 'system';
}

function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemeMode(stored)) return stored;
  } catch {
    // Ignore storage access errors (private browsing / restricted WebView)
  }
  return 'dark';
}

function persistMode(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
}

function readSystemPrefersLight(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: light)').matches;
}

const resolvedTheme = computed<ResolvedTheme>(() => {
  if (themeMode.value === 'system') {
    return systemPrefersLight.value ? 'light' : 'dark';
  }
  return themeMode.value;
});

const isDark = computed(() => resolvedTheme.value === 'dark');
const isLight = computed(() => resolvedTheme.value === 'light');

function syncMetaTags(theme: ResolvedTheme): void {
  if (typeof document === 'undefined') return;

  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (colorSchemeMeta) {
    colorSchemeMeta.setAttribute('content', theme === 'light' ? 'only light' : 'dark');
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', THEME_META_COLORS[theme]);
  }

  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleMeta) {
    appleMeta.setAttribute('content', theme === 'light' ? 'default' : 'black-translucent');
  }
}

function syncCapacitorSystemBars(theme: ResolvedTheme): void {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const style = theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark;
    const isLightTheme = theme === 'light';
    const applyChrome = () =>
      SystemChrome.applyTheme({
        isLight: isLightTheme,
        statusBarColor: THEME_META_COLORS[theme],
        navigationBarColor: THEME_NAV_BAR_COLORS[theme],
      }).catch((error: unknown) => {
        console.warn('Could not update Android system chrome colors:', error);
      });

    void SystemBars.setStyle({ style })
      .catch((error: unknown) => {
        console.warn('Could not update Capacitor system bar style:', error);
      })
      .finally(() => {
        void applyChrome();
      });
  } catch (error) {
    console.warn('SystemBars API unavailable:', error);
  }
}

function applyTheme(theme: ResolvedTheme): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    root.setAttribute('data-theme', theme);
  }

  syncMetaTags(theme);
  syncCapacitorSystemBars(theme);
}

function bindSystemPreferenceListener(): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  if (mediaQuery) return;

  mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
  systemPrefersLight.value = mediaQuery.matches;

  mediaListener = (event: MediaQueryListEvent) => {
    systemPrefersLight.value = event.matches;
    if (themeMode.value === 'system') {
      applyTheme(resolvedTheme.value);
    }
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', mediaListener);
  } else if (typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(mediaListener);
  }
}

export function initTheme(): ResolvedTheme {
  if (!initialized) {
    themeMode.value = readStoredMode();
    systemPrefersLight.value = readSystemPrefersLight();
    bindSystemPreferenceListener();
    initialized = true;
  }
  applyTheme(resolvedTheme.value);
  return resolvedTheme.value;
}

export function setThemeMode(mode: ThemeMode): void {
  themeMode.value = mode;
  persistMode(mode);
  if (!initialized) {
    systemPrefersLight.value = readSystemPrefersLight();
    bindSystemPreferenceListener();
    initialized = true;
  }
  applyTheme(resolvedTheme.value);
}

export function cycleThemeMode(): ThemeMode {
  const next: ThemeMode =
    themeMode.value === 'dark' ? 'light' : themeMode.value === 'light' ? 'system' : 'dark';
  setThemeMode(next);
  return next;
}

export function toggleTheme(): ResolvedTheme {
  const next: ResolvedTheme = resolvedTheme.value === 'dark' ? 'light' : 'dark';
  setThemeMode(next);
  return next;
}

export function __resetThemeForTests(): void {
  if (mediaQuery && mediaListener) {
    if (typeof mediaQuery.removeEventListener === 'function') {
      mediaQuery.removeEventListener('change', mediaListener);
    } else if (typeof mediaQuery.removeListener === 'function') {
      mediaQuery.removeListener(mediaListener);
    }
  }
  mediaQuery = null;
  mediaListener = null;
  initialized = false;
  themeMode.value = 'dark';
  systemPrefersLight.value = false;
}

export function useTheme() {
  return {
    themeMode: readonly(themeMode),
    resolvedTheme,
    isDark,
    isLight,
    initTheme,
    setThemeMode,
    cycleThemeMode,
    toggleTheme,
  };
}
