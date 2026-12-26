'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Clock,
  Database,
  Loader2,
  LogOut,
  Save,
  ShieldCheck,
  Star,
  Trophy,
} from 'lucide-react';
import { logoutAction, updateProfileAction } from '@/actions/auth';
import {
  updateMatchStatusAction,
  updateParticipantPaymentAction,
} from '@/actions/faltauno';
import {
  ZONAS_OESTE,
  type DisponibilidadFranja,
  type EstadoPago,
  type MatchBooking,
  type MatchEstado,
  type Nivel,
  type Posicion,
  type PublicUserProfile,
} from '@/types/faltauno';

interface PerfilViewProps {
  currentUser: PublicUserProfile | null;
  matches: MatchBooking[];
  storageMode: 'google-sheets' | 'pilot-local';
  onRequireAuth: () => void;
}

export default function PerfilView({
  currentUser,
  matches,
  storageMode,
  onRequireAuth,
}: PerfilViewProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [nombre, setNombre] = useState(currentUser?.nombre || '');
  const [apodo, setApodo] = useState(currentUser?.apodo || '');
  const [whatsapp, setWhatsapp] = useState(currentUser?.whatsapp || '');
  const [barrio, setBarrio] = useState(
    currentUser?.barrio || 'San Antonio de Padua'
  );
  const [posicion, setPosicion] = useState<Exclude<Posicion, 'Cualquiera'>>(
    currentUser?.posicion || 'Mediocampista'
  );
  const [nivelDeclarado, setNivelDeclarado] = useState<Nivel>(
    currentUser?.nivelDeclarado || 'Intermedio'
  );
  const [disponibleHoy, setDisponibleHoy] = useState(
    currentUser?.disponibleHoy ?? true
  );
  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadFranja[]>(
    currentUser?.disponibilidad || ['hoy', 'noche']
  );
  const [bio, setBio] = useState(currentUser?.bio || '');

  const myMatches = useMemo(() => {
    if (!currentUser) return [];
    return matches.filter(
      (m) =>
        m.organizadorId === currentUser.id ||
        m.participants.some((p) => p.userId === currentUser.id)
    );
  }, [matches, currentUser]);

  if (!currentUser) {
    return (
      <section className="fade-in max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 mx-auto flex items-center justify-center text-3xl">
          ⚽
        </div>
        <h2 className="text-2xl font-extrabold text-white">
          Ingresá a tu perfil de Falta Uno
        </h2>
        <p className="text-sm text-zinc-400">
          Creá tu cuenta como Jugador o Complejo en 30 segundos, o entrá con el
          acceso rápido de Prueba Piloto para gestionar tus turnos y reservas.
        </p>
        <button
          onClick={onRequireAuth}
          className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm cursor-pointer shadow-lg"
        >
          Iniciar sesión / Registrarme
        </button>
      </section>
    );
  }

  function toggleFranja(f: DisponibilidadFranja) {
    setDisponibilidad((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateProfileAction({
        nombre,
        apodo,
        whatsapp,
        barrio,
        posicion,
        nivelDeclarado,
        disponibleHoy,
        disponibilidad,
        bio,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('¡Perfil actualizado!');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logoutAction();
    toast.info('Sesión cerrada.');
    router.refresh();
  }

  async function handleStatusChange(matchId: string, estado: MatchEstado) {
    const res = await updateMatchStatusAction({ matchId, estado });
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(
        estado === 'jugado'
          ? 'Partido marcado como Jugado. ¡Ya se habilitó la pestaña Calificar!'
          : `Estado del turno actualizado a "${estado}".`
      );
      router.refresh();
    }
  }

  async function handlePaymentChange(
    matchId: string,
    participantId: string,
    estadoPago: EstadoPago
  ) {
    const res = await updateParticipantPaymentAction({
      matchId,
      participantId,
      estadoPago,
    });
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success('Estado de pago actualizado.');
      router.refresh();
    }
  }

  return (
    <section className="fade-in space-y-6">
      {/* Header Perfil */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-900/75 border border-emerald-900/50 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-pitch-950 font-black text-xl shadow-lg">
            {currentUser.nombre.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold text-white">
                {currentUser.nombre}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold uppercase">
                {currentUser.rol}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {currentUser.email} • {currentUser.barrio} • {currentUser.posicion}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-red-950/60 border border-zinc-700 hover:border-red-500/40 text-zinc-300 hover:text-red-300 text-xs font-bold flex items-center gap-2 self-start sm:self-auto cursor-pointer transition-all"
        >
          <LogOut className="w-4 h-4" /> Cerrar sesión
        </button>
      </div>

      {/* Métricas personales */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-zinc-900/75 border border-zinc-800 rounded-2xl p-4">
          <p className="text-xs text-zinc-400 flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-400" /> Nivel Real
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {currentUser.ratingNivel.toFixed(1)}★
          </p>
        </div>
        <div className="bg-zinc-900/75 border border-zinc-800 rounded-2xl p-4">
          <p className="text-xs text-zinc-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-400" /> Puntualidad
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {currentUser.ratingPuntualidad.toFixed(1)}★
          </p>
        </div>
        <div className="bg-zinc-900/75 border border-zinc-800 rounded-2xl p-4">
          <p className="text-xs text-zinc-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" /> Fair Play
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {currentUser.ratingConducta.toFixed(1)}★
          </p>
        </div>
        <div className="bg-zinc-900/75 border border-zinc-800 rounded-2xl p-4">
          <p className="text-xs text-zinc-400 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" /> Mis Turnos
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {myMatches.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Formulario editar perfil */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-zinc-900/75 border border-zinc-800 rounded-2xl p-5 space-y-4 h-fit"
        >
          <h3 className="text-base font-extrabold text-white">
            Mis datos deportivos
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Nombre
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Apodo
              </label>
              <input
                type="text"
                value={apodo}
                onChange={(e) => setApodo(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Zona / Barrio
              </label>
              <select
                value={barrio}
                onChange={(e) => setBarrio(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
              >
                {ZONAS_OESTE.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                WhatsApp
              </label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Posición
              </label>
              <select
                value={posicion}
                onChange={(e) =>
                  setPosicion(e.target.value as Exclude<Posicion, 'Cualquiera'>)
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
              >
                <option value="Arquero">Arquero</option>
                <option value="Defensor">Defensor</option>
                <option value="Mediocampista">Mediocampista</option>
                <option value="Delantero">Delantero</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Nivel declarado
              </label>
              <select
                value={nivelDeclarado}
                onChange={(e) => setNivelDeclarado(e.target.value as Nivel)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
              >
                <option value="Recreativo">Recreativo</option>
                <option value="Intermedio">Intermedio</option>
                <option value="Competitivo">Competitivo</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-400">
              Franjas disponibles
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'hoy', label: 'Disponible hoy' },
                  { id: 'noche', label: 'Por la noche' },
                  { id: 'finde', label: 'Fines de semana' },
                ] as { id: DisponibilidadFranja; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleFranja(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    disponibilidad.includes(item.id)
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={disponibleHoy}
                onChange={(e) => setDisponibleHoy(e.target.checked)}
                className="accent-emerald-500"
              />
              Mostrar badge &quot;Libre hoy&quot; en Jugadores
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              Bio / Presentación
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Guardar cambios
          </button>

          {/* Estado de Base de Datos */}
          <div className="pt-4 border-t border-zinc-800">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-xs space-y-1">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-400" />
                Motor de datos:{' '}
                <span className="text-emerald-400">
                  {storageMode === 'google-sheets'
                    ? 'Google Sheets (Conectado)'
                    : 'Prueba Piloto Local (Listo para Google Sheets)'}
                </span>
              </p>
              <p className="text-zinc-400 leading-relaxed">
                Arquitectura modular preparada para conectar tu planilla de
                Google Sheets en 4 pasos y migrar luego a Supabase sin cambiar
                pantallas.
              </p>
            </div>
          </div>
        </form>

        {/* Mis Turnos y Gestión de Reservas */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-base font-extrabold text-white">
            Mis Turnos y Reservas de Cancha ({myMatches.length})
          </h3>

          {myMatches.length > 0 ? (
            <div className="space-y-4">
              {myMatches.map((m) => {
                const isOrg = m.organizadorId === currentUser.id;
                return (
                  <div
                    key={m.id}
                    className="bg-zinc-900/75 border border-zinc-800 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                            {m.modalidad}
                          </span>
                          <span className="text-xs font-bold uppercase text-zinc-400">
                            {m.fecha} • {m.horaInicio}hs
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-200 text-[10px] font-bold uppercase">
                            {m.estado}
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-white mt-1">
                          {m.venueNombre} — {m.courtNombre}
                        </h4>
                        <p className="text-xs text-zinc-400">
                          Cupo: {m.cupoOcupado}/{m.cupoTotal} • Total cancha: $
                          {m.precioTotal.toLocaleString('es-AR')}
                        </p>
                      </div>

                      {isOrg && m.estado !== 'cancelado' && (
                        <div className="flex flex-wrap gap-1.5">
                          {m.estado !== 'confirmado' && m.estado !== 'jugado' && (
                            <button
                              onClick={() =>
                                handleStatusChange(m.id, 'confirmado')
                              }
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Confirmar
                              reserva
                            </button>
                          )}
                          {m.estado !== 'jugado' && (
                            <button
                              onClick={() => handleStatusChange(m.id, 'jugado')}
                              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
                            >
                              Marcar Jugado
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Control de pagos / señas de los inscriptos */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                        Inscriptos y estado de seña
                      </p>
                      {m.participants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800/80 rounded-xl px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-white">
                              {p.nombre}
                            </span>{' '}
                            {p.invitadosCount > 0 && (
                              <span className="text-emerald-400">
                                (+{p.invitadosCount})
                              </span>
                            )}
                            <span className="text-zinc-500 ml-2">
                              {p.posicion}
                            </span>
                          </div>
                          {isOrg ? (
                            <select
                              value={p.estadoPago}
                              onChange={(e) =>
                                handlePaymentChange(
                                  m.id,
                                  p.id,
                                  e.target.value as EstadoPago
                                )
                              }
                              className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-300 outline-none cursor-pointer"
                            >
                              <option value="pendiente">Pendiente</option>
                              <option value="senado">Señado</option>
                              <option value="pagado">Pagado</option>
                              <option value="bonificado">Bonificado</option>
                            </select>
                          ) : (
                            <span className="text-[11px] font-bold uppercase text-emerald-400">
                              {p.estadoPago}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-zinc-900/40 border border-dashed border-zinc-800 rounded-2xl p-8 text-center text-sm text-zinc-400">
              Todavía no creaste ni te sumaste a ningún turno. ¡Andá a Partidos
              o Canchas para arrancar!
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
