/**
 * New tab controller: applies settings to the DOM, runs one 1s tick that
 * re-renders both the countdown and the focus chip, and wires the settings
 * panel. All state lives in chrome.storage; this module is a thin shell.
 */

import { FONT_STACKS } from './lib/defaults.js';
import * as store from './lib/store.js';
import { resolveTargetDate, computeRemaining, formatRemaining } from './lib/countdown.js';
import { focusRemainingMs, transition, formatClock } from './lib/focus.js';
import { renderSettingsUI } from './lib/settings-ui.js';

const FOCUS_ALARM = 'focus-done';

const els = {
  stage: document.getElementById('stage'),
  label: document.getElementById('label'),
  time: document.getElementById('time'),
  target: document.getElementById('target'),
  focusChip: document.getElementById('focus-chip'),
  focusTime: document.getElementById('focus-time'),
  focusToggle: document.getElementById('focus-toggle'),
  focusReset: document.getElementById('focus-reset'),
  gear: document.getElementById('settings-gear'),
  panel: document.getElementById('settings-panel'),
  panelRoot: document.getElementById('settings-root'),
  panelClose: document.getElementById('settings-close'),
};

let settings = null;
let focusState = null;

const hasAlarms = typeof chrome !== 'undefined' && Boolean(chrome.alarms);

function focusDurationMs() {
  return settings.focusMinutes * 60_000;
}

function applySettings() {
  const root = document.documentElement.style;
  root.setProperty('--bg', settings.bgColor);
  root.setProperty('--bg2', settings.bgColor2);
  root.setProperty('--fg', settings.fgColor);
  root.setProperty('--font', FONT_STACKS[settings.font] ?? FONT_STACKS.system);
  root.setProperty('--scale', String(settings.fontSize));

  document.body.dataset.wallpaper = settings.wallpaper;
  if (settings.wallpaper === 'image') {
    store.getImage().then((dataUrl) => {
      document.body.style.backgroundImage = dataUrl ? `url("${dataUrl}")` : 'none';
    });
  } else {
    document.body.style.backgroundImage = 'none';
  }

  els.stage.dataset.placement = settings.placement;
  els.label.hidden = !settings.label;
  els.label.textContent = settings.label;

  els.focusChip.hidden = !settings.focusEnabled;
  els.focusChip.dataset.corner = settings.focusCorner;
}

function renderCountdown() {
  const target = resolveTargetDate(settings);
  const remaining = computeRemaining(target);
  els.time.textContent = remaining.done ? formatRemaining(remaining, settings) : formatRemaining(remaining, settings);
  els.time.classList.toggle('done', remaining.done);
  els.target.textContent = remaining.done
    ? 'Countdown complete'
    : `until ${target.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`;
}

function renderFocus() {
  if (els.focusChip.hidden) return;
  const advanced = transition(focusState, 'tick');
  if (advanced !== focusState) {
    focusState = advanced;
    store.saveFocusState(focusState);
  }
  els.focusTime.textContent = formatClock(focusRemainingMs(focusState));
  els.focusChip.classList.toggle('running', focusState.status === 'running');
  els.focusChip.classList.toggle('done', focusState.status === 'done');
  els.focusToggle.textContent = focusState.status === 'running' ? 'Pause' : focusState.status === 'paused' ? 'Resume' : 'Start';
}

async function setFocusState(next) {
  focusState = next;
  await store.saveFocusState(next);
  if (!hasAlarms) return;
  await chrome.alarms.clear(FOCUS_ALARM);
  if (next.status === 'running') {
    chrome.alarms.create(FOCUS_ALARM, { when: next.endTime });
  }
}

function wireFocusControls() {
  els.focusToggle.addEventListener('click', () => {
    const action = focusState.status === 'running' ? 'pause' : focusState.status === 'paused' ? 'resume' : 'start';
    setFocusState(transition(focusState, action, Date.now(), focusDurationMs()));
  });
  els.focusReset.addEventListener('click', () => {
    setFocusState(transition(focusState, 'reset', Date.now(), focusDurationMs()));
  });
}

function wireSettingsPanel() {
  let rendered = false;
  els.gear.addEventListener('click', async () => {
    els.panel.hidden = !els.panel.hidden;
    if (!els.panel.hidden && !rendered) {
      rendered = true;
      await renderSettingsUI(els.panelRoot);
    }
  });
  els.panelClose.addEventListener('click', () => {
    els.panel.hidden = true;
  });
}

async function init() {
  settings = await store.getSettings();
  focusState = await store.getFocusState(focusDurationMs());

  applySettings();
  renderCountdown();
  renderFocus();

  setInterval(() => {
    renderCountdown();
    renderFocus();
  }, 1000);

  store.onSettingsChanged((next) => {
    settings = next;
    applySettings();
    renderCountdown();
    renderFocus();
  });
  store.onFocusChanged((next) => {
    focusState = next;
    renderFocus();
  });
  store.onImageChanged(() => applySettings());

  wireFocusControls();
  wireSettingsPanel();
}

init();
