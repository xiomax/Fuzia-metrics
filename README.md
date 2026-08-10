# FUZIA · Panel de Métricas v3.6

## Setup rápido

### 1. Supabase
1. supabase.com → nuevo proyecto → SQL Editor:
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
2. Storage → New bucket → `videos` → Public: SÍ (para player + scrubber)
3. Copiar Project URL + publishable key

### 2. Anthropic API key
console.anthropic.com → API Keys → crear → guardar como `ANTHROPIC_API_KEY` en Vercel (sin VITE_ adelante, es server-side).

### 3. Vercel
Env vars:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `ANTHROPIC_API_KEY`

Deploy.

## Novedades v3.6 (Tanda 2 · Nivel 2 + Diseño)

### Diseño
- Tipografía nueva: Barlow Condensed (display), Inter (body), JetBrains Mono (numérico) desde Google Fonts
- Sistema de color por categoría — cada categoría tiene un acento propio y stripe a la izquierda de las cards
- SNDBX ahora usa su color oficial verde slime #35FE21
- Motion: números animados con count-up, segment bars con fill en cascada, transiciones de vista
- Focus visible accesible, reduced-motion respetado
- Hoja de estilos de impresión para exportar PDF

### Features
- **Pre-flight check**: toggle en el form. Analiza rápido (4 frames, skipea audio/cortes) y da veredicto GO / REVISAR / NO PUBLICAR con arreglo rápido si aplica.
- **Re-análisis / versionado**: botón "Nueva versión" en detail; guarda `versionOf` que vincula ambas piezas; botón "Comparar con anterior" abre vista dedicada con radares superpuestos, delta por métrica y resumen narrativo.
- **Exportar PDF**: botón que usa `window.print()` con hoja de estilo propia — header con logo FUZIA, oculta nav/video/audio, imprime en A4.
- **Cliente como tag group**: nuevo grupo "Cliente" en los tags. Sección "Por cliente" en el Studio Dashboard con historial agregado, promedio y última pieza por cliente.

### Estados y voz
- Empty states con voz de marca (biblioteca vacía, sin resultados de filtro, etc.)

## Local dev
```bash
npm install
cp .env.example .env.local
vercel dev  # requiere: npm i -g vercel
```
