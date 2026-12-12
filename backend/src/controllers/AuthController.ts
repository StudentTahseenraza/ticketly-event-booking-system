import { asyncHandler } from '../utils/asyncHandler';
import { AuthService } from '../services/AuthService';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = asyncHandler(async (req, res) => {
    const result = await this.auth.register(req.body);
    res.status(201).json(result);
  });

  login = asyncHandler(async (req, res) => {
    res.json(await this.auth.login(req.body));
  });
}
