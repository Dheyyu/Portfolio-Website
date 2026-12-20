// Runs in <head>, before the page is drawn, so dark mode users never see a
// flash of the light theme. main.js handles the toggle button after load.
(function () {
    try {
        var saved = localStorage.getItem('theme');
        var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (saved === 'dark' || (!saved && prefersDark)) {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    } catch (e) {
        // localStorage can be blocked (private mode); fall back to the light theme
    }
})();
