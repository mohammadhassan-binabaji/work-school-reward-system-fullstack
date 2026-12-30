import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Capacitor, SystemBarsStyle } from '@capacitor/core';
import {
  THEME_STORAGE_KEY,
  THEME_META_COLORS,
  THEME_NAV_BAR_COLORS,
  __resetThemeForTests,
  useTheme,
} from './useTheme';

const { setStyleMock, applyThemeMock } = vi.hoisted(() => ({
  setStyleMock: vi.fn(),
  applyThemeMock: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: vi.fn(() => false),
  },
  registerPlugin: vi.fn(() => ({
    applyTheme: applyThemeMock,
  })),
  SystemBars: {
    setStyle: setStyleMock,
  },
  SystemBarsStyle: {
    Dark: 'DARK',
    Light: 'LIGHT',
    Default: 'DEFAULT',
  },
}));

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
    clear: vi.fn(() => store.clear()),
  };
}

function createFakeDom(prefersLight = false) {
  const classes = new Set<string>(['dark']);
  const attrs = new Map<string, string>();
  const metaMap = new Map<string, { setAttribute: (k: string, v: string) => void; value: string }>();
  const themeMeta = {
    value: '#0B0E14',
    setAttribute: vi.fn((_k: string, v: string) => {
      themeMeta.value = v;
    }),
  };
  const colorSchemeMeta = {
    value: 'dark',
    setAttribute: vi.fn((_k: string, v: string) => {
      colorSchemeMeta.value = v;
    }),
  };
  const appleMeta = {
    value: 'black-translucent',
    setAttribute: vi.fn((_k: string, v: string) => {
      appleMeta.value = v;
    }),
  };
  metaMap.set('meta[name="theme-color"]', themeMeta);
  metaMap.set('meta[name="color-scheme"]', colorSchemeMeta);
  metaMap.set('meta[name="apple-mobile-web-app-status-bar-style"]', appleMeta);

  const listeners: Array<(event: { matches: boolean }) => void> = [];
  const mediaQuery = {
    matches: prefersLight,
    addEventListener: vi.fn((_type: string, cb: (event: { matches: boolean }) => void) => {
      listeners.push(cb);
    }),
    removeEventListener: vi.fn((_type: string, cb: (event: { matches: boolean }) => void) => {
      const idx = listeners.indexOf(cb);
      if (idx >= 0) listeners.splice(idx, 1);
    }),
  };

  const storage = createMemoryStorage();
  const fakeWindow = {
    localStorage: storage,
    matchMedia: vi.fn(() => mediaQuery),
  };
  const fakeDocument = {
    documentElement: {
      classList: {
        add: (...names: string[]) => names.forEach((n) => classes.add(n)),
        remove: (...names: string[]) => names.forEach((n) => classes.delete(n)),
        contains: (name: string) => classes.has(name),
      },
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      getAttribute: (k: string) => attrs.get(k) ?? null,
    },
    querySelector: vi.fn((selector: string) => metaMap.get(selector) ?? null),
  };

  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', fakeDocument);

  return {
    classes,
    attrs,
    themeMeta,
    colorSchemeMeta,
    appleMeta,
    storage,
    mediaQuery,
    emitSystemChange(nextPrefersLight: boolean) {
      mediaQuery.matches = nextPrefersLight;
      listeners.forEach((cb) => cb({ matches: nextPrefersLight }));
    },
  };
}

