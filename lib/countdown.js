/**
 * Pure countdown math. No DOM, no storage — imported by newtab.js and by
 * the unit tests, so keep it dependency-free.
 */

/**
 * Resolve the effective target instant.
 * settings.targetDate is an ISO string; '' or unparseable falls back to
 * next Jan 1 at 00:00 local time.
 */
export function resolveTargetDate(settings, now = new Date()) {
  if (settings.targetDate) {
    const parsed = new Date(settings.targetDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
}

/**
 * Break the remaining time into calendar-ish units.
 * Always call with a fresh `now` (from a tick) so drift never accumulates.
 */
export function computeRemaining(target, now = new Date()) {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) {
    return { ms: 0, days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  }
  const totalSec = Math.floor(ms / 1000);
  return {
    ms,
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    done: false,
  };
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Render a remaining-time object as display text.
 * format 'full': "123d 04:05:06" (days segment omitted when 0)
 * format 'days': "124 days" (ceiling — counts the partial final day)
 */
export function formatRemaining(r, { showSeconds = true, format = 'full' } = {}) {
  if (format === 'days') {
    const total = r.done ? 0 : Math.ceil(r.ms / 86_400_000);
    return `${total} ${total === 1 ? 'day' : 'days'}`;
  }
  const hms = showSeconds
    ? `${pad2(r.hours)}:${pad2(r.minutes)}:${pad2(r.seconds)}`
    : `${pad2(r.hours)}:${pad2(r.minutes)}`;
  return r.days > 0 ? `${r.days}d ${hms}` : hms;
}
