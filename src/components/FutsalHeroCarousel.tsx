'use client';

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  Plus,
  Trophy,
  Users,
} from 'lucide-react';

interface FutsalHeroCarouselProps {
  activeMatchesCount: number;
  urgentCount: number;
  totalPlayers: number;
  totalVenues: number;
  totalCourts: number;
  onOpenPublish: (mode: 'partido' | 'grupo') => void;
  onGoToCanchas: () => void;
  onGoToProde: () => void;
}

interface Slide {
  id: string;
  image: string;
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
  primaryLabel: string;
  primaryIcon: React.ReactNode;
  primaryAction: 'publish' | 'canchas' | 'prode';
  secondaryLabel: string;
  secondaryAction: 'canchas' | 'grupo' | 'publish';
}

const SLIDES: Slide[] = [
  {
    id: 'slide-1',
    image: '/banners/futsal-hero-1.jpg',
    badge: 'Zona Oeste • Padua, Ituzaingó, Castelar, Merlo y Morón',
    titlePrefix: 'Armá tu partido.',
    titleHighlight: 'Completá la cancha.',
    description:
      'Sumate solo o con amigos a partidos reales de F5, F7 y F11 cerca tuyo. Reservá turnos colaborativos y jugá con gente verificada.',
    primaryLabel: 'Abrir un turno ahora',
    primaryIcon: <Plus className="w-4 h-4 stroke-[3]" />,
    primaryAction: 'publish',
    secondaryLabel: 'Ver canchas libres',
    secondaryAction: 'canchas',
  },
  {
    id: 'slide-2',
    image: '/banners/futsal-hero-2.jpg',
    badge: 'Estadios Verificados • Grilla en tiempo real',
    titlePrefix: '¿Te falta arquero',
    titleHighlight: 'o un defensor?',
    description:
      'Explorá jugadores libres hoy por barrio, posición, Nivel Real y conducta Fair Play. Invitalos por WhatsApp en 1 clic.',
    primaryLabel: 'Ver canchas libres',
    primaryIcon: <MapPin className="w-4 h-4" />,
    primaryAction: 'canchas',
    secondaryLabel: 'Sumar mi grupo armado',
    secondaryAction: 'grupo',
  },
  {
    id: 'slide-3',
    image: '/banners/futsal-hero-3.jpg',
    badge: 'Nuevo • Sistema "Todos Ganan" + Prode',
    titlePrefix: 'Jugá, pronosticá',
    titleHighlight: 'y sumá premios.',
    description:
      'Acertá el marcador y el MVP en el Prode. Acá suma el ganador (+20 pts), suma el perdedor (+8 pts Garra) y todos compiten en el Ranking.',
    primaryLabel: 'Ir al Prode & Ranking',
    primaryIcon: <Trophy className="w-4 h-4" />,
    primaryAction: 'prode',
    secondaryLabel: 'Publicar mi partido',
    secondaryAction: 'publish',
  },
];

export default function FutsalHeroCarousel({
  activeMatchesCount,
  urgentCount,
  totalPlayers,
  totalVenues,
  totalCourts,
  onOpenPublish,
  onGoToCanchas,
  onGoToProde,
}: FutsalHeroCarouselProps) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused]);

  const prevSlide = () =>
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const nextSlide = () => setCurrent((prev) => (prev + 1) % SLIDES.length);

  function triggerAction(action: Slide['primaryAction'] | Slide['secondaryAction']) {
    if (action === 'publish') onOpenPublish('partido');
    else if (action === 'grupo') onOpenPublish('grupo');
    else if (action === 'canchas') onGoToCanchas();
    else if (action === 'prode') onGoToProde();
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-3xl border border-emerald-500/35 shadow-2xl min-h-[380px] sm:min-h-[430px] flex flex-col justify-between bg-[#07130e] group"
    >
      {/* Imágenes de fondo con transición suave */}
      {SLIDES.map((slide, idx) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            idx === current ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.image}
            alt={slide.titlePrefix}
            className={`w-full h-full object-cover object-center brightness-110 contrast-[1.05] saturate-[1.1] transition-transform duration-[6000ms] ease-out ${
              idx === current ? 'scale-105' : 'scale-100'
            }`}
          />
          {/* Gradientes suaves para mostrar las fotos claras y mantener texto legible */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#04100b]/75 via-[#06150f]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#04100b]/65 via-transparent to-transparent" />
        </div>
      ))}

      {/* Contenido del slide activo */}
      <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-2xl space-y-5 flex-1 flex flex-col justify-center">
        <div
          key={SLIDES[current].id}
          className="space-y-4 fade-in"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 backdrop-blur-sm border border-emerald-400/35 text-emerald-200 text-[11px] sm:text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {SLIDES[current].badge}
          </span>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.06] drop-shadow-lg">
            {SLIDES[current].titlePrefix}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300">
              {SLIDES[current].titleHighlight}
            </span>
          </h2>

          <p className="text-zinc-200/95 text-sm sm:text-base max-w-xl leading-relaxed drop-shadow">
            {SLIDES[current].description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => triggerAction(SLIDES[current].primaryAction)}
              className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-pitch-950 font-black text-sm transition-all flex items-center gap-2 shadow-xl shadow-black/50 cursor-pointer"
            >
              {SLIDES[current].primaryIcon}
              {SLIDES[current].primaryLabel}
            </button>
            <button
              onClick={() => triggerAction(SLIDES[current].secondaryAction)}
              className="px-5 py-3 rounded-2xl bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-emerald-300" />
              {SLIDES[current].secondaryLabel}
            </button>
          </div>
        </div>
      </div>

      {/* Flechas laterales */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Banner anterior"
        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-emerald-500/80 border border-white/15 text-white hover:text-pitch-950 flex items-center justify-center backdrop-blur-sm opacity-70 sm:opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={nextSlide}
        aria-label="Siguiente banner"
        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-emerald-500/80 border border-white/15 text-white hover:text-pitch-950 flex items-center justify-center backdrop-blur-sm opacity-70 sm:opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Franja inferior: Stats en vivo + Controles de slide */}
      <div className="relative z-10 px-6 sm:px-8 lg:px-10 pb-5 pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
          <div className="bg-black/55 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5">
            <span className="text-sm font-black text-white mr-1.5">
              {activeMatchesCount}
            </span>
            <span className="text-[11px] text-zinc-300">Partidos activos</span>
          </div>
          <div className="bg-black/55 backdrop-blur-md border border-amber-500/30 rounded-xl px-3 py-1.5 flex items-center gap-1">
            <span className="text-sm font-black text-amber-300">
              {urgentCount}
            </span>
            {urgentCount > 0 && <Flame className="w-3.5 h-3.5 text-amber-400" />}
            <span className="text-[11px] text-zinc-300 ml-0.5">¡Falta 1!</span>
          </div>
          <div className="bg-black/55 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5">
            <span className="text-sm font-black text-emerald-300 mr-1.5">
              {totalPlayers}
            </span>
            <span className="text-[11px] text-zinc-300">Jugadores</span>
          </div>
          <div className="bg-black/55 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5">
            <span className="text-sm font-black text-white mr-1">
              {totalVenues}
            </span>
            <span className="text-[11px] text-zinc-300">
              Estadios ({totalCourts})
            </span>
          </div>
        </div>

        {/* Dots interactivos */}
        <div className="flex items-center gap-2 self-center sm:self-auto">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrent(idx)}
              aria-label={`Ir al banner ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === current
                  ? 'w-8 bg-emerald-400 shadow-lg shadow-emerald-500/50'
                  : 'w-2.5 bg-white/35 hover:bg-white/65'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
