/**
 * Background service worker: fires a notification when a focus session
 * completes, so the timer survives closing every New Tab page.
 * The alarm deadline is the source of truth; open tabs re-render from
 * storage and never depend on this worker.
 */
const FOCUS_ALARM = 'focus-done';

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== FOCUS_ALARM) return;
  chrome.notifications.create(FOCUS_ALARM, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title: 'Focus session complete',
    message: 'Time for a break.',
    priority: 1,
  });
});
