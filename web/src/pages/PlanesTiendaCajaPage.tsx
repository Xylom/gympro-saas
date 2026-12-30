import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Minus, ShoppingCart, Tag, Trash2, Settings, Save, Download,
  Search, FileText, Check, Clock, AlertTriangle, RotateCcw, X, Coffee,
  Sparkles, Dumbbell, Ticket, User
} from 'lucide-react';
import { apiFetch, formatCOP } from '../api';
import { toast } from '../components/Toast';

interface CartItem {
  key: string;
  producto_id?: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

const AVATAR_COLORS = [
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-purple-100 text-purple-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
];

function getInitials(name: string) {
  return (name || 'GN').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function getCategoryEmoji(cat: string) {
  const c = (cat || '').toLowerCase();
  if (c.includes('bebid')) return '🥤';
  if (c.includes('snack')) return '🍫';
  if (c.includes('suple')) return '💪';
  if (c.includes('acces')) return '🧴';
  return '🏷️';
}

const QUICK_ACCESS = [
  { key: 'qa-pase', nombre: 'Pase Diario', precio: 10000, icon: Ticket },
  { key: 'qa-pt', nombre: 'Sesión PT', precio: 35000, icon: Dumbbell },
  { key: 'qa-cafe', nombre: 'Café Fit', precio: 4000, icon: Coffee },
  { key: 'qa-batido', nombre: 'Batido Proteína', precio: 9000, icon: Sparkles },
];

export function PlanesTiendaCajaPage({ mode }: { mode: 'planes' | 'tienda' | 'caja' | 'config' }) {
  const [items, setItems] = useState<any[]>([]);
  const [socios, setSocios] = useState<any[]>([]);
  const [medio, setMedio] = useState('Efectivo');

  // Planes state
  const [pForm, setPForm] = useState({ nombre: '', tipo: 'dias', duracion_dias: '30', entradas: '0', precio: '75000' });

  // POS / Tienda state
  const [catFilter, setCatFilter] = useState('Todos');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [descuento, setDescuento] = useState(0);
  const [selectedSocioId, setSelectedSocioId] = useState<string>('');
  const [showNewProd, setShowNewProd] = useState(false);
  const [prodForm, setProdForm] = useState({ nombre: '', categoria: 'Bebidas', costo: '0', precio: '0', stock: '15' });
  const [checkingOut, setCheckingOut] = useState(false);

  // Caja / Finanzas state
  const [cajaQ, setCajaQ] = useState('');
  const [cajaTipo, setCajaTipo] = useState<'ALL' | 'INGRESO' | 'GASTO'>('ALL');
  const [cajaMedio, setCajaMedio] = useState('ALL');
  const [cajaPage, setCajaPage] = useState(1);
  const [showNewMov, setShowNewMov] = useState(false);
  const [gastoForm, setGastoForm] = useState({ tipo: 'INGRESO', categoria: 'OTRO', concepto: '', monto: '', medio_pago: 'Efectivo' });

  // Config state
  const [cfg, setCfg] = useState<any>({});

  async function load() {
    if (mode === 'planes') setItems(await apiFetch('/api/gym/planes'));
    if (mode === 'tienda') {
      const [prods, socs] = await Promise.all([apiFetch('/api/gym/productos'), apiFetch('/api/gym/socios')]);
      setItems(prods);
      setSocios(socs);
    }
    if (mode === 'caja') setItems(await apiFetch('/api/gym/caja'));
    if (mode === 'config') setCfg(await apiFetch('/api/gym/config'));
  }
  useEffect(() => { load(); }, [mode]);

  // ========== 1. PLANES / MEMBRESÍAS ==========
  if (mode === 'planes') {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-medium text-slate-400">Catálogo</p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Membresías y Tiqueteras</h1>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-xs">
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2"><Tag className="w-4 h-4 text-[#ef233c]" /> Crear Nuevo Plan</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/gym/planes', { method: 'POST', body: JSON.stringify(pForm) });
              toast.success('Plan creado.');
              setPForm({ nombre: '', tipo: 'dias', duracion_dias: '30', entradas: '0', precio: '75000' });
              load();
            }}
            className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs"
          >
            <input required placeholder="Nombre del plan *" value={pForm.nombre} onChange={(e) => setPForm({ ...pForm, nombre: e.target.value })} className="col-span-2 px-3.5 py-2.5 border border-slate-200 rounded-xl" />
            <select value={pForm.tipo} onChange={(e) => setPForm({ ...pForm, tipo: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl font-bold">
              <option value="dias">Por Días</option>
              <option value="tiquetera">Tiquetera</option>
            </select>
            <input type="number" placeholder="Días" value={pForm.duracion_dias} onChange={(e) => setPForm({ ...pForm, duracion_dias: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl" />
            <input type="number" placeholder="Precio COP" value={pForm.precio} onChange={(e) => setPForm({ ...pForm, precio: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl font-bold" />
            <button type="submit" className="py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"><Plus className="w-4 h-4" /> Crear</button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between shadow-xs hover:shadow-md transition-shadow">
              <div>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#ef233c] text-[10px] font-bold uppercase">{p.tipo === 'tiquetera' ? 'Tiquetera' : 'Membresía'}</span>
                <p className="font-extrabold text-sm text-slate-900 mt-1.5">{p.nombre}</p>
                <p className="text-xs text-slate-400">{p.tipo === 'tiquetera' ? `${p.entradas} entradas • ${p.duracion_dias} días` : `${p.duracion_dias} días ilimitados`}</p>
                <p className="text-xl font-extrabold text-slate-900 mt-2">{formatCOP(p.precio)}</p>
              </div>
              <button onClick={async () => { await apiFetch(`/api/gym/planes/${p.id}`, { method: 'DELETE' }); toast.info('Plan eliminado.'); load(); }} className="p-2 text-slate-400 hover:text-[#ef233c] hover:bg-rose-50 rounded-xl cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ========== 2. VENTA / POS (Screenshot 3 — Kasse + Warenkorb) ==========
  if (mode === 'tienda') {
    const categories = ['Todos', ...Array.from(new Set(items.map((p) => p.categoria || 'Otros')))];
    const visibleProducts = catFilter === 'Todos' ? items : items.filter((p) => (p.categoria || 'Otros') === catFilter);

    const addToCart = (entry: Omit<CartItem, 'cantidad'>) => {
      setCart((prev) => {
        const exists = prev.find((c) => c.key === entry.key);
        if (exists) return prev.map((c) => (c.key === entry.key ? { ...c, cantidad: c.cantidad + 1 } : c));
        return [...prev, { ...entry, cantidad: 1 }];
      });
    };

    const updateQty = (key: string, delta: number) => {
      setCart((prev) => prev.map((c) => (c.key === key ? { ...c, cantidad: c.cantidad + delta } : c)).filter((c) => c.cantidad > 0));
    };

    const subtotal = cart.reduce((s, c) => s + c.precio * c.cantidad, 0);
    const total = Math.max(0, subtotal - descuento);
    const totalUnits = cart.reduce((s, c) => s + c.cantidad, 0);

    async function doCheckout() {
      if (!cart.length) { toast.error('Agrega productos al carrito primero.'); return; }
      setCheckingOut(true);
      try {
        await apiFetch('/api/gym/tienda/vender', {
          method: 'POST',
          body: JSON.stringify({
            items: cart.map((c) => ({ producto_id: c.producto_id, nombre: c.nombre, precio: c.precio, cantidad: c.cantidad })),
            socio_id: selectedSocioId ? Number(selectedSocioId) : undefined,
            descuento,
            medio_pago: medio,
          }),
        });
        toast.success(`Venta cobrada por ${formatCOP(total)} (${medio})`);
        setCart([]);
        setDescuento(0);
        load();
      } catch (err: any) { toast.error(err.message); }
      finally { setCheckingOut(false); }
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-400">Venta</p>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Caja / POS</h1>
          </div>
          <button onClick={() => setShowNewProd(true)} className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs">
            <Plus className="w-4 h-4 text-[#ef233c]" /> Nuevo Producto
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Category pills + Products Grid + Quick Access */}
          <div className="lg:col-span-8 space-y-4">
            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCatFilter(c)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                    catFilter === c ? 'bg-[#ef233c] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Product Grid with full-width red + button */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {visibleProducts.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col justify-between gap-3 shadow-xs hover:shadow-md transition-shadow">
                  <div className="h-24 rounded-xl bg-[#f6f7f9] flex flex-col items-center justify-center relative">
                    <span className="text-4xl select-none">{getCategoryEmoji(p.categoria)}</span>
                    <span className="absolute top-2 right-2 text-[10px] font-bold text-slate-400 bg-white px-1.5 py-0.5 rounded-md border border-slate-100">
                      {p.stock}
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-xs text-slate-800 truncate">{p.nombre}</p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">{formatCOP(p.precio)}</p>
                  </div>
                  <button
                    onClick={() => addToCart({ key: `prod-${p.id}`, producto_id: p.id, nombre: p.nombre, precio: Number(p.precio) })}
                    className="w-full py-2 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl flex items-center justify-center cursor-pointer transition shadow-xs"
                    title="Agregar al carrito"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              ))}
            </div>

            {/* Accesos Rápidos (Schnellzugriff) */}
            <div className="pt-2">
              <p className="text-xs font-bold text-slate-500 mb-2.5">Accesos Rápidos</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {QUICK_ACCESS.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.key}
                      onClick={() => addToCart({ key: qa.key, nombre: qa.nombre, precio: qa.precio })}
                      className="bg-white rounded-xl border border-slate-200/80 hover:border-[#ef233c] p-3 flex items-center gap-2.5 text-left cursor-pointer transition shadow-xs"
                    >
                      <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#ef233c] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{qa.nombre}</p>
                        <p className="text-[11px] font-semibold text-slate-400">{formatCOP(qa.precio)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Carrito (Warenkorb) */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs lg:sticky lg:top-20">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-sm text-slate-900">Carrito</h2>
                <span className="w-5 h-5 rounded-full bg-[#ef233c] text-white text-[10px] font-extrabold flex items-center justify-center">{totalUnits}</span>
              </div>
              {cart.length > 0 && (
                <button onClick={() => setCart([])} className="text-[11px] font-bold text-slate-400 hover:text-[#ef233c] flex items-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Vaciar
                </button>
              )}
            </div>

            {/* Cart Items */}
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.map((c) => (
                <div key={c.key} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 truncate">{c.nombre}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <button onClick={() => updateQty(c.key, -1)} className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
                      <span className="font-extrabold w-5 text-center">{c.cantidad}</span>
                      <button onClick={() => updateQty(c.key, 1)} className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-slate-900">{formatCOP(c.precio * c.cantidad)}</p>
                    <p className="text-[10px] text-slate-400">{formatCOP(c.precio)} c/u</p>
                  </div>
                </div>
              ))}
              {!cart.length && (
                <div className="py-8 text-center text-xs text-slate-400">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                  Toca <b>+</b> en cualquier producto para agregarlo
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500"><span>Subtotal</span><b className="text-slate-800">{formatCOP(subtotal)}</b></div>
              <div className="flex justify-between items-center text-slate-500">
                <span>Descuento</span>
                <input
                  type="number"
                  min={0}
                  value={descuento || ''}
                  onChange={(e) => setDescuento(Math.max(0, Number(e.target.value || 0)))}
                  placeholder="$0"
                  className="w-24 text-right px-2 py-1 border border-slate-200 rounded-lg font-bold text-slate-800"
                />
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <span className="font-extrabold text-sm text-slate-900">Total</span>
                <span className="font-extrabold text-xl text-slate-900">{formatCOP(total)}</span>
              </div>
            </div>

            {/* Socio + Medio de pago */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-2 bg-[#f6f7f9] rounded-xl px-3 py-2">
                <User className="w-4 h-4 text-[#ef233c] shrink-0" />
                <select value={selectedSocioId} onChange={(e) => setSelectedSocioId(e.target.value)} className="w-full bg-transparent text-xs font-bold text-slate-700 focus:outline-none">
                  <option value="">Cliente mostrador (sin socio)</option>
                  {socios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </div>

              <select value={medio} onChange={(e) => setMedio(e.target.value)} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700">
                <option value="Efectivo">Efectivo</option>
                <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                <option value="Transferencia">Transferencia</option>
                <option value="Tarjeta">Tarjeta</option>
              </select>

              <button
                disabled={checkingOut || !cart.length}
                onClick={doCheckout}
                className="w-full py-3 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-sm font-extrabold shadow-xs cursor-pointer disabled:opacity-40 transition"
              >
                {checkingOut ? 'Procesando...' : `Cobrar ${formatCOP(total)}`}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Nuevo Producto */}
        {showNewProd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-slate-900">Agregar Producto POS</h3>
                <button onClick={() => setShowNewProd(false)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/gym/productos', { method: 'POST', body: JSON.stringify(prodForm) });
                  toast.success('Producto agregado.');
                  setProdForm({ nombre: '', categoria: 'Bebidas', costo: '0', precio: '0', stock: '15' });
                  setShowNewProd(false);
                  load();
                }}
                className="space-y-3 text-xs"
              >
                <input required placeholder="Nombre del producto *" value={prodForm.nombre} onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                <select value={prodForm.categoria} onChange={(e) => setProdForm({ ...prodForm, categoria: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold">
                  <option value="Bebidas">Bebidas</option>
                  <option value="Snacks">Snacks</option>
                  <option value="Suplementos">Suplementos</option>
                  <option value="Accesorios">Accesorios</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" required placeholder="Precio Venta COP" value={prodForm.precio} onChange={(e) => setProdForm({ ...prodForm, precio: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold" />
                  <input type="number" placeholder="Stock inicial" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                </div>
                <button type="submit" className="w-full py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl font-extrabold cursor-pointer">Guardar Producto</button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========== 3. FACTURAS & CAJA (Screenshot 1 — Finanzen / Rechnungen) ==========
  if (mode === 'caja') {
    const ingresos = items.filter((m) => m.tipo === 'INGRESO').reduce((s, m) => s + Number(m.monto || 0), 0);
    const membresias = items.filter((m) => m.tipo === 'INGRESO' && m.categoria === 'MEMBRESIA').reduce((s, m) => s + Number(m.monto || 0), 0);
    const tienda = items.filter((m) => m.tipo === 'INGRESO' && m.categoria === 'TIENDA').reduce((s, m) => s + Number(m.monto || 0), 0);
    const gastos = items.filter((m) => m.tipo === 'GASTO').reduce((s, m) => s + Number(m.monto || 0), 0);

    const filtered = items.filter((m) => {
      if (cajaTipo !== 'ALL' && m.tipo !== cajaTipo) return false;
      if (cajaMedio !== 'ALL' && m.medio_pago !== cajaMedio) return false;
      if (cajaQ.trim()) {
        const hay = `${m.concepto} ${m.socio_nombre || ''} ${m.categoria} ${m.medio_pago}`.toLowerCase();
        if (!hay.includes(cajaQ.toLowerCase())) return false;
      }
      return true;
    });

    const pageSize = 8;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(cajaPage, totalPages);
    const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

    function exportCajaCsv() {
      const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const headers = ['Ref', 'Tipo', 'Categoría', 'Socio/Concepto', 'Medio Pago', 'Monto', 'Fecha'];
      const rows = filtered.map((m) => [`FAC-${String(m.id).padStart(4, '0')}`, m.tipo, m.categoria, m.concepto, m.medio_pago, m.monto, m.fecha]);
      const csv = '\uFEFF' + [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'finanzas_gympro.csv'; a.click(); URL.revokeObjectURL(u);
    }

    return (
      <div className="space-y-5">
        {/* Header matching Screenshot 1 */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-400">Finanzas</p>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Facturas y Pagos</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportCajaCsv} className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Download className="w-4 h-4" /> Exportar
            </button>
            <button onClick={() => setShowNewMov(true)} className="px-4 py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer">
              <Plus className="w-4 h-4" /> Registrar Movimiento
            </button>
          </div>
        </div>

        {/* 4 KPI cards with large colored square icons (Red, Green, Orange, Red Warning) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#ef233c] text-white flex items-center justify-center shrink-0"><FileText className="w-6 h-6" /></div>
            <div><p className="text-xs text-slate-400 font-medium">Ingresos Totales</p><p className="text-xl font-extrabold text-slate-900">{formatCOP(ingresos)}</p><p className="text-[11px] font-semibold text-emerald-600">Neto: {formatCOP(ingresos - gastos)}</p></div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#22c55e] text-white flex items-center justify-center shrink-0"><Check className="w-6 h-6 stroke-[2.5]" /></div>
            <div><p className="text-xs text-slate-400 font-medium">Membresías Pagadas</p><p className="text-xl font-extrabold text-slate-900">{formatCOP(membresias)}</p><p className="text-[11px] font-semibold text-emerald-600">{ingresos ? Math.round((membresias / ingresos) * 100) : 0}% del total</p></div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#f97316] text-white flex items-center justify-center shrink-0"><Clock className="w-6 h-6" /></div>
            <div><p className="text-xs text-slate-400 font-medium">Ventas Tienda / POS</p><p className="text-xl font-extrabold text-slate-900">{formatCOP(tienda)}</p><p className="text-[11px] font-semibold text-orange-500">{ingresos ? Math.round((tienda / ingresos) * 100) : 0}% del total</p></div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#ef233c] text-white flex items-center justify-center shrink-0"><AlertTriangle className="w-6 h-6" /></div>
            <div><p className="text-xs text-slate-400 font-medium">Gastos Registrados</p><p className="text-xl font-extrabold text-slate-900">{formatCOP(gastos)}</p><p className="text-[11px] font-semibold text-[#ef233c]">Egresos de caja</p></div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center gap-2.5 shadow-xs text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={cajaQ} onChange={(e) => { setCajaQ(e.target.value); setCajaPage(1); }} placeholder="Buscar factura, socio, concepto..." className="w-full pl-9 pr-3 py-2 bg-[#f3f4f6] rounded-xl focus:bg-white focus:outline-none" />
          </div>
          <select value={cajaTipo} onChange={(e) => { setCajaTipo(e.target.value as any); setCajaPage(1); }} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold text-slate-700">
            <option value="ALL">Todos los estados</option>
            <option value="INGRESO">Pagados (Ingresos)</option>
            <option value="GASTO">Gastos (Egresos)</option>
          </select>
          <select value={cajaMedio} onChange={(e) => { setCajaMedio(e.target.value); setCajaPage(1); }} className="px-3 py-2 border border-slate-200 rounded-xl font-semibold text-slate-700">
            <option value="ALL">Todos los medios</option>
            <option value="Efectivo">Efectivo</option>
            <option value="Nequi / Daviplata">Nequi / Daviplata</option>
            <option value="Transferencia">Transferencia</option>
            <option value="Tarjeta">Tarjeta</option>
          </select>
          <button onClick={() => { setCajaQ(''); setCajaTipo('ALL'); setCajaMedio('ALL'); setCajaPage(1); }} className="px-3 py-2 text-slate-500 hover:text-slate-800 font-semibold flex items-center gap-1 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" /> Limpiar
          </button>
        </div>

        {/* Clean White Table with Pastel Initials Avatars & Red Pagination */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[11px] bg-[#fafbfc]">
                  <th className="py-3.5 px-4 text-left font-semibold">Factura / Ref</th>
                  <th className="py-3.5 px-4 text-left font-semibold">Socio / Concepto</th>
                  <th className="py-3.5 px-4 text-left font-semibold">Fecha</th>
                  <th className="py-3.5 px-4 text-left font-semibold">Medio</th>
                  <th className="py-3.5 px-4 text-right font-semibold">Monto</th>
                  <th className="py-3.5 px-4 text-center font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.map((m, idx) => {
                  const displayName = m.socio_nombre || m.concepto;
                  const subLabel = m.socio_nombre ? m.concepto : m.categoria;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-700 whitespace-nowrap">FAC-{String(m.id).padStart(4, '0')}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                            {getInitials(displayName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[260px]">{displayName}</p>
                            <p className="text-[11px] text-slate-400 truncate max-w-[260px]">{subLabel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">{new Date(m.fecha).toLocaleDateString('es-CO')}</td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">{m.medio_pago}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 whitespace-nowrap">
                        {m.tipo === 'GASTO' ? '-' : ''}{formatCOP(m.monto)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${m.tipo === 'INGRESO' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-[#ef233c]'}`}>
                          {m.tipo === 'INGRESO' ? 'Pagado' : 'Gasto'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {!paged.length && (
                  <tr><td colSpan={6} className="py-12 text-center text-slate-400">Sin movimientos para mostrar</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Mostrando {paged.length} de {filtered.length} movimientos</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setCajaPage(n)}
                  className={`w-7 h-7 rounded-lg font-bold cursor-pointer transition ${safePage === n ? 'bg-[#ef233c] text-white' : 'hover:bg-slate-100 text-slate-600'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Registrar Movimiento */}
        {showNewMov && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-slate-900">Registrar Movimiento</h3>
                <button onClick={() => setShowNewMov(false)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/gym/caja', { method: 'POST', body: JSON.stringify(gastoForm) });
                  toast.success('Movimiento registrado.');
                  setGastoForm({ tipo: 'INGRESO', categoria: 'OTRO', concepto: '', monto: '', medio_pago: 'Efectivo' });
                  setShowNewMov(false);
                  load();
                }}
                className="space-y-3 text-xs"
              >
                <select value={gastoForm.tipo} onChange={(e) => setGastoForm({ ...gastoForm, tipo: e.target.value, categoria: e.target.value === 'GASTO' ? 'GASTO' : 'OTRO' })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold">
                  <option value="INGRESO">Ingreso / Pago</option>
                  <option value="GASTO">Gasto / Egreso</option>
                </select>
                <input required placeholder="Concepto (ej. Pago luz, arriendo, clase...)" value={gastoForm.concepto} onChange={(e) => setGastoForm({ ...gastoForm, concepto: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                <div className="grid grid-cols-2 gap-2">
                  <input required type="number" placeholder="Monto COP" value={gastoForm.monto} onChange={(e) => setGastoForm({ ...gastoForm, monto: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold" />
                  <select value={gastoForm.medio_pago} onChange={(e) => setGastoForm({ ...gastoForm, medio_pago: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl font-bold">
                    <option value="Efectivo">Efectivo</option>
                    <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Tarjeta">Tarjeta</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl font-extrabold cursor-pointer">Guardar Movimiento</button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========== 4. CONFIGURACIÓN ==========
  return (
    <div className="space-y-5 max-w-xl">
      <div>
        <p className="text-xs font-medium text-slate-400">Ajustes</p>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Configuración del Gimnasio</h1>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-xs">
        <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2"><Settings className="w-4 h-4 text-[#ef233c]" /> Datos del Negocio y WhatsApp</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch('/api/gym/config', { method: 'PUT', body: JSON.stringify(cfg) });
            toast.success('Configuración guardada.');
          }}
          className="space-y-3 text-xs"
        >
          <input placeholder="Nombre del Gimnasio" value={cfg.nombre || ''} onChange={(e) => setCfg({ ...cfg, nombre: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold" />
          <div className="grid grid-cols-2 gap-2.5">
            <input placeholder="Teléfono / WhatsApp" value={cfg.telefono || ''} onChange={(e) => setCfg({ ...cfg, telefono: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
            <input placeholder="Ciudad" value={cfg.ciudad || ''} onChange={(e) => setCfg({ ...cfg, ciudad: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
          </div>
          <input placeholder="Dirección" value={cfg.direccion || ''} onChange={(e) => setCfg({ ...cfg, direccion: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl" />
          <div>
            <label className="text-[11px] font-bold text-slate-400">Plantilla WhatsApp (variables: {'{nombre}'}, {'{gym}'}, {'{plan}'}, {'{vence}'})</label>
            <textarea rows={3} value={cfg.mensaje_whatsapp || ''} onChange={(e) => setCfg({ ...cfg, mensaje_whatsapp: e.target.value })} className="w-full mt-1 px-3.5 py-2.5 border border-slate-200 rounded-xl" />
          </div>
          <button type="submit" className="px-5 py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs">
            <Save className="w-4 h-4" /> Guardar Cambios
          </button>
        </form>
      </div>
    </div>
  );
}
