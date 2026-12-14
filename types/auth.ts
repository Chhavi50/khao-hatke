export type UserRole = "user" | "admin";

export interface UserDocument {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isVerified: boolean;
  verifiedAt: string | null;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string | null;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  createdAt: string;
  lastLoginAt?: string | null;
}

export type OtpPurpose = "signup" | "login" | "password_reset";

export interface OtpVerificationDocument {
  id: string;
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: Date;
  createdAt: Date;
  lastSentAt: Date;
  attempts: number;
  used: boolean;
  verifiedForReset?: boolean;
  pendingName?: string;
  pendingPasswordHash?: string;
  pendingRememberMe?: boolean;
}

export interface FavoriteDocument {
  userId: string;
  restaurantId: string;
  createdAt: string;
}

export interface DealDocument {
  id: string;
  restaurantId: string;
  title: string;
  description?: string;
  platform: string;
  discountLabel: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
