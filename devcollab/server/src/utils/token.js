import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// The JWT carries only the user id. Workspace roles are looked up per request (never trusted from the token).
export const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const verifyJwt = (token) => jwt.verify(token, env.jwtSecret);
