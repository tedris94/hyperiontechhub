/**
 * Session policy for dashboard / admin auth.
 *
 * OWASP Session Management Cheat Sheet:
 * - Idle: 15–30 minutes for lower-risk apps; 30 minutes is the usual admin CMS balance.
 * - Absolute: 4–8 hours for full-day office use.
 *
 * Idle is enforced by a short JWT that is renewed on activity.
 * Absolute is enforced by a login-time cookie that blocks further renewal.
 */

export const SESSION_IDLE_SECONDS = 30 * 60
export const SESSION_ABSOLUTE_SECONDS = 8 * 60 * 60
export const SESSION_STARTED_COOKIE = 'payload-session-started'

export function sessionStartedCookieOptions(maxAgeSeconds = SESSION_ABSOLUTE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  }
}
