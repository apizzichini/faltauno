'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowLeftRight,
  Copy,
  Scale,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  MatchBooking,
  Posicion,
  PublicUserProfile,
} from '@/types/faltauno';

interface TacticalBoardModalProps {
  match: MatchBooking | null;
  users: PublicUserProfile[];
  onClose: () => void;
}

interface BoardPlayer {
  id: string;
  nombre: string;
  apodo: string;
  posicion: Posicion;
  rating: number;
  team: 'claro' | 'oscuro';
  esInvitado?: boolean;
}

function positionWeight(pos: Posicion): number {
  if (pos === 'Arquero') return 0;
  if (pos === 'Defensor') return 1;
  if (pos === 'Mediocampista') return 2;
  if (pos === 'Delantero') return 3;
  return 2;
}

function buildPlayersFromMatch(
  match: MatchBooking,
  users: PublicUserProfile[]
): BoardPlayer[] {
  const list: BoardPlayer[] = [];

  for (const p of match.participants) {
    const profile = users.find((u) => u.id === p.userId);
    list.push({
      id: p.id,
      nombre: p.nombre,
      apodo: p.apodo || p.nombre.split(' ')[0],
      posicion: p.posicion,
      rating: profile?.ratingNivel ?? 4.3,
      team: 'claro',
    });

    // Expande amigos/invitados para llenar la cancha visualmente hasta el cupo del partido
    const guestsToShow = Math.min(
      p.invitadosCount || 0,
      Math.max(0, match.cupoTotal - list.length)
    );
    const defaultPositions: Posicion[] = [
      'Defensor',
      'Mediocampista',
      'Delantero',
      'Arquero',
    ];
    for (let i = 0; i < guestsToShow; i++) {
      list.push({
        id: `${p.id}-inv-${i}`,
        nombre: `Amigo ${i + 1} (${p.apodo || p.nombre.split(' ')[0]})`,
        apodo: `Inv.${i + 1}`,
        posicion: defaultPositions[(i + list.length) % defaultPositions.length],
        rating: profile?.ratingNivel
          ? Math.round((profile.ratingNivel - 0.1 + (i % 2) * 0.2) * 10) / 10
          : 4.2,
        team: 'oscuro',
        esInvitado: true,
      });
    }
  }

  return balanceTeams(list.slice(0, match.cupoTotal));
}

function balanceTeams(players: BoardPlayer[]): BoardPlayer[] {
  // Separa arqueros primero para repartir uno por equipo
  const keepers = players
    .filter((p) => p.posicion === 'Arquero')
    .sort((a, b) => b.rating - a.rating);
  const outfield = players
    .filter((p) => p.posicion !== 'Arquero')
    .sort((a, b) => b.rating - a.rating);

  const claro: BoardPlayer[] = [];
  const oscuro: BoardPlayer[] = [];
  let sumClaro = 0;
  let sumOscuro = 0;

  keepers.forEach((k, idx) => {
    if (idx % 2 === 0) {
      claro.push({ ...k, team: 'claro' });
      sumClaro += k.rating;
    } else {
      oscuro.push({ ...k, team: 'oscuro' });
      sumOscuro += k.rating;
    }
  });

  // Reparte jugadores de campo equilibrando cantidad y nivel real
  for (const p of outfield) {
    const pickClaro =
      claro.length < oscuro.length
        ? true
        : oscuro.length < claro.length
        ? false
        : sumClaro <= sumOscuro;

    if (pickClaro) {
      claro.push({ ...p, team: 'claro' });
      sumClaro += p.rating;
    } else {
      oscuro.push({ ...p, team: 'oscuro' });
      sumOscuro += p.rating;
    }
  }

  return [...claro, ...oscuro];
}

function shuffleTeams(players: BoardPlayer[]): BoardPlayer[] {
  const arr = [...players];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const half = Math.ceil(arr.length / 2);
  return arr.map((p, idx) => ({
    ...p,
    team: idx < half ? 'claro' : 'oscuro',
  }));
}

/**
 * Calcula coordenadas (x%, y%) realistas sobre una cancha horizontal
 * Equipo Claro: mitad izquierda (x: 7% -> 44%) atacando hacia la derecha
 * Equipo Oscuro: mitad derecha (x: 93% -> 56%) atacando hacia la izquierda
 */
