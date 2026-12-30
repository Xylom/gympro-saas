import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type TType = 'success' | 'error' | 'info';
interface Item { id: number; type: TType; message: string }
const listeners = new Set<(i: Item) => void>();
let seq = 1;
const emit = (type: TType, message: string) => listeners.forEach((fn) => fn({ id: seq++, type, message }));

export const toast = {
  success: (m: string) => emit('success', m),
  error: (m: string) => emit('error', m),
  info: (m: string) => emit('info', m),
};

export function ToastContainer() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    const fn = (it: Item) => {
      setItems((p) => [...p.slice(-3), it]);
      setTimeout(() => setItems((p) => p.filter((x) => x.id !== it.id)), 4000);
    };
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);
  if (!items.length) return null;
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {items.map((it) => (
        <div key={it.id} className={`rounded-xl bg-white border shadow-lg px-4 py-3 flex items-start gap-2.5 text-xs border-l-4 ${it.type === 'success' ? 'border-l-emerald-500 border-emerald-200' : it.type === 'error' ? 'border-l-rose-500 border-rose-200' : 'border-l-indigo-500 border-indigo-200'}`}>
          {it.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> : it.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" /> : <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />}
          <p className="flex-1 font-semibold text-slate-800">{it.message}</p>
          <button onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      ))}
    </div>
  );
}
