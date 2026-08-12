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
2. Storage → New bucket → `videos` → Public: SÍ (para player + scrubber + marcadores)
3. Copiar Project URL + publishable key

### 2. Anthropic API key
console.anthropic.com → API Keys → crear → guardar como `ANTHROPIC_API_KEY` en Vercel (sin VITE_ adelante, es server-side).

### 3. Vercel
Env vars:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `ANTHROPIC_API_KEY`

Deploy.

## Novedades v3.6 (Tanda 2 · Nivel 2 + Diseño + SNDBX especializado)

### Diseño
- Tipografía: Barlow Condensed (display), Inter (body), JetBrains Mono (numérico)
- Color por categoría con stripe en las cards (SNDBX en verde slime #35FE21, Portfolio turquesa, etc.)
- Motion: números animados, segment bars en cascada, transiciones de vista
- Focus visible, reduced-motion respetado, print CSS para exportar PDF

### Modos de análisis (3 vías)
- **Completo**: pipeline entero (todos los frames + audio + cortes)
- **Draft**: análisis completo (scores ACE + consejos) pero liviano — menos frames, sin audio/cortes. Para iterar rápido sin gastar como si fuera la versión final.
- **Pre-flight**: solo veredicto GO / REVISAR / NO PUBLICAR en segundos

Al graduar un Draft a Completo, la app pregunta si reemplazar el draft o guardarlo como versión anterior para comparar.

### Re-análisis / versionado
- Botón "Nueva versión" que vincula piezas via `versionOf`
- Vista "Comparar con anterior": radares superpuestos, delta por métrica, resumen narrativo

### Player + timestamps
- Cualquier consejo con problema puntual en el tiempo trae un chip "▶ Xs" clickeable — salta el video ahí
- Barra de marcadores tipo capítulos de YouTube debajo del player
- Scrubber de audio con reproducción por tramo (ya existía, se mantiene)

### SNDBX especializado
- Métricas de venta/edición que no aplican (Music Sync, Pacing, Persuasion) se ocultan automáticamente cuando la pieza es gráfica o esencialmente estática dentro de Sandbox
- Nueva métrica "Realismo ↔ Estilización" (0=hiperrealista, 100=caricatura) — descriptiva, no es un score de calidad
- El campo Contexto pesa más en el prompt — Claude lee la intención real antes de aplicar reglas genéricas

### Piezas con tag "IA Generativa"
- Bloque "Cómo mejorar el prompt" — modelo sugerido, prompt mejorado copiable, notas
- Sugerencia automática de usar modo Draft para iterar más barato

### Fix
- Las piezas gráficas pesadas (2K+, exports de Magnific/Higgsfield) ahora se comprimen en el navegador antes de mandarse a análisis — evita el error "Request Entity Too Large"

### Otros (v3.5, ya incluido)
- Búsqueda, filtros, ordenamiento en biblioteca
- Edición de metadata sin re-analizar
- Borrado en batch
- Cliente como tag group + historial agregado en Dashboard del Estudio
- "Más allá del video" — patrones a nivel estudio

## Local dev
```bash
npm install
cp .env.example .env.local
vercel dev  # requiere: npm i -g vercel
```
