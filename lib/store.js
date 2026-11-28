/**
 * Storage wrapper around chrome.storage with a localStorage fallback so the
 * new tab page can be previewed over file:// during development.
 *
 * - settings: chrome.storage.sync (roams across the user's browsers)
 * - focusState / wallpaperImage: chrome.storage.local (too big or too
 *   machine-specific to sync)
 */

import { DEFAULT_SETTINGS } from './defaults.js';
import { initialFocusState } from './focus.js';

const SETTINGS_KEY = 'settings';
const FOCUS_KEY = 'focusState';
const IMAGE_KEY = 'wallpaperImage';

const hasChromeStorage = typeof chrome !== 'undefined' && Boolean(chrome.storage?.sync);

/** Same-page change notifications for the localStorage fallback. */
const localListeners = new Set();

function lsGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function lsSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  for (const fn of localListeners) fn(key);
}

async function areaGet(area, key) {
  if (hasChromeStorage) return (await chrome.storage[area].get(key))[key];
  return lsGet(`${area}:${key}`);
}

async function areaSet(area, key, value) {
  if (hasChromeStorage) return chrome.storage[area].set({ [key]: value });
  lsSet(`${area}:${key}`, value);
}

/**
 * Subscribe to changes of one key in one area. Callback receives the merged
 * new value (or undefined if removed).
 */
function addChangeListener(area, key, cb) {
  if (hasChromeStorage) {
    chrome.storage.onChanged.addListener((changes, changedArea) => {
      if (changedArea === area && key in changes) cb(changes[key].newValue);
    });
  } else {
    localListeners.add((changedKey) => {
      if (changedKey === `${area}:${key}`) cb(lsGet(changedKey));
    });
  }
}

// --- settings ---

export async function getSettings() {
  const stored = await areaGet('sync', SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

/** Merge a patch into stored settings. Returns the merged object. */
export async function saveSettings(patch) {
  const next = { ...(await getSettings()), ...patch };
  await areaSet('sync', SETTINGS_KEY, next);
  return next;
}

export function onSettingsChanged(cb) {
  addChangeListener('sync', SETTINGS_KEY, (value) => {
    cb({ ...DEFAULT_SETTINGS, ...(value ?? {}) });
  });
}

// --- focus timer state ---

export async function getFocusState(durationMs) {
  const stored = await areaGet('local', FOCUS_KEY);
  return stored ?? initialFocusState(durationMs);
}

export async function saveFocusState(state) {
  await areaSet('local', FOCUS_KEY, state);
}

export function onFocusChanged(cb) {
  addChangeListener('local', FOCUS_KEY, (value) => {
    if (value) cb(value);
  });
}

// --- wallpaper image (data URL, capped by the settings UI) ---

export async function getImage() {
  return (await areaGet('local', IMAGE_KEY)) ?? null;
}

export async function setImage(dataUrl) {
  await areaSet('local', IMAGE_KEY, dataUrl);
}

export function onImageChanged(cb) {
  addChangeListener('local', IMAGE_KEY, (value) => cb(value ?? null));
}
