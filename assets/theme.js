(() => {
  const storageKey = 'curt.portfolio.theme';
  const root = document.documentElement;
  const addressBar = document.querySelector('meta[name="theme-color"]');
  let toggle;

  function savedTheme() {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  function setTheme(theme) {
    const light = theme === 'light';
    root.dataset.theme = light ? 'light' : 'dark';
    addressBar?.setAttribute('content', light ? '#f5f8f4' : '#131c23');
    toggle?.setAttribute('aria-pressed', String(light));
    toggle?.setAttribute('title', light ? 'Switch to dark mode' : 'Switch to light mode');
  }

  setTheme(savedTheme());

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-toggle');
    if (!toggle) return;
    setTheme(root.dataset.theme);
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
      try {
        localStorage.setItem(storageKey, root.dataset.theme);
      } catch {
        // The current page can still switch themes when storage is unavailable.
      }
    });
  }, {once: true});

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) setTheme(savedTheme());
  });
})();