function layoutTeamOnPitch(
  teamPlayers: BoardPlayer[],
  side: 'claro' | 'oscuro'
): Array<BoardPlayer & { x: number; y: number }> {
  const sorted = [...teamPlayers].sort(
    (a, b) => positionWeight(a.posicion) - positionWeight(b.posicion)
  );

  // Agrupa en líneas tácticas: GK, DEF, MID, FWD
  const lines: Record<number, BoardPlayer[]> = { 0: [], 1: [], 2: [], 3: [] };
  for (const p of sorted) {
    const w = positionWeight(p.posicion);
    lines[w].push(p);
  }

  // Si un equipo no tiene arquero asignado, se reequilibra visualmente usando las líneas ocupadas
  const xMapClaro = [7.5, 20, 32, 42.5];
  const xMapOscuro = [92.5, 80, 68, 57.5];

  const placed: Array<BoardPlayer & { x: number; y: number }> = [];

  for (const key of [0, 1, 2, 3]) {
    const group = lines[key];
    if (group.length === 0) continue;
    const xBase = side === 'claro' ? xMapClaro[key] : xMapOscuro[key];

    group.forEach((p, idx) => {
      const count = group.length;
      let y = 50;
      if (count === 1) {
        y = 50;
      } else if (count === 2) {
        y = idx === 0 ? 31 : 69;
      } else if (count === 3) {
        y = idx === 0 ? 20 : idx === 1 ? 50 : 80;
      } else if (count === 4) {
        y = [15, 38, 62, 85][idx];
      } else {
        const margin = 12;
        const step = (100 - margin * 2) / (count - 1);
        y = margin + step * idx;
      }

      // Pequeño escalonamiento horizontal si hay muchos jugadores en la misma línea
      const stagger =
        count >= 4 ? (idx % 2 === 0 ? (side === 'claro' ? -2 : 2) : side === 'claro' ? 2 : -2) : 0;

      placed.push({ ...p, x: xBase + stagger, y });
    });
  }

  return placed;
}

