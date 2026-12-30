import React, { useState } from 'react';
import {
  Dumbbell, LayoutDashboard, QrCode, Users, Tag, ShoppingBag,
  DollarSign, Settings, LogOut, Menu, X
} from 'lucide-react';
import { AuthUser, clearSession, getSavedUser, hasStashedSuperAdmin, restoreSuperAdmin } from './api';
import { ToastContainer } from './components/Toast';
import { LoginPage } from './pages/LoginPage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { DashboardPage } from './pages/DashboardPage';
import { CheckinPage } from './pages/CheckinPage';
import { SociosPage } from './pages/SociosPage';
import { PlanesTiendaCajaPage } from './pages/PlanesTiendaCajaPage';

type Tab = 'inicio' | 'checkin' | 'socios' | 'planes' | 'tienda' | 'caja' | 'config';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => getSavedUser());
  const [tab, setTab] = useState<Tab>('inicio');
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
    { id: 'inicio', label: 'Inicio', icon: LayoutDashboard },
    { id: 'checkin', label: 'Check-in QR', icon: QrCode },
    { id: 'socios', label: 'Socios', icon: Users },
    { id: 'planes', label: 'Planes & Tiqueteras', icon: Tag },
    { id: 'tienda', label: 'Tienda / POS', icon: ShoppingBag },
    { id: 'caja', label: 'Caja & Pagos', icon: DollarSign },
    { id: 'config', label: 'Configuración', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <ToastContainer />
      {drawerOpen && <div onClick={() => setDrawerOpen(false)} className="fixed inset-0 bg-black/50 z-40 lg:hidden" />}
      {drawerOpen && (
        <aside className="fixed lg:static inset-y-0 left-0 z-50 w-60 shrink-0 bg-[#0f172a] text-slate-300 flex flex-col justify-between">
          <div>
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
              <span className="font-extrabold text-white text-base flex items-center gap-2"><Dumbbell className="w-5 h-5 text-emerald-400" /> GymPro Cloud</span>
              <button onClick={() => setDrawerOpen(false)} className="lg:hidden p-1 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <nav className="p-2.5 space-y-1">
              {nav.map((it) => {
                const Icon = it.icon;
                const active = tab === it.id;
                return (
                  <button key={it.id} onClick={() => navigateTo(it.id)} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${active ? 'bg-emerald-600 text-white shadow' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                    <Icon className="w-4 h-4" /> {it.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="p-3 border-t border-white/10 text-[11px] text-slate-400">
            <p className="font-bold text-slate-200 truncate">{user.tenantNombre}</p>
            <p className="text-[10px]">SaaS Gimnasios v1.0</p>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-[#0f172a] text-white px-3 sm:px-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setDrawerOpen(!drawerOpen)} className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"><Menu className="w-5 h-5" /></button>
            <span className="font-extrabold text-sm truncate lg:hidden">{user.tenantNombre}</span>
          </div>
          <div className="flex items-center gap-2">
            {hasStashedSuperAdmin() && (
              <button onClick={() => { const sa = restoreSuperAdmin(); if (sa) setUser(sa); }} className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[11px] font-bold cursor-pointer">
                ← SuperAdmin
              </button>
            )}
            <span className="hidden sm:inline text-xs font-bold bg-white/10 px-3 py-1 rounded-full">{user.nombre}</span>
            <button onClick={logout} className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-300 hover:text-white cursor-pointer" title="Salir"><LogOut className="w-4 h-4" /></button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 pb-20 md:pb-6 max-w-7xl w-full mx-auto">
          {tab === 'inicio' && <DashboardPage onNavigate={navigateTo} />}
          {tab === 'checkin' && <CheckinPage />}
          {tab === 'socios' && <SociosPage />}
          {tab === 'planes' && <PlanesTiendaCajaPage mode="planes" />}
          {tab === 'tienda' && <PlanesTiendaCajaPage mode="tienda" />}
          {tab === 'caja' && <PlanesTiendaCajaPage mode="caja" />}
          {tab === 'config' && <PlanesTiendaCajaPage mode="config" />}
        </main>

        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0f172a] border-t border-white/10 grid grid-cols-5 text-[10px] font-bold text-slate-300">
          {([['inicio', 'Inicio', LayoutDashboard], ['checkin', 'Check-in', QrCode], ['socios', 'Socios', Users], ['tienda', 'Tienda', ShoppingBag], ['caja', 'Caja', DollarSign]] as [Tab, string, any][]).map(([id, l, Icon]) => (
            <button key={id} onClick={() => navigateTo(id)} className={`py-2 flex flex-col items-center gap-0.5 cursor-pointer ${tab === id ? 'text-emerald-400 bg-white/5' : 'text-slate-400'}`}>
              <Icon className="w-4 h-4" /><span>{l}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
