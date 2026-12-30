import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Save, Share2, Trash2, Search, Dumbbell, Calendar, Target,
  Award, Clock, CheckCircle2, Circle, Lightbulb, Play, X
} from 'lucide-react';
import { apiFetch } from '../api';
import { toast } from '../components/Toast';

interface Serie {
  reps: number;
  peso: number;
  descanso: number;
  done?: boolean;
}

interface Ejercicio {
  id: string;
  dia: number;
  nombre: string;
  tipo: string;
  grupo: string;
  equipo: string;
  dificultad: string;
  musculos: string;
  tips: string[];
  series: Serie[];
}

const MUSCLE_GROUPS = ['Todos', 'Pierna', 'Glúteo', 'Espalda', 'Pecho', 'Hombros', 'Brazos', 'Core'];

const EXERCISE_LIBRARY: Omit<Ejercicio, 'id' | 'dia'>[] = [
  { nombre: 'Sentadilla con Barra', tipo: 'Compuesto', grupo: 'Pierna', equipo: 'Barra Olímpica', dificultad: 'Medio', musculos: 'Pierna, Glúteo, Core', tips: ['Espalda recta y pecho arriba', 'Rodillas alineadas con los pies', 'Baja al menos a paralelo', 'Activa el core'], series: [{ reps: 12, peso: 60, descanso: 90 }, { reps: 10, peso: 80, descanso: 90 }, { reps: 8, peso: 90, descanso: 120 }] },
  { nombre: 'Prensa de Pierna 45°', tipo: 'Compuesto', grupo: 'Pierna', equipo: 'Máquina Prensa', dificultad: 'Fácil', musculos: 'Cuádriceps, Glúteo', tips: ['No bloquees las rodillas arriba', 'Espalda baja siempre pegada al respaldo'], series: [{ reps: 12, peso: 120, descanso: 90 }, { reps: 10, peso: 140, descanso: 90 }, { reps: 10, peso: 150, descanso: 90 }] },
  { nombre: 'Hip Thrust con Barra', tipo: 'Compuesto', grupo: 'Glúteo', equipo: 'Barra y Banco', dificultad: 'Medio', musculos: 'Glúteo, Isquiotibiales', tips: ['Mentón al pecho', 'Pausa 1 segundo arriba apretando glúteos'], series: [{ reps: 12, peso: 80, descanso: 90 }, { reps: 10, peso: 100, descanso: 90 }, { reps: 8, peso: 110, descanso: 120 }] },
  { nombre: 'Peso Muerto Rumano', tipo: 'Compuesto', grupo: 'Glúteo', equipo: 'Barra Olímpica', dificultad: 'Medio', musculos: 'Glúteo, Femoral, Espalda', tips: ['Bisagra de cadera controlada', 'Barra pegada al cuerpo'], series: [{ reps: 10, peso: 60, descanso: 90 }, { reps: 10, peso: 70, descanso: 90 }, { reps: 8, peso: 80, descanso: 120 }] },
  { nombre: 'Press de Banca Plano', tipo: 'Compuesto', grupo: 'Pecho', equipo: 'Barra y Banco', dificultad: 'Medio', musculos: 'Pecho, Tríceps, Hombros', tips: ['Retracción escapular firme', 'Controla la bajada en 2 segundos'], series: [{ reps: 10, peso: 50, descanso: 90 }, { reps: 8, peso: 60, descanso: 90 }, { reps: 8, peso: 65, descanso: 120 }] },
  { nombre: 'Jalón al Pecho en Polea', tipo: 'Compuesto', grupo: 'Espalda', equipo: 'Polea Alta', dificultad: 'Fácil', musculos: 'Dorsales, Bíceps', tips: ['Lleva los codos hacia abajo', 'Sin balancear la espalda'], series: [{ reps: 12, peso: 45, descanso: 60 }, { reps: 10, peso: 55, descanso: 90 }, { reps: 10, peso: 55, descanso: 90 }] },
  { nombre: 'Press Militar Mancuernas', tipo: 'Compuesto', grupo: 'Hombros', equipo: 'Mancuernas', dificultad: 'Medio', musculos: 'Deltoides, Tríceps', tips: ['Abdomen contraído', 'No arquees la zona lumbar'], series: [{ reps: 12, peso: 14, descanso: 60 }, { reps: 10, peso: 16, descanso: 90 }, { reps: 10, peso: 18, descanso: 90 }] },
  { nombre: 'Curl Bíceps con Barra Z', tipo: 'Aislado', grupo: 'Brazos', equipo: 'Barra Z', dificultad: 'Fácil', musculos: 'Bíceps, Antebrazo', tips: ['Codos pegados al costado', 'Sube sin impulso de espalda'], series: [{ reps: 12, peso: 20, descanso: 60 }, { reps: 10, peso: 25, descanso: 60 }, { reps: 10, peso: 25, descanso: 60 }] },
  { nombre: 'Plancha Abdominal Isométrica', tipo: 'Core', grupo: 'Core', equipo: 'Peso Corporal', dificultad: 'Fácil', musculos: 'Abdomen, Oblicuos, Lumbar', tips: ['Cuerpo en línea recta', 'Respira de forma constante'], series: [{ reps: 45, peso: 0, descanso: 45 }, { reps: 45, peso: 0, descanso: 45 }, { reps: 60, peso: 0, descanso: 60 }] },
];

