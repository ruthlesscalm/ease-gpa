export const THEMES = [
  // ── Dark Themes ──
  {
    id: 'nightfox',
    label: 'Nightfox',
    mode: 'dark',
    themeColor: '#192330',
    swatches: ['#192330', '#7aa6e0', '#81b29a', '#dbc074'],
  },
  {
    id: 'serika-dark',
    label: 'Serika Dark',
    mode: 'dark',
    themeColor: '#323437',
    swatches: ['#323437', '#e2b714', '#d1d0c5', '#7ec699'],
  },
  {
    id: 'catppuccin-mocha',
    label: 'Catppuccin Mocha',
    mode: 'dark',
    themeColor: '#1e1e2e',
    swatches: ['#1e1e2e', '#89b4fa', '#a6e3a1', '#f9e2af'],
  },
  {
    id: 'tokyo-night',
    label: 'Tokyo Night',
    mode: 'dark',
    themeColor: '#1a1b26',
    swatches: ['#1a1b26', '#7aa2f7', '#9ece6a', '#e0af68'],
  },
  {
    id: 'dracula',
    label: 'Dracula',
    mode: 'dark',
    themeColor: '#282a36',
    swatches: ['#282a36', '#bd93f9', '#50fa7b', '#ffb86c'],
  },
  {
    id: 'nord',
    label: 'Nord',
    mode: 'dark',
    themeColor: '#2e3440',
    swatches: ['#2e3440', '#88c0d0', '#a3be8c', '#ebcb8b'],
  },
  {
    id: 'gruvbox-dark',
    label: 'Gruvbox Dark',
    mode: 'dark',
    themeColor: '#282828',
    swatches: ['#282828', '#fabd2f', '#b8bb26', '#fe8019'],
  },
  {
    id: 'rose-pine',
    label: 'Rosé Pine',
    mode: 'dark',
    themeColor: '#191724',
    swatches: ['#191724', '#c4a7e7', '#9ccfd8', '#f6c177'],
  },
  {
    id: 'kanagawa',
    label: 'Kanagawa',
    mode: 'dark',
    themeColor: '#1f1f28',
    swatches: ['#1f1f28', '#7e9cd8', '#98bb6c', '#e6c384'],
  },
  {
    id: 'one-dark',
    label: 'One Dark',
    mode: 'dark',
    themeColor: '#282c34',
    swatches: ['#282c34', '#61afef', '#98c379', '#e5c07b'],
  },

  // ── Light Themes ──
  {
    id: 'academic-light',
    label: 'Academic Light',
    mode: 'light',
    themeColor: '#f8fafc',
    swatches: ['#f8fafc', '#2563eb', '#16a34a', '#d97706'],
  },
  {
    id: 'catppuccin-latte',
    label: 'Catppuccin Latte',
    mode: 'light',
    themeColor: '#eff1f5',
    swatches: ['#eff1f5', '#1e66f5', '#40a02b', '#df8e1d'],
  },
  {
    id: 'rose-pine-dawn',
    label: 'Rosé Pine Dawn',
    mode: 'light',
    themeColor: '#faf4ed',
    swatches: ['#faf4ed', '#286983', '#56949f', '#ea9d34'],
  },
  {
    id: 'github-light',
    label: 'GitHub Light',
    mode: 'light',
    themeColor: '#f6f8fa',
    swatches: ['#f6f8fa', '#0969da', '#1a7f37', '#9a6700'],
  },
];

export const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export function resolveThemeId(raw) {
  if (raw && THEME_MAP[raw]) return raw;
  if (raw === 'dark') return 'nightfox';
  if (raw === 'light') return 'academic-light';
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'nightfox';
  }
  return 'academic-light';
}

export function applyThemeToDocument(themeId) {
  if (typeof document === 'undefined') return;
  const theme = THEME_MAP[themeId] || THEME_MAP['academic-light'];
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  root.classList.toggle('dark', theme.mode === 'dark');

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme.themeColor);
  }
}
