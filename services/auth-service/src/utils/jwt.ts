import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
  tier: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.accessExpiry,
    issuer: 'gecko-rummy',
    subject: payload.userId,
  });
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.refreshExpiry,
    issuer: 'gecko-rummy',
    subject: payload.userId,
  });
}

export function verifyToken<T>(token: string): T {
  return jwt.verify(token, config.jwt.secret, {
    issuer: 'gecko-rummy',
  }) as T;
}
