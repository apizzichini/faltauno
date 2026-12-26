# ⚽ Falta Uno — Zona Oeste GBA

Aplicación web en **Next.js (App Router) + TypeScript + Tailwind CSS v4** para buscar partidos, invitar jugadores con reputación real y reservar turnos colaborativos en canchas y estadios de Zona Oeste (San Antonio de Padua, Ituzaingó, Castelar, Merlo, Morón y más).

## Cómo iniciar en local

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) en tu navegador.

## Modos de Base de Datos

1. **Modo Piloto Local (por defecto sin `.env.local`)**:
   Todos los usuarios registrados, estadios, canchas, turnos, reservas e inscripciones se guardan en `.faltauno-pilot-db.json` para que puedas probar toda la experiencia al instante.
2. **Google Sheets (Prueba Piloto en la nube)**:
   Seguí la guía en [`docs/GOOGLE_SHEETS_SETUP.md`](./docs/GOOGLE_SHEETS_SETUP.md) y ejecutá:
   ```bash
   npm run sheets:init
   ```
3. **Migración futura a Supabase**:
   Toda la capa de datos está aislada en `src/lib/dataStore.ts` para migrar a PostgreSQL / Supabase sin reescribir la interfaz.
