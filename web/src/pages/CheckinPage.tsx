import React, { useEffect, useRef, useState } from 'react';
import { QrCode, CheckCircle2, XCircle, Search, Clock } from 'lucide-react';
import { apiFetch, formatDate } from '../api';
import { toast } from '../components/Toast';

export function CheckinPage() {
  const [codigo, setCodigo] = useState('');
  const [result, setResult] = useState<any>(null);
  const [historial, setHistorial] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function loadHistorial() {
    setHistorial(await apiFetch('/api/gym/asistencias'));
  }
  useEffect(() => { loadHistorial(); inputRef.current?.focus(); }, []);

  async function validar(e: React.FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    setLoading(true);
    try {
      const r = await apiFetch('/api/gym/checkin', { method: 'POST', body: JSON.stringify({ codigo: codigo.trim() }) });
      setResult(r);
      setCodigo('');
      loadHistorial();
    } catch (err: any) {
      setResult({ permitido: false, motivo: err.message });
      toast.error(err.message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Control de Acceso / Check-in</h2>
            <p className="text-xs text-slate-500">Escanea el código QR del socio o escribe su cédula / nombre y presiona Enter</p>
          </div>
        </div>

        <form onSubmit={validar} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Escanear QR (ej. GYM-1057781001) o digitar cédula..."
              className="w-full pl-11 pr-4 py-3.5 border-2 border-emerald-500 rounded-2xl text-sm sm:text-base font-bold focus:outline-none focus:ring-4 focus:ring-emerald-100"
            />
          </div>
          <button disabled={loading} type="submit" className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-extrabold text-sm cursor-pointer disabled:opacity-50">
            {loading ? '...' : 'VALIDAR'}
          </button>
        </form>

        {/* Tarjeta Gigante Verde / Roja */}
        {result && (
          <div className={`rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg transition-all ${result.permitido ? 'bg-gradient-to-r from-emerald-600 to-teal-600' : 'bg-gradient-to-r from-rose-600 to-red-600'}`}>
            <div className="flex items-center gap-4 text-center sm:text-left flex-col sm:flex-row">
              {result.permitido ? <CheckCircle2 className="w-16 h-16 shrink-0" /> : <XCircle className="w-16 h-16 shrink-0" />}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-90">
                  {result.permitido ? '✅ ACCESO PERMITIDO' : '⛔ ACCESO DENEGADO'}
                </p>
                <h3 className="text-2xl font-extrabold uppercase mt-0.5">{result.socio?.nombre || 'No encontrado'}</h3>
                <p className="text-sm font-semibold mt-1">{result.motivo}</p>
                {result.socio && (
                  <p className="text-xs opacity-85 mt-1">
                    Plan: {result.socio.plan_actual_nombre || 'Sin plan'} • Vence: {formatDate(result.socio.fecha_vencimiento)}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Últimos ingresos */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600" />
          <h3 className="font-extrabold text-sm text-slate-800">Últimos Ingresos Registrados</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {historial.map((h) => (
            <div key={h.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-extrabold text-slate-900 uppercase">{h.socio_nombre}</p>
                <p className="text-[11px] text-slate-500">CC {h.socio_documento} • {h.motivo}</p>
              </div>
              <div className="text-right shrink-0">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${h.permitido ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {h.permitido ? 'PERMITIDO' : 'DENEGADO'}
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">{new Date(h.fecha).toLocaleString('es-CO')}</p>
              </div>
            </div>
          ))}
          {!historial.length && <div className="py-10 text-center text-xs text-slate-400">Sin ingresos registrados aún</div>}
        </div>
      </div>
    </div>
  );
}
