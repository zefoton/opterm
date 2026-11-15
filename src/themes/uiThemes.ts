import { getTerminalTheme, TERMINAL_THEMES } from './terminalThemes';

export interface UiThemeDefinition {
  id: string;
  name: string;
  description: string;
  isDark: boolean;
  variables: Record<string, string>;
}

// Helper to lighten/darken a hex color by a percentage (-100 to 100)
const adjustHex = (hex: string, amount: number): string => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp((num >> 16) + amount);
  const g = clamp(((num >> 8) & 0x00ff) + amount);
  const b = clamp((num & 0x0000ff) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

export const UI_THEMES: Record<string, UiThemeDefinition> = {
  sync_terminal: {
    id: 'sync_terminal',
    name: 'Sync with Terminal',
    description: 'Menyesuaikan warna aplikasi secara otomatis dengan tema terminal aktif',
    isDark: true,
    variables: {
      '--bg-app': '#020617',
      '--bg-panel': '#090d16',
      '--bg-card': '#0f172a',
      '--bg-card-hover': '#1e293b',
      '--text-main': '#f8fafc',
      '--text-muted': '#94a3b8',
      '--border-color': '#1e293b',
      '--accent-color': '#10b981',
      '--accent-text': '#020617',
    },
  },

  default_dark: {
    id: 'default_dark',
    name: 'Default Dark',
    description: 'Tema gelap klasik bawaan aplikasi OpTerm',
    isDark: true,
    variables: {
      '--bg-app': '#020617',
      '--bg-panel': '#090d16',
      '--bg-card': '#0f172a',
      '--bg-card-hover': '#1e293b',
      '--text-main': '#f8fafc',
      '--text-muted': '#94a3b8',
      '--border-color': '#1e293b',
      '--accent-color': '#10b981',
      '--accent-text': '#020617',
    },
  },

  default_light: {
    id: 'default_light',
    name: 'Default Light',
    description: 'Tema terang bersih bawaan aplikasi',
    isDark: false,
    variables: {
      '--bg-app': '#f8fafc',
      '--bg-panel': '#f1f5f9',
      '--bg-card': '#ffffff',
      '--bg-card-hover': '#e2e8f0',
      '--text-main': '#0f172a',
      '--text-muted': '#64748b',
      '--border-color': '#cbd5e1',
      '--accent-color': '#059669',
      '--accent-text': '#ffffff',
    },
  },

  dracula: {
    id: 'dracula',
    name: 'Dracula',
    description: 'Antarmuka gelap dengan aksen ungu dan merah muda ikonik',
    isDark: true,
    variables: {
      '--bg-app': '#1e1f29',
      '--bg-panel': '#282a36',
      '--bg-card': '#343746',
      '--bg-card-hover': '#44475a',
      '--text-main': '#f8f8f2',
      '--text-muted': '#94a3c8',
      '--border-color': '#44475a',
      '--accent-color': '#bd93f9',
      '--accent-text': '#1e1f29',
    },
  },

  nord: {
    id: 'nord',
    name: 'Nord',
    description: 'Antarmuka gelap dengan nuansa biru dingin arktik',
    isDark: true,
    variables: {
      '--bg-app': '#242933',
      '--bg-panel': '#2e3440',
      '--bg-card': '#3b4252',
      '--bg-card-hover': '#434c5e',
      '--text-main': '#eceff4',
      '--text-muted': '#aeb9cc',
      '--border-color': '#4c566a',
      '--accent-color': '#88c0d0',
      '--accent-text': '#242933',
    },
  },

  solarized_dark: {
    id: 'solarized_dark',
    name: 'Solarized Dark',
    description: 'Antarmuka gelap berbasis biru tua dan hijau tua',
    isDark: true,
    variables: {
      '--bg-app': '#001e26',
      '--bg-panel': '#002b36',
      '--bg-card': '#073642',
      '--bg-card-hover': '#094554',
      '--text-main': '#e2ecec',
      '--text-muted': '#839496',
      '--border-color': '#0d4f60',
      '--accent-color': '#2aa198',
      '--accent-text': '#001e26',
    },
  },

  solarized_light: {
    id: 'solarized_light',
    name: 'Solarized Light',
    description: 'Antarmuka terang dengan latar belakang warna krem hangat',
    isDark: false,
    variables: {
      '--bg-app': '#fdf6e3',
      '--bg-panel': '#eee8d5',
      '--bg-card': '#fffbf0',
      '--bg-card-hover': '#e4ddc7',
      '--text-main': '#073642',
      '--text-muted': '#586e75',
      '--border-color': '#d3cbb7',
      '--accent-color': '#2aa198',
      '--accent-text': '#ffffff',
    },
  },

  monokai: {
    id: 'monokai',
    name: 'Monokai',
    description: 'Antarmuka gelap pekat dengan teks kontras tinggi',
    isDark: true,
    variables: {
      '--bg-app': '#1c1d18',
      '--bg-panel': '#272822',
      '--bg-card': '#32342c',
      '--bg-card-hover': '#3e4036',
      '--text-main': '#f8f8f2',
      '--text-muted': '#9e9b89',
      '--border-color': '#49483e',
      '--accent-color': '#a6e22e',
      '--accent-text': '#1c1d18',
    },
  },

  gruvbox_dark: {
    id: 'gruvbox_dark',
    name: 'Gruvbox Dark',
    description: 'Antarmuka gelap dengan nuansa retro hangat analog',
    isDark: true,
    variables: {
      '--bg-app': '#1d2021',
      '--bg-panel': '#282828',
      '--bg-card': '#32302f',
      '--bg-card-hover': '#3c3836',
      '--text-main': '#ebdbb2',
      '--text-muted': '#a89984',
      '--border-color': '#504945',
      '--accent-color': '#fabd2f',
      '--accent-text': '#1d2021',
    },
  },
};

export const applyUiTheme = (themeId: string, terminalThemeId?: string) => {
  const root = document.documentElement;

  if (themeId === 'sync_terminal' && terminalThemeId) {
    const termOpt = TERMINAL_THEMES[terminalThemeId];
    const termColors = getTerminalTheme(terminalThemeId);
    const isLight = termOpt?.category === 'light';
    const bgBase = termColors.background || '#090d16';
    const fgBase = termColors.foreground || '#f8fafc';
    const accent = termColors.green || termColors.cyan || '#10b981';

    const vars: Record<string, string> = isLight
      ? {
          '--bg-app': adjustHex(bgBase, -6),
          '--bg-panel': adjustHex(bgBase, -14),
          '--bg-card': bgBase,
          '--bg-card-hover': adjustHex(bgBase, -22),
          '--text-main': fgBase,
          '--text-muted': adjustHex(fgBase, 75),
          '--border-color': adjustHex(bgBase, -32),
          '--accent-color': accent,
          '--accent-text': '#ffffff',
        }
      : {
          '--bg-app': adjustHex(bgBase, -6),
          '--bg-panel': bgBase,
          '--bg-card': adjustHex(bgBase, 14),
          '--bg-card-hover': adjustHex(bgBase, 26),
          '--text-main': fgBase,
          '--text-muted': adjustHex(fgBase, -75),
          '--border-color': adjustHex(bgBase, 32),
          '--accent-color': accent,
          '--accent-text': '#020617',
        };

    if (isLight) root.classList.remove('dark');
    else root.classList.add('dark');

    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
    return;
  }

  const selected = UI_THEMES[themeId] || UI_THEMES.default_dark;
  const isDark =
    selected.id === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : selected.isDark;

  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  for (const [key, value] of Object.entries(selected.variables)) {
    root.style.setProperty(key, value);
  }
};
