import { Router } from 'express';
import { requireAuth, requireTenant } from '../middleware/auth';

const router = Router();
router.use(requireAuth, requireTenant);

function todayBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

// 1. DASHBOARD
router.get('/dashboard', async (req, res) => {
  const pool = req.tenantPool!;
  const hoy = todayBogota();
  const kpis = (await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM socios WHERE activo = TRUE) AS total_socios,
       (SELECT COUNT(*) FROM socios WHERE activo = TRUE AND congelado = FALSE AND fecha_vencimiento >= $1::date AND (plan_tipo != 'tiquetera' OR entradas_restantes > 0)) AS socios_activos,
       (SELECT COUNT(*) FROM socios WHERE activo = TRUE AND congelado = FALSE AND fecha_vencimiento BETWEEN $1::date AND ($1::date + INTERVAL '5 days')) AS por_vencer,
       (SELECT COUNT(*) FROM socios WHERE activo = TRUE AND (fecha_vencimiento IS NULL OR fecha_vencimiento < $1::date OR (plan_tipo = 'tiquetera' AND entradas_restantes <= 0))) AS vencidos,
       (SELECT COUNT(*) FROM asistencias WHERE permitido = TRUE AND (fecha AT TIME ZONE 'America/Bogota')::date = $1::date) AS asistencias_hoy,
       (SELECT COALESCE(SUM(monto), 0) FROM movimientos_caja WHERE tipo = 'INGRESO' AND (fecha AT TIME ZONE 'America/Bogota')::date = $1::date) AS ingresos_hoy,
       (SELECT COALESCE(SUM(monto), 0) FROM movimientos_caja WHERE tipo = 'INGRESO' AND date_trunc('month', fecha AT TIME ZONE 'America/Bogota') = date_trunc('month', $1::date)) AS ingresos_mes,
       (SELECT COALESCE(SUM(monto), 0) FROM movimientos_caja WHERE tipo = 'GASTO' AND date_trunc('month', fecha AT TIME ZONE 'America/Bogota') = date_trunc('month', $1::date)) AS gastos_mes`,
    [hoy]
  )).rows[0];

  const porVencerList = (await pool.query(
    `SELECT id, documento, nombre, telefono, plan_actual_nombre, fecha_vencimiento, entradas_restantes, plan_tipo,
            (fecha_vencimiento - $1::date) AS dias_restantes
     FROM socios
     WHERE activo = TRUE AND congelado = FALSE AND fecha_vencimiento IS NOT NULL
       AND fecha_vencimiento <= ($1::date + INTERVAL '5 days')
     ORDER BY fecha_vencimiento ASC LIMIT 12`,
    [hoy]
  )).rows;

  const asist7d = (await pool.query(
    `SELECT TO_CHAR((fecha AT TIME ZONE 'America/Bogota')::date, 'YYYY-MM-DD') AS dia,
            COUNT(*) FILTER (WHERE permitido = TRUE) AS total
     FROM asistencias
     WHERE (fecha AT TIME ZONE 'America/Bogota')::date >= ($1::date - INTERVAL '6 days')
     GROUP BY (fecha AT TIME ZONE 'America/Bogota')::date
     ORDER BY dia ASC`,
    [hoy]
  )).rows;

  const gym = (await pool.query('SELECT * FROM gym_config ORDER BY id ASC LIMIT 1')).rows[0] || {};
  res.json({ hoy, gym, kpis, por_vencer: porVencerList, asistencias_7d: asist7d });
});

// 2. CHECK-IN / CONTROL DE ACCESO (QR O CÉDULA)
router.post('/checkin', async (req, res) => {
  const pool = req.tenantPool!;
  const query = String(req.body?.codigo || '').trim();
  if (!query) return res.status(400).json({ error: 'Ingrese cédula o escanee código QR.' });

  const sRes = await pool.query(
    `SELECT * FROM socios WHERE activo = TRUE AND (codigo_qr = $1 OR documento = $1 OR nombre ILIKE $2) LIMIT 1`,
    [query, `%${query}%`]
  );
  if (!sRes.rowCount) {
    return res.status(404).json({ permitido: false, motivo: 'Socio no encontrado en el sistema.' });
  }
  const s = sRes.rows[0];
  const hoy = todayBogota();
  const venceStr = s.fecha_vencimiento ? new Date(s.fecha_vencimiento).toISOString().slice(0, 10) : null;

  let permitido = true;
  let motivo = 'Acceso permitido';
  let diasRestantes = 0;

  if (s.congelado) {
    permitido = false;
    motivo = 'Membresía congelada temporalmente';
  } else if (!venceStr || venceStr < hoy) {
    permitido = false;
    motivo = venceStr ? `Plan vencido el ${venceStr}` : 'Sin plan activo';
  } else if (s.plan_tipo === 'tiquetera' && Number(s.entradas_restantes || 0) <= 0) {
    permitido = false;
    motivo = 'Tiquetera agotada (0 entradas restantes)';
  } else {
    const diff = Math.round((new Date(venceStr).getTime() - new Date(hoy).getTime()) / 86400000);
    diasRestantes = Math.max(0, diff);
    if (s.plan_tipo === 'tiquetera') {
      const nuevas = Math.max(0, Number(s.entradas_restantes) - 1);
      await pool.query('UPDATE socios SET entradas_restantes = $1, updated_at = NOW() WHERE id = $2', [nuevas, s.id]);
      s.entradas_restantes = nuevas;
      motivo = `Acceso OK • Quedan ${nuevas} entrada(s)`;
    } else {
      motivo = `Acceso OK • Quedan ${diasRestantes} día(s)`;
    }
  }

  await pool.query(
    `INSERT INTO asistencias (socio_id, socio_nombre, socio_documento, permitido, motivo, usuario_id)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [s.id, s.nombre, s.documento, permitido, motivo, req.auth!.userId]
  );

  res.json({
    permitido,
    motivo,
    dias_restantes: diasRestantes,
    socio: s,
  });
});

