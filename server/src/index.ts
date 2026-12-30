import express from 'express';
import cors from 'cors';
import path from 'path';
import bcrypt from 'bcryptjs';
import { config } from './config';
import { getMasterPool, initMasterDb } from './db/master';
import { buildTenantDbName, provisionTenantDb } from './db/tenant';
import authRoutes from './routes/auth';
import superadminRoutes from './routes/superadmin';
import gymRoutes from './routes/gym';

async function seedDemoGym() {
  const master = getMasterPool();
  const count = Number((await master.query('SELECT COUNT(*) FROM tenants')).rows[0].count);
  if (count > 0) return;

  const slug = 'ironfitmanzanares';
  const dbName = buildTenantDbName(slug);
  const tPool = await provisionTenantDb(dbName);

  const tRes = await master.query(
    `INSERT INTO tenants (slug, nombre, telefono, email, ciudad, db_name, plan_saas)
     VALUES ($1,$2,$3,$4,$5,$6,'Pro Mensual') RETURNING *`,
    [slug, 'IRON FIT MANZANARES', '3104567890', 'demo@ironfit.test', 'Manzanares, Caldas', dbName]
  );
  const tenant = tRes.rows[0];
  await tPool.query(
    `INSERT INTO gym_config (nombre, telefono, email, ciudad, direccion) VALUES ($1,$2,$3,$4,$5)`,
    [tenant.nombre, '3104567890', 'demo@ironfit.test', 'Manzanares, Caldas', 'Cra 4 # 6-22 Centro']
  );

  const hash = await bcrypt.hash('Demo2026*', 10);
  const uRes = await tPool.query(
    `INSERT INTO users (nombre, email, telefono, password_hash, rol) VALUES ($1,$2,$3,$4,'admin') RETURNING id`,
    ['Admin Iron Fit', 'demo@ironfit.test', '3104567890', hash]
  );
  await master.query(
    `INSERT INTO user_directory (email, tenant_id, tenant_user_id, rol) VALUES ($1,$2,$3,'admin')`,
    ['demo@ironfit.test', tenant.id, uRes.rows[0].id]
  );

  const planes = (await tPool.query('SELECT * FROM planes ORDER BY id ASC')).rows;
  const mensual = planes[0];
  const tiquetera = planes.find((p) => p.tipo === 'tiquetera') || planes[0];

  const today = new Date();
  const addDays = (d: number) => {
    const x = new Date(today);
    x.setDate(x.getDate() + d);
    return x.toISOString().slice(0, 10);
  };

  const demoSocios = [
    ['1057781001', 'CARLOS ANDRES OSPINA', '3112223344', mensual, addDays(-10), addDays(20), 0],
    ['1057781002', 'LAURA CAMILA GIRALDO', '3123334455', mensual, addDays(-28), addDays(2), 0],
    ['1057781003', 'JUAN DAVID RAMIREZ', '3134445566', tiquetera, addDays(-5), addDays(40), 9],
    ['1057781004', 'VALENTINA ARISTIZABAL', '3145556677', mensual, addDays(-34), addDays(-4), 0],
    ['1057781005', 'MATEO SALAZAR MARIN', '3156667788', mensual, addDays(-26), addDays(4), 0],
    ['1057781006', 'SOFIA CARDONA HENAO', '3167778899', mensual, addDays(-2), addDays(28), 0],
  ] as const;

  for (const [doc, nombre, tel, plan, ini, ven, ent] of demoSocios) {
    const sRes = await tPool.query(
      `INSERT INTO socios (documento, codigo_qr, nombre, telefono, plan_actual_id, plan_actual_nombre, plan_tipo, fecha_inicio, fecha_vencimiento, entradas_restantes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [doc, `GYM-${doc}`, nombre, tel, plan.id, plan.nombre, plan.tipo, ini, ven, ent]
    );
    await tPool.query(
      `INSERT INTO movimientos_caja (tipo, categoria, concepto, socio_id, monto, medio_pago, usuario_id)
       VALUES ('INGRESO', 'MEMBRESIA', $1, $2, $3, 'Efectivo', $4)`,
      [`Plan ${plan.nombre} — ${nombre}`, sRes.rows[0].id, plan.precio, uRes.rows[0].id]
    );
  }
  console.log('🏋️ Gimnasio demo IRON FIT MANZANARES sembrado (demo@ironfit.test / Demo2026*)');
}

async function start() {
  await initMasterDb();
  await seedDemoGym();

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await getMasterPool().query('SELECT 1');
      res.json({ ok: true, service: 'gympro-cloud', db: 'connected', time: new Date().toISOString() });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e.message });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/superadmin', superadminRoutes);
  app.use('/api/gym', gymRoutes);

  const webDist = path.join(__dirname, '../../web/dist');
  app.use(express.static(webDist));
  app.get('*', (_req, res) => res.sendFile(path.join(webDist, 'index.html')));

  app.listen(config.port, () => {
    console.log(`🚀 GymPro Cloud SaaS activo en puerto ${config.port}`);
  });
}

start().catch((err) => {
  console.error('Error iniciando GymPro Cloud:', err);
  process.exit(1);
});
