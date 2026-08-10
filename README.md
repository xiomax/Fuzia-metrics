# FUZIA · Panel de Métricas v3.4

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
3. Crear un bucket público llamado `videos` en Storage
   (Storage → New bucket → nombre "videos" → Public bucket: SÍ)
   Sin este bucket la app funciona pero los videos no quedan guardados
   para reproducir/scrubbear después.
4. Copiar Project URL + publishable key (Settings → API Keys)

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

## Novedades v3.4 (Tanda 2)
- Tipos de pieza: Video / Gráfica / Audio (audio en próximamente)
- Piezas gráficas analizadas con métricas propias (composición, color & tipografía)
- Categorías rediseñadas + sistema de tags con grupos
- Menú lateral (Biblioteca / Dashboard del estudio / Cambio de usuario)
- Dashboard del estudio: KPIs, tendencia, métricas débiles, top/bottom, autores
- "Más allá del video" — botón en el Dashboard que analiza patrones cruzando toda la biblioteca (una llamada única, cacheada)
- Logo FUZIA en header + pantalla de inicio
- Compatibilidad hacia atrás con piezas viejas (usan pieceType inferido)

## Probar local antes de deployar

```bash
npm install
cp .env.example .env.local   # completar con tus valores reales
npm run dev
```

Para que `/api/analyze` funcione en local necesitás `vercel dev` en vez de
`npm run dev` (o el CLI de Vercel: `npm i -g vercel`, después `vercel dev`).
