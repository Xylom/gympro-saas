import React, { useState } from 'react';
import { apiFetch, AuthUser, saveSession } from '../api';
import { toast } from '../components/Toast';
import { GymLogo } from '../App';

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

  function fillDemo() {
    setEmail('demo@ironfit.test');
    setPassword('Demo2026*');
    setMode('login');
    toast.info('Credenciales demo cargadas. Presiona Iniciar Sesión.');
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#d92638] flex flex-col items-center justify-center p-5">
      {/* Layered crimson geometric curves matching My Gym App login */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-36 -left-32 w-[560px] h-[560px] rounded-full bg-[#ef4454]/70" />
        <div className="absolute -bottom-44 -right-28 w-[640px] h-[640px] rounded-full bg-[#b5172d]/80" />
        <div className="absolute top-1/3 -right-40 w-[420px] h-[420px] rounded-full bg-[#9e1427]/50" />
      </div>

      {/* Top-left brand mark on desktop, centered above card on mobile */}
      <div className="relative z-10 w-full max-w-5xl flex flex-col items-center">
        <div className="w-full flex items-center justify-center sm:justify-start mb-6 sm:mb-4 sm:px-4">
          <div className="flex items-center gap-3 text-white">
            <GymLogo className="w-11 h-11" color="#ffffff" />
            <div className="leading-tight">
              <span className="block text-xl font-extrabold tracking-tight">GymPro</span>
              <span className="block text-sm font-semibold text-white/85 -mt-0.5">Cloud</span>
            </div>
          </div>
        </div>

        {/* Crisp white centered card */}
        <div className="w-full max-w-[380px] bg-white rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.28)] px-8 py-9">
          {mode === 'login' ? (
            <form onSubmit={doLogin} className="space-y-6">
              <div>
                <label className="block text-[11px] font-medium text-slate-400">Correo electrónico</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@gimnasio.com"
                  className="w-full pt-1.5 pb-2 border-b border-[#ef233c]/50 focus:border-[#ef233c] text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none bg-transparent transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400">Contraseña</label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pt-1.5 pb-2 border-b border-[#ef233c]/50 focus:border-[#ef233c] text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none bg-transparent transition"
                />
              </div>

              <button
                disabled={loading}
                type="submit"
                className="w-full py-3 rounded-full bg-[#e2e5ea] hover:bg-[#ef233c] text-slate-800 hover:text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {loading ? 'Ingresando...' : 'Iniciar Sesión'}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs font-semibold text-[#ef233c]">
                <button type="button" onClick={fillDemo} className="hover:underline cursor-pointer">
                  Usar Demo
                </button>
                <button type="button" onClick={() => setMode('register')} className="hover:underline cursor-pointer">
                  Registrar Gimnasio
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={doRegister} className="space-y-4">
              <div className="text-center mb-2">
                <h2 className="text-base font-extrabold text-slate-900">Crear Gimnasio</h2>
                <p className="text-[11px] text-slate-400">Base de datos aislada lista al instante</p>
              </div>
              <input required placeholder="Nombre del Gimnasio *" value={reg.gym_nombre} onChange={(e) => setReg({ ...reg, gym_nombre: e.target.value })} className="w-full pb-2 border-b border-[#ef233c]/40 focus:border-[#ef233c] text-sm focus:outline-none" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Ciudad" value={reg.ciudad} onChange={(e) => setReg({ ...reg, ciudad: e.target.value })} className="pb-2 border-b border-slate-200 focus:border-[#ef233c] text-sm focus:outline-none" />
                <input placeholder="WhatsApp" value={reg.telefono} onChange={(e) => setReg({ ...reg, telefono: e.target.value })} className="pb-2 border-b border-slate-200 focus:border-[#ef233c] text-sm focus:outline-none" />
              </div>
              <input required placeholder="Tu Nombre (Admin) *" value={reg.nombre} onChange={(e) => setReg({ ...reg, nombre: e.target.value })} className="w-full pb-2 border-b border-[#ef233c]/40 focus:border-[#ef233c] text-sm focus:outline-none" />
              <input required type="email" placeholder="Correo *" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} className="w-full pb-2 border-b border-[#ef233c]/40 focus:border-[#ef233c] text-sm focus:outline-none" />
              <input required type="password" minLength={6} placeholder="Contraseña (mín. 6) *" value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} className="w-full pb-2 border-b border-[#ef233c]/40 focus:border-[#ef233c] text-sm focus:outline-none" />

              <button
                disabled={loading}
                type="submit"
                className="w-full py-3 rounded-full bg-[#ef233c] hover:bg-[#d90429] text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 shadow-sm mt-2"
              >
                {loading ? 'Creando gimnasio...' : 'Crear mi Gimnasio'}
              </button>

              <div className="text-center pt-1">
                <button type="button" onClick={() => setMode('login')} className="text-xs font-semibold text-[#ef233c] hover:underline cursor-pointer">
                  ← Volver a Iniciar Sesión
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
