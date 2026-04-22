import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { isDatabaseConnected } from '../config/database';

type AuthTokenPayload = {
  sub: string;
  email: string;
  name: string;
};

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    email: string;
    name: string;
  };
}

const getJwtSecret = () => process.env.JWT_SECRET || 'document-bot-dev-secret';

const isDevAuthFallbackEnabled = () => {
  const flag = process.env.AUTH_DEV_FALLBACK;
  const enabledByDefault = process.env.NODE_ENV !== 'production';
  return (flag ? flag.toLowerCase() === 'true' : enabledByDefault);
};

export const createAuthToken = (user: { id: string; email: string; name: string }) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const token = authHeader.slice('Bearer '.length);
    const payload = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;

    if (!isDatabaseConnected() && isDevAuthFallbackEnabled()) {
      req.authUser = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
      };
      return next();
    }

    const user = await UserModel.findById(payload.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token',
      });
    }

    req.authUser = {
      id: user.id,
      email: user.email,
      name: user.name,
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      error: 'Invalid authentication token',
    });
  }
};