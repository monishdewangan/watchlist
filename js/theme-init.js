(function () {
  const THEME_KEY = 'monish-watchlist-v1-t';
  let saved = '';
  try {
    saved = localStorage.getItem(THEME_KEY) || '';
  } catch {
    saved = '';
  }
  const root = document.documentElement;
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  }
  const isDark =
    saved === 'dark' ||
    (saved !== 'light' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.setAttribute('content', isDark ? '#0b0c10' : '#f8fafc');
})();
