import React, { useState } from 'react';
import { Dumbbell, LogIn, UserPlus } from 'lucide-react';
import { apiFetch, AuthUser, saveSession } from '../api';
import { toast } from '../components/Toast';

export function LoginPage({ onLogin }: { onLogin: (u: AuthUser) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reg, setReg] = useState({ gym_nombre: '', ciudad: '', telefono: '', nombre: '', email: '', password: '' });

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      saveSession(r.token, r.user);
      toast.success(`Bienvenido, ${r.user.nombre}`);
      onLogin(r.user);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }

  async function doRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(reg) });
      saveSession(r.token, r.user);
      toast.success('¡Gimnasio creado con éxito!');
      onLogin(r.user);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#064e3b] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/15 mx-auto flex items-center justify-center mb-3">
            <Dumbbell className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">GymPro Cloud</h1>
          <p className="text-xs text-emerald-100 mt-1">Control de Socios, QR, Tiqueteras, Tienda y Caja</p>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button onClick={() => setMode('login')} className={`py-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${mode === 'login' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'}`}>
              <LogIn className="w-3.5 h-3.5" /> Iniciar Sesión
            </button>
            <button onClick={() => setMode('register')} className={`py-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer ${mode === 'register' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'}`}>
              <UserPlus className="w-3.5 h-3.5" /> Registrar Gimnasio
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={doLogin} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500">Correo electrónico</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@gimnasio.com" className="w-full mt-1 px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-emerald-500 focus:outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500">Contraseña</label>
                <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full mt-1 px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-emerald-500 focus:outline-none" />
              </div>
              <button disabled={loading} type="submit" className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-sm shadow cursor-pointer disabled:opacity-50">
                {loading ? 'Ingresando...' : 'Ingresar'}
              </button>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 text-center">
                Demo: <b className="text-slate-700">demo@ironfit.test</b> / <b className="text-slate-700">Demo2026*</b>
              </div>
            </form>
          ) : (
            <form onSubmit={doRegister} className="space-y-2.5">
              <input required placeholder="Nombre del Gimnasio *" value={reg.gym_nombre} onChange={(e) => setReg({ ...reg, gym_nombre: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Ciudad" value={reg.ciudad} onChange={(e) => setReg({ ...reg, ciudad: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm" />
                <input placeholder="WhatsApp / Teléfono" value={reg.telefono} onChange={(e) => setReg({ ...reg, telefono: e.target.value })} className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm" />
              </div>
              <input required placeholder="Tu Nombre (Administrador) *" value={reg.nombre} onChange={(e) => setReg({ ...reg, nombre: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm" />
              <input required type="email" placeholder="Correo *" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm" />
              <input required type="password" minLength={6} placeholder="Contraseña (mín. 6) *" value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm" />
              <button disabled={loading} type="submit" className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-sm shadow cursor-pointer disabled:opacity-50">
                {loading ? 'Creando gimnasio...' : 'Crear mi Gimnasio Gratis'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
