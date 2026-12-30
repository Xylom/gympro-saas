import React, { useEffect, useState } from 'react';
import { ShieldCheck, Plus, LogOut, RefreshCw, ExternalLink, Dumbbell, Users, DollarSign, CheckCircle2, Ban, X } from 'lucide-react';
import { apiFetch, AuthUser, formatCOP, saveSession, stashSuperAdmin } from '../api';
import { toast } from '../components/Toast';

export function SuperAdminPage({ user, onLogout, onImpersonate }: { user: AuthUser; onLogout: () => void; onImpersonate: (u: AuthUser) => void }) {
  const [tenants, setTenants] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState({ nombre: '', slug: '', ciudad: '', telefono: '', plan_saas: 'Pro Mensual', admin_nombre: '', admin_email: '', admin_password: '' });

  async function load() {
    try { setTenants(await apiFetch('/api/superadmin/tenants')); }
    catch (e: any) { toast.error(e.message); }
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/superadmin/tenants', { method: 'POST', body: JSON.stringify(form) });
      toast.success('Gimnasio creado y BD aprovisionada.');
      setShow(false); setSlugTouched(false);
      setForm({ nombre: '', slug: '', ciudad: '', telefono: '', plan_saas: 'Pro Mensual', admin_nombre: '', admin_email: '', admin_password: '' });
      load();
    } catch (err: any) { toast.error(err.message); }
  }

  async function toggle(t: any) {
    const next = t.estado === 'activo' ? 'suspendido' : 'activo';
    await apiFetch(`/api/superadmin/tenants/${t.id}`, { method: 'PATCH', body: JSON.stringify({ estado: next }) });
    toast.info(`Gimnasio ${t.nombre} marcado como ${next}.`);
    load();
  }

  async function enter(t: any) {
    try {
      const r = await apiFetch(`/api/superadmin/tenants/${t.id}/impersonate`, { method: 'POST' });
      stashSuperAdmin();
      saveSession(r.token, r.user);
      toast.success(`Ingresaste a ${t.nombre}`);
      onImpersonate(r.user);
    } catch (err: any) { toast.error(err.message); }
  }

  const totalSocios = tenants.reduce((s, t) => s + Number(t.total_socios || 0), 0);
  const totalIngresos = tenants.reduce((s, t) => s + Number(t.ingresos_mes || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-[#0f172a] text-white px-5 py-4 flex items-center justify-between shadow">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center"><ShieldCheck className="w-5 h-5" /></div>
          <div>
            <h1 className="font-extrabold text-sm sm:text-base">GymPro Cloud — SuperAdmin</h1>
            <p className="text-[11px] text-slate-400">{user.email} • BD PostgreSQL dedicada por gimnasio</p>
          </div>
        </div>
        <button onClick={onLogout} className="px-3 py-1.5 bg-white/10 hover:bg-rose-500/30 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer">
          <LogOut className="w-3.5 h-3.5" /> Salir
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Gimnasios</p><p className="text-2xl font-extrabold">{tenants.length}</p></div>
            <Dumbbell className="w-6 h-6 text-emerald-600" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Socios Totales</p><p className="text-2xl font-extrabold">{totalSocios}</p></div>
            <Users className="w-6 h-6 text-sky-600" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Ingresos Mes</p><p className="text-xl font-extrabold text-emerald-600">{formatCOP(totalIngresos)}</p></div>
            <DollarSign className="w-6 h-6 text-emerald-600" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-lg text-slate-800">Gimnasios Clientes</h2>
          <div className="flex gap-2">
            <button onClick={load} className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"><RefreshCw className="w-4 h-4" /></button>
            <button onClick={() => setShow(true)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> Nuevo Gimnasio
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tenants.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 uppercase">{t.nombre}</h3>
                  <p className="text-[11px] text-slate-500">{t.ciudad || 'Sin ciudad'} • {t.email}</p>
                  <p className="text-[10px] font-mono text-emerald-700 mt-0.5">{t.db_name}</p>
                </div>
                <button onClick={() => toggle(t)} className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer ${t.estado === 'activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                  {t.estado === 'activo' ? <CheckCircle2 className="w-3 h-3" /> : <Ban className="w-3 h-3" />} {t.estado}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2 text-center text-[11px]">
                <div><span className="text-[9px] text-slate-400 block font-bold">ACTIVOS</span><b className="text-emerald-700">{t.socios_activos || 0}</b></div>
                <div><span className="text-[9px] text-slate-400 block font-bold">TOTAL</span><b>{t.total_socios || 0}</b></div>
                <div><span className="text-[9px] text-slate-400 block font-bold">MES</span><b className="text-slate-900">{formatCOP(t.ingresos_mes)}</b></div>
              </div>
              <button onClick={() => enter(t)} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
                <ExternalLink className="w-3.5 h-3.5" /> Entrar al Gimnasio
              </button>
            </div>
          ))}
        </div>
      </main>

      {show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-emerald-700">Nuevo Gimnasio SaaS</h3>
              <button onClick={() => setShow(false)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={create} className="space-y-2.5">
              <input required placeholder="Nombre Gimnasio *" value={form.nombre} onChange={(e) => {
                const v = e.target.value;
                const auto = v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 26);
                setForm({ ...form, nombre: v, slug: slugTouched ? form.slug : auto });
              }} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Slug BD *" value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value }); }} className="px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono" />
                <input placeholder="Ciudad" value={form.ciudad} onChange={(e) => setForm({ ...form, ciudad: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              </div>
              <input required placeholder="Nombre Administrador *" value={form.admin_nombre} onChange={(e) => setForm({ ...form, admin_nombre: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              <input required type="email" placeholder="Correo Admin *" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              <input required type="password" minLength={6} placeholder="Contraseña *" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShow(false)} className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer">Crear y Aprovisionar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
