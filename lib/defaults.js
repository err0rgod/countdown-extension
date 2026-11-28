/**
 * Settings schema and constants. Single source of truth — the settings UI
 * (lib/settings-ui.js) and the new tab surface (newtab.js) both derive
 * from these definitions.
 */

export const FONT_STACKS = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace',
  rounded: '"Avenir Next", "Century Gothic", "Trebuchet MS", sans-serif',
};

/** 3x3 placement grid values, row-major. */
export const PLACEMENTS = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];

/** Corner positions for the focus-timer chip. */
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

export const COUNTDOWN_FORMATS = {
  full: 'D days HH:MM:SS',
  days: 'Days only',
};

export const WALLPAPER_MODES = {
  solid: 'Solid color',
  gradient: 'Gradient',
  image: 'Image',
};

export const DEFAULT_SETTINGS = {
  /** ISO string for the target instant; '' means "next Jan 1, 00:00 local". */
  targetDate: '2028-01-01T00:00:00',
  /** Optional caption shown above the countdown. */
  label: '',
  bgColor: '#000000',
  /** Gradient end color (wallpaper === 'gradient' only). */
  bgColor2: '#2e2e2e',
  fgColor: '#f2f2f2',
  font: 'system',
  /** Recolor the browser frame/toolbar to match the wallpaper colors. */
  syncBrowserTheme: false,
  /** Countdown size multiplier, 0.5–2.0. */
  fontSize: 1.0,
  placement: 'center',
  showSeconds: true,
  format: 'full',
  focusEnabled: true,
  /** Focus session length in minutes, 1–180. */
  focusMinutes: 25,
  focusCorner: 'bottom-right',
};
