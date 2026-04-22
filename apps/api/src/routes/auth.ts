import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import { createAuthToken, requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { type IUser, UserModel } from '../models/User';
import { isDatabaseConnected } from '../config/database';

const router = Router();

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const sanitizeUser = (user: Pick<IUser, 'email' | 'name' | 'avatar'> & { _id: unknown; id?: string }) => ({
  id: user.id ?? String(user._id),
  email: user.email,
  name: user.name,
  avatar: user.avatar,
});

type DevAuthUser = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  avatar?: string;
};

const devUsersByEmail = new Map<string, DevAuthUser>();
const devUsersById = new Map<string, DevAuthUser>();

const isDevAuthFallbackEnabled = () => {
  const flag = process.env.AUTH_DEV_FALLBACK;
  const enabledByDefault = process.env.NODE_ENV !== 'production';
  return (flag ? flag.toLowerCase() === 'true' : enabledByDefault);
};

const shouldUseDevAuthFallback = () => !isDatabaseConnected() && isDevAuthFallbackEnabled();

function databaseUnavailableResponse(res: Response) {
  return res.status(503).json({
    success: false,
    error: 'Database is unavailable. Try again after MongoDB is connected.',
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = normalizeEmail(String(req.body?.email || ''));
    const password = String(req.body?.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and password are required',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 8 characters long',
      });
    }

    if (shouldUseDevAuthFallback()) {
      const existingUser = devUsersByEmail.get(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: 'An account with that email already exists',
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user: DevAuthUser = {
        id: `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        email,
        passwordHash,
      };

      devUsersByEmail.set(email, user);
      devUsersById.set(user.id, user);

      return res.status(201).json({
        success: true,
        data: {
          token: createAuthToken({ id: user.id, email: user.email, name: user.name }),
          user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar },
          mode: 'dev-fallback',
        },
      });
    }

    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'An account with that email already exists',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await UserModel.create({
      name,
      email,
      passwordHash,
    });

    const safeUser = sanitizeUser(user);

    return res.status(201).json({
      success: true,
      data: {
        token: createAuthToken(safeUser),
        user: safeUser,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = normalizeEmail(String(req.body?.email || ''));
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required',
      });
    }

    if (shouldUseDevAuthFallback()) {
      const user = devUsersByEmail.get(email);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password',
        });
      }

      const passwordMatches = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatches) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password',
        });
      }

      return res.json({
        success: true,
        data: {
          token: createAuthToken({ id: user.id, email: user.email, name: user.name }),
          user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar },
          mode: 'dev-fallback',
        },
      });
    }

    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    const safeUser = sanitizeUser(user);

    return res.json({
      success: true,
      data: {
        token: createAuthToken(safeUser),
        user: safeUser,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (shouldUseDevAuthFallback()) {
      const user = req.authUser ? devUsersById.get(req.authUser.id) : undefined;

      if (user) {
        return res.json({
          success: true,
          data: {
            user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar },
            mode: 'dev-fallback',
          },
        });
      }

      if (req.authUser) {
        return res.json({
          success: true,
          data: {
            user: { id: req.authUser.id, email: req.authUser.email, name: req.authUser.name },
            mode: 'dev-fallback',
          },
        });
      }

      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token',
      });
    }

    if (!isDatabaseConnected()) {
      return databaseUnavailableResponse(res);
    }

    const user = await UserModel.findById(req.authUser?.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    return res.json({
      success: true,
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;