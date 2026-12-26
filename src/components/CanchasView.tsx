'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { createCourtAction, createVenueAction } from '@/actions/faltauno';
import {
  HORARIOS_DISPONIBLES,
  ZONAS_OESTE,
  type Court,
  type MatchBooking,
  type Modalidad,
  type PublicUserProfile,
  type Venue,
} from '@/types/faltauno';

interface CanchasViewProps {
  venues: Venue[];
  courts: Court[];
  matches: MatchBooking[];
  currentUser: PublicUserProfile | null;
  onReserveSlot: (courtId: string, fecha: string, horaInicio: string) => void;
  onSelectMatch: (match: MatchBooking) => void;
  onRequireAuth: () => void;
}

function getNextDates(count = 7) {
  const list: { iso: string; label: string }[] = [];
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(d.getDate()).padStart(2, '0')}`;
    const label =
      i === 0
        ? `Hoy (${d.getDate()}/${d.getMonth() + 1})`
        : i === 1
        ? `Mañana (${d.getDate()}/${d.getMonth() + 1})`
        : `${dias[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
    list.push({ iso, label });
  }
  return list;
}

export default function CanchasView({
  venues,
  courts,
  matches,
  currentUser,
  onReserveSlot,
  onSelectMatch,
  onRequireAuth,
}: CanchasViewProps) {
  const router = useRouter();
  const dates = useMemo(() => getNextDates(7), []);
  const [selectedDate, setSelectedDate] = useState(dates[0].iso);
  const [barrioFilter, setBarrioFilter] = useState('Todos');
  const [modalidadFilter, setModalidadFilter] = useState('Todos');

  // Modales de administración de Estadios y Canchas
  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [courtModalVenueId, setCourtModalVenueId] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  // Form Estadio
  const [vNombre, setVNombre] = useState('');
  const [vBarrio, setVBarrio] = useState('San Antonio de Padua');
  const [vDireccion, setVDireccion] = useState('');
  const [vWhatsapp, setVWhatsapp] = useState('');
  const [vAlias, setVAlias] = useState('');
  const [vDesc, setVDesc] = useState('');
  const [vServicios, setVServicios] = useState('Techada, Vestuarios, Bufet');

  // Form Cancha
  const [cNombre, setCNombre] = useState('');
  const [cModalidad, setCModalidad] = useState<Modalidad>('F5');
  const [cSuperficie, setCSuperficie] = useState('Sintético profesional');
  const [cTechada, setCTechada] = useState(true);
  const [cPrecio, setCPrecio] = useState(48000);

  const filteredVenues = useMemo(() => {
    return venues.filter((v) => {
      if (barrioFilter !== 'Todos' && v.barrio !== barrioFilter) return false;
      if (modalidadFilter !== 'Todos') {
        const hasMod = courts.some(
          (c) => c.venueId === v.id && c.modalidad === modalidadFilter
        );
        if (!hasMod) return false;
      }
      return true;
    });
  }, [venues, courts, barrioFilter, modalidadFilter]);

  async function handleCreateVenue(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createVenueAction({
        nombre: vNombre,
        barrio: vBarrio,
        direccion: vDireccion,
        whatsapp: vWhatsapp,
        aliasPago: vAlias,
        descripcion: vDesc,
        servicios: vServicios
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        horarioApertura: '16:00',
        horarioCierre: '00:00',
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('¡Estadio registrado! Ahora podés agregar sus canchas.');
        setVenueModalOpen(false);
        setVNombre('');
        setVDireccion('');
        setVDesc('');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateCourt(e: React.FormEvent) {
    e.preventDefault();
    if (!courtModalVenueId) return;
    setSaving(true);
    try {
      const res = await createCourtAction({
        venueId: courtModalVenueId,
        nombre: cNombre,
        modalidad: cModalidad,
        superficie: cSuperficie,
        techada: cTechada,
        iluminacion: true,
        precioHora: cPrecio,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('¡Cancha agregada al estadio con su grilla de turnos!');
        setCourtModalVenueId(null);
        setCNombre('');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Estadios, Canchas y Reserva de Turnos
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base mt-1">
            Elegí un día y un horario libre para abrir un turno o sumate a un
            partido abierto para completar la reserva de la cancha.
          </p>
        </div>

        <button
          onClick={() => {
            if (!currentUser) {
              onRequireAuth();
              return;
            }
            setVenueModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-emerald-500/40 text-emerald-300 font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Building2 className="w-4 h-4" /> Registrar Estadio / Complejo
        </button>
      </div>

      {/* Selector de Fecha + Filtros */}
      <div className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-4 space-y-4 shadow-xl">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
          {dates.map((d) => (
            <button
              key={d.iso}
              onClick={() => setSelectedDate(d.iso)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                selectedDate === d.iso
                  ? 'bg-emerald-500 text-pitch-950 border-emerald-400 shadow'
                  : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={barrioFilter}
              onChange={(e) => setBarrioFilter(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value="Todos">Todas las zonas</option>
              {ZONAS_OESTE.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
            <select
              value={modalidadFilter}
              onChange={(e) => setModalidadFilter(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value="Todos">Modalidad: Todas</option>
              <option value="F5">Fútbol 5</option>
              <option value="F7">Fútbol 7</option>
              <option value="F11">Fútbol 11</option>
            </select>
          </div>

          {/* Leyenda de estados de la grilla */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Libre
              (Crear turno)
            </span>
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Partido
              abierto (Sumarme)
            </span>
            <span className="flex items-center gap-1.5 text-zinc-400">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />{' '}
              Reservado / Completo
            </span>
          </div>
        </div>
      </div>

      {/* Listado de Estadios con sus Canchas y Grilla de Horarios */}
      <div className="space-y-5">
        {filteredVenues.map((venue) => {
          const venueCourts = courts.filter(
            (c) =>
              c.venueId === venue.id &&
              (modalidadFilter === 'Todos' || c.modalidad === modalidadFilter)
          );

          return (
            <div
              key={venue.id}
              className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5"
            >
              {/* Header Estadio */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg sm:text-xl font-extrabold text-white">
                      {venue.nombre}
                    </h3>
                    {venue.verificado && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Verificado
                      </span>
                    )}
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-0.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />{' '}
                      {venue.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-400 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
                    {venue.direccion} ({venue.barrio})
                  </p>
                  <p className="text-xs text-zinc-400 max-w-2xl">
                    {venue.descripcion}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {venue.servicios.map((srv) => (
                      <span
                        key={srv}
                        className="px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300"
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                  <div className="text-xs text-zinc-400 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
                    <span className="text-zinc-500">Alias para seña:</span>{' '}
                    <strong className="text-emerald-300">
                      {venue.aliasPago || 'A coordinar'}
                    </strong>
                  </div>
                  <button
                    onClick={() => {
                      if (!currentUser) {
                        onRequireAuth();
                        return;
                      }
                      setCourtModalVenueId(venue.id);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar cancha
                  </button>
                </div>
              </div>

              {/* Canchas y Grilla de Turnos */}
              {venueCourts.length > 0 ? (
                <div className="space-y-4">
                  {venueCourts.map((court) => {
                    const cupo =
                      court.modalidad === 'F5'
                        ? 10
                        : court.modalidad === 'F7'
                        ? 14
                        : 22;
                    const porJugador = Math.round(court.precioHora / cupo);

                    return (
                      <div
                        key={court.id}
                        className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-extrabold">
                              {court.modalidad}
                            </span>
                            <h4 className="text-sm font-bold text-white">
                              {court.nombre}
                            </h4>
                            <span className="text-xs text-zinc-500">
                              • {court.superficie} •{' '}
                              {court.techada ? 'Techada' : 'Descubierta'}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-300">
                            <strong className="text-white">
                              ${court.precioHora.toLocaleString('es-AR')}/h
                            </strong>{' '}
                            <span className="text-emerald-400">
                              (~${porJugador.toLocaleString('es-AR')} c/u)
                            </span>
                          </div>
                        </div>

                        {/* Grilla de horarios */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                          {HORARIOS_DISPONIBLES.map((hora) => {
                            const existing = matches.find(
                              (m) =>
                                m.courtId === court.id &&
                                m.fecha === selectedDate &&
                                m.horaInicio === hora &&
                                m.estado !== 'cancelado'
                            );

                            if (!existing) {
                              return (
                                <button
                                  key={hora}
                                  onClick={() =>
                                    onReserveSlot(court.id, selectedDate, hora)
                                  }
                                  className="p-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-500/25 border border-emerald-800/50 hover:border-emerald-400 text-left transition-all cursor-pointer group"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-extrabold text-white group-hover:text-emerald-300">
                                      {hora}
                                    </span>
                                    <Clock className="w-3 h-3 text-emerald-400" />
                                  </div>
                                  <p className="text-[10px] font-bold text-emerald-400 mt-1">
                                    Libre • Abrir
                                  </p>
                                </button>
                              );
                            }

                            const isOpen =
                              existing.estado === 'abierto' &&
                              existing.cupoOcupado < existing.cupoTotal;

                            if (isOpen) {
                              return (
                                <button
                                  key={hora}
                                  onClick={() => onSelectMatch(existing)}
                                  className="p-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-left transition-all cursor-pointer"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-extrabold text-amber-200">
                                      {hora}
                                    </span>
                                    <span className="text-[10px] font-extrabold text-amber-300">
                                      {existing.cupoOcupado}/
                                      {existing.cupoTotal}
                                    </span>
                                  </div>
                                  <p className="text-[10px] font-bold text-amber-300 mt-1">
                                    Sumarme →
                                  </p>
                                </button>
                              );
                            }

                            return (
                              <button
                                key={hora}
                                onClick={() => onSelectMatch(existing)}
                                className="p-2.5 rounded-xl bg-zinc-900/90 border border-red-900/40 text-left opacity-80 hover:opacity-100 transition-all cursor-pointer"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-zinc-400">
                                    {hora}
                                  </span>
                                  <CheckCircle2 className="w-3 h-3 text-red-400" />
                                </div>
                                <p className="text-[10px] font-semibold text-red-300/80 mt-1">
                                  Reservado
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 italic">
                  Todavía no hay canchas cargadas para esta modalidad en este
                  complejo.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Nuevo Estadio */}
      {venueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden my-auto fade-in">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-pitch-950/60">
              <h3 className="text-base font-extrabold text-white">
                Registrar nuevo Estadio / Complejo
              </h3>
              <button
                onClick={() => setVenueModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateVenue} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nombre del predio *
                </label>
                <input
                  type="text"
                  required
                  value={vNombre}
                  onChange={(e) => setVNombre(e.target.value)}
                  placeholder="Ej: Complejo Deportivo Merlo Norte"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Barrio / Zona
                  </label>
                  <select
                    value={vBarrio}
                    onChange={(e) => setVBarrio(e.target.value)}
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
                    WhatsApp del complejo
                  </label>
                  <input
                    type="text"
                    value={vWhatsapp}
                    onChange={(e) => setVWhatsapp(e.target.value)}
                    placeholder="54911..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Dirección exacta *
                  </label>
                  <input
                    type="text"
                    required
                    value={vDireccion}
                    onChange={(e) => setVDireccion(e.target.value)}
                    placeholder="Av. Libertador 1234"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Alias / CBU para señas
                  </label>
                  <input
                    type="text"
                    value={vAlias}
                    onChange={(e) => setVAlias(e.target.value)}
                    placeholder="MI.COMPLEJO.MP"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Servicios (separados por coma)
                </label>
                <input
                  type="text"
                  value={vServicios}
                  onChange={(e) => setVServicios(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={vDesc}
                  onChange={(e) => setVDesc(e.target.value)}
                  placeholder="Contá detalles del césped, estacionamiento, bufet..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Guardar Estadio
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nueva Cancha */}
      {courtModalVenueId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden fade-in">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-pitch-950/60">
              <h3 className="text-base font-extrabold text-white">
                Agregar Cancha / Espacio
              </h3>
              <button
                onClick={() => setCourtModalVenueId(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCourt} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nombre de la cancha *
                </label>
                <input
                  type="text"
                  required
                  value={cNombre}
                  onChange={(e) => setCNombre(e.target.value)}
                  placeholder="Ej: Cancha 3 — F5 Techada"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Modalidad
                  </label>
                  <select
                    value={cModalidad}
                    onChange={(e) =>
                      setCModalidad(e.target.value as Modalidad)
                    }
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="F5">Fútbol 5 (10 jug.)</option>
                    <option value="F7">Fútbol 7 (14 jug.)</option>
                    <option value="F11">Fútbol 11 (22 jug.)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Precio por hora ($)
                  </label>
                  <input
                    type="number"
                    min={5000}
                    step={1000}
                    value={cPrecio}
                    onChange={(e) => setCPrecio(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Superficie
                </label>
                <input
                  type="text"
                  value={cSuperficie}
                  onChange={(e) => setCSuperficie(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cTechada}
                  onChange={(e) => setCTechada(e.target.checked)}
                  className="accent-emerald-500"
                />
                Cancha techada
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Guardar Cancha
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
