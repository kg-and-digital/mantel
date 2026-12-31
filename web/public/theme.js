// Applies a saved Light or Dark choice (Settings → Appearance) before the page draws, so there is no flash.
// With no choice saved, the CSS follows the device's own setting. Loaded as a file: the
// Content-Security-Policy allows no inline scripts. Keep in step with src/lib/theme.ts.
;(function () {
  try {
    var choice = localStorage.getItem('mantel.theme')
    if (choice === 'light' || choice === 'dark') document.documentElement.dataset.theme = choice
  } catch {
    // Storage blocked: follow the device.
  }
})()
