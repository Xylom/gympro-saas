import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { config } from '../config';

let masterPool: Pool | null = null;

function createPool(database: string): Pool {
  return new Pool({
    host: config.pg.host,
    port: config.pg.port,
    user: config.pg.user,
    password: config.pg.password,
    database,
    max: 15,
    idleTimeoutMillis: 30000,
  });
}

export function getMasterPool(): Pool {
  if (!masterPool) masterPool = createPool(config.pg.masterDb);
  return masterPool;
}

export async function ensureDatabaseExists(dbName: string): Promise<void> {
  if (!/^[a-z0-9_]{3,50}$/.test(dbName)) throw new Error(`Nombre de BD inválido: ${dbName}`);
  const adminPool = createPool('postgres');
  try {
    const res = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (res.rowCount === 0) {
      await adminPool.query(`CREATE DATABASE "${dbName}" ENCODING 'UTF8'`);
    }
  } finally {
    await adminPool.end();
  }
}

export async function initMasterDb(): Promise<void> {
  await ensureDatabaseExists(config.pg.masterDb);
  const pool = getMasterPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS superadmins (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS tenants (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(40) NOT NULL UNIQUE,
      nombre VARCHAR(180) NOT NULL,
      nit VARCHAR(40),
      telefono VARCHAR(40),
      email VARCHAR(160),
      ciudad VARCHAR(100),
      direccion TEXT,
      db_name VARCHAR(60) NOT NULL UNIQUE,
      plan_saas VARCHAR(60) NOT NULL DEFAULT 'Pro Mensual',
      max_socios INT NOT NULL DEFAULT 500,
      estado VARCHAR(20) NOT NULL DEFAULT 'activo',
      fecha_vencimiento DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS user_directory (
      id SERIAL PRIMARY KEY,
      email VARCHAR(160) NOT NULL UNIQUE,
      tenant_id INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      tenant_user_id INT NOT NULL,
      rol VARCHAR(30) NOT NULL DEFAULT 'recepcion',
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_gp_user_dir_tenant ON user_directory(tenant_id);
  `);

  const ownerHash = await bcrypt.hash(config.superAdmin.password, 10);
  await pool.query(
    `INSERT INTO superadmins (nombre, email, password_hash, activo)
     VALUES ($1,$2,$3,TRUE)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, activo = TRUE`,
    [config.superAdmin.name, config.superAdmin.email, ownerHash]
  );
}
