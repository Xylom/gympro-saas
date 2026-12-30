import React, { useState } from 'react';
import {
  LayoutGrid, Users, QrCode, Dumbbell, FileText, Receipt,
  ShoppingCart, Settings, LogOut, Menu, X, Search, Bell, ChevronDown
} from 'lucide-react';
import { AuthUser, clearSession, getSavedUser, hasStashedSuperAdmin, restoreSuperAdmin } from './api';
import { ToastContainer } from './components/Toast';
import { LoginPage } from './pages/LoginPage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { DashboardPage } from './pages/DashboardPage';
import { CheckinPage } from './pages/CheckinPage';
import { SociosPage } from './pages/SociosPage';
import { RutinasPage } from './pages/RutinasPage';
import { PlanesTiendaCajaPage } from './pages/PlanesTiendaCajaPage';

export type Tab = 'inicio' | 'socios' | 'checkin' | 'rutinas' | 'planes' | 'caja' | 'tienda' | 'config';

export function GymLogo({ className = 'w-7 h-7', color = '#ef233c' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path d="M7 28L17.2 7.5C17.8 6.3 19.5 6.4 19.9 7.7L26.5 28" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11 22.5L26.8 18.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="26.5" cy="12" r="2.6" fill={color} />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => getSavedUser());
  const [tab, setTab] = useState<Tab>('inicio');
  const [globalSearch, setGlobalSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));

  function logout() { clearSession(); setUser(null); }
  function navigateTo(next: Tab) {
    setTab(next);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setDrawerOpen(false);
  }

  if (!user) return (<><ToastContainer /><LoginPage onLogin={(u) => { setUser(u); setTab('inicio'); }} /></>);
  if (user.type === 'superadmin') {
    return (
      <>
        <ToastContainer />
        <SuperAdminPage user={user} onLogout={logout} onImpersonate={(u) => { setUser(u); setTab('inicio'); }} />
      </>
    );
  }

  const nav: { id: Tab; label: string; icon: any }[] = [
    { id: 'inicio', label: 'Dashboard', icon: LayoutGrid },
    { id: 'socios', label: 'Socios', icon: Users },
    { id: 'checkin', label: 'Check-in', icon: QrCode },
    { id: 'rutinas', label: 'Rutinas', icon: Dumbbell },
    { id: 'planes', label: 'Membresías', icon: FileText },
    { id: 'caja', label: 'Facturas & Caja', icon: Receipt },
    { id: 'tienda', label: 'Venta / POS', icon: ShoppingCart },
    { id: 'config', label: 'Configuración', icon: Settings },
  ];

  const initials = (user.nombre || 'AD')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-screen flex bg-[#f6f7f9] text-slate-900">
      <ToastContainer />
      {drawerOpen && <div onClick={() => setDrawerOpen(false)} className="fixed inset-0 bg-black/50 z-40 lg:hidden" />}

      {/* Dark Charcoal Sidebar — My Gym App style */}
      {drawerOpen && (
        <aside className="fixed lg:static inset-y-0 left-0 z-50 w-56 shrink-0 bg-[#161922] text-slate-300 flex flex-col justify-between select-none">
          <div>
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.06]">
              <button onClick={() => navigateTo('inicio')} className="flex items-center gap-2.5 cursor-pointer">
                <GymLogo className="w-7 h-7" color="#ef233c" />
                <span className="font-bold text-white text-[15px] tracking-tight">GymPro Cloud</span>
              </button>
              <button onClick={() => setDrawerOpen(false)} className="lg:hidden p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="py-3 space-y-0.5">
              {nav.map((it) => {
                const Icon = it.icon;
                const active = tab === it.id;
                return (
                  <button
                    key={it.id}
                    onClick={() => navigateTo(it.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer border-l-[3px] ${
                      active
                        ? 'border-[#ef233c] text-[#ef233c] bg-white/[0.04] font-semibold'
                        : 'border-transparent text-slate-300/90 hover:text-white hover:bg-white/[0.03]'
                    }`}
                  >
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#ef233c]' : 'text-slate-400'}`} />
                    <span className="truncate">{it.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-white/[0.06] text-[11px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-200 truncate uppercase">{user.tenantNombre}</p>
            <p className="text-[10px] text-slate-500">GymPro SaaS • Cloud</p>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop White Topbar / Mobile Dark Topbar */}
        <header className="h-16 bg-[#161922] lg:bg-white text-white lg:text-slate-800 lg:border-b lg:border-slate-200/80 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="p-2 rounded-xl hover:bg-white/10 lg:hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label="Menú"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Mobile Logo */}
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <GymLogo className="w-6 h-6 shrink-0" color="#ef233c" />
              <span className="font-bold text-sm truncate">GymPro Cloud</span>
            </div>

            {/* Desktop Global Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (globalSearch.trim()) navigateTo('socios');
              }}
              className="hidden lg:flex items-center relative w-full max-w-md"
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Buscar socios, facturas, rutinas, productos..."
                className="w-full pl-10 pr-4 py-2 bg-[#f3f4f6] border border-transparent focus:border-slate-300 focus:bg-white rounded-xl text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none transition"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {hasStashedSuperAdmin() && (
              <button
                onClick={() => { const sa = restoreSuperAdmin(); if (sa) setUser(sa); }}
                className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
              >
                ← SuperAdmin
              </button>
            )}

            <button
              onClick={() => navigateTo('inicio')}
              className="relative p-2 rounded-xl hover:bg-white/10 lg:hover:bg-slate-100 cursor-pointer"
              title="Notificaciones y Vencimientos"
            >
              <Bell className="w-[18px] h-[18px] text-slate-300 lg:text-slate-500" />
              <span className="w-2 h-2 rounded-full bg-[#ef233c] absolute top-1.5 right-1.5 ring-2 ring-[#161922] lg:ring-white" />
            </button>

            <div className="flex items-center gap-2.5 pl-1">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ef233c] to-[#b5172d] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight text-left">
                <p className="text-xs font-bold text-white lg:text-slate-800 max-w-[130px] truncate">{user.nombre}</p>
                <p className="text-[10px] text-slate-400">Dueño de Gimnasio</p>
              </div>
              <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
            </div>

            <button
              onClick={logout}
              className="p-2 rounded-xl hover:bg-rose-500/20 lg:hover:bg-rose-50 text-slate-300 lg:text-slate-400 hover:text-[#ef233c] cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {tab === 'inicio' && <DashboardPage onNavigate={navigateTo} />}
          {tab === 'checkin' && <CheckinPage />}
          {tab === 'socios' && <SociosPage initialQuery={globalSearch} />}
          {tab === 'rutinas' && <RutinasPage />}
          {tab === 'planes' && <PlanesTiendaCajaPage mode="planes" />}
          {tab === 'tienda' && <PlanesTiendaCajaPage mode="tienda" />}
          {tab === 'caja' && <PlanesTiendaCajaPage mode="caja" />}
          {tab === 'config' && <PlanesTiendaCajaPage mode="config" />}
        </main>

        {/* Clean White Mobile Bottom Navigation — My Gym App style */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 text-[10px] font-semibold shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
          {([
            ['inicio', 'Dashboard', LayoutGrid],
            ['checkin', 'Check-in', QrCode],
            ['socios', 'Socios', Users],
            ['rutinas', 'Rutinas', Dumbbell],
            ['tienda', 'POS', ShoppingCart],
          ] as [Tab, string, any][]).map(([id, l, Icon]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => navigateTo(id)}
                className={`py-2.5 flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                  active ? 'text-[#ef233c]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span>{l}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
