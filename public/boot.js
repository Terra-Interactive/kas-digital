// Runs in <head> before the first paint (loaded by components/HeadBoot.astro).
// Picks light or dark before anything is drawn, so the page never flashes.
// Order: the person's own choice (theme switch) > the host's data-theme > the OS setting.
(function () {
  var KEY = 'kas-terbuka:settings';
  var root = document.documentElement;
  var settings = {};
  try {
    settings = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {}

  var media = window.matchMedia('(prefers-color-scheme: dark)');
  function wantsDark() {
    var t = settings.theme || 'system';
    if (t === 'dark') return true;
    if (t === 'light') return false;
    if (root.dataset.theme === 'dark') return true;
    if (root.dataset.theme === 'light') return false;
    return media.matches;
  }
  function apply() {
    root.classList.toggle('dark', wantsDark());
  }
  apply();

  // Follow the host and the OS while the person hasn't chosen.
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  media.addEventListener('change', apply);

  // Used by scripts/theme.ts.
  window.__kasTheme = function (theme) {
    settings.theme = theme;
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch (e) {}
    apply();
  };
})();
