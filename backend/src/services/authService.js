import prisma from '../config/db.js';
import { generateSessionToken, hashToken, hashPassword, comparePassword } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';
import { OAuth2Client } from 'google-auth-library';
import { runtimeConfig } from '../config/runtimeConfig.js';

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const googleClient = new OAuth2Client();

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

async function createSession(userId) {
  const sessionToken = generateSessionToken();
  const tokenHash = hashToken(sessionToken);
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

  await prisma.session.create({
    data: { userId, tokenHash, expiresAt },
  });

  return { sessionToken, expiresAt };
}

async function verifyGoogleCredential(idToken) {
  if (!runtimeConfig.googleWebClientId) {
    throw new AppError('Google sign-in is not configured.', 503, 'GOOGLE_AUTH_UNAVAILABLE');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: runtimeConfig.googleWebClientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Google sign-in could not be verified.', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const issuerIsValid = payload?.iss === 'accounts.google.com' || payload?.iss === 'https://accounts.google.com';
  const isExpired = !Number.isInteger(payload?.exp) || payload.exp <= Math.floor(Date.now() / 1000);
  const audienceIsValid = payload?.aud === runtimeConfig.googleWebClientId;
  const hasRequiredIdentity = typeof payload?.sub === 'string'
    && payload.sub.length > 0
    && typeof payload.email === 'string'
    && payload.email.length > 0
    && payload.email_verified === true;

  if (!issuerIsValid || isExpired || !audienceIsValid || !hasRequiredIdentity) {
    throw new AppError('Google sign-in could not be verified.', 401, 'INVALID_GOOGLE_TOKEN');
  }

  return payload;
}

/**
 * Register a new landlord user and create an initial active session
 */
export async function registerUser({
  name,
  email,
  password,
  termsAccepted,
  privacyPolicyAccepted,
}) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new AppError('An account with this email address already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(password);

  // Transactionally create user and their initial session
  const sessionToken = generateSessionToken();
  const tokenHash = hashToken(sessionToken);
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

  const { user } = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        termsAcceptedAt: termsAccepted ? new Date() : null,
        privacyPolicyVersion: privacyPolicyAccepted ? '2026-10-29' : null,
        privacyPolicyAcceptedAt: privacyPolicyAccepted ? new Date() : null,
      },
    });

    await tx.session.create({
      data: {
        userId: createdUser.id,
        tokenHash,
        expiresAt,
      },
    });

    return { user: createdUser };
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
    sessionToken,
    expiresAt,
  };
}

/**
 * Authenticate landlord user and issue a new database-backed session
 */
export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  // Use generic credential error to prevent email enumeration
  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Issue new cryptographically random session token
  const sessionToken = generateSessionToken();
  const tokenHash = hashToken(sessionToken);
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
    sessionToken,
    expiresAt,
  };
}

/**
 * Verify a Google ID token, then use the same opaque database-backed session
 * flow as password authentication. Email matches are never used to auto-link.
 */
export async function loginWithGoogle({ idToken, termsAccepted, privacyPolicyAccepted }) {
  const payload = await verifyGoogleCredential(idToken);
  const googleSubject = payload.sub;
  const normalizedEmail = payload.email.trim().toLowerCase();

  const existingGoogleUser = await prisma.user.findUnique({
    where: { googleSubject },
  });

  if (existingGoogleUser) {
    const session = await createSession(existingGoogleUser.id);
    return {
      user: publicUser(existingGoogleUser),
      ...session,
    };
  }

  const existingEmailUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingEmailUser) {
    throw new AppError(
      'This email already has an IKTIS account. Sign in with your password before linking Google.',
      409,
      'GOOGLE_ACCOUNT_CONFLICT'
    );
  }

  if (!termsAccepted || !privacyPolicyAccepted) {
    throw new AppError(
      'Accept the Terms of Service and Privacy Policy before creating an account with Google.',
      400,
      'POLICY_ACCEPTANCE_REQUIRED'
    );
  }

  // Google-only accounts receive a random unusable password hash. Password
  // authentication remains available only through the existing reset flow.
  const passwordHash = await hashPassword(generateSessionToken());
  const name = typeof payload.name === 'string' && payload.name.trim().length >= 2
    ? payload.name.trim().slice(0, 100)
    : normalizedEmail.split('@')[0].slice(0, 100);

  try {
    const { user, sessionToken, expiresAt } = await prisma.$transaction(async (tx) => {
      const sessionExpiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
      const createdUser = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
          googleSubject,
          termsAcceptedAt: new Date(),
          privacyPolicyVersion: '2026-10-29',
          privacyPolicyAcceptedAt: new Date(),
        },
      });

      const sessionTokenValue = generateSessionToken();
      await tx.session.create({
        data: {
          userId: createdUser.id,
          tokenHash: hashToken(sessionTokenValue),
          expiresAt: sessionExpiresAt,
        },
      });

      return {
        user: createdUser,
        sessionToken: sessionTokenValue,
        expiresAt: sessionExpiresAt,
      };
    });

    return { user: publicUser(user), sessionToken, expiresAt };
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new AppError('This Google account is already registered. Please try signing in again.', 409, 'GOOGLE_ACCOUNT_EXISTS');
    }
    throw error;
  }
}

/**
 * Validate an incoming session token against MySQL Session table
 */
export async function validateSession(sessionToken) {
  if (!sessionToken || typeof sessionToken !== 'string') {
    return null;
  }

  const tokenHash = hashToken(sessionToken);

  const now = new Date();
  const session = await prisma.session.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: now },
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (!session.user) {
    return null;
  }

  return {
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
    },
    user: session.user,
  };
}

/**
 * Invalidate a session upon logout
 */
export async function logoutUser(sessionToken) {
  if (!sessionToken || typeof sessionToken !== 'string') {
    return;
  }

  const tokenHash = hashToken(sessionToken);

  await prisma.session.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

/**
 * Revoke all active sessions belonging to a user (used on password change)
 */
export async function revokeAllUserSessions(userId) {
  if (!userId) return;

  await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

/**
 * Change a password, revoke all previous sessions, and issue a replacement session.
 */
export async function changeUserPassword({ userId, currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });

  if (!user || !(await comparePassword(currentPassword, user.passwordHash))) {
    throw new AppError('Current password is incorrect.', 401, 'INVALID_CURRENT_PASSWORD');
  }

  const passwordHash = await hashPassword(newPassword);
  const sessionToken = generateSessionToken();
  const tokenHash = hashToken(sessionToken);
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await tx.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await tx.session.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  });

  return { sessionToken, expiresAt };
}

export async function updateUserProfile(userId, { name, email }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await prisma.user.findFirst({
    where: {
      email: normalizedEmail,
      NOT: { id: userId },
    },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError('An account with this email address already exists', 409, 'EMAIL_EXISTS');
  }

  return prisma.user.update({
    where: { id: userId },
    data: { name: name.trim(), email: normalizedEmail },
    select: { id: true, name: true, email: true, createdAt: true },
  });
}

export async function deleteUserAccount(userId) {
  await prisma.$transaction(async (tx) => {
    await tx.paymentAllocation.deleteMany({ where: { ownerId: userId } });
    await tx.payment.deleteMany({ where: { ownerId: userId } });
    await tx.rentCharge.deleteMany({ where: { ownerId: userId } });
    await tx.tenancy.deleteMany({ where: { ownerId: userId } });
    await tx.room.deleteMany({ where: { property: { ownerId: userId } } });
    await tx.property.deleteMany({ where: { ownerId: userId } });
    await tx.tenant.deleteMany({ where: { ownerId: userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.user.delete({ where: { id: userId } });
  });
}
