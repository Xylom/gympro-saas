import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Plus, Search, QrCode, Snowflake, MessageCircle,
  Download, Edit3, X, CreditCard
} from 'lucide-react';
import { apiFetch, buildWhatsAppUrl, formatCOP, formatDate } from '../api';
import { toast } from '../components/Toast';

const AVATAR_COLORS = [
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-purple-100 text-purple-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
];

function getInitials(name: string) {
  return (name || 'S').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

export function SociosPage({ initialQuery = '' }: { initialQuery?: string }) {
  const [socios, setSocios] = useState<any[]>([]);
  const [planes, setPlanes] = useState<any[]>([]);
  const [q, setQ] = useState(initialQuery);
  const [filter, setFilter] = useState<'all' | 'activo' | 'porvencer' | 'vencido'>('all');
  const [modal, setModal] = useState<any>(null);
  const [renovarTarget, setRenovarTarget] = useState<any>(null);
  const [renovarForm, setRenovarForm] = useState({ plan_id: '', medio_pago: 'Efectivo', monto_pagado: '' });
  const [qrModal, setQrModal] = useState<{ socio: any; dataUrl: string } | null>(null);

  const hoy = new Date().toISOString().slice(0, 10);

  async function load(search = q) {
    const [s, p] = await Promise.all([
      apiFetch(`/api/gym/socios${search ? `?q=${encodeURIComponent(search)}` : ''}`),
      apiFetch('/api/gym/planes'),
    ]);
    setSocios(s);
    setPlanes(p);
  }
  useEffect(() => { load(initialQuery); }, [initialQuery]);

  function getStatus(s: any): 'congelado' | 'vencido' | 'porvencer' | 'activo' {
    if (s.congelado) return 'congelado';
    const v = formatDate(s.fecha_vencimiento);
    if (v === '—' || v < hoy || (s.plan_tipo === 'tiquetera' && Number(s.entradas_restantes || 0) <= 0)) return 'vencido';
    const diff = Math.round((new Date(v).getTime() - new Date(hoy).getTime()) / 86400000);
    if (diff <= 5) return 'porvencer';
    return 'activo';
  }

  const filtered = useMemo(() => {
    return socios.filter((s) => {
      const st = getStatus(s);
      if (filter === 'activo' && st !== 'activo' && st !== 'porvencer') return false;
      if (filter === 'porvencer' && st !== 'porvencer') return false;
      if (filter === 'vencido' && st !== 'vencido') return false;
      return true;
    });
  }, [socios, filter]);

  async function saveSocio(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (modal.id) {
        await apiFetch(`/api/gym/socios/${modal.id}`, { method: 'PUT', body: JSON.stringify(modal) });
        toast.success('Socio actualizado.');
      } else {
        await apiFetch('/api/gym/socios', { method: 'POST', body: JSON.stringify(modal) });
        toast.success('Socio inscrito correctamente.');
      }
      setModal(null);
      load();
    } catch (err: any) { toast.error(err.message); }
  }

  async function doRenovar(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch(`/api/gym/socios/${renovarTarget.id}/renovar`, {
        method: 'POST',
        body: JSON.stringify({
          plan_id: Number(renovarForm.plan_id),
          medio_pago: renovarForm.medio_pago,
          monto_pagado: renovarForm.monto_pagado ? Number(renovarForm.monto_pagado) : undefined,
        }),
      });
      toast.success(`Plan renovado para ${renovarTarget.nombre}`);
      setRenovarTarget(null);
      load();
    } catch (err: any) { toast.error(err.message); }
  }

  async function toggleFreeze(s: any) {
    try {
      await apiFetch(`/api/gym/socios/${s.id}/congelar`, { method: 'POST' });
      toast.info(s.congelado ? `Membresía reanudada para ${s.nombre}` : `Membresía congelada para ${s.nombre}`);
      load();
    } catch (err: any) { toast.error(err.message); }
  }

  async function openQr(s: any) {
    const url = await QRCode.toDataURL(s.codigo_qr, { width: 320, margin: 2 });
    setQrModal({ socio: s, dataUrl: url });
  }

  function exportCsv() {
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Cédula', 'Nombre', 'Teléfono', 'Plan', 'Vence', 'Entradas', 'Estado', 'Código QR'];
    const rows = filtered.map((s) => [s.documento, s.nombre, s.telefono || '', s.plan_actual_nombre || '', formatDate(s.fecha_vencimiento), s.entradas_restantes || 0, getStatus(s), s.codigo_qr]);
    const csv = '\uFEFF' + [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'socios_gympro.csv'; a.click(); URL.revokeObjectURL(u);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">Directorio</p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Socios ({filtered.length})</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportCsv} className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> Exportar
          </button>
          <button onClick={() => setModal({ documento: '', nombre: '', telefono: '', email: '', plan_id: planes[0]?.id ? String(planes[0].id) : '', medio_pago: 'Efectivo' })} className="px-4 py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs">
            <Plus className="w-4 h-4" /> Nuevo Socio
          </button>
        </div>
      </div>

      {/* Filter pills + search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {([['all', 'Todos'], ['activo', 'Activos'], ['porvencer', 'Por vencer'], ['vencido', 'Vencidos']] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-3.5 py-1.5 rounded-full cursor-pointer transition ${
                filter === k ? 'bg-[#ef233c] text-white shadow-xs' : 'bg-[#f3f4f6] text-slate-600 hover:bg-slate-200'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load(q)} placeholder="Buscar nombre, cédula, QR..." className="w-full pl-9 pr-3 py-2 bg-[#f3f4f6] rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#ef233c]/20" />
        </div>
      </div>

      {/* Cards grid with pastel circular initials */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((s, idx) => {
          const st = getStatus(s);
          const badgeCls = st === 'activo' ? 'bg-emerald-100 text-emerald-700' : st === 'porvencer' ? 'bg-amber-100 text-amber-800' : st === 'congelado' ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-[#ef233c]';
          const badgeLabel = st === 'activo' ? 'Activo' : st === 'porvencer' ? 'Por vencer' : st === 'congelado' ? 'Congelado' : 'Vencido';
          return (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3.5 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                    {getInitials(s.nombre)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 uppercase truncate">{s.nombre}</p>
                    <p className="text-[11px] font-mono text-slate-400">CC {s.documento} {s.telefono ? `• ${s.telefono}` : ''}</p>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${badgeCls}`}>{badgeLabel}</span>
              </div>

              <div className="bg-[#f6f7f9] rounded-xl p-3 text-xs flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">{s.plan_actual_nombre || 'Sin plan'}</p>
                  <p className="text-[11px] text-slate-400">Vence: <b className="text-slate-600">{formatDate(s.fecha_vencimiento)}</b></p>
                </div>
                {s.plan_tipo === 'tiquetera' && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-[#ef233c] font-extrabold text-[11px]">
                    {s.entradas_restantes} ent.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => {
                    const p0 = planes[0];
                    setRenovarTarget(s);
                    setRenovarForm({ plan_id: p0 ? String(p0.id) : '', medio_pago: 'Efectivo', monto_pagado: p0 ? String(p0.precio) : '' });
                  }}
                  className="flex-1 py-2 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Renovar
                </button>
                <button onClick={() => openQr(s)} className="px-3 py-2 bg-[#161922] hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer" title="Ver Carnet QR">
                  <QrCode className="w-3.5 h-3.5" /> QR
                </button>
                <button onClick={() => toggleFreeze(s)} className="p-2 bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-xl cursor-pointer" title={s.congelado ? 'Reanudar' : 'Congelar'}>
                  <Snowflake className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => setModal(s)} className="p-2 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-xl cursor-pointer" title="Editar">
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                {s.telefono && (
                  <a
                    href={buildWhatsAppUrl(s.telefono, `Hola ${s.nombre} 💪 Tu plan (${s.plan_actual_nombre || 'Gimnasio'}) vence el ${formatDate(s.fecha_vencimiento)}. ¡Te esperamos!`)}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl"
                    title="Enviar WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Crear / Editar Socio */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">{modal.id ? 'Editar Socio' : 'Inscribir Nuevo Socio'}</h3>
              <button onClick={() => setModal(null)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveSocio} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Cédula *" value={modal.documento || ''} onChange={(e) => setModal({ ...modal, documento: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="WhatsApp / Celular" value={modal.telefono || ''} onChange={(e) => setModal({ ...modal, telefono: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
              </div>
              <input required placeholder="Nombre completo *" value={modal.nombre || ''} onChange={(e) => setModal({ ...modal, nombre: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl uppercase" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.1" placeholder="Peso (kg)" value={modal.peso_kg || ''} onChange={(e) => setModal({ ...modal, peso_kg: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                <input type="number" placeholder="Estatura (cm)" value={modal.estatura_cm || ''} onChange={(e) => setModal({ ...modal, estatura_cm: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
              </div>
              <input placeholder="Objetivo (ej: Fuerza, Bajar de peso)" value={modal.objetivo || ''} onChange={(e) => setModal({ ...modal, objetivo: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl" />
              {!modal.id && (
                <div className="p-3.5 bg-rose-50/70 border border-rose-200/70 rounded-xl space-y-2">
                  <p className="text-[11px] font-bold uppercase text-[#ef233c]">Membresía Inicial (opcional)</p>
                  <select value={modal.plan_id || ''} onChange={(e) => setModal({ ...modal, plan_id: e.target.value })} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold">
                    <option value="">Sin plan todavía</option>
                    {planes.map((p) => <option key={p.id} value={p.id}>{p.nombre} — {formatCOP(p.precio)}</option>)}
                  </select>
                  <select value={modal.medio_pago || 'Efectivo'} onChange={(e) => setModal({ ...modal, medio_pago: e.target.value })} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold">
                    <option value="Efectivo">Efectivo</option>
                    <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Tarjeta">Tarjeta</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal(null)} className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer">Cancelar</button>
                <button type="submit" className="px-5 py-2 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-bold cursor-pointer">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Renovar */}
      {renovarTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">Renovar Membresía</h3>
              <button onClick={() => setRenovarTarget(null)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-500 font-bold uppercase">{renovarTarget.nombre}</p>
            <form onSubmit={doRenovar} className="space-y-3 text-xs">
              <select
                required
                value={renovarForm.plan_id}
                onChange={(e) => {
                  const p = planes.find((x) => String(x.id) === e.target.value);
                  setRenovarForm({ ...renovarForm, plan_id: e.target.value, monto_pagado: p ? String(p.precio) : '' });
                }}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl font-bold"
              >
                {planes.map((p) => <option key={p.id} value={p.id}>{p.nombre} — {formatCOP(p.precio)}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" required placeholder="Valor pagado" value={renovarForm.monto_pagado} onChange={(e) => setRenovarForm({ ...renovarForm, monto_pagado: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl font-extrabold" />
                <select value={renovarForm.medio_pago} onChange={(e) => setRenovarForm({ ...renovarForm, medio_pago: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl font-bold">
                  <option value="Efectivo">Efectivo</option>
                  <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl font-extrabold cursor-pointer">Confirmar Pago y Activar</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Carnet QR */}
      {qrModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-xs p-5 text-center space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <span className="text-xs font-extrabold text-[#ef233c] uppercase">Carnet Digital QR</span>
              <button onClick={() => setQrModal(null)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <img src={qrModal.dataUrl} alt="QR" className="w-52 h-52 mx-auto rounded-xl border border-slate-200 p-2" />
            <div>
              <p className="font-extrabold text-sm text-slate-900 uppercase">{qrModal.socio.nombre}</p>
              <p className="text-xs font-mono text-[#ef233c] font-bold">{qrModal.socio.codigo_qr}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{qrModal.socio.plan_actual_nombre} • Vence {formatDate(qrModal.socio.fecha_vencimiento)}</p>
            </div>
            <a href={qrModal.dataUrl} download={`QR-${qrModal.socio.documento}.png`} className="w-full py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5">
              <Download className="w-4 h-4" /> Descargar QR
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
