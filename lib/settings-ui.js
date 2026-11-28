/**
 * Settings form renderer, shared by the new-tab slide-in panel
 * (newtab.js) and the standalone options page (settings.js).
 * Field definitions derive from lib/defaults.js.
 */

import { FONT_STACKS, PLACEMENTS, CORNERS, COUNTDOWN_FORMATS, WALLPAPER_MODES } from './defaults.js';
import { getSettings, saveSettings, setImage } from './store.js';
import { applyBrowserTheme } from './theme.js';

/** Max stored image size — chrome.storage.local allows ~10MB total. */
const MAX_IMAGE_BYTES = 5_000_000;
const MAX_IMAGE_WIDTH = 1920;

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of children) node.append(child);
  return node;
}

/** Debounce for text/range inputs so typing doesn't spam storage. */
function debounce(fn, ms = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function toLocalInputValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fromLocalInputValue(value) {
  return value ? new Date(value).toISOString() : '';
}

function downscaleImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      const scale = Math.min(1, MAX_IMAGE_WIDTH / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read image file.'));
    img.src = URL.createObjectURL(file);
  });
}

function row(labelText, control, hintText) {
  const rowEl = el('label', { className: 'field' }, [
    el('span', { className: 'field-label', textContent: labelText }),
    control,
  ]);
  if (hintText) rowEl.append(el('span', { className: 'field-hint', textContent: hintText }));
  return rowEl;
}

/** 3x3 placement picker. */
function placementGrid(current, onChange) {
  const grid = el('div', { className: 'placement-grid', role: 'group', ariaLabel: 'Countdown placement' });
  for (const pos of PLACEMENTS) {
    const btn = el('button', {
      type: 'button',
      className: 'placement-cell',
      ariaLabel: pos,
      ariaPressed: String(pos === current),
      title: pos,
    });
    btn.addEventListener('click', () => {
      grid.querySelectorAll('.placement-cell').forEach((c) => (c.ariaPressed = 'false'));
      btn.ariaPressed = 'true';
      onChange(pos);
    });
    grid.append(btn);
  }
  return grid;
}

/**
 * Render the full settings form into `container`.
 */
