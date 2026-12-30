import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getMasterPool } from '../db/master';
import { buildTenantDbName, getTenantPool, provisionTenantDb } from '../db/tenant';
import { requireAuth, signToken } from '../middleware/auth';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) return res.status(400).json({ error: 'Ingrese correo y contraseña.' });

    const master = getMasterPool();
    const saRes = await master.query('SELECT id, nombre, email, password_hash, activo FROM superadmins WHERE email = $1', [email]);
    if (saRes.rowCount) {
      const sa = saRes.rows[0];
      if (!sa.activo) return res.status(403).json({ error: 'Cuenta desactivada.' });
      if (!(await bcrypt.compare(password, sa.password_hash))) return res.status(401).json({ error: 'Credenciales inválidas.' });
      const payload = { type: 'superadmin' as const, userId: sa.id, email: sa.email, nombre: sa.nombre, rol: 'superadmin' as const };
      return res.json({ token: signToken(payload), user: payload });
    }

    const dirRes = await master.query(
      `SELECT d.tenant_id, d.tenant_user_id, d.activo AS dir_activo,
              t.slug, t.nombre AS tenant_nombre, t.db_name, t.estado AS tenant_estado
       FROM user_directory d JOIN tenants t ON t.id = d.tenant_id WHERE d.email = $1`,
      [email]
    );
    if (!dirRes.rowCount) return res.status(401).json({ error: 'Credenciales inválidas.' });

    const entry = dirRes.rows[0];
    if (entry.tenant_estado !== 'activo') return res.status(403).json({ error: 'Gimnasio suspendido. Contacte soporte.' });
    if (!entry.dir_activo) return res.status(403).json({ error: 'Usuario desactivado.' });

    const uRes = await getTenantPool(entry.db_name).query(
      'SELECT id, nombre, email, password_hash, rol, activo FROM users WHERE id = $1',
      [entry.tenant_user_id]
    );
    if (!uRes.rowCount || !uRes.rows[0].activo) return res.status(401).json({ error: 'Usuario inactivo.' });
    const user = uRes.rows[0];
    if (!(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Credenciales inválidas.' });

    const payload = {
      type: 'tenant' as const,
      userId: user.id,
      email: user.email,
      nombre: user.nombre,
      rol: user.rol,
      tenantId: entry.tenant_id,
      tenantSlug: entry.slug,
      tenantNombre: entry.tenant_nombre,
      dbName: entry.db_name,
    };
    return res.json({ token: signToken(payload), user: payload });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Error al iniciar sesión' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { gym_nombre, ciudad, telefono, nombre, email, password } = req.body || {};
    if (!gym_nombre || !nombre || !email || !password) {
      return res.status(400).json({ error: 'Complete nombre del gimnasio, administrador, correo y contraseña.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const baseSlug = String(gym_nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'gym';
    const slug = `${baseSlug}${Date.now().toString().slice(-4)}`;
    const dbName = buildTenantDbName(slug);

    const master = getMasterPool();
    if ((await master.query('SELECT id FROM user_directory WHERE email = $1', [cleanEmail])).rowCount) {
      return res.status(409).json({ error: 'Ese correo ya está registrado.' });
    }
    if ((await master.query('SELECT id FROM superadmins WHERE email = $1', [cleanEmail])).rowCount) {
      return res.status(409).json({ error: 'Correo no disponible.' });
    }

    const tPool = await provisionTenantDb(dbName);
    const tRes = await master.query(
      `INSERT INTO tenants (slug, nombre, telefono, email, ciudad, db_name)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [slug, String(gym_nombre).trim(), telefono || null, cleanEmail, ciudad || null, dbName]
    );
    const tenant = tRes.rows[0];
    await tPool.query(
      `INSERT INTO gym_config (nombre, telefono, email, ciudad) VALUES ($1,$2,$3,$4)`,
      [tenant.nombre, telefono || null, cleanEmail, ciudad || null]
    );

    const hash = await bcrypt.hash(String(password), 10);
    const uRes = await tPool.query(
      `INSERT INTO users (nombre, email, telefono, password_hash, rol) VALUES ($1,$2,$3,$4,'admin') RETURNING id, nombre, email, rol`,
      [String(nombre).trim(), cleanEmail, telefono || null, hash]
    );
    await master.query(`INSERT INTO user_directory (email, tenant_id, tenant_user_id, rol) VALUES ($1,$2,$3,'admin')`, [
      cleanEmail, tenant.id, uRes.rows[0].id,
    ]);

    const payload = {
      type: 'tenant' as const,
      userId: uRes.rows[0].id,
      email: uRes.rows[0].email,
      nombre: uRes.rows[0].nombre,
      rol: 'admin' as const,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantNombre: tenant.nombre,
      dbName: tenant.db_name,
    };
    return res.status(201).json({ token: signToken(payload), user: payload });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: req.auth }));

export default router;
