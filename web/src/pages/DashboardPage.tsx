import React, { useEffect, useState } from 'react';
import {
  Users, UserCheck, AlertTriangle, QrCode, DollarSign, MessageCircle,
  ShoppingBag, Dumbbell, RefreshCw
} from 'lucide-react';
import { apiFetch, buildWhatsAppUrl, formatCOP, formatDate } from '../api';

export function DashboardPage({ onNavigate }: { onNavigate: (tab: any) => void }) {
  const [data, setData] = useState<any>(null);

  async function load() { setData(await apiFetch('/api/gym/dashboard')); }
  useEffect(() => { load(); }, []);

  if (!data) return <div className="py-16 text-center text-xs text-slate-400">Cargando panel...</div>;
  const k = data.kpis;
  const gym = data.gym || {};
  const maxAsist = Math.max(1, ...(data.asistencias_7d || []).map((a: any) => Number(a.total || 0)));

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#064e3b] via-emerald-700 to-teal-700 text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-xs text-emerald-100 font-semibold">Panel de Control • {data.hoy}</p>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight uppercase mt-0.5">{gym.nombre || 'Mi Gimnasio'}</h2>
          <p className="text-xs text-emerald-100/80 mt-0.5">{gym.ciudad || ''} {gym.direccion ? `• ${gym.direccion}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onNavigate('checkin')} className="px-4 py-2 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow cursor-pointer">
            <QrCode className="w-4 h-4" /> Abrir Check-in QR
          </button>
          <button onClick={() => onNavigate('socios')} className="px-4 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Users className="w-4 h-4" /> Nuevo Socio
          </button>
          <button onClick={load} className="p-2 bg-white/15 hover:bg-white/25 rounded-xl cursor-pointer"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      {/* 5 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex justify-between items-center"><span className="text-[10px] font-bold uppercase text-slate-400">Socios Activos</span><UserCheck className="w-4 h-4 text-emerald-600" /></div>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{k.socios_activos}</p>
          <p className="text-[11px] text-slate-400">de {k.total_socios} registrados</p>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/30 p-4">
          <div className="flex justify-between items-center"><span className="text-[10px] font-bold uppercase text-amber-600">Por Vencer (≤ 5d)</span><AlertTriangle className="w-4 h-4 text-amber-500" /></div>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{k.por_vencer}</p>
          <p className="text-[11px] text-amber-600">Avisar por WhatsApp</p>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200 bg-rose-50/30 p-4">
          <div className="flex justify-between items-center"><span className="text-[10px] font-bold uppercase text-rose-500">Vencidos</span><Users className="w-4 h-4 text-rose-500" /></div>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">{k.vencidos}</p>
          <p className="text-[11px] text-rose-500">Pendientes renovar</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex justify-between items-center"><span className="text-[10px] font-bold uppercase text-slate-400">Asistencias Hoy</span><Dumbbell className="w-4 h-4 text-sky-600" /></div>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{k.asistencias_hoy}</p>
          <p className="text-[11px] text-slate-400">Ingresos validados</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
          <div className="flex justify-between items-center"><span className="text-[10px] font-bold uppercase text-slate-400">Ingresos Mes</span><DollarSign className="w-4 h-4 text-emerald-600" /></div>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">{formatCOP(k.ingresos_mes)}</p>
          <p className="text-[11px] text-slate-400">Hoy: {formatCOP(k.ingresos_hoy)}</p>
        </div>
      </div>

      {/* Alertas de Vencimiento + Gráfica 7 días */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-800">⚠️ Vencidos y Próximos a Vencer (Recordatorio WhatsApp)</h3>
            <button onClick={() => onNavigate('socios')} className="text-xs font-bold text-emerald-700 cursor-pointer">Ver todos</button>
          </div>
          <div className="divide-y divide-slate-100">
            {(data.por_vencer || []).map((s: any) => {
              const dias = Number(s.dias_restantes);
              const tpl = gym.mensaje_whatsapp || 'Hola {nombre} 💪 Te recordamos desde {gym} que tu plan ({plan}) vence el {vence}. ¡Te esperamos!';
              const msg = tpl
                .replace('{nombre}', s.nombre)
                .replace('{gym}', gym.nombre || 'el gimnasio')
                .replace('{plan}', s.plan_actual_nombre || 'Mensualidad')
                .replace('{vence}', formatDate(s.fecha_vencimiento));
              return (
                <div key={s.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50">
                  <div>
                    <p className="font-extrabold text-xs text-slate-900 uppercase">{s.nombre}</p>
                    <p className="text-[11px] text-slate-500">{s.plan_actual_nombre} • Vence: <b>{formatDate(s.fecha_vencimiento)}</b></p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${dias < 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                      {dias < 0 ? `Vencido hace ${Math.abs(dias)}d` : dias === 0 ? 'Vence HOY' : `En ${dias} días`}
                    </span>
                    {s.telefono && (
                      <a
                        href={buildWhatsAppUrl(s.telefono, msg)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
            {!(data.por_vencer || []).length && (
              <div className="py-10 text-center text-xs text-slate-400">🎉 Todos tus socios están al día</div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800">Asistencias últimos 7 días</h3>
            <p className="text-xs text-slate-400 mb-4">Ingresos validados en recepción</p>
            <div className="h-44 flex items-end gap-2 pt-4">
              {(data.asistencias_7d || []).length ? data.asistencias_7d.map((a: any) => {
                const h = Math.max(8, Math.round((Number(a.total) / maxAsist) * 100));
                return (
                  <div key={a.dia} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-emerald-700">{a.total}</span>
                    <div className="w-full bg-emerald-500 rounded-t-lg transition-all" style={{ height: `${h}%` }} />
                    <span className="text-[10px] text-slate-400">{String(a.dia).slice(5)}</span>
                  </div>
                );
              }) : <div className="w-full text-center text-xs text-slate-400 self-center">Aún sin registros esta semana</div>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-4 border-t border-slate-100 mt-4">
            <button onClick={() => onNavigate('tienda')} className="py-2 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
              <ShoppingBag className="w-3.5 h-3.5" /> Venta Tienda
            </button>
            <button onClick={() => onNavigate('caja')} className="py-2 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
              <DollarSign className="w-3.5 h-3.5" /> Ver Caja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
