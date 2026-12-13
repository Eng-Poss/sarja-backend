import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { getClientIp } from '../utils/request.util';
import { normalizePhone } from '../utils/phone.util';

export const RATE_LIMIT_KEY = 'rate_limit_options';

export interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
  includePhone?: boolean;
}

/**
 * Applies a sliding-window rate limit to a route handler or controller.
 */
export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);

interface Bucket {
  timestamps: number[];
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  limit: 120,
  windowSeconds: 60,
};

const MAX_TRACKED_KEYS = 20_000;

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  private lastPruneAt = Date.now();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const options =
      this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? DEFAULT_OPTIONS;

    const req = context.switchToHttp().getRequest<Request>();
    const ip = getClientIp(req);
    const routePath = `${req.method}:${req.baseUrl}${req.path}`;

    let key = `${ip}|${routePath}`;
    if (options.includePhone) {
      const body = req.body as Record<string, unknown> | undefined;
      const rawPhone = typeof body?.phone === 'string' ? body.phone : '';
      if (rawPhone) {
        key = `${key}|${normalizePhone(rawPhone)}`;
      }
    }

    const now = Date.now();
    const windowMs = options.windowSeconds * 1000;
    this.pruneIfNeeded(now, windowMs);

    const existing = this.buckets.get(key) ?? { timestamps: [] };
    const recent = existing.timestamps.filter((ts) => now - ts < windowMs);

    if (recent.length >= options.limit) {
      throw new HttpException(
        {
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many requests, please try again later',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recent.push(now);
    this.buckets.set(key, { timestamps: recent });
    return true;
  }

  private pruneIfNeeded(now: number, maxWindowMs: number): void {
    if (
      this.buckets.size < MAX_TRACKED_KEYS &&
      now - this.lastPruneAt < 60_000
    ) {
      return;
    }

    this.lastPruneAt = now;
    for (const [key, bucket] of this.buckets.entries()) {
      const latest = bucket.timestamps[bucket.timestamps.length - 1] ?? 0;
      if (now - latest > Math.max(maxWindowMs, 300_000)) {
        this.buckets.delete(key);
      }
    }
  }
}
