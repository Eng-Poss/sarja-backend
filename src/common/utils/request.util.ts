import { Request } from 'express';

/**
 * Extracts a normalized client IP address from the incoming Express request.
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * Extracts the User-Agent header safely.
 */
export function getUserAgent(req: Request): string {
  const agent = req.headers['user-agent'];
  return typeof agent === 'string' && agent.length > 0
    ? agent
    : 'Unknown Device';
}
