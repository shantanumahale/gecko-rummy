export interface User {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  avatar_url: string | null;
  role: 'user' | 'moderator' | 'admin' | 'market_creator';
  tier: 'gecko' | 'chameleon' | 'komodo' | 'dragon';
  referral_code: string;
  referred_by: string | null;
  mfa_enabled: boolean;
  mfa_secret: string | null;
  is_active: boolean;
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface UserPublic {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  role: string;
  tier: string;
  referral_code: string;
  mfa_enabled: boolean;
  created_at: Date;
}

export function toPublicUser(user: User): UserPublic {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    avatar_url: user.avatar_url,
    role: user.role,
    tier: user.tier,
    referral_code: user.referral_code,
    mfa_enabled: user.mfa_enabled,
    created_at: user.created_at,
  };
}
