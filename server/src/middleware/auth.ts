import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { config } from '../config';
import { getTenantPool } from '../db/tenant';

export interface AuthPayload {
  type: 'superadmin' | 'tenant';
  userId: number;
  email: string;
  nombre: string;
  rol: 'superadmin' | 'admin' | 'recepcion' | 'entrenador';
  tenantId?: number;
  tenantSlug?: string;
  tenantNombre?: string;
  dbName?: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
      tenantPool?: Pool;
    }
  }
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Sesión requerida.' });
  try {
    req.auth = jwt.verify(token, config.jwtSecret) as AuthPayload;
    next();
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o expirada.' });
  }
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.auth?.type !== 'superadmin') return res.status(403).json({ error: 'Solo SuperAdmin.' });
  next();
}

export function requireTenant(req: Request, res: Response, next: NextFunction) {
  if (req.auth?.type !== 'tenant' || !req.auth.dbName) {
    return res.status(403).json({ error: 'Acceso restringido a gimnasios.' });
  }
  req.tenantPool = getTenantPool(req.auth.dbName);
  next();
}
