import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { UserDocument } from '../models/User';
import { UserRepository } from '../repositories/UserRepository';
import { isDuplicateKeyError } from '../utils/mongoErrors';
import { TokenService } from './TokenService';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: { id: string; name: string; email: string; role: string };
  token: string;
}

function toAuthResult(user: UserDocument, token: string): AuthResult {
  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    token,
  };
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('Email already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);

    let user: UserDocument;
    try {
      // Role is always USER here; admins are created by the seed script only.
      user = await this.users.create({ name: input.name, email, passwordHash, role: 'USER' });
    } catch (err) {
      // Two simultaneous sign-ups can pass the check above; the unique index decides.
      if (isDuplicateKeyError(err)) throw new ConflictError('Email already registered');
      throw err;
    }

    return toAuthResult(user, this.tokens.sign({ id: user.id, role: user.role }));
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email);
    const passwordOk = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    // Same error for "no such user" and "wrong password" so emails can't be probed.
    if (!user || !passwordOk) throw new UnauthorizedError('Invalid email or password');
    return toAuthResult(user, this.tokens.sign({ id: user.id, role: user.role }));
  }
}
