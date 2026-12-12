import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/AppError';
import { Role } from '../models/User';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export class TokenService {
  sign(user: { id: string; role: Role }): string {
    return jwt.sign({ role: user.role }, env.jwtSecret, {
      subject: user.id,
      expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
      if (!decoded.sub || !decoded.role) throw new Error('malformed payload');
      return { sub: decoded.sub, role: decoded.role as Role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
