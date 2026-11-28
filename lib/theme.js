/**
 * Browser chrome theme sync. Applies the wallpaper/text colors to the
 * browser frame and toolbar via chrome.theme, or resets to the default
 * theme when disabled. No-op outside an extension context (file:// preview).
 *
 * Note: chrome.theme colors are flat — gradient wallpapers sync as their
 * background start color.
 */

import { getSettings, onSettingsChanged } from './store.js';

export async function applyBrowserTheme(settings) {
  if (typeof chrome === 'undefined' || !chrome.theme?.update) return;
  try {
    if (!settings.syncBrowserTheme) {
      await chrome.theme.reset();
      return;
    }
    await chrome.theme.update({
      colors: {
        frame: settings.bgColor,
        toolbar: settings.bgColor,
        tab_text: settings.fgColor,
        tab_background_text: settings.fgColor,
        bookmark_text: settings.fgColor,
      },
    });
  } catch {
    // chrome.theme unavailable (e.g. another theme extension owns it)
  }
}