export function RutinasPage() {
  const [rutinas, setRutinas] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedExId, setSelectedExId] = useState<string>('');
  const [muscleFilter, setMuscleFilter] = useState('Pierna');
  const [libSearch, setLibSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [newModal, setNewModal] = useState(false);
  const [newForm, setNewForm] = useState({ nombre: '', objetivo: 'Fuerza e Hipertrofia', nivel: 'Intermedio', duracion_semanas: '8', dias_semana: '4', descripcion: '' });

  async function load() {
    const list = await apiFetch('/api/gym/rutinas');
    setRutinas(list);
    if (list.length && !selectedId) {
      setSelectedId(list[0].id);
      const exs: Ejercicio[] = Array.isArray(list[0].ejercicios_json) ? list[0].ejercicios_json : [];
      if (exs[0]) setSelectedExId(exs[0].id);
    }
  }
  useEffect(() => { load(); }, []);

  const currentPlan = useMemo(() => rutinas.find((r) => r.id === selectedId) || rutinas[0] || null, [rutinas, selectedId]);
  const ejercicios: Ejercicio[] = useMemo(() => (Array.isArray(currentPlan?.ejercicios_json) ? currentPlan.ejercicios_json : []), [currentPlan]);
  const currentEx = useMemo(() => ejercicios.find((e) => e.id === selectedExId) || ejercicios[0] || null, [ejercicios, selectedExId]);

  const filteredLibrary = useMemo(() => {
    return EXERCISE_LIBRARY.filter((e) => {
      if (muscleFilter !== 'Todos' && e.grupo !== muscleFilter) return false;
      if (libSearch.trim() && !e.nombre.toLowerCase().includes(libSearch.toLowerCase())) return false;
      return true;
    });
  }, [muscleFilter, libSearch]);

  function updateLocalPlan(updater: (plan: any) => any) {
    if (!currentPlan) return;
    setRutinas((prev) => prev.map((r) => (r.id === currentPlan.id ? updater(r) : r)));
  }

  function updateSerie(idx: number, field: keyof Serie, val: any) {
    if (!currentEx) return;
    updateLocalPlan((p) => ({
      ...p,
      ejercicios_json: (p.ejercicios_json || []).map((ex: Ejercicio) =>
        ex.id === currentEx.id
          ? { ...ex, series: ex.series.map((s, i) => (i === idx ? { ...s, [field]: val } : s)) }
          : ex
      ),
    }));
  }

  function addSerie() {
    if (!currentEx) return;
    const last = currentEx.series[currentEx.series.length - 1] || { reps: 10, peso: 40, descanso: 90 };
    updateLocalPlan((p) => ({
      ...p,
      ejercicios_json: (p.ejercicios_json || []).map((ex: Ejercicio) =>
        ex.id === currentEx.id ? { ...ex, series: [...ex.series, { reps: last.reps, peso: last.peso, descanso: last.descanso }] } : ex
      ),
    }));
  }

  function removeSerie(idx: number) {
    if (!currentEx) return;
    updateLocalPlan((p) => ({
      ...p,
      ejercicios_json: (p.ejercicios_json || []).map((ex: Ejercicio) =>
        ex.id === currentEx.id ? { ...ex, series: ex.series.filter((_, i) => i !== idx) } : ex
      ),
    }));
  }

  function addExerciseFromLibrary(tpl: Omit<Ejercicio, 'id' | 'dia'>) {
    if (!currentPlan) return;
    const newEx: Ejercicio = { ...tpl, id: `ex-${Date.now()}`, dia: selectedDay };
    updateLocalPlan((p) => ({ ...p, ejercicios_json: [...(p.ejercicios_json || []), newEx] }));
    setSelectedExId(newEx.id);
    toast.success(`"${tpl.nombre}" agregado al Día ${selectedDay}`);
  }

  function completeNextSerie() {
    if (!currentEx) return;
    const nextIdx = currentEx.series.findIndex((s) => !s.done);
    if (nextIdx === -1) {
      toast.success('¡Todas las series completadas!');
      return;
    }
    updateSerie(nextIdx, 'done', true);
    toast.success(`Serie ${nextIdx + 1} completada`);
  }

  async function savePlan() {
    if (!currentPlan) return;
    setSaving(true);
    try {
      await apiFetch(`/api/gym/rutinas/${currentPlan.id}`, {
        method: 'PUT',
        body: JSON.stringify(currentPlan),
      });
      toast.success('Plan de entrenamiento guardado.');
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch('/api/gym/rutinas', {
        method: 'POST',
        body: JSON.stringify({
          ...newForm,
          ejercicios_json: [{ ...EXERCISE_LIBRARY[0], id: `ex-${Date.now()}`, dia: 1 }],
        }),
      });
      setRutinas((prev) => [...prev, created]);
      setSelectedId(created.id);
      setSelectedExId(created.ejercicios_json[0]?.id || '');
      setNewModal(false);
      setNewForm({ nombre: '', objetivo: 'Fuerza e Hipertrofia', nivel: 'Intermedio', duracion_semanas: '8', dias_semana: '4', descripcion: '' });
      toast.success('Nueva rutina creada.');
    } catch (err: any) { toast.error(err.message); }
  }

  function sharePlan() {
    if (!currentPlan) return;
    const lines = [
      `🏋️ *${currentPlan.nombre}* (${currentPlan.duracion_semanas} semanas • ${currentPlan.dias_semana} días/sem)`,
      ...(ejercicios.map((ex, i) => `${i + 1}. ${ex.nombre}: ${ex.series.length} series (${ex.series.map((s) => `${s.reps}x${s.peso}kg`).join(', ')})`)),
    ].join('\n');
    navigator.clipboard?.writeText(lines);
    toast.success('Rutina copiada al portapapeles para enviar por WhatsApp.');
  }

  return (
    <div className="space-y-5">
      {/* Header matching Screenshot 2 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">Rutinas &gt; Editor de Plan</p>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Planes de Entrenamiento</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={sharePlan} className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Share2 className="w-4 h-4" /> Compartir Plan
          </button>
          <button disabled={saving || !currentPlan} onClick={savePlan} className="px-4 py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50">
            <Save className="w-4 h-4" /> {saving ? 'Guardando...' : 'Guardar Plan'}
          </button>
        </div>
      </div>

      {/* 3-column desktop grid matching Screenshot 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Plans List + Plan Details */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-sm text-slate-900">Rutinas</h2>
              <button onClick={() => setNewModal(true)} className="px-3 py-1.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Nuevo Plan
              </button>
            </div>

            <div className="space-y-2">
              {rutinas.map((r) => {
                const active = currentPlan?.id === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      setSelectedId(r.id);
                      const firstEx = Array.isArray(r.ejercicios_json) ? r.ejercicios_json[0] : null;
                      setSelectedExId(firstEx?.id || '');
                    }}
                    className={`w-full text-left p-2.5 rounded-xl flex items-center gap-3 transition cursor-pointer border-l-[3px] ${
                      active
                        ? 'bg-rose-50/80 border-[#ef233c]'
                        : 'bg-[#f8f9fb] border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${active ? 'bg-[#ef233c] text-white' : 'bg-[#161922] text-white'}`}>
                      <Dumbbell className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-900 truncate">{r.nombre}</p>
                      <p className="text-[11px] text-slate-400">{r.dias_semana} días/sem • {r.duracion_semanas} semanas</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Plan Details card */}
          {currentPlan && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs">
              <h3 className="font-bold text-sm text-slate-900">Detalles del Plan</h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between"><span className="text-slate-400 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Duración</span><b className="text-slate-800">{currentPlan.duracion_semanas} Semanas</b></div>
                <div className="flex items-center justify-between"><span className="text-slate-400 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Días / Semana</span><b className="text-slate-800">{currentPlan.dias_semana}</b></div>
                <div className="flex items-center justify-between"><span className="text-slate-400 flex items-center gap-1.5"><Target className="w-3.5 h-3.5" /> Objetivo</span><b className="text-slate-800 truncate max-w-[140px]">{currentPlan.objetivo}</b></div>
                <div className="flex items-center justify-between"><span className="text-slate-400 flex items-center gap-1.5"><Award className="w-3.5 h-3.5" /> Nivel</span><b className="text-slate-800">{currentPlan.nivel}</b></div>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-[11px] font-bold text-slate-700 mb-1">Descripción</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">{currentPlan.descripcion || 'Plan personalizado de entrenamiento.'}</p>
              </div>
            </div>
          )}
        </div>

        {/* CENTER COLUMN: Active Exercise + Editable Sets & Reps Table */}
        <div className="lg:col-span-6 space-y-4">
          {/* Day Tabs (like mobile view in Screenshot 2) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[1, 2, 3, 4].map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDay(d)}
                className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                  selectedDay === d ? 'bg-[#ef233c] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Día {d}
              </button>
            ))}
          </div>

          {/* Exercise Selector Tabs inside Plan */}
          {ejercicios.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {ejercicios.map((ex, i) => (
                <button
                  key={ex.id}
                  onClick={() => setSelectedExId(ex.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                    currentEx?.id === ex.id ? 'bg-[#161922] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {i + 1}. {ex.nombre}
                </button>
              ))}
            </div>
          )}

          {currentEx ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-extrabold text-base text-slate-900">{currentEx.nombre}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-600 text-[11px] font-bold">{currentEx.tipo}</span>
                </div>
                <span className="text-xs font-semibold text-slate-400">{currentEx.grupo}</span>
              </div>

              {/* Sleek Exercise Media Banner */}
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#161922] via-[#1f2433] to-[#2b151e] p-6 text-white flex flex-col justify-between min-h-[175px]">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-semibold">{currentEx.equipo}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#ef233c]/90 text-[11px] font-bold">{currentEx.dificultad}</span>
                </div>
                <div className="flex items-center justify-center my-3">
                  <div className="w-14 h-14 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
                    <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Músculos: <b className="text-white">{currentEx.musculos}</b></span>
                  <span>{currentEx.series.length} series configuradas</span>
                </div>
              </div>

              {/* Series y Repeticiones editable table */}
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900">Series y Repeticiones</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-slate-400 text-[11px] border-b border-slate-100">
                        <th className="py-2 text-left font-semibold">Serie</th>
                        <th className="py-2 text-center font-semibold">Reps</th>
                        <th className="py-2 text-center font-semibold">Peso (kg)</th>
                        <th className="py-2 text-center font-semibold">Descanso</th>
                        <th className="py-2 text-center font-semibold">Estado</th>
                        <th className="py-2 text-right font-semibold"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {currentEx.series.map((s, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 font-bold text-slate-700">{idx + 1}</td>
                          <td className="py-2.5 text-center">
                            <input type="number" value={s.reps} onChange={(e) => updateSerie(idx, 'reps', Number(e.target.value))} className="w-16 text-center py-1.5 border border-slate-200 rounded-lg font-bold text-slate-800" />
                          </td>
                          <td className="py-2.5 text-center">
                            <input type="number" value={s.peso} onChange={(e) => updateSerie(idx, 'peso', Number(e.target.value))} className="w-16 text-center py-1.5 border border-slate-200 rounded-lg font-bold text-slate-800" />
                          </td>
                          <td className="py-2.5 text-center">
                            <select value={s.descanso} onChange={(e) => updateSerie(idx, 'descanso', Number(e.target.value))} className="py-1.5 px-2 border border-slate-200 rounded-lg font-semibold text-slate-700">
                              <option value={45}>45 seg.</option>
                              <option value={60}>60 seg.</option>
                              <option value={90}>90 seg.</option>
                              <option value={120}>120 seg.</option>
                            </select>
                          </td>
                          <td className="py-2.5 text-center">
                            <button onClick={() => updateSerie(idx, 'done', !s.done)} className="cursor-pointer inline-flex items-center justify-center">
                              {s.done ? <CheckCircle2 className="w-5 h-5 text-[#22c55e]" /> : <Circle className="w-5 h-5 text-slate-300" />}
                            </button>
                          </td>
                          <td className="py-2.5 text-right">
                            <button onClick={() => removeSerie(idx)} className="p-1.5 text-rose-400 hover:text-[#ef233c] hover:bg-rose-50 rounded-lg cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button onClick={addSerie} className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Agregar serie
                  </button>
                  <button onClick={completeNextSerie} className="px-5 py-2.5 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer">
                    <CheckCircle2 className="w-4 h-4" /> Completar Serie
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
              Agrega un ejercicio desde el catálogo de la derecha.
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Exercise Selector + Muscle Group Pills + Exercise Info & Tips */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs">
            <h3 className="font-bold text-sm text-slate-900">Seleccionar Ejercicio</h3>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={libSearch} onChange={(e) => setLibSearch(e.target.value)} placeholder="Buscar ejercicio..." className="w-full pl-9 pr-3 py-2 bg-[#f3f4f6] rounded-xl text-xs focus:bg-white focus:outline-none" />
            </div>

            <div>
              <p className="text-[11px] font-bold text-slate-500 mb-2">Grupos Musculares</p>
              <div className="flex flex-wrap gap-1.5">
                {MUSCLE_GROUPS.map((g) => (
                  <button
                    key={g}
                    onClick={() => setMuscleFilter(g)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                      muscleFilter === g ? 'bg-[#ef233c] text-white' : 'bg-[#f3f4f6] text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto pt-1">
              {filteredLibrary.map((tpl) => (
                <button
                  key={tpl.nombre}
                  onClick={() => addExerciseFromLibrary(tpl)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#f8f9fb] hover:bg-rose-50 hover:text-[#ef233c] text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition"
                >
                  <span className="truncate">{tpl.nombre}</span>
                  <Plus className="w-3.5 h-3.5 shrink-0 text-[#ef233c]" />
                </button>
              ))}
            </div>
          </div>

          {currentEx && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-500" /> Tips de Ejecución
              </h3>
              <ul className="space-y-2">
                {(currentEx.tips || []).map((t, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#22c55e] shrink-0 mt-0.5" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Modal Nuevo Plan */}
      {newModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">Crear Nueva Rutina</h3>
              <button onClick={() => setNewModal(false)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={createPlan} className="space-y-3 text-xs">
              <input required placeholder="Nombre de la rutina (ej. Definición 8 Semanas) *" value={newForm.nombre} onChange={(e) => setNewForm({ ...newForm, nombre: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-semibold" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Objetivo" value={newForm.objetivo} onChange={(e) => setNewForm({ ...newForm, objetivo: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                <select value={newForm.nivel} onChange={(e) => setNewForm({ ...newForm, nivel: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold">
                  <option value="Principiante">Principiante</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Semanas" value={newForm.duracion_semanas} onChange={(e) => setNewForm({ ...newForm, duracion_semanas: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                <input type="number" placeholder="Días/semana" value={newForm.dias_semana} onChange={(e) => setNewForm({ ...newForm, dias_semana: e.target.value })} className="px-3.5 py-2.5 border border-slate-200 rounded-xl" />
              </div>
              <textarea rows={2} placeholder="Descripción breve..." value={newForm.descripcion} onChange={(e) => setNewForm({ ...newForm, descripcion: e.target.value })} className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setNewModal(false)} className="px-4 py-2 border border-slate-200 rounded-xl font-bold cursor-pointer">Cancelar</button>
                <button type="submit" className="px-5 py-2 bg-[#ef233c] hover:bg-[#d90429] text-white rounded-xl font-bold cursor-pointer">Crear Rutina</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
