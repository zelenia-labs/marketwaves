/**
 * Theme toggle controller synchronized with <meta name="color-scheme">,
 * document.documentElement.dataset.theme, localStorage, and cross-tab storage events.
 */

const STORAGE_KEY = 'marketwaves-theme';

export function readStoredTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', normalized);
  document.documentElement.dataset.theme = normalized;
  return normalized;
}

export function mountThemeToggle({ buttonEl, announcerEl, store }) {
  function setAndPersist(nextTheme) {
    const applied = applyTheme(nextTheme);
    try {
      localStorage.setItem(STORAGE_KEY, applied);
    } catch {
      // Ignore blocked site storage
    }
    buttonEl.setAttribute(
      'aria-label',
      applied === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
    store.setTheme(applied);
    if (announcerEl) {
      announcerEl.textContent = applied === 'dark' ? 'Dark mode enabled.' : 'Light mode enabled.';
    }
  }

  function handleClick() {
    const current = store.getState().theme;
    setAndPersist(current === 'dark' ? 'light' : 'dark');
  }

  function handleStorage(event) {
    if (event.key !== STORAGE_KEY) return;
    const synced = event.newValue === 'light' ? 'light' : 'dark';
    applyTheme(synced);
    store.setTheme(synced);
  }

  const initial = applyTheme(readStoredTheme());
  buttonEl.setAttribute(
    'aria-label',
    initial === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  );
  store.setTheme(initial);

  buttonEl.addEventListener('click', handleClick);
  window.addEventListener('storage', handleStorage);

  return {
    destroy() {
      buttonEl.removeEventListener('click', handleClick);
      window.removeEventListener('storage', handleStorage);
    }
  };
}
