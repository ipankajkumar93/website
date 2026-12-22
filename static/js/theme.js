// Runs synchronously in <head> to set the theme before first paint (no FOUC).
// Preference ("light" | "dark" | "system") lives in localStorage under "theme";
// a missing value means "system", which follows the OS setting live.
(() => {
    const root = document.documentElement;

    let stored = null;
    try {
        stored = localStorage.getItem('theme');
    } catch (e) {}
    const pref = stored === 'light' || stored === 'dark' ? stored : 'system';

    let theme = pref;
    if (pref === 'system') {
        try {
            theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
        } catch (e) {
            theme = 'dark';
        }
    }
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-pref', pref);

    // Swap favicons based on resolved theme (Chrome ignores media on <link rel="icon">)
    try {
        const svgIcon = document.getElementById('svg-favicon');
        if (svgIcon) {
            svgIcon.href = theme === 'dark' ? (svgIcon.dataset.darkHref || '/favicon-light.svg') : (svgIcon.dataset.lightHref || '/favicon-light.svg');
        }
        const icoIcon = document.getElementById('ico-favicon');
        if (icoIcon) {
            icoIcon.href = theme === 'dark' ? (icoIcon.dataset.darkHref || '/favicon-light.ico') : (icoIcon.dataset.lightHref || '/favicon-light.ico');
        }
    } catch (e) {}
})();
