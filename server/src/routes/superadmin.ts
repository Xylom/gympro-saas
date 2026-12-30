import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getMasterPool } from '../db/master';
import { buildTenantDbName, getTenantPool, provisionTenantDb } from '../db/tenant';
import { requireAuth, requireSuperAdmin, signToken } from '../middleware/auth';

const router = Router();
router.use(requireAuth, requireSuperAdmin);

router.get('/tenants', async (_req, res) => {
  const master = getMasterPool();
  const r = await master.query(`
    SELECT t.*,
           (SELECT COUNT(*) FROM user_directory ud WHERE ud.tenant_id = t.id) AS total_usuarios,
           COALESCE((SELECT pg_database_size(d.oid) FROM pg_database d WHERE d.datname = t.db_name), 0) AS db_size_bytes
    FROM tenants t
    ORDER BY t.created_at DESC
  `);
  const enriched = await Promise.all(
    r.rows.map(async (t) => {
      try {
        const pool = getTenantPool(t.db_name);
        const s = await pool.query(`
          SELECT
            (SELECT COUNT(*) FROM socios WHERE activo = TRUE) AS total_socios,
            (SELECT COUNT(*) FROM socios WHERE activo = TRUE AND congelado = FALSE AND fecha_vencimiento >= CURRENT_DATE AND (plan_tipo != 'tiquetera' OR entradas_restantes > 0)) AS socios_activos,
            (SELECT COALESCE(SUM(monto),0) FROM movimientos_caja WHERE tipo = 'INGRESO' AND date_trunc('month', fecha) = date_trunc('month', NOW())) AS ingresos_mes
        `);
        return { ...t, ...s.rows[0] };
      } catch {
        return { ...t, total_socios: 0, socios_activos: 0, ingresos_mes: 0 };
      }
    })
  );
  res.json(enriched);
});

router.post('/tenants', async (req, res) => {
  const { nombre, slug, telefono, ciudad, plan_saas, max_socios, fecha_vencimiento, admin_nombre, admin_email, admin_password } = req.body || {};
  if (!nombre || !slug || !admin_email || !admin_password) {
    return res.status(400).json({ error: 'Nombre, slug, correo y contraseña requeridos.' });
  }
  const cleanSlug = String(slug).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]+/g, '').slice(0, 30);
  const cleanEmail = String(admin_email).trim().toLowerCase();
  const master = getMasterPool();
  try {
    const dbName = buildTenantDbName(cleanSlug);
    if ((await master.query('SELECT id FROM user_directory WHERE email = $1', [cleanEmail])).rowCount) {
      return res.status(409).json({ error: 'Correo ya registrado.' });
    }
    const tPool = await provisionTenantDb(dbName);
    const tRes = await master.query(
      `INSERT INTO tenants (slug, nombre, telefono, email, ciudad, db_name, plan_saas, max_socios, fecha_vencimiento)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [cleanSlug, String(nombre).trim(), telefono || null, cleanEmail, ciudad || null, dbName, plan_saas || 'Pro Mensual', Number(max_socios || 500), fecha_vencimiento || null]
    );
    const tenant = tRes.rows[0];
    await tPool.query(`INSERT INTO gym_config (nombre, telefono, email, ciudad) VALUES ($1,$2,$3,$4)`, [
      tenant.nombre, telefono || null, cleanEmail, ciudad || null,
    ]);
    const hash = await bcrypt.hash(String(admin_password), 10);
    const uRes = await tPool.query(
      `INSERT INTO users (nombre, email, telefono, password_hash, rol) VALUES ($1,$2,$3,$4,'admin') RETURNING id`,
      [admin_nombre || `Admin ${nombre}`, cleanEmail, telefono || null, hash]
    );
    await master.query(`INSERT INTO user_directory (email, tenant_id, tenant_user_id, rol) VALUES ($1,$2,$3,'admin')`, [
      cleanEmail, tenant.id, uRes.rows[0].id,
    ]);
    return res.status(201).json({ tenant });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.patch('/tenants/:id', async (req, res) => {
  const { estado, nombre, ciudad, telefono, plan_saas, max_socios, fecha_vencimiento } = req.body || {};
  const r = await getMasterPool().query(
    `UPDATE tenants SET
       estado = COALESCE($1, estado),
       nombre = COALESCE($2, nombre),
       ciudad = COALESCE($3, ciudad),
       telefono = COALESCE($4, telefono),
       plan_saas = COALESCE($5, plan_saas),
       max_socios = COALESCE($6, max_socios),
       fecha_vencimiento = CASE WHEN $7::text = '' THEN NULL ELSE COALESCE($7::date, fecha_vencimiento) END,
       updated_at = NOW()
     WHERE id = $8 RETURNING *`,
    [estado ?? null, nombre ?? null, ciudad ?? null, telefono ?? null, plan_saas ?? null, max_socios ? Number(max_socios) : null, fecha_vencimiento !== undefined ? fecha_vencimiento : null, req.params.id]
  );
  if (!r.rowCount) return res.status(404).json({ error: 'Gimnasio no encontrado' });
  res.json(r.rows[0]);
});

router.post('/tenants/:id/impersonate', async (req, res) => {
  const tRes = await getMasterPool().query('SELECT id, slug, nombre, db_name FROM tenants WHERE id = $1', [req.params.id]);
  if (!tRes.rowCount) return res.status(404).json({ error: 'Gimnasio no encontrado' });
  const tenant = tRes.rows[0];
  const uRes = await getTenantPool(tenant.db_name).query(
    "SELECT id, nombre, email, rol FROM users WHERE activo = TRUE ORDER BY (rol = 'admin') DESC, id ASC LIMIT 1"
  );
  if (!uRes.rowCount) return res.status(400).json({ error: 'Sin usuarios activos.' });
  const u = uRes.rows[0];
  const payload = {
    type: 'tenant' as const,
    userId: u.id,
    email: u.email,
    nombre: `${u.nombre} (SuperAdmin)`,
    rol: u.rol,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    tenantNombre: tenant.nombre,
    dbName: tenant.db_name,
  };
  res.json({ token: signToken(payload), user: payload });
});

export default router;
