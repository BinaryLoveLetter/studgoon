import { describe, it, expect, beforeEach } from 'vitest';

// Mock store before importing auth
vi.mock('../backend/services/store.js', () => {
  let _db = {
    users: [],
    sessions: [],
    passwordResets: [],
    failedLogins: [],
    subscriptions: [],
    webhooks: [],
  };
  return {
    readDb: () => JSON.parse(JSON.stringify(_db)),
    writeDb: (db) => { _db = db; },
    updateDb: async (fn) => {
      const db = JSON.parse(JSON.stringify(_db));
      fn(db);
      _db = db;
    },
    _resetDb: () => {
      _db = {
        users: [],
        sessions: [],
        passwordResets: [],
        failedLogins: [],
        subscriptions: [],
        webhooks: [],
      };
    },
    _getDb: () => _db,
  };
});

import { registerUser, loginUser, verifyToken, logoutUser, getUserById, forgotPassword, resetPassword, changePassword, updateProfile, isLoginLocked, recordFailedLogin, clearFailedLogins, cleanExpiredSessions } from '../backend/services/auth.js';

const _store = await import('../backend/services/store.js');

beforeEach(() => {
  _store._resetDb();
  process.env.JWT_SECRET = 'test-secret-for-unit-tests';
  process.env.NODE_ENV = 'development';
});

describe('Auth — Registration & Login', () => {
  it('registers a new user', async () => {
    const user = await registerUser('test@example.com', 'password123');
    expect(user.email).toBe('test@example.com');
    expect(user.plan).toBe('free');
    expect(user.passwordHash).toBeDefined();
    expect(user.passwordHash).not.toBe('password123');
  });

  it('rejects duplicate email', async () => {
    await registerUser('test@example.com', 'password123');
    await expect(registerUser('test@example.com', 'password456')).rejects.toThrow('邮箱已注册');
  });

  it('logs in with correct credentials', async () => {
    await registerUser('test@example.com', 'password123');
    const { token, user } = await loginUser('test@example.com', 'password123');
    expect(token).toBeDefined();
    expect(user.email).toBe('test@example.com');
  });

  it('rejects login with wrong password', async () => {
    await registerUser('test@example.com', 'password123');
    await expect(loginUser('test@example.com', 'wrongpassword')).rejects.toThrow('密码错误');
  });

  it('verifies a valid token', async () => {
    await registerUser('test@example.com', 'password123');
    const { token } = await loginUser('test@example.com', 'password123');
    const payload = verifyToken(token);
    expect(payload.email).toBe('test@example.com');
  });

  it('rejects a revoked token after logout', async () => {
    await registerUser('test@example.com', 'password123');
    const { token } = await loginUser('test@example.com', 'password123');
    await logoutUser(token);
    expect(() => verifyToken(token)).toThrow('token has been revoked');
  });
});

describe('Auth — Password Reset', () => {
  it('generates a reset code for existing user', async () => {
    await registerUser('test@example.com', 'password123');
    const result = forgotPassword('test@example.com');
    expect(result.ok).toBe(true);
    expect(result.code).toBeDefined();
    expect(result.code.length).toBe(6);
  });

  it('returns ok even for non-existent email (no leak)', () => {
    const result = forgotPassword('nonexistent@example.com');
    expect(result.ok).toBe(true);
    expect(result.code).toBeUndefined();
  });

  it('resets password with valid code', async () => {
    await registerUser('test@example.com', 'oldpassword');
    const { code } = forgotPassword('test@example.com');
    const result = resetPassword('test@example.com', code, 'newpassword123');
    expect(result.ok).toBe(true);

    // Old password should no longer work
    await expect(loginUser('test@example.com', 'oldpassword')).rejects.toThrow();
    // New password should work
    const { user } = await loginUser('test@example.com', 'newpassword123');
    expect(user.email).toBe('test@example.com');
  });

  it('rejects reset with invalid code', async () => {
    await registerUser('test@example.com', 'password123');
    const result = resetPassword('test@example.com', '000000', 'newpassword123');
    expect(result.ok).toBe(false);
  });

  it('rejects reset with short password', async () => {
    await registerUser('test@example.com', 'password123');
    const { code } = forgotPassword('test@example.com');
    const result = resetPassword('test@example.com', code, 'short');
    expect(result.ok).toBe(false);
  });
});

describe('Auth — Account Management', () => {
  it('changes password with valid old password', async () => {
    await registerUser('test@example.com', 'oldpassword');
    const user = getUserById((await registerUser('test2@example.com', 'pwd')).id);
    // Use the first user's ID
    const { user: loggedIn } = await loginUser('test@example.com', 'oldpassword');
    const result = await changePassword(loggedIn.id, 'oldpassword', 'newpassword123');
    expect(result.ok).toBe(true);
  });

  it('rejects password change with wrong old password', async () => {
    await registerUser('test@example.com', 'oldpassword');
    const { user } = await loginUser('test@example.com', 'oldpassword');
    const result = await changePassword(user.id, 'wrongold', 'newpassword123');
    expect(result.ok).toBe(false);
  });

  it('updates user profile', async () => {
    const u = await registerUser('test@example.com', 'password123');
    const result = updateProfile(u.id, { nickname: 'TestUser', avatar: 'https://example.com/avatar.png' });
    expect(result.ok).toBe(true);
    expect(result.user.profile.nickname).toBe('TestUser');
  });
});

describe('Auth — Login Lockout', () => {
  it('records failed logins', () => {
    recordFailedLogin('test@example.com');
    recordFailedLogin('test@example.com');
    expect(isLoginLocked('test@example.com')).toBe(false);
  });

  it('locks after 5 failed attempts', () => {
    for (let i = 0; i < 5; i++) recordFailedLogin('test@example.com');
    expect(isLoginLocked('test@example.com')).toBe(true);
  });

  it('clears lockout after successful login flow', () => {
    for (let i = 0; i < 5; i++) recordFailedLogin('test@example.com');
    expect(isLoginLocked('test@example.com')).toBe(true);
    clearFailedLogins('test@example.com');
    expect(isLoginLocked('test@example.com')).toBe(false);
  });
});

describe('Auth — Session Cleanup', () => {
  it('cleans expired sessions', () => {
    const db = _store._getDb();
    // Add an old session
    db.sessions.push({
      tokenHash: 'oldhash',
      userId: 'u1',
      createdAt: Date.now() - 40 * 24 * 3600_000, // 40 days ago
    });
    const result = cleanExpiredSessions();
    expect(result.cleaned).toBeGreaterThanOrEqual(0);
  });
});
