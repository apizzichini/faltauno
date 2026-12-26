'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Star,
  UserPlus,
  X,
} from 'lucide-react';
import { publishAvailabilityAction } from '@/actions/faltauno';
import {
  ZONAS_OESTE,
  type AvailabilityPost,
  type DisponibilidadFranja,
  type MatchBooking,
  type Nivel,
  type Posicion,
  type PublicUserProfile,
} from '@/types/faltauno';

interface JugadoresViewProps {
  users: PublicUserProfile[];
  availability: AvailabilityPost[];
  matches: MatchBooking[];
  currentUser: PublicUserProfile | null;
  onRequireAuth: () => void;
}

export default function JugadoresView({
  users,
  availability,
  matches,
  currentUser,
  onRequireAuth,
}: JugadoresViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [posicion, setPosicion] = useState('Todos');
  const [barrio, setBarrio] = useState('Todos');
  const [disp, setDisp] = useState('Todos');
  const [minRating, setMinRating] = useState(0);
  const [minConducta, setMinConducta] = useState(0);

  // Modal publicar disponibilidad
  const [dispOpen, setDispOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fBarrio, setFBarrio] = useState(
    currentUser?.barrio || 'San Antonio de Padua'
  );
  const [fPos, setFPos] = useState<Exclude<Posicion, 'Cualquiera'>>(
    currentUser?.posicion || 'Mediocampista'
  );
  const [fNivel, setFNivel] = useState<Nivel>(
    currentUser?.nivelDeclarado || 'Intermedio'
  );
  const [fFranja, setFFranja] = useState<DisponibilidadFranja>('hoy');
  const [fMensaje, setFMensaje] = useState('');
  const [fWhatsapp, setFWhatsapp] = useState(currentUser?.whatsapp || '');

  // Modal invitar a mi partido
  const [inviteTarget, setInviteTarget] = useState<PublicUserProfile | null>(
    null
  );

  const myOpenMatches = useMemo(
    () =>
      matches.filter(
        (m) =>
          m.estado === 'abierto' &&
          (!currentUser || m.organizadorId === currentUser.id)
      ),
    [matches, currentUser]
  );

  const jugadores = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (u.estado !== 'Activo') return false;
      if (
        q &&
        !(
          u.nombre.toLowerCase().includes(q) ||
          u.apodo.toLowerCase().includes(q) ||
          u.barrio.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (posicion !== 'Todos' && u.posicion !== posicion) return false;
      if (barrio !== 'Todos' && u.barrio !== barrio) return false;
      if (disp !== 'Todos') {
        if (disp === 'hoy' && !u.disponibleHoy && !u.disponibilidad.includes('hoy'))
          return false;
        if (disp !== 'hoy' && !u.disponibilidad.includes(disp as DisponibilidadFranja))
          return false;
      }
      const avgNivelPunt = (u.ratingNivel + u.ratingPuntualidad) / 2;
      if (minRating > 0 && avgNivelPunt < minRating) return false;
      if (minConducta > 0 && u.ratingConducta < minConducta) return false;
      return true;
    });
  }, [users, search, posicion, barrio, disp, minRating, minConducta]);

  async function handlePublishDisp(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      setDispOpen(false);
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const res = await publishAvailabilityAction({
        barrio: fBarrio,
        posicion: fPos,
        nivelDeclarado: fNivel,
        franja: fFranja,
        mensaje: fMensaje,
        whatsapp: fWhatsapp || currentUser.whatsapp,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('¡Tu disponibilidad ya figura visible para otros grupos!');
        setDispOpen(false);
        setFMensaje('');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="fade-in">
      {/* Encabezado */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Buscá jugadores para tu equipo
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base mt-1">
            Invitá jugadores disponibles cerca de tu zona según su posición,
            puntualidad, conducta Fair Play y nivel real.
          </p>
        </div>
        <button
          onClick={() => {
            if (!currentUser) {
              onRequireAuth();
              return;
            }
            setDispOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-emerald-500/40 text-emerald-300 font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-lg"
        >
          <UserPlus className="w-4 h-4" /> Publicar mi disponibilidad
        </button>
      </div>

      {/* Panel de Filtros de Jugadores (idéntico al prototipo) */}
      <div className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-4 mb-6 shadow-xl backdrop-blur-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-3 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nombre, apodo o zona..."
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
            />
          </div>
          <div className="lg:col-span-2">
            <select
              value={posicion}
              onChange={(e) => setPosicion(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value="Todos">Posición: Todas</option>
              <option value="Arquero">Arquero</option>
              <option value="Defensor">Defensor</option>
              <option value="Mediocampista">Mediocampista</option>
              <option value="Delantero">Delantero</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={barrio}
              onChange={(e) => setBarrio(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value="Todos">Zona: Todas</option>
              {ZONAS_OESTE.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={disp}
              onChange={(e) => setDisp(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value="Todos">Disponibilidad: Todas</option>
              <option value="hoy">Disponible hoy</option>
              <option value="noche">Por la noche</option>
              <option value="finde">Fines de semana</option>
            </select>
          </div>
          <div className="lg:col-span-3 flex gap-2">
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-2.5 py-2.5 text-xs sm:text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value={0}>Nivel/Punt.: Todos</option>
              <option value={4.0}>4.0★ o más</option>
              <option value={4.5}>4.5★ o más</option>
              <option value={4.8}>4.8★ o más</option>
            </select>
            <select
              value={minConducta}
              onChange={(e) => setMinConducta(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-sky-500 rounded-xl px-2.5 py-2.5 text-xs sm:text-sm text-zinc-200 outline-none cursor-pointer"
              title="Conducta mínima"
            >
              <option value={0}>Conducta: Todas</option>
              <option value={4.0}>4.0★ o más</option>
              <option value={4.5}>4.5★ Fair Play</option>
              <option value={4.8}>4.8★ Ejemplar</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid de Jugadores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {jugadores.map((u) => {
          const post = availability.find((a) => a.userId === u.id && a.activo);
          const initials = u.nombre
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
            .toUpperCase();

          return (
            <div
              key={u.id}
              className="bg-zinc-900/75 border border-zinc-800/90 hover:border-emerald-600/40 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg transition-all"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/25 to-pitch-800 border border-emerald-500/40 flex items-center justify-center text-emerald-300 font-extrabold text-sm">
                      {initials}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-white text-sm sm:text-base">
                        {u.nombre}{' '}
                        <span className="text-xs font-medium text-emerald-400">
                          &ldquo;{u.apodo}&rdquo;
                        </span>
                      </h3>
                      <p className="text-xs text-zinc-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-500" />
                        {u.barrio}
                      </p>
                    </div>
                  </div>
                  {u.disponibleHoy && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold shrink-0">
                      Libre hoy
                    </span>
                  )}
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-lg bg-zinc-800 text-zinc-200 font-bold">
                    {u.posicion}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                    Declarado: {u.nivelDeclarado}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400">
                    {u.partidosJugados} PJ
                  </span>
                </div>

                {/* Triple reputación */}
                <div className="grid grid-cols-3 gap-2 bg-zinc-950 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-semibold">
                      Nivel Real
                    </p>
                    <p className="text-sm font-extrabold text-amber-400 flex items-center justify-center gap-0.5 mt-0.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {u.ratingNivel.toFixed(1)}
                    </p>
                  </div>
                  <div className="border-x border-zinc-800">
                    <p className="text-[10px] text-zinc-500 uppercase font-semibold">
                      Puntualidad
                    </p>
                    <p className="text-sm font-extrabold text-emerald-400 flex items-center justify-center gap-0.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5" />
                      {u.ratingPuntualidad.toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-semibold">
                      Fair Play
                    </p>
                    <p className="text-sm font-extrabold text-sky-400 flex items-center justify-center gap-0.5 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {u.ratingConducta.toFixed(1)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  {post ? `📣 "${post.mensaje}"` : u.bio}
                </p>
              </div>

              <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  {u.disponibilidad.map((fr) => (
                    <span
                      key={fr}
                      className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-400 uppercase"
                    >
                      {fr}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => setInviteTarget(u)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Invitar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Publicar Disponibilidad */}
      {dispOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden fade-in">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-pitch-950/60">
              <h3 className="text-base font-extrabold text-white">
                Publicar mi disponibilidad
              </h3>
              <button
                onClick={() => setDispOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePublishDisp} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Zona
                  </label>
                  <select
                    value={fBarrio}
                    onChange={(e) => setFBarrio(e.target.value)}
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
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Posición
                  </label>
                  <select
                    value={fPos}
                    onChange={(e) =>
                      setFPos(e.target.value as Exclude<Posicion, 'Cualquiera'>)
                    }
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="Arquero">Arquero</option>
                    <option value="Defensor">Defensor</option>
                    <option value="Mediocampista">Mediocampista</option>
                    <option value="Delantero">Delantero</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Cuándo podés
                  </label>
                  <select
                    value={fFranja}
                    onChange={(e) =>
                      setFFranja(e.target.value as DisponibilidadFranja)
                    }
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="hoy">Disponible hoy</option>
                    <option value="noche">Por la noche</option>
                    <option value="finde">Fines de semana</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Nivel
                  </label>
                  <select
                    value={fNivel}
                    onChange={(e) => setFNivel(e.target.value as Nivel)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="Recreativo">Recreativo</option>
                    <option value="Intermedio">Intermedio</option>
                    <option value="Competitivo">Competitivo</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  WhatsApp de contacto
                </label>
                <input
                  type="text"
                  value={fWhatsapp}
                  onChange={(e) => setFWhatsapp(e.target.value)}
                  placeholder="54911..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Mensaje breve
                </label>
                <textarea
                  rows={2}
                  required
                  value={fMensaje}
                  onChange={(e) => setFMensaje(e.target.value)}
                  placeholder="Ej: Libre hoy después de las 20hs por Padua o Castelar..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Publicar disponibilidad
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Invitar a Jugador */}
      {inviteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden fade-in">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                Invitar a {inviteTarget.nombre}
              </h3>
              <button
                onClick={() => setInviteTarget(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-zinc-300">
                Elegí uno de tus partidos abiertos para enviarle la invitación
                directa por WhatsApp:
              </p>
              {myOpenMatches.length > 0 ? (
                <div className="space-y-2">
                  {myOpenMatches.map((m) => {
                    const msg = encodeURIComponent(
                      `¡Hola ${inviteTarget.apodo}! Te vi en Falta Uno (${inviteTarget.posicion}). ¿Te sumás a nuestro ${m.modalidad} en ${m.venueNombre} (${m.fecha} ${m.horaInicio}hs)? Faltan ${
                        m.cupoTotal - m.cupoOcupado
                      } lugares.`
                    );
                    return (
                      <a
                        key={m.id}
                        href={`https://wa.me/${inviteTarget.whatsapp}?text=${msg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-3 rounded-xl bg-zinc-950 hover:bg-emerald-950/50 border border-zinc-800 hover:border-emerald-500/50 transition-all"
                      >
                        <p className="text-xs font-bold text-white">
                          {m.modalidad} • {m.venueNombre}
                        </p>
                        <p className="text-[11px] text-emerald-400 mt-0.5">
                          {m.fecha} {m.horaInicio}hs — Faltan{' '}
                          {m.cupoTotal - m.cupoOcupado} lugares → Enviar WhatsApp
                        </p>
                      </a>
                    );
                  })}
                </div>
              ) : (
                <a
                  href={`https://wa.me/${inviteTarget.whatsapp}?text=${encodeURIComponent(
                    `¡Hola ${inviteTarget.apodo}! Te encontré en Falta Uno, ¿estás disponible para jugar un partido por Zona Oeste?`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" /> Escribirle por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
