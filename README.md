# FUZIA · Panel de Métricas v3.2

## Qué necesitás antes de deployar

### 1. Supabase (guarda las piezas — biblioteca compartida Matt/Juli)
1. Crear cuenta gratis en supabase.com, crear un proyecto
2. SQL Editor → correr:
```sql
create table entries (
  key text primary key,
  value text not null,
  updated_at timestamptz default now()
);
alter table entries enable row level security;
create policy "public read/write" on entries
  for all using (true) with check (true);
```
3. Copiar Project URL + anon public key (Settings → API)

### 2. Anthropic API key
1. console.anthropic.com → API Keys → crear una
2. **Nunca la pegues en el código ni en variables VITE_** — esas quedan
   visibles en el navegador. Va como `ANTHROPIC_API_KEY` (sin prefijo VITE_)
   en las env vars de Vercel, porque la usa `api/analyze.js`, que corre
   server-side.

## Deploy en Vercel

1. Subir esta carpeta a un repo de GitHub (o `vercel` CLI directo sin git)
2. Importar el repo en vercel.com
3. En Project Settings → Environment Variables, agregar:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY` (sin VITE_ — esta es server-side only)
4. Deploy

## Probar local antes de deployar

```bash
npm install
cp .env.example .env.local   # completar con tus valores reales
npm run dev
```

Para que `/api/analyze` funcione en local necesitás `vercel dev` en vez de
`npm run dev` (o el CLI de Vercel: `npm i -g vercel`, después `vercel dev`).

## Nota sobre el análisis de video

El pipeline (extracción de frames, audio, detección de cortes) corre
100% en el navegador del usuario — no en el servidor. Esto significa:
- No hay límite de servidor por el tamaño del video (el límite de 100MB
  es arbitrario, lo podés subir en el código si querés)
- Depende del navegador de quien lo usa poder decodificar el codec del
  video (H.264/AAC anda siempre; HEVC puede fallar en algunos navegadores)
- Correr esto en producción (fuera del preview de Claude) resuelve el
  problema de sandbox que vieron con Story.mp4