router.get('/asistencias', async (req, res) => {
  const r = await req.tenantPool!.query('SELECT * FROM asistencias ORDER BY fecha DESC LIMIT 60');
  res.json(r.rows);
});

// 3. SOCIOS CRUD + RENOVAR + CONGELAR
router.get('/socios', async (req, res) => {
  const pool = req.tenantPool!;
  const q = String(req.query.q || '').trim();
  const sql = q
    ? `SELECT * FROM socios WHERE activo = TRUE AND (nombre ILIKE $1 OR documento ILIKE $1 OR telefono ILIKE $1 OR codigo_qr ILIKE $1) ORDER BY id DESC LIMIT 300`
    : `SELECT * FROM socios WHERE activo = TRUE ORDER BY id DESC LIMIT 300`;
  res.json((await pool.query(sql, q ? [`%${q}%`] : [])).rows);
});

router.post('/socios', async (req, res) => {
  const pool = req.tenantPool!;
  const b = req.body || {};
  if (!b.documento || !b.nombre) return res.status(400).json({ error: 'Cédula y nombre son obligatorios.' });
  const doc = String(b.documento).trim();
  const qr = `GYM-${doc}-${Date.now().toString(36).toUpperCase().slice(-4)}`;

  try {
    const r = await pool.query(
      `INSERT INTO socios (documento, codigo_qr, nombre, telefono, email, contacto_emergencia, peso_kg, estatura_cm, objetivo, notas)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        doc, qr, String(b.nombre).trim(), b.telefono || null, b.email || null,
        b.contacto_emergencia || null,
        b.peso_kg ? Number(b.peso_kg) : null,
        b.estatura_cm ? Number(b.estatura_cm) : null,
        b.objetivo || null, b.notas || null,
      ]
    );
    const socio = r.rows[0];

    // Si eligió un plan inicial al crear el socio
    if (b.plan_id) {
      const pRes = await pool.query('SELECT * FROM planes WHERE id = $1', [Number(b.plan_id)]);
      if (pRes.rowCount) {
        const plan = pRes.rows[0];
        const hoy = todayBogota();
        const vence = new Date(hoy + 'T12:00:00Z');
        vence.setUTCDate(vence.getUTCDate() + Number(plan.duracion_dias || 30));
        const venceIso = vence.toISOString().slice(0, 10);
        const upd = await pool.query(
          `UPDATE socios SET plan_actual_id=$1, plan_actual_nombre=$2, plan_tipo=$3, fecha_inicio=$4, fecha_vencimiento=$5, entradas_restantes=$6, congelado=FALSE
           WHERE id=$7 RETURNING *`,
          [plan.id, plan.nombre, plan.tipo, hoy, venceIso, plan.tipo === 'tiquetera' ? plan.entradas : 0, socio.id]
        );
        await pool.query(
          `INSERT INTO movimientos_caja (tipo, categoria, concepto, socio_id, monto, medio_pago, usuario_id)
           VALUES ('INGRESO', 'MEMBRESIA', $1, $2, $3, $4, $5)`,
          [`Inscripción ${plan.nombre} — ${socio.nombre}`, socio.id, Number(b.monto_pagado ?? plan.precio), b.medio_pago || 'Efectivo', req.auth!.userId]
        );
        return res.status(201).json(upd.rows[0]);
      }
    }
    res.status(201).json(socio);
  } catch (err: any) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un socio con esa cédula.' });
    res.status(500).json({ error: err.message });
  }
});

router.put('/socios/:id', async (req, res) => {
  const b = req.body || {};
  const r = await req.tenantPool!.query(
    `UPDATE socios SET
       documento = COALESCE($1, documento),
       nombre = COALESCE($2, nombre),
       telefono = COALESCE($3, telefono),
       email = COALESCE($4, email),
       contacto_emergencia = COALESCE($5, contacto_emergencia),
       peso_kg = COALESCE($6, peso_kg),
       estatura_cm = COALESCE($7, estatura_cm),
       objetivo = COALESCE($8, objetivo),
       notas = COALESCE($9, notas),
       updated_at = NOW()
     WHERE id = $10 RETURNING *`,
    [
      b.documento ?? null, b.nombre ?? null, b.telefono ?? null, b.email ?? null,
      b.contacto_emergencia ?? null,
      b.peso_kg !== undefined && b.peso_kg !== '' ? Number(b.peso_kg) : null,
      b.estatura_cm !== undefined && b.estatura_cm !== '' ? Number(b.estatura_cm) : null,
      b.objetivo ?? null, b.notas ?? null, req.params.id,
    ]
  );
  if (!r.rowCount) return res.status(404).json({ error: 'Socio no encontrado' });
  res.json(r.rows[0]);
});

router.post('/socios/:id/renovar', async (req, res) => {
  const pool = req.tenantPool!;
  const { plan_id, medio_pago = 'Efectivo', monto_pagado } = req.body || {};
  const sRes = await pool.query('SELECT * FROM socios WHERE id = $1', [req.params.id]);
  if (!sRes.rowCount) return res.status(404).json({ error: 'Socio no encontrado' });
  const socio = sRes.rows[0];

  const pRes = await pool.query('SELECT * FROM planes WHERE id = $1', [Number(plan_id)]);
  if (!pRes.rowCount) return res.status(404).json({ error: 'Plan no encontrado' });
  const plan = pRes.rows[0];

  const hoy = todayBogota();
  const baseDateStr = socio.fecha_vencimiento && new Date(socio.fecha_vencimiento).toISOString().slice(0, 10) > hoy
    ? new Date(socio.fecha_vencimiento).toISOString().slice(0, 10)
    : hoy;
  const vence = new Date(baseDateStr + 'T12:00:00Z');
  vence.setUTCDate(vence.getUTCDate() + Number(plan.duracion_dias || 30));
  const venceIso = vence.toISOString().slice(0, 10);

  const entradas = plan.tipo === 'tiquetera'
    ? (Number(socio.entradas_restantes || 0) + Number(plan.entradas || 0))
    : 0;

  const upd = await pool.query(
    `UPDATE socios SET
       plan_actual_id = $1, plan_actual_nombre = $2, plan_tipo = $3,
       fecha_inicio = $4, fecha_vencimiento = $5, entradas_restantes = $6,
       congelado = FALSE, fecha_congelado = NULL, updated_at = NOW()
     WHERE id = $7 RETURNING *`,
    [plan.id, plan.nombre, plan.tipo, hoy, venceIso, entradas, socio.id]
  );

  const valor = Number(monto_pagado ?? plan.precio);
  await pool.query(
    `INSERT INTO movimientos_caja (tipo, categoria, concepto, socio_id, monto, medio_pago, usuario_id)
     VALUES ('INGRESO', 'MEMBRESIA', $1, $2, $3, $4, $5)`,
    [`Renovación ${plan.nombre} — ${socio.nombre}`, socio.id, valor, medio_pago, req.auth!.userId]
  );

  res.json(upd.rows[0]);
});

router.post('/socios/:id/congelar', async (req, res) => {
  const pool = req.tenantPool!;
  const sRes = await pool.query('SELECT * FROM socios WHERE id = $1', [req.params.id]);
  if (!sRes.rowCount) return res.status(404).json({ error: 'Socio no encontrado' });
  const s = sRes.rows[0];
  const hoy = todayBogota();

  if (!s.congelado) {
    const r = await pool.query('UPDATE socios SET congelado = TRUE, fecha_congelado = $1 WHERE id = $2 RETURNING *', [hoy, s.id]);
    return res.json(r.rows[0]);
  }
  // Al descongelar, sumar los días que estuvo congelado a la fecha de vencimiento
  let nuevaVence = s.fecha_vencimiento ? new Date(s.fecha_vencimiento).toISOString().slice(0, 10) : null;
  if (nuevaVence && s.fecha_congelado) {
    const congStr = new Date(s.fecha_congelado).toISOString().slice(0, 10);
    const diasCong = Math.max(0, Math.round((new Date(hoy).getTime() - new Date(congStr).getTime()) / 86400000));
    const dt = new Date(nuevaVence + 'T12:00:00Z');
    dt.setUTCDate(dt.getUTCDate() + diasCong);
    nuevaVence = dt.toISOString().slice(0, 10);
  }
  const r = await pool.query(
    'UPDATE socios SET congelado = FALSE, fecha_congelado = NULL, fecha_vencimiento = $1 WHERE id = $2 RETURNING *',
    [nuevaVence, s.id]
  );
  res.json(r.rows[0]);
});

// 4. PLANES & TIQUETERAS
router.get('/planes', async (req, res) => {
  res.json((await req.tenantPool!.query('SELECT * FROM planes WHERE activo = TRUE ORDER BY precio ASC')).rows);
});

router.post('/planes', async (req, res) => {
  const { nombre, tipo = 'dias', duracion_dias = 30, entradas = 0, precio = 0, descripcion } = req.body || {};
  if (!nombre) return res.status(400).json({ error: 'Nombre del plan obligatorio.' });
  const r = await req.tenantPool!.query(
    `INSERT INTO planes (nombre, tipo, duracion_dias, entradas, precio, descripcion) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [String(nombre).trim(), tipo, Number(duracion_dias), Number(entradas), Number(precio), descripcion || null]
  );
  res.status(201).json(r.rows[0]);
});

router.delete('/planes/:id', async (req, res) => {
  await req.tenantPool!.query('UPDATE planes SET activo = FALSE WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

// 5. TIENDA / MINI-POS
router.get('/productos', async (req, res) => {
  res.json((await req.tenantPool!.query('SELECT * FROM productos WHERE activo = TRUE ORDER BY nombre ASC')).rows);
});

router.post('/productos', async (req, res) => {
  const { nombre, categoria = 'Bebidas', costo = 0, precio = 0, stock = 0 } = req.body || {};
  if (!nombre) return res.status(400).json({ error: 'Nombre obligatorio.' });
  const r = await req.tenantPool!.query(
    `INSERT INTO productos (nombre, categoria, costo, precio, stock) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [String(nombre).trim(), categoria, Number(costo), Number(precio), Number(stock)]
  );
  res.status(201).json(r.rows[0]);
});

router.post('/tienda/vender', async (req, res) => {
  const pool = req.tenantPool!;
  const { producto_id, cantidad = 1, medio_pago = 'Efectivo' } = req.body || {};
  const pRes = await pool.query('SELECT * FROM productos WHERE id = $1', [Number(producto_id)]);
  if (!pRes.rowCount) return res.status(404).json({ error: 'Producto no encontrado' });
  const p = pRes.rows[0];
  const qty = Math.max(1, Number(cantidad));
  const total = Number(p.precio) * qty;

  await pool.query('UPDATE productos SET stock = GREATEST(0, stock - $1) WHERE id = $2', [qty, p.id]);
  await pool.query(
    `INSERT INTO movimientos_caja (tipo, categoria, concepto, monto, medio_pago, usuario_id)
     VALUES ('INGRESO', 'TIENDA', $1, $2, $3, $4)`,
    [`${qty}x ${p.nombre}`, total, medio_pago, req.auth!.userId]
  );
  res.status(201).json({ ok: true, total });
});

// 6. CAJA & MOVIMIENTOS
router.get('/caja', async (req, res) => {
  const rows = (await req.tenantPool!.query('SELECT * FROM movimientos_caja ORDER BY fecha DESC LIMIT 200')).rows;
  res.json(rows);
});

router.post('/caja', async (req, res) => {
  const { tipo = 'GASTO', categoria = 'GASTO', concepto, monto, medio_pago = 'Efectivo' } = req.body || {};
  if (!concepto || !monto) return res.status(400).json({ error: 'Concepto y monto obligatorios.' });
  const r = await req.tenantPool!.query(
    `INSERT INTO movimientos_caja (tipo, categoria, concepto, monto, medio_pago, usuario_id)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [tipo, categoria, String(concepto).trim(), Number(monto), medio_pago, req.auth!.userId]
  );
  res.status(201).json(r.rows[0]);
});

// 7. CONFIGURACIÓN DEL GIMNASIO
router.get('/config', async (req, res) => {
  res.json((await req.tenantPool!.query('SELECT * FROM gym_config ORDER BY id ASC LIMIT 1')).rows[0] || {});
});

router.put('/config', async (req, res) => {
  const b = req.body || {};
  const r = await req.tenantPool!.query(
    `UPDATE gym_config SET
       nombre = COALESCE($1, nombre),
       telefono = COALESCE($2, telefono),
       email = COALESCE($3, email),
       direccion = COALESCE($4, direccion),
       ciudad = COALESCE($5, ciudad),
       mensaje_whatsapp = COALESCE($6, mensaje_whatsapp),
       updated_at = NOW()
     WHERE id = (SELECT id FROM gym_config ORDER BY id ASC LIMIT 1)
     RETURNING *`,
    [b.nombre ?? null, b.telefono ?? null, b.email ?? null, b.direccion ?? null, b.ciudad ?? null, b.mensaje_whatsapp ?? null]
  );
  res.json(r.rows[0]);
});

export default router;
