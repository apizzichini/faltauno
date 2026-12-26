# Guía Paso a Paso: Conectar Falta Uno con Google Sheets (Prueba Piloto)

Esta aplicación funciona con el mismo patrón que **HubLab UNTREF**:
- **Sin credenciales cargadas**: corre automáticamente en **Modo Piloto Local** (guarda todo en `.faltauno-pilot-db.json` para que pruebes usuarios, estadios, canchas, turnos, reservas y calificaciones desde el primer segundo).
- **Con credenciales de Google Sheets**: pasa automáticamente a guardar y leer todo en tiempo real desde tu planilla de Google.
- **Migración futura a Supabase**: toda la lectura/escritura está centralizada en `src/lib/dataStore.ts`, así que cuando termines la prueba piloto solo reemplazamos ese adaptador sin tocar el diseño ni la lógica de pantallas.

---

## Paso 1: Crear la planilla de Google
1. Entrá a [Google Sheets](https://sheets.google.com) y creá una planilla en blanco llamada **`Falta Uno - Base Piloto`**.
2. Copiá el **ID de la planilla** desde la URL:
   `https://docs.google.com/spreadsheets/d/ACA_ESTA_EL_ID/edit`

## Paso 2: Compartir con tu Cuenta de Servicio de Google
*(Podés reutilizar la misma Service Account que ya creaste para HubLab UNTREF o crear una nueva en Google Cloud Console con la API de Google Sheets habilitada).*
1. En tu planilla, hacé clic en **Compartir**.
2. Pegá el email de tu Service Account (ej. `faltauno@tu-proyecto.iam.gserviceaccount.com`) con permiso de **Editor**.

## Paso 3: Configurar `.env.local`
Creá el archivo `.env.local` en la raíz de `FALTA UNO` (podés copiar `.env.example`):

```env
NEXT_PUBLIC_APP_NAME="Falta Uno"
JWT_SECRET="una-clave-larga-y-secreta-para-las-sesiones"

GOOGLE_SHEET_ID="TU_ID_DE_PLANILLA"
GOOGLE_CLIENT_EMAIL="tu-service-account@tu-proyecto.iam.gserviceaccount.com"
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nTU_CLAVE_PRIVADA\n-----END PRIVATE KEY-----\n"
```

## Paso 4: Inicializar automáticamente las 7 pestañas
Corré este comando en la carpeta `FALTA UNO`:

```bash
npm run sheets:init
```

Ese script creará automáticamente las 7 pestañas con sus columnas exactas:
1. `Usuarios` (cuentas de jugadores y complejos, contraseñas hasheadas y reputación)
2. `Estadios` (complejos deportivos de Zona Oeste)
3. `Canchas` (espacios F5 / F7 / F11 con precio por hora)
4. `Partidos` (turnos/partidos que forman la reserva de cada cancha)
5. `Inscripciones` (jugadores e invitados anotados en cada turno + estado de seña/pago)
6. `Calificaciones` (Nivel Real, Puntualidad y Conducta/Fair Play post-partido)
7. `Disponibilidad` (bolsa de jugadores libres para invitar)

¡Listo! Reiniciá `npm run dev` y el indicador superior pasará automáticamente de **Piloto Local** a **Google Sheets Activo**.