export async function renderSettingsUI(container) {
  const settings = await getSettings();
  const save = (patch) => saveSettings(patch);
  const saveDebounced = debounce(save);

  container.textContent = '';
  container.classList.add('settings-form');

  const fields = [];

  /** Collapsible section: <details> keeps option groups reachable without scrolling. */
  function detailsSection(title, rows, open = false) {
    return el('details', { className: 'settings-section', open }, [
      el('summary', { textContent: title }),
      ...rows,
    ]);
  }

  // --- Countdown ---
  const labelInput = el('input', { type: 'text', value: settings.label, placeholder: 'e.g. Until 2027', maxLength: 60 });

  labelInput.addEventListener('input', () => saveDebounced({ label: labelInput.value }));

  const dateInput = el('input', { type: 'datetime-local', value: toLocalInputValue(settings.targetDate) });
  dateInput.addEventListener('change', () => save({ targetDate: fromLocalInputValue(dateInput.value) }));

  const formatSelect = el('select', {},
    Object.entries(COUNTDOWN_FORMATS).map(([value, text]) =>
      el('option', { value, textContent: text, selected: value === settings.format })));
  formatSelect.addEventListener('change', () => save({ format: formatSelect.value }));

  const secondsInput = el('input', { type: 'checkbox', checked: settings.showSeconds });
  secondsInput.addEventListener('change', () => save({ showSeconds: secondsInput.checked }));

  const secondsRow = row('Show seconds', secondsInput);
  const countdownSection = detailsSection('Countdown', [
    row('Label', labelInput, 'Shown above the countdown.'),
    row('Target date', dateInput, 'Empty counts down to next New Year.'),
    row('Format', formatSelect),
    secondsRow,
  ], true);

  // --- Appearance ---
  const wallpaperSelect = el('select', {},
    Object.entries(WALLPAPER_MODES).map(([value, text]) =>
      el('option', { value, textContent: text, selected: value === settings.wallpaper })));

  const bgInput = el('input', { type: 'color', value: settings.bgColor });
  bgInput.addEventListener('input', () => saveDebounced({ bgColor: bgInput.value }));

  const bg2Input = el('input', { type: 'color', value: settings.bgColor2 });
  bg2Input.addEventListener('input', () => saveDebounced({ bgColor2: bg2Input.value }));

  const imageInput = el('input', { type: 'file', accept: 'image/*' });
  const imageHint = el('span', { className: 'field-hint' });
  imageInput.addEventListener('change', async () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await downscaleImage(file);
      if (dataUrl.length > MAX_IMAGE_BYTES) {
        imageHint.textContent = 'Image too large after compression — try a smaller one.';
        return;
      }
      await setImage(dataUrl);
      imageHint.textContent = 'Wallpaper updated.';
    } catch {
      imageHint.textContent = 'Could not read that image.';
    }
  });

  wallpaperSelect.addEventListener('change', () => {
    save({ wallpaper: wallpaperSelect.value }).then(updateVisibility);
  });

  const fgInput = el('input', { type: 'color', value: settings.fgColor });
  fgInput.addEventListener('input', () => saveDebounced({ fgColor: fgInput.value }));

  const fontSelect = el('select', {},
    Object.keys(FONT_STACKS).map((value) =>
      el('option', { value, textContent: value, selected: value === settings.font })));
  fontSelect.addEventListener('change', () => save({ font: fontSelect.value }));

  const sizeInput = el('input', { type: 'range', min: '0.5', max: '2', step: '0.05', value: String(settings.fontSize) });
  sizeInput.addEventListener('input', () => saveDebounced({ fontSize: Number(sizeInput.value) }));

  const themeSyncInput = el('input', { type: 'checkbox', checked: settings.syncBrowserTheme });
  themeSyncInput.addEventListener('change', () => {
    save({ syncBrowserTheme: themeSyncInput.checked }).then(applyBrowserTheme);
  });

  const bg2Row = row('Gradient end', bg2Input);
  const imageRow = row('Wallpaper image', imageInput);
  imageRow.append(imageHint);

  const appearanceSection = detailsSection('Appearance', [
    row('Wallpaper', wallpaperSelect),
    row('Background', bgInput),
    bg2Row,
    imageRow,
    row('Text color', fgInput),
    row('Font', fontSelect),
    row('Size', sizeInput),
    row('Placement', placementGrid(settings.placement, (placement) => save({ placement }))),
    row('Sync browser theme', themeSyncInput, 'Recolors the browser toolbar to match.'),
  ]);

  // --- Focus timer ---
  const focusEnabledInput = el('input', { type: 'checkbox', checked: settings.focusEnabled });
  focusEnabledInput.addEventListener('change', () => save({ focusEnabled: focusEnabledInput.checked }));

  const focusMinutesInput = el('input', {
    type: 'number', min: '1', max: '180', step: '1', value: String(settings.focusMinutes),
  });
  focusMinutesInput.addEventListener('change', () => {
    const minutes = Math.min(180, Math.max(1, Number(focusMinutesInput.value) || 25));
    focusMinutesInput.value = String(minutes);
    save({ focusMinutes: minutes });
  });

  const cornerSelect = el('select', {},
    CORNERS.map((value) => el('option', { value, textContent: value, selected: value === settings.focusCorner })));
  cornerSelect.addEventListener('change', () => save({ focusCorner: cornerSelect.value }));

  const focusSection = detailsSection('Focus timer', [
    row('Enabled', focusEnabledInput),
    row('Minutes', focusMinutesInput),
    row('Corner', cornerSelect),
  ]);

  function updateVisibility() {
    bg2Row.hidden = wallpaperSelect.value !== 'gradient';
    imageRow.hidden = wallpaperSelect.value !== 'image';
    secondsRow.hidden = formatSelect.value === 'days';
  }
  updateVisibility();

  container.append(countdownSection, appearanceSection, focusSection);
  return fields;
}
