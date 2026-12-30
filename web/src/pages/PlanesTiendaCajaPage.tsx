import React, { useEffect, useState } from 'react';
import { Plus, ShoppingBag, DollarSign, Tag, Trash2, Settings, Save } from 'lucide-react';
import { apiFetch, formatCOP } from '../api';
import { toast } from '../components/Toast';

export function PlanesTiendaCajaPage({ mode }: { mode: 'planes' | 'tienda' | 'caja' | 'config' }) {
  const [items, setItems] = useState<any[]>([]);
  const [medio, setMedio] = useState('Efectivo');
  const [pForm, setPForm] = useState({ nombre: '', tipo: 'dias', duracion_dias: '30', entradas: '0', precio: '75000' });
  const [prodForm, setProdForm] = useState({ nombre: '', categoria: 'Bebidas', costo: '0', precio: '0', stock: '10' });
  const [gastoForm, setGastoForm] = useState({ tipo: 'GASTO', concepto: '', monto: '', medio_pago: 'Efectivo' });
  const [cfg, setCfg] = useState<any>({});

  async function load() {
    if (mode === 'planes') setItems(await apiFetch('/api/gym/planes'));
    if (mode === 'tienda') setItems(await apiFetch('/api/gym/productos'));
    if (mode === 'caja') setItems(await apiFetch('/api/gym/caja'));
    if (mode === 'config') setCfg(await apiFetch('/api/gym/config'));
  }
  useEffect(() => { load(); }, [mode]);

  if (mode === 'planes') {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2"><Tag className="w-5 h-5 text-emerald-600" /> Planes & Tiqueteras</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/gym/planes', { method: 'POST', body: JSON.stringify(pForm) });
              toast.success('Plan creado.');
              setPForm({ nombre: '', tipo: 'dias', duracion_dias: '30', entradas: '0', precio: '75000' });
              load();
            }}
            className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs"
          >
            <input required placeholder="Nombre del plan *" value={pForm.nombre} onChange={(e) => setPForm({ ...pForm, nombre: e.target.value })} className="col-span-2 px-3 py-2 border border-slate-200 rounded-xl" />
            <select value={pForm.tipo} onChange={(e) => setPForm({ ...pForm, tipo: e.target.value })} className="px-2.5 py-2 border border-slate-200 rounded-xl font-bold">
              <option value="dias">Por Días</option>
              <option value="tiquetera">Tiquetera</option>
            </select>
            <input type="number" placeholder="Días" value={pForm.duracion_dias} onChange={(e) => setPForm({ ...pForm, duracion_dias: e.target.value })} className="px-2.5 py-2 border border-slate-200 rounded-xl" />
            <input type="number" placeholder="Precio COP" value={pForm.precio} onChange={(e) => setPForm({ ...pForm, precio: e.target.value })} className="px-2.5 py-2 border border-slate-200 rounded-xl font-bold" />
            <button type="submit" className="py-2 bg-emerald-600 text-white font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"><Plus className="w-4 h-4" /> Crear</button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-sm text-slate-900">{p.nombre}</p>
                <p className="text-xs text-slate-500">{p.tipo === 'tiquetera' ? `${p.entradas} entradas • ${p.duracion_dias} días` : `${p.duracion_dias} días ilimitados`}</p>
                <p className="text-lg font-extrabold text-emerald-700 mt-1">{formatCOP(p.precio)}</p>
              </div>
              <button onClick={async () => { await apiFetch(`/api/gym/planes/${p.id}`, { method: 'DELETE' }); toast.info('Plan eliminado.'); load(); }} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'tienda') {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-emerald-600" /> Tienda / Mini-POS</h2>
            <select value={medio} onChange={(e) => setMedio(e.target.value)} className="px-3 py-1.5 border border-emerald-300 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold">
              <option value="Efectivo">Cobrar en Efectivo</option>
              <option value="Nequi / Daviplata">Nequi / Daviplata</option>
              <option value="Transferencia">Transferencia</option>
            </select>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/gym/productos', { method: 'POST', body: JSON.stringify(prodForm) });
              toast.success('Producto agregado.');
              setProdForm({ nombre: '', categoria: 'Bebidas', costo: '0', precio: '0', stock: '10' });
              load();
            }}
            className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs"
          >
            <input required placeholder="Producto (ej. Agua 600ml)" value={prodForm.nombre} onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })} className="col-span-2 px-3 py-2 border border-slate-200 rounded-xl" />
            <input type="number" required placeholder="Precio Venta" value={prodForm.precio} onChange={(e) => setProdForm({ ...prodForm, precio: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl font-bold" />
            <input type="number" placeholder="Stock" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
            <button type="submit" className="py-2 bg-slate-900 text-white font-bold rounded-xl cursor-pointer">+ Agregar</button>
          </form>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">{p.categoria}</p>
                <p className="font-extrabold text-sm text-slate-900 mt-0.5">{p.nombre}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-base font-extrabold text-emerald-700">{formatCOP(p.precio)}</span>
                  <span className="text-[11px] font-bold text-slate-500">Stock: {p.stock}</span>
                </div>
              </div>
              <button
                onClick={async () => {
                  await apiFetch('/api/gym/tienda/vender', { method: 'POST', body: JSON.stringify({ producto_id: p.id, cantidad: 1, medio_pago: medio }) });
                  toast.success(`Vendido 1x ${p.nombre} (${formatCOP(p.precio)})`);
                  load();
                }}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Vender 1 ({medio})
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'caja') {
    const ingresos = items.filter((m) => m.tipo === 'INGRESO').reduce((s, m) => s + Number(m.monto || 0), 0);
    const gastos = items.filter((m) => m.tipo === 'GASTO').reduce((s, m) => s + Number(m.monto || 0), 0);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-emerald-200 p-4"><p className="text-[10px] font-bold uppercase text-emerald-600">Ingresos</p><p className="text-xl font-extrabold text-emerald-700">{formatCOP(ingresos)}</p></div>
          <div className="bg-white rounded-2xl border border-rose-200 p-4"><p className="text-[10px] font-bold uppercase text-rose-500">Gastos</p><p className="text-xl font-extrabold text-rose-600">{formatCOP(gastos)}</p></div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4"><p className="text-[10px] font-bold uppercase text-slate-400">Neto Caja</p><p className="text-xl font-extrabold text-slate-900">{formatCOP(ingresos - gastos)}</p></div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch('/api/gym/caja', { method: 'POST', body: JSON.stringify(gastoForm) });
            toast.success('Movimiento registrado en caja.');
            setGastoForm({ tipo: 'GASTO', concepto: '', monto: '', medio_pago: 'Efectivo' });
            load();
          }}
          className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs"
        >
          <select value={gastoForm.tipo} onChange={(e) => setGastoForm({ ...gastoForm, tipo: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl font-bold">
            <option value="GASTO">Registrar Gasto</option>
            <option value="INGRESO">Ingreso Extra</option>
          </select>
          <input required placeholder="Concepto (ej. Pago luz, aseo...)" value={gastoForm.concepto} onChange={(e) => setGastoForm({ ...gastoForm, concepto: e.target.value })} className="col-span-2 px-3 py-2 border border-slate-200 rounded-xl" />
          <input required type="number" placeholder="Monto COP" value={gastoForm.monto} onChange={(e) => setGastoForm({ ...gastoForm, monto: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl font-bold" />
          <button type="submit" className="py-2 bg-emerald-600 text-white font-bold rounded-xl cursor-pointer">Guardar</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {items.map((m) => (
            <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-slate-900">{m.concepto}</p>
                <p className="text-[10px] text-slate-400">{m.categoria} • {m.medio_pago} • {new Date(m.fecha).toLocaleString('es-CO')}</p>
              </div>
              <span className={`font-extrabold text-sm ${m.tipo === 'INGRESO' ? 'text-emerald-700' : 'text-rose-600'}`}>
                {m.tipo === 'INGRESO' ? '+' : '-'}{formatCOP(m.monto)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 max-w-xl space-y-3">
      <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2"><Settings className="w-5 h-5 text-emerald-600" /> Configuración del Gimnasio</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await apiFetch('/api/gym/config', { method: 'PUT', body: JSON.stringify(cfg) });
          toast.success('Configuración guardada.');
        }}
        className="space-y-3 text-xs"
      >
        <input placeholder="Nombre del Gimnasio" value={cfg.nombre || ''} onChange={(e) => setCfg({ ...cfg, nombre: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold" />
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Teléfono / WhatsApp" value={cfg.telefono || ''} onChange={(e) => setCfg({ ...cfg, telefono: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
          <input placeholder="Ciudad" value={cfg.ciudad || ''} onChange={(e) => setCfg({ ...cfg, ciudad: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl" />
        </div>
        <input placeholder="Dirección" value={cfg.direccion || ''} onChange={(e) => setCfg({ ...cfg, direccion: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-400">Plantilla de WhatsApp (variables: {'{nombre}'}, {'{gym}'}, {'{plan}'}, {'{vence}'})</label>
          <textarea rows={3} value={cfg.mensaje_whatsapp || ''} onChange={(e) => setCfg({ ...cfg, mensaje_whatsapp: e.target.value })} className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl" />
        </div>
        <button type="submit" className="px-5 py-2.5 bg-emerald-600 text-white font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer">
          <Save className="w-4 h-4" /> Guardar Cambios
        </button>
      </form>
    </div>
  );
}
