import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { query, getClient } from '../utils/db.js';
import { signAccessToken, signRefreshToken, verifyToken, RefreshTokenPayload } from '../utils/jwt.js';
import { toPublicUser, User } from '../models/user.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { config } from '../config.js';

const router = Router();

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Validation schemas
const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  display_name: z.string().min(2).max(50),
  referral_code: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// POST /auth/register
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.issues } });
      return;
    }

    const { email, password, display_name, referral_code } = parsed.data;

    // Check if email already exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists' } });
      return;
    }

    // Validate referral code if provided
    let referredByUserId: string | null = null;
    if (referral_code) {
      const referrer = await query('SELECT id FROM users WHERE referral_code = $1', [referral_code.toUpperCase()]);
      if (referrer.rows.length === 0) {
        res.status(400).json({ error: { code: 'INVALID_REFERRAL', message: 'Invalid referral code' } });
        return;
      }
      referredByUserId = referrer.rows[0].id;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userReferralCode = generateReferralCode();
    const userId = uuidv4();

    // Use a transaction: create user, wallet, profile, and process referral
    const client = await getClient();
    try {
      await client.query('BEGIN');

      // Create user
      await client.query(
        `INSERT INTO users (id, email, password_hash, display_name, referral_code, referred_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userId, email.toLowerCase(), passwordHash, display_name, userReferralCode, referredByUserId]
      );

      // Create wallet with signup bonus
      const walletResult = await client.query(
        `INSERT INTO wallets (user_id, available_balance, reserved_balance, total_balance, lifetime_earned)
         VALUES ($1, $2, 0, $2, $2) RETURNING id`,
        [userId, config.scales.signupBonus]
      );
      const walletId = walletResult.rows[0].id;

      // Record signup bonus transaction
      await client.query(
        `INSERT INTO transactions (wallet_id, type, amount, balance_after, description)
         VALUES ($1, 'signup_bonus', $2, $2, 'Welcome to Gecko Rummy! Here are your starting Scales.')`,
        [walletId, config.scales.signupBonus]
      );

      // Create profile
      await client.query('INSERT INTO profiles (user_id) VALUES ($1)', [userId]);

      // Process referral bonus
      if (referredByUserId) {
        // Credit referrer
        await client.query(
          `UPDATE wallets SET
            available_balance = available_balance + $1,
            total_balance = total_balance + $1,
            lifetime_earned = lifetime_earned + $1
          WHERE user_id = $2`,
          [config.scales.referralBonus, referredByUserId]
        );

        const referrerWallet = await client.query(
          'SELECT id, total_balance FROM wallets WHERE user_id = $1',
          [referredByUserId]
        );

        await client.query(
          `INSERT INTO transactions (wallet_id, type, amount, balance_after, reference_id, reference_type, description)
           VALUES ($1, 'referral_bonus', $2, $3, $4, 'user', 'Referral bonus: a new user joined with your code!')`,
          [referrerWallet.rows[0].id, config.scales.referralBonus, referrerWallet.rows[0].total_balance, userId]
        );

        // Credit new user
        await client.query(
          `UPDATE wallets SET
            available_balance = available_balance + $1,
            total_balance = total_balance + $1,
            lifetime_earned = lifetime_earned + $1
          WHERE user_id = $2`,
          [config.scales.referralBonus, userId]
        );

        await client.query(
          `INSERT INTO transactions (wallet_id, type, amount, balance_after, reference_id, reference_type, description)
           VALUES ($1, 'referral_bonus', $2, $3, $4, 'user', 'Referral bonus: welcome gift for joining with a referral code!')`,
          [walletId, config.scales.referralBonus, config.scales.signupBonus + config.scales.referralBonus, referredByUserId]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    // Fetch created user
    const userResult = await query<User>('SELECT * FROM users WHERE id = $1', [userId]);
    const user = userResult.rows[0];

    // Generate tokens
    const tokenId = uuidv4();
    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      tier: user.tier,
    });
    const refreshToken = signRefreshToken({ userId: user.id, tokenId });

    // Store refresh token
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await query(
      'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, NOW() + INTERVAL \'7 days\')',
      [tokenId, user.id, refreshHash]
    );

    const startingBalance = referredByUserId
      ? config.scales.signupBonus + config.scales.referralBonus
      : config.scales.signupBonus;

    res.status(201).json({
      user: toPublicUser(user),
      tokens: { access_token: accessToken, refresh_token: refreshToken },
      wallet: { balance: startingBalance, currency: 'SC' },
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } });
  }
});

// POST /auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.issues } });
      return;
    }

    const { email, password } = parsed.data;

    const result = await query<User>('SELECT * FROM users WHERE email = $1 AND is_active = TRUE', [email.toLowerCase()]);
    if (result.rows.length === 0) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
      return;
    }

    const user = result.rows[0];
    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
      return;
    }

    // Update last login
    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    // Generate tokens
    const tokenId = uuidv4();
    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      tier: user.tier,
    });
    const refreshToken = signRefreshToken({ userId: user.id, tokenId });

    // Store refresh token
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await query(
      'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, NOW() + INTERVAL \'7 days\')',
      [tokenId, user.id, refreshHash]
    );

    // Get wallet balance
    const walletResult = await query('SELECT total_balance FROM wallets WHERE user_id = $1', [user.id]);
    const balance = walletResult.rows[0]?.total_balance || 0;

    res.json({
      user: toPublicUser(user),
      tokens: { access_token: accessToken, refresh_token: refreshToken },
      wallet: { balance, currency: 'SC' },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Login failed' } });
  }
});

// POST /auth/refresh
router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) {
      res.status(400).json({ error: { code: 'MISSING_TOKEN', message: 'Refresh token is required' } });
      return;
    }

    let payload: RefreshTokenPayload;
    try {
      payload = verifyToken<RefreshTokenPayload>(refresh_token);
    } catch {
      res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Refresh token is invalid or expired' } });
      return;
    }

    // Verify token exists in database
    const tokenResult = await query(
      'SELECT * FROM refresh_tokens WHERE id = $1 AND user_id = $2 AND expires_at > NOW()',
      [payload.tokenId, payload.userId]
    );

    if (tokenResult.rows.length === 0) {
      res.status(401).json({ error: { code: 'TOKEN_REVOKED', message: 'Refresh token has been revoked' } });
      return;
    }

    // Delete old token (rotation)
    await query('DELETE FROM refresh_tokens WHERE id = $1', [payload.tokenId]);

    // Get user
    const userResult = await query<User>('SELECT * FROM users WHERE id = $1 AND is_active = TRUE', [payload.userId]);
    if (userResult.rows.length === 0) {
      res.status(401).json({ error: { code: 'USER_DISABLED', message: 'Account is disabled' } });
      return;
    }

    const user = userResult.rows[0];

    // Issue new token pair
    const newTokenId = uuidv4();
    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      tier: user.tier,
    });
    const newRefreshToken = signRefreshToken({ userId: user.id, tokenId: newTokenId });

    const refreshHash = await bcrypt.hash(newRefreshToken, 10);
    await query(
      'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, NOW() + INTERVAL \'7 days\')',
      [newTokenId, user.id, refreshHash]
    );

    res.json({
      tokens: { access_token: accessToken, refresh_token: newRefreshToken },
    });
  } catch (err) {
    console.error('Refresh error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Token refresh failed' } });
  }
});

// GET /auth/me
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userResult = await query<User>('SELECT * FROM users WHERE id = $1', [req.user!.userId]);
    if (userResult.rows.length === 0) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }

    const walletResult = await query(
      'SELECT available_balance, reserved_balance, total_balance, trades_today, lifetime_earned, lifetime_traded FROM wallets WHERE user_id = $1',
      [req.user!.userId]
    );

    res.json({
      user: toPublicUser(userResult.rows[0]),
      wallet: walletResult.rows[0] || null,
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to get profile' } });
  }
});

// GET /auth/referral-code
router.get('/referral-code', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const result = await query('SELECT referral_code FROM users WHERE id = $1', [req.user!.userId]);
    res.json({ referral_code: result.rows[0]?.referral_code });
  } catch (err) {
    console.error('Referral code error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to get referral code' } });
  }
});

// POST /auth/logout
router.post('/logout', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Delete all refresh tokens for this user
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [req.user!.userId]);
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Logout failed' } });
  }
});

export default router;