export default function TacticalBoardModal({
  match,
  users,
  onClose,
}: TacticalBoardModalProps) {
  const [players, setPlayers] = useState<BoardPlayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    if (match) {
      setPlayers(buildPlayersFromMatch(match, users));
      setSelectedId(null);
      setDraggedId(null);
    }
  }, [match, users]);

  const claroPlayers = useMemo(
    () => players.filter((p) => p.team === 'claro'),
    [players]
  );
  const oscuroPlayers = useMemo(
    () => players.filter((p) => p.team === 'oscuro'),
    [players]
  );

  const avgClaro = useMemo(
    () =>
      claroPlayers.length
        ? claroPlayers.reduce((a, b) => a + b.rating, 0) / claroPlayers.length
        : 0,
    [claroPlayers]
  );
  const avgOscuro = useMemo(
    () =>
      oscuroPlayers.length
        ? oscuroPlayers.reduce((a, b) => a + b.rating, 0) / oscuroPlayers.length
        : 0,
    [oscuroPlayers]
  );

  const diff = Math.abs(avgClaro - avgOscuro);
  const balanceLabel =
    diff <= 0.15
      ? '¡Equipos súper parejos!'
      : diff <= 0.35
      ? 'Muy equilibrados'
      : 'Desbalanceado — probá rearmar';

  const placedClaro = useMemo(
    () => layoutTeamOnPitch(claroPlayers, 'claro'),
    [claroPlayers]
  );
  const placedOscuro = useMemo(
    () => layoutTeamOnPitch(oscuroPlayers, 'oscuro'),
    [oscuroPlayers]
  );

  if (!match) return null;

  function swapPlayers(idA: string, idB: string) {
    if (idA === idB) return;
    setPlayers((prev) => {
      const a = prev.find((p) => p.id === idA);
      const b = prev.find((p) => p.id === idB);
      if (!a || !b) return prev;
      return prev.map((p) => {
        if (p.id === idA) return { ...p, team: b.team };
        if (p.id === idB) return { ...p, team: a.team };
        return p;
      });
    });
    toast.success('¡Jugadores intercambiados!');
  }

  function movePlayerToTeam(id: string, targetTeam: 'claro' | 'oscuro') {
    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, team: targetTeam } : p))
    );
  }

  function handlePlayerClick(id: string) {
    if (!selectedId) {
      setSelectedId(id);
      return;
    }
    if (selectedId === id) {
      setSelectedId(null);
      return;
    }
    swapPlayers(selectedId, id);
    setSelectedId(null);
  }

  function handleCopyWhatsApp() {
    if (!match) return;
    const text = [
      `⚽ *${match.modalidad} en ${match.venueNombre}* (${match.fecha} ${match.horaInicio}hs)`,
      `⚖️ Balance: ${avgClaro.toFixed(1)}★ vs ${avgOscuro.toFixed(1)}★ (${balanceLabel})`,
      '',
      `⚪ *EQUIPO CLARO (${claroPlayers.length}):*`,
      ...claroPlayers.map((p) => `• ${p.nombre} (${p.posicion})`),
      '',
      `🟢 *EQUIPO OSCURO (${oscuroPlayers.length}):*`,
      ...oscuroPlayers.map((p) => `• ${p.nombre} (${p.posicion})`),
    ].join('\n');

    navigator.clipboard?.writeText(text);
    toast.success('¡Formación copiada! Pegala directo en el grupo de WhatsApp.');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-5xl bg-[#0a130f] border border-emerald-500/40 rounded-3xl shadow-2xl overflow-hidden my-auto fade-in">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-800/90 flex items-center justify-between gap-3 bg-pitch-950/80">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-[11px] font-black uppercase">
                Pizarra Táctica • {match.modalidad}
              </span>
              <span className="text-xs text-zinc-400">
                {match.fecha} • {match.horaInicio}hs
              </span>
            </div>
            <h3 className="text-base sm:text-xl font-black text-white mt-0.5">
              {match.venueNombre} — Armador de Equipos Parejos
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Barra superior de balance + acciones */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2 bg-white/10 border border-white/25 rounded-xl px-3 py-1.5">
                <span className="w-3 h-3 rounded-full bg-white shadow" />
                <span className="font-bold text-white">Claro</span>
                <span className="text-amber-300 font-black">
                  {avgClaro.toFixed(1)}★
                </span>
                <span className="text-zinc-400 text-[11px]">
                  ({claroPlayers.length})
                </span>
              </div>
              <ArrowLeftRight className="w-4 h-4 text-zinc-500" />
              <div className="flex items-center gap-2 bg-emerald-950/70 border border-emerald-500/40 rounded-xl px-3 py-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500 shadow" />
                <span className="font-bold text-emerald-200">Oscuro</span>
                <span className="text-amber-300 font-black">
                  {avgOscuro.toFixed(1)}★
                </span>
                <span className="text-zinc-400 text-[11px]">
                  ({oscuroPlayers.length})
                </span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                  diff <= 0.15
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : diff <= 0.35
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-red-500/20 text-red-300'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                {balanceLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPlayers((prev) => balanceTeams(prev));
                  setSelectedId(null);
                  toast.success('¡Equipos equilibrados por Nivel Real!');
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Armar parejos (Auto)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlayers((prev) => shuffleTeams(prev));
                  setSelectedId(null);
                  toast.info('Equipos mezclados al azar.');
                }}
                className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" /> Mezclar
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-emerald-700/50 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copiar WhatsApp
              </button>
            </div>
          </div>

          <p className="text-[11px] sm:text-xs text-zinc-400 text-center">
            💡 <strong className="text-zinc-200">Intercambiar jugadores:</strong>{' '}
            arrastrá una ficha hacia el otro equipo o encima de otro jugador
            (en celular, <strong className="text-emerald-300">tocá uno y luego otro</strong>).
          </p>

          {/* ===================================================== */}
          {/* CANCHA DE FÚTBOL REALISTA CON FRANGAS Y LÍNEAS NÍTIDAS */}
          {/* ===================================================== */}
          <div
            className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden border-[3px] border-white/80 shadow-[0_0_40px_rgba(16,185,129,0.2)] select-none"
            style={{
              background:
                'repeating-linear-gradient(90deg, #0f6b3d 0%, #0f6b3d 10%, #0c5a33 10%, #0c5a33 20%)',
            }}
          >
            {/* Zonas de drop para arrastrar de una mitad a otra */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedId) {
                  movePlayerToTeam(draggedId, 'claro');
                  setDraggedId(null);
                }
              }}
              className="absolute inset-y-0 left-0 w-1/2 z-0"
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedId) {
                  movePlayerToTeam(draggedId, 'oscuro');
                  setDraggedId(null);
                }
              }}
              className="absolute inset-y-0 right-0 w-1/2 z-0"
            />

            {/* Líneas oficiales de la cancha */}
            <div className="absolute inset-2.5 sm:inset-4 border-2 border-white/75 rounded-sm pointer-events-none">
              {/* Línea de mitad de cancha */}
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-white/75" />
              {/* Círculo central */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 sm:w-32 sm:h-32 rounded-full border-2 border-white/75" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white/90" />

              {/* Área grande izquierda */}
              <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[17%] h-[56%] border-2 border-l-0 border-white/75" />
              {/* Área chica izquierda */}
              <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[6.5%] h-[28%] border-2 border-l-0 border-white/75" />
              {/* Punto penal izquierdo */}
              <div className="absolute top-1/2 left-[12%] -translate-y-1/2 w-2 h-2 rounded-full bg-white/85" />

              {/* Área grande derecha */}
              <div className="absolute top-1/2 right-0 -translate-y-1/2 w-[17%] h-[56%] border-2 border-r-0 border-white/75" />
              {/* Área chica derecha */}
              <div className="absolute top-1/2 right-0 -translate-y-1/2 w-[6.5%] h-[28%] border-2 border-r-0 border-white/75" />
              {/* Punto penal derecho */}
              <div className="absolute top-1/2 right-[12%] -translate-y-1/2 w-2 h-2 rounded-full bg-white/85" />

              {/* Etiquetas de lados */}
              <span className="absolute top-2 left-3 text-[10px] sm:text-xs font-black uppercase tracking-wider text-white/80 drop-shadow">
                ⚪ Eq. Claro →
              </span>
              <span className="absolute top-2 right-3 text-[10px] sm:text-xs font-black uppercase tracking-wider text-emerald-200/90 drop-shadow">
                ← Eq. Oscuro 🟢
              </span>
            </div>

            {/* Arcos exteriores sutiles */}
            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-2.5 sm:w-4 h-[18%] bg-white/15 border-2 border-l-0 border-white/80 pointer-events-none" />
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-2.5 sm:w-4 h-[18%] bg-white/15 border-2 border-r-0 border-white/80 pointer-events-none" />

            {/* Fichas de jugadores posicionadas */}
            {[...placedClaro, ...placedOscuro].map((p) => {
              const isClaro = p.team === 'claro';
              const isSelected = selectedId === p.id;
              const shortPos =
                p.posicion === 'Arquero'
                  ? 'ARQ'
                  : p.posicion === 'Defensor'
                  ? 'DEF'
                  : p.posicion === 'Mediocampista'
                  ? 'MED'
                  : p.posicion === 'Delantero'
                  ? 'DEL'
                  : 'JUG';

              return (
                <button
                  key={p.id}
                  type="button"
                  draggable
                  onDragStart={() => setDraggedId(p.id)}
                  onDragEnd={() => setDraggedId(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.stopPropagation();
                    if (draggedId && draggedId !== p.id) {
                      swapPlayers(draggedId, p.id);
                    }
                    setDraggedId(null);
                  }}
                  onClick={() => handlePlayerClick(p.id)}
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  title={`${p.nombre} • ${p.posicion} • ${p.rating.toFixed(1)}★`}
                  className={`absolute z-10 flex flex-col items-center cursor-grab active:cursor-grabbing transition-transform duration-200 hover:scale-110 ${
                    isSelected ? 'scale-115 z-20' : ''
                  }`}
                >
                  {/* Camiseta / Ficha circular */}
                  <div
                    className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full flex flex-col items-center justify-center shadow-xl border-2 transition-all ${
                      isSelected
                        ? 'ring-4 ring-amber-400 scale-105'
                        : ''
                    } ${
                      isClaro
                        ? 'bg-white text-pitch-950 border-zinc-200'
                        : 'bg-[#081a13] text-emerald-300 border-emerald-400'
                    }`}
                  >
                    <span className="text-[9px] sm:text-[10px] font-black leading-none">
                      {shortPos}
                    </span>
                    <span
                      className={`text-[9px] sm:text-[10px] font-extrabold leading-none mt-0.5 ${
                        isClaro ? 'text-amber-600' : 'text-amber-300'
                      }`}
                    >
                      {p.rating.toFixed(1)}★
                    </span>
                  </div>

                  {/* Nombre debajo de la ficha */}
                  <span className="mt-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[9px] sm:text-[10px] font-bold text-white whitespace-nowrap max-w-[78px] sm:max-w-[96px] truncate shadow">
                    {p.apodo}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Listas compactas debajo de la cancha */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-zinc-950 border border-white/15 rounded-2xl p-3.5 space-y-2">
              <h4 className="font-black text-white flex items-center justify-between">
                <span>⚪ Equipo Claro ({claroPlayers.length})</span>
                <span className="text-amber-300">
                  Prom. {avgClaro.toFixed(1)}★
                </span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {claroPlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => movePlayerToTeam(p.id, 'oscuro')}
                    title="Clic para pasar al Equipo Oscuro"
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-emerald-900/60 border border-white/15 text-zinc-100 font-semibold cursor-pointer transition-colors"
                  >
                    {p.apodo}{' '}
                    <span className="text-zinc-400">({p.posicion.slice(0, 3)})</span>{' '}
                    →
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-zinc-950 border border-emerald-500/30 rounded-2xl p-3.5 space-y-2">
              <h4 className="font-black text-emerald-300 flex items-center justify-between">
                <span>🟢 Equipo Oscuro ({oscuroPlayers.length})</span>
                <span className="text-amber-300">
                  Prom. {avgOscuro.toFixed(1)}★
                </span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {oscuroPlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => movePlayerToTeam(p.id, 'claro')}
                    title="Clic para pasar al Equipo Claro"
                    className="px-2.5 py-1 rounded-lg bg-emerald-950/60 hover:bg-white/15 border border-emerald-700/40 text-emerald-200 font-semibold cursor-pointer transition-colors"
                  >
                    ← {p.apodo}{' '}
                    <span className="text-emerald-400/70">
                      ({p.posicion.slice(0, 3)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
