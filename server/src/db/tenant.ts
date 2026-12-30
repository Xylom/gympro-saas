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

    CREATE TABLE IF NOT EXISTS rutinas (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(160) NOT NULL,
      objetivo VARCHAR(120) DEFAULT 'Fuerza e Hipertrofia',
      nivel VARCHAR(60) DEFAULT 'Intermedio',
      duracion_semanas INT NOT NULL DEFAULT 8,
      dias_semana INT NOT NULL DEFAULT 4,
      descripcion TEXT,
      ejercicios_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
      ['Shaker GymPro 700ml', 'Accesorios', 12000, 25000, 15],
      ['Creatina Monohidrato', 'Suplementos', 45000, 85000, 10],
      ['Toalla Microfibra', 'Accesorios', 9000, 18000, 18],
    ];
    for (const pr of prods) {
      await pool.query(
        `INSERT INTO productos (nombre, categoria, costo, precio, stock) VALUES ($1,$2,$3,$4,$5)`,
        pr
      );
    }
  }

  await ensureRutinasSeeded(pool);
  return pool;
}

export async function ensureRutinasSeeded(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rutinas (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(160) NOT NULL,
      objetivo VARCHAR(120) DEFAULT 'Fuerza e Hipertrofia',
      nivel VARCHAR(60) DEFAULT 'Intermedio',
      duracion_semanas INT NOT NULL DEFAULT 8,
      dias_semana INT NOT NULL DEFAULT 4,
      descripcion TEXT,
      ejercicios_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const rCount = await pool.query('SELECT COUNT(*) FROM rutinas');
  if (Number(rCount.rows[0].count) === 0) {
    const defaults = [
      {
        nombre: 'Fuerza Cuerpo Completo',
        objetivo: 'Ganancia de Fuerza',
        nivel: 'Avanzado',
        duracion_semanas: 8,
        dias_semana: 4,
        descripcion: 'Entrenamiento de cuerpo completo con foco en ejercicios compuestos y sobrecarga progresiva. Ideal para fuerza y masa muscular.',
        ejercicios: [
          {
            id: 'sq-1', dia: 1, nombre: 'Sentadilla con Barra', tipo: 'Compuesto', grupo: 'Pierna', equipo: 'Barra Olímpica', dificultad: 'Medio',
            musculos: 'Pierna, Glúteo, Core',
            tips: ['Mantén la espalda recta y el pecho arriba', 'Rodillas alineadas con la punta de los pies', 'Baja al menos hasta paralelo', 'Activa el abdomen en cada repetición'],
            series: [
              { reps: 12, peso: 60, descanso: 90 },
              { reps: 10, peso: 80, descanso: 90 },
              { reps: 8, peso: 90, descanso: 120 },
              { reps: 6, peso: 95, descanso: 120 },
            ],
          },
          {
            id: 'bp-1', dia: 1, nombre: 'Press de Banca Plano', tipo: 'Compuesto', grupo: 'Pecho', equipo: 'Barra y Banco', dificultad: 'Medio',
            musculos: 'Pecho, Tríceps, Hombros',
            tips: ['Retracción escapular firme', 'Pies plantados en el suelo', 'Controla la bajada en 2 segundos'],
            series: [
              { reps: 10, peso: 50, descanso: 90 },
              { reps: 8, peso: 60, descanso: 90 },
              { reps: 8, peso: 65, descanso: 120 },
            ],
          },
          {
            id: 'dl-2', dia: 2, nombre: 'Peso Muerto Rumano', tipo: 'Compuesto', grupo: 'Glúteo', equipo: 'Barra Olímpica', dificultad: 'Medio',
            musculos: 'Glúteo, Isquiotibiales, Espalda',
            tips: ['Bisagra de cadera controlada', 'Barra pegada a las piernas', 'No redondees la zona lumbar'],
            series: [
              { reps: 10, peso: 70, descanso: 90 },
              { reps: 10, peso: 80, descanso: 90 },
              { reps: 8, peso: 85, descanso: 120 },
            ],
          },
        ],
      },
      {
        nombre: 'Hipertrofia Tren Superior',
        objetivo: 'Masa Muscular',
        nivel: 'Intermedio',
        duracion_semanas: 6,
        dias_semana: 3,
        descripcion: 'Enfoque en pecho, espalda, hombros y brazos con volumen óptimo para hipertrofia.',
        ejercicios: [
          {
            id: 'pu-1', dia: 1, nombre: 'Jalón al Pecho en Polea', tipo: 'Compuesto', grupo: 'Espalda', equipo: 'Polea Alta', dificultad: 'Fácil',
            musculos: 'Dorsales, Bíceps, Espalda',
            tips: ['Lleva los codos hacia abajo y atrás', 'Evita balancear el torso', 'Pausa 1 segundo abajo'],
            series: [
              { reps: 12, peso: 45, descanso: 60 },
              { reps: 10, peso: 55, descanso: 90 },
              { reps: 10, peso: 55, descanso: 90 },
            ],
          },
          {
            id: 'mp-1', dia: 2, nombre: 'Press Militar con Mancuernas', tipo: 'Compuesto', grupo: 'Hombros', equipo: 'Mancuernas', dificultad: 'Medio',
            musculos: 'Hombros, Tríceps, Core',
            tips: ['Aprieta glúteos y abdomen', 'Sube sin arquear la espalda baja'],
            series: [
              { reps: 12, peso: 14, descanso: 60 },
              { reps: 10, peso: 16, descanso: 90 },
              { reps: 10, peso: 18, descanso: 90 },
            ],
          },
        ],
      },
      {
        nombre: 'Pierna & Glúteo Power',
        objetivo: 'Tonificación y Fuerza',
        nivel: 'Intermedio',
        duracion_semanas: 6,
        dias_semana: 3,
        descripcion: 'Rutina especializada para tren inferior con hip thrust, sentadilla búlgara y prensa.',
        ejercicios: [
          {
            id: 'ht-1', dia: 1, nombre: 'Hip Thrust con Barra', tipo: 'Compuesto', grupo: 'Glúteo', equipo: 'Barra y Banco', dificultad: 'Medio',
            musculos: 'Glúteo, Isquiotibiales',
            tips: ['Mentón al pecho durante todo el recorrido', 'Sostén 1 segundo arriba apretando glúteos'],
            series: [
              { reps: 12, peso: 80, descanso: 90 },
              { reps: 10, peso: 100, descanso: 90 },
              { reps: 8, peso: 110, descanso: 120 },
            ],
          },
        ],
      },
      {
        nombre: 'Push Pull Legs (PPL)',
        objetivo: 'Hipertrofia Avanzada',
        nivel: 'Avanzado',
        duracion_semanas: 12,
        dias_semana: 6,
        descripcion: 'División clásica de empuje, tracción y pierna para atletas con alta frecuencia semanal.',
        ejercicios: [
          {
            id: 'in-1', dia: 1, nombre: 'Press Inclinado Mancuernas', tipo: 'Compuesto', grupo: 'Pecho', equipo: 'Mancuernas', dificultad: 'Medio',
            musculos: 'Pecho superior, Hombros, Tríceps',
            tips: ['Banco a 30 grados', 'Baja controladamente abriendo el pecho'],
            series: [
              { reps: 12, peso: 22, descanso: 75 },
              { reps: 10, peso: 26, descanso: 90 },
              { reps: 8, peso: 28, descanso: 90 },
            ],
          },
        ],
      },
    ];
    for (const r of defaults) {
      await pool.query(
        `INSERT INTO rutinas (nombre, objetivo, nivel, duracion_semanas, dias_semana, descripcion, ejercicios_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
        [r.nombre, r.objetivo, r.nivel, r.duracion_semanas, r.dias_semana, r.descripcion, JSON.stringify(r.ejercicios)]
      );
    }
  }
}
