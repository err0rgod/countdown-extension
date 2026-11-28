/**
 * Focus timer: pure state machine, independent of the main countdown.
 *
 * State shape: { status, endTime, remainingMs }
 *   idle    — fresh, remainingMs = full duration
 *   running — counting down to endTime (epoch ms)
 *   paused  — remainingMs frozen
 *   done    — reached zero
 *
 * The wall-clock deadline (endTime) is the source of truth while running,
 * so tab suspension and clock drift can't skew the session.
 */

export function initialFocusState(durationMs) {
  return { status: 'idle', endTime: null, remainingMs: durationMs };
}

export function focusRemainingMs(state, now = Date.now()) {
  if (state.status === 'running') return Math.max(0, state.endTime - now);
  return state.remainingMs;
}

/**
 * Reduce an action into the next state.
 * Actions: 'start' | 'pause' | 'resume' | 'reset' | 'tick'
 * durationMs is only needed for start/reset.
 */
export function transition(state, action, now = Date.now(), durationMs = state.remainingMs) {
  switch (action) {
    case 'start':
      return { status: 'running', endTime: now + durationMs, remainingMs: durationMs };
    case 'pause':
      if (state.status !== 'running') return state;
      return { status: 'paused', endTime: null, remainingMs: Math.max(0, state.endTime - now) };
    case 'resume':
      if (state.status !== 'paused') return state;
      return { status: 'running', endTime: now + state.remainingMs, remainingMs: state.remainingMs };
    case 'reset':
      return initialFocusState(durationMs);
    case 'tick':
      if (state.status === 'running' && now >= state.endTime) {
        return { status: 'done', endTime: null, remainingMs: 0 };
      }
      return state;
    default:
      return state;
  }
}

/** "25:00", or "1:05:00" once an hour or more remains. */
export function formatClock(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
