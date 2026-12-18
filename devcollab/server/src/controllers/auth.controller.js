import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const data = await authService.registerUser({ name, email, password });
  sendSuccess(res, data, 'Account created', 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const data = await authService.loginUser({ email, password });
  sendSuccess(res, data, 'Logged in');
});

export const me = asyncHandler(async (req, res) => sendSuccess(res, { user: req.user }));

// JWTs are stateless; logout is completed client-side by discarding the token.
export const logout = (_req, res) => sendSuccess(res, null, 'Logged out');
