import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AccentColorOption, ThemeMode } from '../types/shopping';
import { STORAGE_KEYS } from '../utils/storage';

export const ACCENT_COLORS: AccentColorOption[] = [
  { id: 'emerald', name: 'Verde Esmeralda', hex: '#059669' },
  { id: 'blue', name: 'Azul Material', hex: '#2563EB' },
  { id: 'purple', name: 'Roxo Ametista', hex: '#7C3AED' },
  { id: 'rose', name: 'Rosa Carmim', hex: '#E11D48' },
  { id: 'orange', name: 'Laranja Coral', hex: '#EA580C' },
  { id: 'teal', name: 'Turquesa Oceano', hex: '#0D9488' },
  { id: 'indigo', name: 'Índigo Profundo', hex: '#4F46E5' },
  { id: 'amber', name: 'Âmbar Dourado', hex: '#D97706' },
  { id: 'slate', name: 'Grafite Noturno', hex: '#475569' },
];

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  isDark: boolean;
  accentColor: string;
  setAccentColor: (hex: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(5, 150, 105, ${alpha})`;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'system';
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });

  const [accentColor, setAccentColorState] = useState<string>(() => {
    if (typeof window === 'undefined') return '#059669';
    return localStorage.getItem(STORAGE_KEYS.ACCENT_COLOR) || '#059669';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'dark' || (saved !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', accentColor);
    root.style.setProperty('--primary-light', hexToRgba(accentColor, 0.14));
    root.style.setProperty('--primary-border', hexToRgba(accentColor, 0.35));
  }, [accentColor]);

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark = theme === 'dark' || (theme !== 'light' && mediaQuery.matches);
      setIsDark(shouldBeDark);
      if (shouldBeDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    applyTheme();

    const handleChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    localStorage.setItem(STORAGE_KEYS.THEME, mode);
  };

  const setAccentColor = (hex: string) => {
    setAccentColorState(hex);
    localStorage.setItem(STORAGE_KEYS.ACCENT_COLOR, hex);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isDark, accentColor, setAccentColor }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
