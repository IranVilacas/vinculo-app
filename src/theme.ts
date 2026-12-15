export interface AppTheme {
  dark: boolean;
  colors: {
    background: string;
    surface: string;
    surfaceMuted: string;
    text: string;
    muted: string;
    border: string;
    primary: string;
    primaryDark: string;
    teal: string;
    gold: string;
    white: string;
    black: string;
    navBackground: string;
    navMuted: string;
    navActive: string;
    inputBackground: string;
    chipBackground: string;
  };
  radius: number;
}

export const darkTheme: AppTheme = {
  dark: true,
  colors: {
    background: '#000000',
    surface: '#111111',
    surfaceMuted: '#1f1f1f',
    text: '#ffffff',
    muted: '#d4d4d4',
    border: '#3f3f46',
    primary: '#e11d63',
    primaryDark: '#fda4af',
    teal: '#5eead4',
    gold: '#fbbf24',
    white: '#ffffff',
    black: '#000000',
    navBackground: '#000000',
    navMuted: '#a3a3a3',
    navActive: '#ffffff',
    inputBackground: '#111111',
    chipBackground: '#262626',
  },
  radius: 24,
};

export const lightTheme: AppTheme = {
  dark: false,
  colors: {
    background: '#ffffff',
    surface: '#ffffff',
    surfaceMuted: '#f4f4f5',
    text: '#000000',
    muted: '#404040',
    border: '#d4d4d8',
    primary: '#be123c',
    primaryDark: '#9f1239',
    teal: '#0f766e',
    gold: '#b45309',
    white: '#ffffff',
    black: '#000000',
    navBackground: '#ffffff',
    navMuted: '#525252',
    navActive: '#000000',
    inputBackground: '#ffffff',
    chipBackground: '#f4f4f5',
  },
  radius: 24,
};

export function getAppTheme(darkMode: boolean): AppTheme {
  return darkMode ? darkTheme : lightTheme;
}

/** Compatibilidade com componentes antigos; novos componentes devem receber AppTheme. */
export const theme = lightTheme;
