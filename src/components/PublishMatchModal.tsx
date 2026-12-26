'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Calendar,
  Clock,
  DollarSign,
  Loader2,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { createMatchBookingAction } from '@/actions/faltauno';
import {
  HORARIOS_DISPONIBLES,
  type Court,
  type MatchBooking,
  type Nivel,
  type Posicion,
  type Venue,
} from '@/types/faltauno';

interface PublishMatchModalProps {
  open: boolean;
  onClose: () => void;
  venues: Venue[];
  courts: Court[];
  existingMatches: MatchBooking[];
  preset?: {
    mode?: 'partido' | 'grupo';
    courtId?: string;
    fecha?: string;
    horaInicio?: string;
  };
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function PublishMatchModal({
  open,
  onClose,
  venues,
  courts,
  existingMatches,
  preset,
}: PublishMatchModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const defaultCourt = preset?.courtId || courts[0]?.id || '';
  const [courtId, setCourtId] = useState(defaultCourt);
  const [fecha, setFecha] = useState(preset?.fecha || todayISO());
  const [horaInicio, setHoraInicio] = useState(preset?.horaInicio || '21:00');
  const [nivel, setNivel] = useState<Nivel>('Intermedio');
  const [jugadoresIniciales, setJugadoresIniciales] = useState(
    preset?.mode === 'grupo' ? 6 : 1
  );
  const [grupoDetalle, setGrupoDetalle] = useState('');
  const [posicionesBuscadas, setPosicionesBuscadas] = useState<Posicion[]>([
    'Cualquiera',
  ]);
  const [esBonificado, setEsBonificado] = useState(false);
  const [esPublico, setEsPublico] = useState(true);
  const [notas, setNotas] = useState('');

  useEffect(() => {
    if (open) {
      setCourtId(preset?.courtId || courts[0]?.id || '');
      setFecha(preset?.fecha || todayISO());
      setHoraInicio(preset?.horaInicio || '21:00');
      setJugadoresIniciales(preset?.mode === 'grupo' ? 6 : 1);
    }
  }, [open, preset, courts]);

  const selectedCourt = useMemo(
    () => courts.find((c) => c.id === courtId) || courts[0],
    [courts, courtId]
  );

  const selectedVenue = useMemo(
    () => venues.find((v) => v.id === selectedCourt?.venueId),
    [venues, selectedCourt]
  );

  const cupoTotal = selectedCourt
    ? selectedCourt.modalidad === 'F5'
      ? 10
      : selectedCourt.modalidad === 'F7'
      ? 14
      : 22
    : 10;

  const precioTotal = selectedCourt?.precioHora || 45000;
  const precioPorJugador = esBonificado ? 0 : Math.round(precioTotal / cupoTotal);

  const occupiedHours = useMemo(() => {
    return new Set(
      existingMatches
        .filter(
          (m) =>
            m.courtId === courtId &&
            m.fecha === fecha &&
            m.estado !== 'cancelado'
        )
        .map((m) => m.horaInicio)
    );
  }, [existingMatches, courtId, fecha]);

  if (!open) return null;

  function togglePosition(pos: Posicion) {
    setPosicionesBuscadas((prev) =>
      prev.includes(pos)
        ? prev.length > 1
          ? prev.filter((p) => p !== pos)
          : prev
        : [...prev, pos]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!courtId) {
      toast.error('Seleccioná una cancha disponible.');
      return;
    }
    setLoading(true);
    try {
      const res = await createMatchBookingAction({
        courtId,
        fecha,
        horaInicio,
        nivel,
        cupoTotal,
        jugadoresIniciales,
        grupoDetalle,
        posicionesBuscadas,
        esBonificado,
        esPublico,
        notas,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          jugadoresIniciales >= cupoTotal
            ? '¡Turno reservado con cupo completo!'
            : '¡Turno y partido creados! Otros jugadores ya pueden sumarse para completar la cancha.'
        );
        router.refresh();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden my-auto fade-in">
        <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between bg-pitch-950/60">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              {preset?.mode === 'grupo'
                ? 'Sumar mi grupo armado y abrir turno'
                : 'Generar Turno / Publicar Partido'}
            </h3>
            <p className="text-xs text-emerald-300/75">
              Elegí cancha y horario: a medida que se sumen usuarios se completa la reserva
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 max-h-[78vh] overflow-y-auto"
        >
          {/* Cancha / Estadio */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              Estadio y Cancha
            </label>
            <select
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            >
              {courts.map((c) => {
                const v = venues.find((vn) => vn.id === c.venueId);
                return (
                  <option key={c.id} value={c.id}>
                    {v?.nombre} — {c.nombre} ({c.modalidad} • $
                    {c.precioHora.toLocaleString('es-AR')}/h)
                  </option>
                );
              })}
            </select>
            {selectedVenue && (
              <p className="text-[11px] text-zinc-400 mt-1">
                📍 {selectedVenue.direccion} • Alias seña:{' '}
                <span className="text-emerald-300 font-semibold">
                  {selectedVenue.aliasPago || 'A coordinar'}
                </span>
              </p>
            )}
          </div>

          {/* Fecha y Hora */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Fecha del turno
              </label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                Horario (1 hora)
              </label>
              <select
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              >
                {HORARIOS_DISPONIBLES.map((h) => {
                  const isBusy = occupiedHours.has(h);
                  return (
                    <option key={h} value={h} disabled={isBusy}>
                      {h} hs {isBusy ? '— (Ya ocupado)' : '— Libre'}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Jugadores iniciales y Nivel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                ¿Cuántos ya son en tu grupo? (de {cupoTotal})
              </label>
              <input
                type="number"
                min={1}
                max={cupoTotal}
                value={jugadoresIniciales}
                onChange={(e) =>
                  setJugadoresIniciales(
                    Math.max(1, Math.min(cupoTotal, Number(e.target.value) || 1))
                  )
                }
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <p className="text-[11px] text-emerald-400 mt-1">
                {cupoTotal - jugadoresIniciales === 0
                  ? 'Cupo completo (reserva cerrada del turno)'
                  : `Se abrirán ${cupoTotal - jugadoresIniciales} lugares para completar la cancha`}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Nivel del partido
              </label>
              <select
                value={nivel}
                onChange={(e) => setNivel(e.target.value as Nivel)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              >
                <option value="Recreativo">Recreativo (buena onda)</option>
                <option value="Intermedio">Intermedio</option>
                <option value="Competitivo">Competitivo (intenso)</option>
              </select>
            </div>
          </div>

          {jugadoresIniciales > 1 && (
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Detalle de tu grupo armado (opcional)
              </label>
              <input
                type="text"
                value={grupoDetalle}
                onChange={(e) => setGrupoDetalle(e.target.value)}
                placeholder="Ej: Somos 6 amigos de Padua, nos falta arquero y 3 más"
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
              />
            </div>
          )}

          {/* Posiciones buscadas */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Posiciones que necesitan
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  'Arquero',
                  'Defensor',
                  'Mediocampista',
                  'Delantero',
                  'Cualquiera',
                ] as Posicion[]
              ).map((pos) => {
                const active = posicionesBuscadas.includes(pos);
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => togglePosition(pos)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    {pos}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resumen de costo por jugador */}
          <div className="bg-zinc-950 border border-emerald-900/50 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">
                  Alquiler total: ${precioTotal.toLocaleString('es-AR')} ÷{' '}
                  {cupoTotal} jug.
                </p>
                <p className="text-sm font-extrabold text-white">
                  {esBonificado
                    ? 'Sin cargo / Cubierto por el grupo'
                    : `$${precioPorJugador.toLocaleString('es-AR')} por jugador`}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={esBonificado}
                  onChange={(e) => setEsBonificado(e.target.checked)}
                  className="accent-emerald-500 rounded"
                />
                Invitación sin cargo
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={esPublico}
                  onChange={(e) => setEsPublico(e.target.checked)}
                  className="accent-emerald-500 rounded"
                />
                Visible en buscador público
              </label>
            </div>
          </div>

          {/* Notas */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Notas para los jugadores
            </label>
            <textarea
              rows={2}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej: Llevar camiseta clara y oscura, puntualidad 10 min antes..."
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-white outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || occupiedHours.has(horaInicio)}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirmar Turno y Publicar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
