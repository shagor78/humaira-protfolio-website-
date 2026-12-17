import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyAdminSessionToken } from '../lib/auth-crypto.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';

export interface AuthenticatedAdmin {
  id: number;
  email: string;
  name: string;
  uid?: string | null;
  authProvider: 'firebase' | 'session';
}

export interface AdminRequest extends Request {
  admin?: AuthenticatedAdmin;
}

const DEFAULT_OWNER_EMAIL = (process.env['ADMIN_EMAIL'] || 'shagorxxaa@gmail.com').toLowerCase();

export const requireAdmin = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  // 1. Check server-signed admin session token (password / passcode login)
  if (token.startsWith('adm.')) {
    const session = verifyAdminSessionToken(token);
    if (!session) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    try {
      const existing = await db
        .select({
          id: adminUsers.id,
          email: adminUsers.email,
          name: adminUsers.name,
          uid: adminUsers.uid,
        })
        .from(adminUsers)
        .where(eq(adminUsers.id, session.adminId))
        .limit(1);

      if (existing.length === 0) {
        res.status(401).json({ error: 'Admin account no longer exists.' });
        return;
      }

      req.admin = {
        ...existing[0],
        authProvider: 'session',
      };
      next();
      return;
    } catch (error) {
      console.error('Admin session verification error:', error);
      res.status(500).json({ error: 'Authentication verification failed.' });
      return;
    }
  }

  // 2. Verify Firebase ID Token (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!email) {
      res.status(403).json({ error: 'Google account must have a verified email.' });
      return;
    }

    const existingAdmins = await db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        name: adminUsers.name,
        uid: adminUsers.uid,
      })
      .from(adminUsers);

    const matched = existingAdmins.find(
      (a) => a.uid === decoded.uid || a.email.toLowerCase() === email,
    );

    if (!matched) {
      // Allow initial owner email or first-ever admin bootstrap via Google Sign-In
      if (email === DEFAULT_OWNER_EMAIL || existingAdmins.length === 0) {
        const [created] = await db
          .insert(adminUsers)
          .values({
            uid: decoded.uid,
            email,
            name: decoded.name || email.split('@')[0],
            role: 'admin',
            lastLoginAt: new Date(),
          })
          .onConflictDoUpdate({
            target: adminUsers.email,
            set: { uid: decoded.uid, lastLoginAt: new Date() },
          })
          .returning({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            uid: adminUsers.uid,
          });
        req.admin = { ...created, authProvider: 'firebase' };
        next();
        return;
      }

      res.status(403).json({ error: 'Forbidden: This account is not authorized as an administrator.' });
      return;
    }

    req.admin = {
      ...matched,
      authProvider: 'firebase',
    };
    next();
  } catch (error) {
    console.error('Firebase token verification error:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
};

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

export function createRateLimiter(options: {
  keyPrefix: string;
  maxRequests: number;
  windowMs: number;
}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    const current = buckets.get(key);
    if (!current || now > current.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (current.count >= options.maxRequests) {
      const retryAfterSec = Math.ceil((current.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `Too many requests. Please wait ${retryAfterSec} seconds before trying again.`,
      });
      return;
    }

    current.count += 1;
    next();
  };
}
