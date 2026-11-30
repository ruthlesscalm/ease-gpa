import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useMemo,
  useCallback,
} from 'react';
import {
  THEMES,
  THEME_MAP,
  DEFAULT_THEME_ID,
  resolveThemeId,
  applyThemeToDocument,
} from '@/lib/themes';

const ThemeContext = createContext(undefined);

const STORAGE_KEY = 'ease-gpa-theme';

function getInitialTheme() {
  if (typeof window !== 'undefined') {
    return resolveThemeId(localStorage.getItem(STORAGE_KEY));
  }
  return DEFAULT_THEME_ID;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  useLayoutEffect(() => {
    applyThemeToDocument(theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = useCallback((nextId) => {
    if (THEME_MAP[nextId]) {
      setThemeState(nextId);
    }
  }, []);

  const previewTheme = useCallback((id) => {
    if (THEME_MAP[id]) {
      applyThemeToDocument(id);
    }
  }, []);

  const resetPreview = useCallback(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const themeMeta = THEME_MAP[theme] || THEME_MAP[DEFAULT_THEME_ID];

  const value = useMemo(
    () => ({
      theme,
      themeMeta,
      themes: THEMES,
      setTheme,
      previewTheme,
      resetPreview,
    }),
    [theme, themeMeta, setTheme, previewTheme, resetPreview],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (ctx === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
