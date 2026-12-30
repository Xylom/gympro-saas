import React, { useEffect, useState } from 'react';
import {
  Check, Clock, AlertTriangle, QrCode, MessageCircle,
  ShoppingCart, Receipt, RefreshCw, Plus, Dumbbell, FileText
} from 'lucide-react';
import { apiFetch, buildWhatsAppUrl, formatCOP, formatDate } from '../api';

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
      {/* Header matching My Gym App */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">Resumen General • {data.hoy}</p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight uppercase">{gym.nombre || 'Dashboard'}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={load} className="p-2.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 cursor-pointer" title="Actualizar">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => onNavigate('checkin')} className="px-4 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <QrCode className="w-4 h-4 text-[#ef233c]" /> Check-in QR
          </button>
          <button onClick={() => onNavigate('socios')} className="px-4 py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer">
            <Plus className="w-4 h-4" /> Nuevo Socio
          </button>
        </div>
      </div>

      {/* 4 KPI Cards with large rounded-square colored icons (Red, Green, Orange, Red Warning) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#ef233c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <FileText className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">Ingresos del Mes</p>
            <p className="text-xl font-extrabold text-slate-900 truncate">{formatCOP(k.ingresos_mes)}</p>
            <p className="text-[11px] font-semibold text-emerald-600">Hoy: {formatCOP(k.ingresos_hoy)}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#22c55e] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Check className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">Socios Activos</p>
            <p className="text-xl font-extrabold text-slate-900">{k.socios_activos}</p>
            <p className="text-[11px] font-semibold text-emerald-600">de {k.total_socios} registrados</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#f97316] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Clock className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">Por Vencer (≤ 5d)</p>
            <p className="text-xl font-extrabold text-slate-900">{k.por_vencer}</p>
            <p className="text-[11px] font-semibold text-orange-500">Enviar WhatsApp</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[#ef233c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">Vencidos / Asist. Hoy</p>
            <p className="text-xl font-extrabold text-slate-900">{k.vencidos} <span className="text-sm font-semibold text-slate-400">/ {k.asistencias_hoy} hoy</span></p>
            <p className="text-[11px] font-semibold text-[#ef233c]">Pendientes de renovar</p>
          </div>
        </div>
      </div>

      {/* Alertas WhatsApp + Asistencias 7 días */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Renovaciones Próximas y Vencidas</h3>
              <p className="text-[11px] text-slate-400">Recordatorio directo por WhatsApp en 1 clic</p>
            </div>
            <button onClick={() => onNavigate('socios')} className="text-xs font-bold text-[#ef233c] hover:underline cursor-pointer">
              Ver todos →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {(data.por_vencer || []).map((s: any, idx: number) => {
              const dias = Number(s.dias_restantes);
              const tpl = gym.mensaje_whatsapp || 'Hola {nombre} 💪 Te recordamos desde {gym} que tu plan ({plan}) vence el {vence}. ¡Te esperamos!';
              const msg = tpl
                .replace('{nombre}', s.nombre)
                .replace('{gym}', gym.nombre || 'el gimnasio')
                .replace('{plan}', s.plan_actual_nombre || 'Mensualidad')
                .replace('{vence}', formatDate(s.fecha_vencimiento));
              return (
                <div key={s.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                      {getInitials(s.nombre)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-900 truncate uppercase">{s.nombre}</p>
                      <p className="text-[11px] text-slate-400">{s.plan_actual_nombre} • Vence: <b className="text-slate-600">{formatDate(s.fecha_vencimiento)}</b></p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${dias < 0 ? 'bg-rose-100 text-[#ef233c]' : 'bg-amber-100 text-amber-700'}`}>
                      {dias < 0 ? `Vencido ${Math.abs(dias)}d` : dias === 0 ? 'Vence HOY' : `En ${dias}d`}
                    </span>
                    {s.telefono && (
                      <a
                        href={buildWhatsAppUrl(s.telefono, msg)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-[#22c55e] hover:bg-emerald-600 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
            {!(data.por_vencer || []).length && (
              <div className="py-12 text-center text-xs text-slate-400">Todos los socios están al día</div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Asistencias Últimos 7 Días</h3>
            <p className="text-[11px] text-slate-400 mb-4">Ingresos validados en recepción</p>
            <div className="h-44 flex items-end gap-2.5 pt-4">
              {(data.asistencias_7d || []).length ? data.asistencias_7d.map((a: any) => {
                const h = Math.max(10, Math.round((Number(a.total) / maxAsist) * 100));
                return (
                  <div key={a.dia} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold text-slate-700">{a.total}</span>
                    <div className="w-full bg-[#ef233c] rounded-t-lg transition-all" style={{ height: `${h}%` }} />
                    <span className="text-[10px] text-slate-400">{String(a.dia).slice(5)}</span>
                  </div>
                );
              }) : <div className="w-full text-center text-xs text-slate-400 self-center">Aún sin asistencias esta semana</div>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 mt-5">
            <button onClick={() => onNavigate('tienda')} className="py-2.5 bg-[#f6f7f9] hover:bg-rose-50 hover:text-[#ef233c] rounded-xl text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition">
              <ShoppingCart className="w-4 h-4" /> POS
            </button>
            <button onClick={() => onNavigate('rutinas')} className="py-2.5 bg-[#f6f7f9] hover:bg-rose-50 hover:text-[#ef233c] rounded-xl text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition">
              <Dumbbell className="w-4 h-4" /> Rutinas
            </button>
            <button onClick={() => onNavigate('caja')} className="py-2.5 bg-[#f6f7f9] hover:bg-rose-50 hover:text-[#ef233c] rounded-xl text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition">
              <Receipt className="w-4 h-4" /> Facturas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