describe('useTheme', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    __resetThemeForTests();
  });

  afterEach(() => {
    __resetThemeForTests();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('defaults to dark mode when no saved preference exists', () => {
    const dom = createFakeDom(true);
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

    const { initTheme, themeMode, resolvedTheme, isDark, isLight } = useTheme();
    initTheme();

    expect(themeMode.value).toBe('dark');
    expect(resolvedTheme.value).toBe('dark');
    expect(isDark.value).toBe(true);
    expect(isLight.value).toBe(false);
    expect(dom.classes.has('dark')).toBe(true);
    expect(dom.classes.has('light')).toBe(false);
    expect(dom.themeMeta.value).toBe(THEME_META_COLORS.dark);
    expect(dom.colorSchemeMeta.value).toBe('dark');
    expect(dom.appleMeta.value).toBe('black-translucent');
  });

  it('restores saved light preference and updates meta tags', () => {
    const dom = createFakeDom(false);
    dom.storage.setItem(THEME_STORAGE_KEY, 'light');
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

    const { initTheme, themeMode, resolvedTheme, isLight } = useTheme();
    initTheme();

    expect(themeMode.value).toBe('light');
    expect(resolvedTheme.value).toBe('light');
    expect(isLight.value).toBe(true);
    expect(dom.classes.has('light')).toBe(true);
    expect(dom.classes.has('dark')).toBe(false);
    expect(dom.attrs.get('data-theme')).toBe('light');
    expect(dom.themeMeta.value).toBe(THEME_META_COLORS.light);
    expect(dom.colorSchemeMeta.value).toBe('only light');
    expect(dom.appleMeta.value).toBe('default');
  });

  it('persists explicit mode changes and tracks system preference changes live', () => {
    const dom = createFakeDom(false);
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

    const { initTheme, setThemeMode, resolvedTheme, themeMode } = useTheme();
    initTheme();

    setThemeMode('system');
    expect(dom.storage.setItem).toHaveBeenLastCalledWith(THEME_STORAGE_KEY, 'system');
    expect(themeMode.value).toBe('system');
    expect(resolvedTheme.value).toBe('dark');

    dom.emitSystemChange(true);
    expect(resolvedTheme.value).toBe('light');
    expect(dom.classes.has('light')).toBe(true);
    expect(dom.themeMeta.value).toBe(THEME_META_COLORS.light);

    setThemeMode('dark');
    dom.emitSystemChange(true);
    expect(resolvedTheme.value).toBe('dark');
    expect(dom.classes.has('dark')).toBe(true);
  });

  it('falls back safely to dark mode on invalid stored values or storage errors', () => {
    const dom = createFakeDom(false);
    dom.storage.getItem.mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

    const { initTheme, themeMode, resolvedTheme } = useTheme();
    initTheme();

    expect(themeMode.value).toBe('dark');
    expect(resolvedTheme.value).toBe('dark');
    expect(dom.classes.has('dark')).toBe(true);
  });

  it('toggles directly between dark and light from resolved theme', () => {
    const dom = createFakeDom(true);
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

    const { initTheme, setThemeMode, toggleTheme, themeMode, resolvedTheme } = useTheme();
    initTheme();
    expect(resolvedTheme.value).toBe('dark');

    expect(toggleTheme()).toBe('light');
    expect(themeMode.value).toBe('light');
    expect(dom.storage.setItem).toHaveBeenLastCalledWith(THEME_STORAGE_KEY, 'light');
    expect(dom.classes.has('light')).toBe(true);

    expect(toggleTheme()).toBe('dark');
    expect(themeMode.value).toBe('dark');
    expect(dom.storage.setItem).toHaveBeenLastCalledWith(THEME_STORAGE_KEY, 'dark');
    expect(dom.classes.has('dark')).toBe(true);

    // If user previously stored system mode resolving to light, toggling switches straight to dark
    setThemeMode('system');
    expect(resolvedTheme.value).toBe('light');
    expect(toggleTheme()).toBe('dark');
    expect(themeMode.value).toBe('dark');
  });

  it('syncs Capacitor SystemBars style and system chrome colors on native platforms', async () => {
    createFakeDom(false);
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    setStyleMock.mockReset().mockResolvedValue(undefined);
    applyThemeMock.mockReset().mockResolvedValue(undefined);

    const { initTheme, setThemeMode } = useTheme();
    initTheme();
    await vi.waitFor(() => {
      expect(setStyleMock).toHaveBeenLastCalledWith({ style: SystemBarsStyle.Dark });
      expect(applyThemeMock).toHaveBeenLastCalledWith({
        isLight: false,
        statusBarColor: THEME_META_COLORS.dark,
        navigationBarColor: THEME_NAV_BAR_COLORS.dark,
      });
    });

    setThemeMode('light');
    await vi.waitFor(() => {
      expect(setStyleMock).toHaveBeenLastCalledWith({ style: SystemBarsStyle.Light });
      expect(applyThemeMock).toHaveBeenLastCalledWith({
        isLight: true,
        statusBarColor: THEME_META_COLORS.light,
        navigationBarColor: THEME_NAV_BAR_COLORS.light,
      });
    });
  });
});
