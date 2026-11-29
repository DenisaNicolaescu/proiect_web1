// The theme follows the system setting, without a button (Q-045): data-theme on <html> selects the token
// values of tokens.css, and the map layer can keep data-theme="light" in both themes.
const dark = matchMedia('(prefers-color-scheme: dark)');
const apply = () => { document.documentElement.dataset.theme = dark.matches ? 'dark' : 'light'; };
apply();
dark.addEventListener('change', apply);
