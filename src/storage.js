// Reemplazo de window.storage (solo existe en el preview de Claude)
// usando Supabase, para que Matt y Juli compartan la misma biblioteca
// desde cualquier lado una vez deployado en Vercel.
//
// Setup en supabase.com (gratis):
// 1. Crear proyecto
// 2. SQL Editor -> correr:
//
//   create table entries (
//     key text primary key,
//     value text not null,
//     updated_at timestamptz default now()
//   );
//   alter table entries enable row level security;
//   create policy "public read/write" on entries
//     for all using (true) with check (true);
//
//   (la policy es abierta a propósito: solo ustedes dos van a tener
//   la URL + anon key, que van en variables de entorno de Vercel,
//   no en el código público del repo)
//
// 3. Copiar Project URL + anon public key a las env vars de Vercel
//
// 4. Para el video player + scrubber de audio (v3.3), crear además
//    un bucket de Storage llamado "videos":
//    Storage -> New bucket -> nombre "videos" -> Public bucket: SÍ
//    (público porque solo Matt y Juli tienen la URL del proyecto,
//    y no hay datos sensibles en los videos)

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client = null;
if (supabaseUrl && supabaseKey) {
  client = createClient(supabaseUrl, supabaseKey);
}

function checkClient() {
  if (!client) {
    throw new Error(
      "Supabase no configurado. Completá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tus variables de entorno."
    );
  }
}

export const storage = {
  async get(key) {
    checkClient();
    const { data, error } = await client.from("entries").select("value").eq("key", key).maybeSingle();
    if (error) throw error;
    return data ? { key, value: data.value } : null;
  },

  async set(key, value) {
    checkClient();
    const { error } = await client.from("entries").upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) throw error;
    return { key, value };
  },

  async delete(key) {
    checkClient();
    const { error } = await client.from("entries").delete().eq("key", key);
    if (error) throw error;
    return { key, deleted: true };
  },

  async list(prefix) {
    checkClient();
    let query = client.from("entries").select("key");
    if (prefix) query = query.like("key", `${prefix}%`);
    const { data, error } = await query;
    if (error) throw error;
    return { keys: (data || []).map((r) => r.key) };
  },

  // Sube el video original al bucket "videos" y devuelve la URL pública,
  // para que el player y el scrubber de audio funcionen en la vista de resultados.
  async uploadVideo(path, file) {
    checkClient();
    const { error } = await client.storage.from("videos").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "video/mp4",
    });
    if (error) throw error;
    const { data } = client.storage.from("videos").getPublicUrl(path);
    return data.publicUrl;
  },
};
