import { Pool } from 'pg';
import { config } from '../config';
import { ensureDatabaseExists } from './master';

const tenantPools = new Map<string, Pool>();

export function buildTenantDbName(slug: string): string {
  const clean = slug.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32);
  if (clean.length < 2) throw new Error('El identificador del gimnasio debe tener al menos 2 caracteres.');
  return `gp_tenant_${clean}`;
}

export function getTenantPool(dbName: string): Pool {
  let pool = tenantPools.get(dbName);
  if (!pool) {
    pool = new Pool({
      host: config.pg.host,
      port: config.pg.port,
      user: config.pg.user,
      password: config.pg.password,
      database: dbName,
      max: 10,
      idleTimeoutMillis: 30000,
    });
    tenantPools.set(dbName, pool);
  }
  return pool;
}

export async function provisionTenantDb(dbName: string): Promise<Pool> {
  await ensureDatabaseExists(dbName);
  const pool = getTenantPool(dbName);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS gym_config (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(180) NOT NULL,
      nit VARCHAR(40),
      telefono VARCHAR(40),
      email VARCHAR(160),
      direccion TEXT,
      ciudad VARCHAR(100),
      mensaje_whatsapp TEXT DEFAULT 'Hola {nombre} 💪 Te recordamos desde {gym} que tu plan ({plan}) vence el {vence}. ¡Te esperamos para renovar!',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      telefono VARCHAR(40),
      password_hash VARCHAR(255) NOT NULL,
      rol VARCHAR(30) NOT NULL DEFAULT 'recepcion',
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS planes (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(120) NOT NULL,
      tipo VARCHAR(20) NOT NULL DEFAULT 'dias', -- 'dias' | 'tiquetera'
      duracion_dias INT NOT NULL DEFAULT 30,
      entradas INT NOT NULL DEFAULT 0,
      precio NUMERIC(12,2) NOT NULL DEFAULT 0,
      descripcion TEXT,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS socios (
      id SERIAL PRIMARY KEY,
      documento VARCHAR(40) NOT NULL UNIQUE,
      codigo_qr VARCHAR(60) NOT NULL UNIQUE,
      nombre VARCHAR(160) NOT NULL,
      telefono VARCHAR(40),
      email VARCHAR(160),
      contacto_emergencia VARCHAR(160),
      peso_kg NUMERIC(6,2),
      estatura_cm NUMERIC(6,2),
      objetivo VARCHAR(120),
      notas TEXT,
      plan_actual_id INT REFERENCES planes(id),
      plan_actual_nombre VARCHAR(120),
      plan_tipo VARCHAR(20) DEFAULT 'dias',
      fecha_inicio DATE,
      fecha_vencimiento DATE,
      entradas_restantes INT DEFAULT 0,
      congelado BOOLEAN NOT NULL DEFAULT FALSE,
      fecha_congelado DATE,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS asistencias (
      id SERIAL PRIMARY KEY,
      socio_id INT NOT NULL REFERENCES socios(id) ON DELETE CASCADE,
      socio_nombre VARCHAR(160) NOT NULL,
      socio_documento VARCHAR(40) NOT NULL,
      permitido BOOLEAN NOT NULL DEFAULT TRUE,
      motivo VARCHAR(160),
      usuario_id INT REFERENCES users(id),
      fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS productos (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(160) NOT NULL,
      categoria VARCHAR(80) DEFAULT 'Bebidas',
      costo NUMERIC(12,2) NOT NULL DEFAULT 0,
      precio NUMERIC(12,2) NOT NULL DEFAULT 0,
      stock INT NOT NULL DEFAULT 0,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS movimientos_caja (
      id SERIAL PRIMARY KEY,
      tipo VARCHAR(20) NOT NULL DEFAULT 'INGRESO', -- 'INGRESO' | 'GASTO'
      categoria VARCHAR(40) NOT NULL DEFAULT 'MEMBRESIA', -- 'MEMBRESIA' | 'TIENDA' | 'GASTO' | 'OTRO'
      concepto VARCHAR(240) NOT NULL,
      socio_id INT REFERENCES socios(id),
      monto NUMERIC(12,2) NOT NULL DEFAULT 0,
      medio_pago VARCHAR(40) NOT NULL DEFAULT 'Efectivo',
      usuario_id INT REFERENCES users(id),
      fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_gp_socios_doc ON socios(documento);
    CREATE INDEX IF NOT EXISTS idx_gp_asist_fecha ON asistencias(fecha DESC);
    CREATE INDEX IF NOT EXISTS idx_gp_caja_fecha ON movimientos_caja(fecha DESC);
  `);

  const pCount = await pool.query('SELECT COUNT(*) FROM planes');
  if (Number(pCount.rows[0].count) === 0) {
    const defaults = [
      ['Mensualidad Completa', 'dias', 30, 0, 75000, 'Acceso ilimitado 30 días'],
      ['Quincena', 'dias', 15, 0, 45000, 'Acceso ilimitado 15 días'],
      ['Trimestre VIP', 'dias', 90, 0, 195000, '3 meses con ahorro'],
      ['Tiquetera 12 Entradas', 'tiquetera', 45, 12, 65000, '12 ingresos válidos por 45 días'],
      ['Día Suelto / Pase Diario', 'dias', 1, 1, 10000, 'Acceso por 1 día'],
    ];
    for (const d of defaults) {
      await pool.query(
        `INSERT INTO planes (nombre, tipo, duracion_dias, entradas, precio, descripcion) VALUES ($1,$2,$3,$4,$5,$6)`,
        d
      );
    }
  }

  const prCount = await pool.query('SELECT COUNT(*) FROM productos');
  if (Number(prCount.rows[0].count) === 0) {
    const prods = [
      ['Agua Cristal 600ml', 'Bebidas', 1500, 3000, 40],
      ['Gatorade 500ml', 'Bebidas', 3200, 5500, 24],
      ['Scoop Proteína Whey', 'Suplementos', 4500, 8000, 30],
      ['Barra de Proteína', 'Snacks', 4000, 7000, 20],
      ['Pre-entreno Shot', 'Suplementos', 3500, 6500, 25],
    ];
    for (const pr of prods) {
      await pool.query(
        `INSERT INTO productos (nombre, categoria, costo, precio, stock) VALUES ($1,$2,$3,$4,$5)`,
        pr
      );
    }
  }

  return pool;
}
