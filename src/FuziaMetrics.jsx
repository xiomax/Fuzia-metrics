import React, { useState, useEffect, useRef } from "react";
import { storage } from "./storage.js";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, AreaChart, Area } from "recharts";
import { Upload, X, Loader2, TrendingUp, Trash2, Plus, ChevronRight, Film, Image as ImageIcon, Music, Activity, Zap, AlertCircle, User, CheckCircle2, Menu as MenuIcon, LayoutDashboard, Layers, Tag as TagIcon, Search, Filter, ArrowUpDown, Edit3, Check, Square, CheckSquare } from "lucide-react";

// ---------- DARK THEME ----------
const ACCENT = "#FF3B1F";
const BG = "#000000";
const SURFACE = "#0E0E0E";
const SURFACE_2 = "#161616";
const BORDER = "#232323";
const TEXT = "#F5F3EE";
const TEXT_DIM = "#8A8A8A";
const OK = "#2FD48F";
const WARN = "#F5B93B";

// Tipografía (Google Fonts cargadas en index.html)
const FONT_DISPLAY = "'Barlow Condensed', 'Helvetica Neue', Arial, sans-serif";  // titulares, labels large
const FONT_BODY = "'Inter', 'Neue Haas Grotesk', 'Helvetica Neue', Arial, sans-serif";  // prosa, form
const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, monospace";  // números, telemetría

// Paleta por categoría — cada categoría tiene un acento propio,
// aparece como stripe a la izquierda de la card y en pequeños detalles.
// El rojo FUZIA queda como color de marca global; las categorías
// suman una segunda capa de lectura por color.
const CATEGORY_COLORS = {
  "Portfolio / Ventas": "#06F1E5",   // turquesa tech (de la paleta FUZIA)
  "Marca / Cliente": "#FF3B1F",       // rojo FUZIA
  "Social Content": "#FF3B8F",        // magenta social
  "Sandbox": "#35FE21",               // verde slime (color oficial SNDBX)
  "Interno": "#7C88A6",               // acero neutro
  "Otro": "#8A8A8A",                  // gris cálido
};

function categoryColor(cat) {
  return CATEGORY_COLORS[cat] || TEXT_DIM;
}

const USERS = ["Matt", "Juli"];

// Tipos de pieza (reemplaza el viejo mode video/image)
const PIECE_TYPES = [
  { key: "video", label: "Video", icon: Film },
  { key: "graphic", label: "Gráfica", icon: ImageIcon },
  { key: "audio", label: "Audio", icon: Music, disabled: true, hint: "Próximamente" },
];

// Categorías de negocio (rediseñadas)
const CATEGORIES = ["Portfolio / Ventas", "Marca / Cliente", "Social Content", "Sandbox", "Interno", "Otro"];

// Grupos de tags (semillas — los usuarios pueden agregar tags nuevos al vuelo)
const TAG_GROUP_DEFS = [
  { key: "client", label: "Cliente", seeds: [], icon: "🎯" },
  { key: "content-type", label: "Tipo de contenido", seeds: ["Orgánico", "Pauta", "UGC", "Behind the scenes", "Producto", "Testimonial"] },
  { key: "vertical", label: "Vertical / estética", seeds: ["Moda", "Beauty", "Tech", "Lifestyle", "Deporte", "Automotive", "Food", "Farma", "Fintech"] },
  { key: "discipline", label: "Disciplina", seeds: ["CGI", "IA Generativa", "Modelado 3D", "Animación 2D", "Motion", "Live action", "Tipografía", "VFX / Composición"] },
];

const ACE_METRICS = [
  { key: "attention", label: "Attention", desc: "Frena el scroll en los primeros 3s" },
  { key: "branding", label: "Branding", desc: "Qué claro queda de quién es la pieza" },
  { key: "processingEase", label: "Processing Ease", desc: "Se entiende sin esfuerzo qué comunica" },
  { key: "emotionalEngagement", label: "Engagement", desc: "Genera reacción / conexión real" },
  { key: "persuasion", label: "Persuasion", desc: "Empuja hacia la acción (comprar, probar, seguir)" },
  { key: "strategicFit", label: "Strategic Fit", desc: "Está alineada con el objetivo de la pieza" },
];

const ADDITIONAL_METRICS_VIDEO = [
  { key: "craftQuality", label: "Craft", desc: "Nivel técnico: edición, sonido, VFX, ritmo" },
  { key: "musicSync", label: "Music Sync", desc: "Los cortes acompañan la música" },
  { key: "pacing", label: "Pacing", desc: "Ritmo de edición sostiene atención" },
];

const ADDITIONAL_METRICS_GRAPHIC = [
  { key: "composition", label: "Composición", desc: "Jerarquía visual, balance, uso del espacio" },
  { key: "colorType", label: "Color & Tipografía", desc: "Paleta y tratamiento tipográfico" },
  { key: "craftQuality", label: "Craft", desc: "Nivel técnico de terminación" },
];

const METRIC_KEYS = [...ACE_METRICS, ...ADDITIONAL_METRICS_VIDEO];
const METRIC_KEYS_GRAPHIC = [...ACE_METRICS, ...ADDITIONAL_METRICS_GRAPHIC];

function getMetricsFor(pieceType) {
  if (pieceType === "graphic") return METRIC_KEYS_GRAPHIC;
  return METRIC_KEYS;
}

function getAdditionalFor(pieceType) {
  return pieceType === "graphic" ? ADDITIONAL_METRICS_GRAPHIC : ADDITIONAL_METRICS_VIDEO;
}

// Logo FUZIA — el SVG que mandó Matt (dos polígonos, blanco)
function FuziaLogo({ size = 22, color = "#fff" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24.33 24.42" xmlns="http://www.w3.org/2000/svg">
      <polygon fill={color} points="7.47 16.91 7.47 7.55 16.91 7.55 24.33 0 0 0 0 7.55 7.47 16.91" />
      <polyline fill={color} points="16.91 7.55 16.91 16.91 7.55 16.91 0 24.42 24.33 24.33 24.33 15.09" />
    </svg>
  );
}

function qualitativeLabel(v) {
  if (v == null) return { text: "Sin datos", color: TEXT_DIM };
  if (v >= 80) return { text: "Muy bueno", color: OK };
  if (v >= 60) return { text: "Bueno", color: OK };
  if (v >= 40) return { text: "Regular", color: WARN };
  return { text: "No bueno", color: ACCENT };
}

// Anima un valor de 0 hasta target con easeOut
function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (target == null) { setValue(0); return; }
    let raf;
    const start = performance.now();
    const from = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function scoreColor(v) {
  if (v == null) return TEXT_DIM;
  if (v >= 75) return OK;
  if (v >= 50) return WARN;
  return ACCENT;
}

// Detect video format & likely platform from dimensions + duration
function detectFormat(width, height, duration) {
  if (!width || !height) return null;
  const ratio = width / height;
  const inv = height / width;

  let orientation, aspect, platform, retentionBenchmark;

  if (Math.abs(inv - 16 / 9) < 0.12) {
    orientation = "portrait"; aspect = "9:16";
    if (duration <= 60) { platform = "Reel · TikTok · Short"; retentionBenchmark = "fast-scroll"; }
    else if (duration <= 180) { platform = "Reel largo · TikTok largo"; retentionBenchmark = "fast-scroll"; }
    else { platform = "Vertical largo"; retentionBenchmark = "mid-form"; }
  } else if (Math.abs(inv - 5 / 4) < 0.1) {
    orientation = "portrait"; aspect = "4:5";
    platform = "Instagram Feed (portrait)"; retentionBenchmark = "feed-scroll";
  } else if (Math.abs(ratio - 1) < 0.08) {
    orientation = "square"; aspect = "1:1";
    platform = "Feed cuadrado"; retentionBenchmark = "feed-scroll";
  } else if (Math.abs(ratio - 16 / 9) < 0.15) {
    orientation = "landscape"; aspect = "16:9";
    if (duration <= 60) { platform = "YouTube Short landscape · Preview"; retentionBenchmark = "fast-scroll"; }
    else if (duration <= 180) { platform = "YouTube · LinkedIn · Web"; retentionBenchmark = "mid-form"; }
    else { platform = "YouTube long-form · Broadcast"; retentionBenchmark = "long-form"; }
  } else if (Math.abs(ratio - 21 / 9) < 0.2 || Math.abs(ratio - 2.39) < 0.15) {
    orientation = "landscape"; aspect = "21:9";
    platform = "Cinemascope · Showreel"; retentionBenchmark = "long-form";
  } else {
    orientation = ratio > 1.05 ? "landscape" : ratio < 0.95 ? "portrait" : "square";
    aspect = "custom";
    platform = `Custom (${width}×${height})`; retentionBenchmark = "mid-form";
  }

  return { orientation, aspect, platform, retentionBenchmark, ratio: +ratio.toFixed(2), duration };
}

const RETENTION_BENCHMARK_NOTES = {
  "fast-scroll": "Reel/TikTok/Short: caída fuerte en primeros 2-3s. Bueno: 100→75→60→45→35. Malo: 100→45→25→15.",
  "feed-scroll": "Feed IG: usuario scrollea pero con más pausa. Bueno: 100→80→70→60→55. Malo: 100→55→35→25.",
  "mid-form": "Mid-form: viewer semi-comprometido. Bueno: 100→85→75→68→62. Malo: 100→60→45→35.",
  "long-form": "Long-form: audiencia que hace click a mirar. Bueno: 100→90→82→78→72. Malo: 100→70→55→45.",
};

// ---------- ANALYSIS PIPELINE (resilient) ----------

async function extractFramesFromVideo(file, numFrames, onProgress) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.muted = true;
  video.playsInline = true;

  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("No se pudo leer el video (codec no soportado por el navegador)"));
      setTimeout(() => reject(new Error("Timeout leyendo el video")), 20000);
    });

    const duration = video.duration;
    if (!isFinite(duration) || duration <= 0) throw new Error("Duración inválida del video");

    const w = 640;
    const ratio = video.videoHeight / video.videoWidth || 0.5625;
    const h = Math.round(w * ratio);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    const frames = [];

    for (let i = 0; i < numFrames; i++) {
      const t = (i / Math.max(numFrames - 1, 1)) * Math.max(duration - 0.05, 0);
      await new Promise((resolve) => {
        const onSeek = () => { video.removeEventListener("seeked", onSeek); resolve(); };
        video.addEventListener("seeked", onSeek);
        video.currentTime = t;
        setTimeout(resolve, 5000);
      });
      ctx.drawImage(video, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      frames.push({ time: t, base64: dataUrl.split(",")[1] });
      if (onProgress) onProgress((i + 1) / numFrames);
    }

    return { ok: true, frames, duration, width: video.videoWidth, height: video.videoHeight };
  } catch (e) {
    return { ok: false, error: e.message || "Error extrayendo frames" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function analyzeAudioFromFile(file) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return { ok: false, error: "AudioContext no soportado" };
    const audioCtx = new AC();
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));

    const sr = audioBuffer.sampleRate;
    const dur = audioBuffer.duration;
    const ch = audioBuffer.numberOfChannels;
    const data = audioBuffer.getChannelData(0);
    const dataR = ch > 1 ? audioBuffer.getChannelData(1) : null;

    const win = Math.floor(sr * 0.25);
    const numWin = Math.floor(data.length / win);
    const envelope = [];
    let peakRms = 0;
    for (let i = 0; i < numWin; i++) {
      let sum = 0;
      for (let j = 0; j < win; j++) {
        const s = data[i * win + j];
        const s2 = dataR ? (s + dataR[i * win + j]) * 0.5 : s;
        sum += s2 * s2;
      }
      const rms = Math.sqrt(sum / win);
      envelope.push({ t: (i * win) / sr, rms });
      if (rms > peakRms) peakRms = rms;
    }
    const normEnv = envelope.map(e => ({ t: +e.t.toFixed(2), level: peakRms > 0 ? Math.round((e.rms / peakRms) * 100) : 0 }));

    const meanRms = envelope.reduce((a, b) => a + b.rms, 0) / envelope.length;
    const threshold = meanRms * 1.35;
    const onsets = [];
    for (let i = 1; i < envelope.length; i++) {
      if (envelope[i].rms > threshold && envelope[i].rms > envelope[i - 1].rms * 1.15) {
        onsets.push(envelope[i].t);
      }
    }
    let bpm = null;
    if (onsets.length > 8) {
      const intervals = [];
      for (let i = 1; i < onsets.length; i++) intervals.push(onsets[i] - onsets[i - 1]);
      intervals.sort((a, b) => a - b);
      const median = intervals[Math.floor(intervals.length / 2)];
      if (median > 0.15 && median < 1.5) {
        let cand = 60 / median;
        while (cand < 70) cand *= 2;
        while (cand > 180) cand /= 2;
        bpm = Math.round(cand);
      }
    }

    const rmsSorted = envelope.map(e => e.rms).sort((a, b) => a - b);
    const p10 = rmsSorted[Math.floor(rmsSorted.length * 0.1)] || 0.0001;
    const p90 = rmsSorted[Math.floor(rmsSorted.length * 0.9)] || 0.0001;
    const dynamicRange = Math.round(20 * Math.log10(p90 / Math.max(p10, 0.00001)));
    const tailWin = envelope.slice(-Math.min(8, envelope.length));
    const tailMean = tailWin.reduce((a, b) => a + b.rms, 0) / tailWin.length;
    const tailSilent = tailMean < meanRms * 0.15;

    if (audioCtx.close) audioCtx.close();
    return {
      ok: true, duration: dur, sampleRate: sr, channels: ch,
      envelope: normEnv, onsets, bpm, dynamicRange, tailSilent,
      meanRms: Math.round((meanRms / Math.max(peakRms, 0.0001)) * 100),
    };
  } catch (e) {
    return { ok: false, error: "Audio del archivo no decodificable en este navegador (probable codec HEVC/AAC no soportado)" };
  }
}

async function detectCuts(file, sampleFps, onProgress) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.muted = true;
  video.playsInline = true;

  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("codec"));
      setTimeout(() => reject(new Error("timeout")), 20000);
    });

    const duration = video.duration;
    if (!isFinite(duration) || duration <= 0) throw new Error("Duración inválida");
    const total = Math.min(Math.floor(duration * sampleFps), 400);
    const w = 96, h = 54;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");

    let prev = null;
    const diffs = [];
    for (let i = 0; i < total; i++) {
      const t = (i / sampleFps);
      if (t >= duration) break;
      await new Promise((resolve) => {
        const onSeek = () => { video.removeEventListener("seeked", onSeek); resolve(); };
        video.addEventListener("seeked", onSeek);
        video.currentTime = t;
        setTimeout(resolve, 3000);
      });
      ctx.drawImage(video, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h).data;
      if (prev) {
        let sum = 0;
        for (let p = 0; p < img.length; p += 4) {
          sum += Math.abs(img[p] - prev[p]) + Math.abs(img[p + 1] - prev[p + 1]) + Math.abs(img[p + 2] - prev[p + 2]);
        }
        diffs.push({ t, diff: sum / (w * h) });
      }
      prev = new Uint8ClampedArray(img);
      if (onProgress) onProgress((i + 1) / total);
    }

    const mean = diffs.reduce((a, b) => a + b.diff, 0) / Math.max(diffs.length, 1);
    const variance = diffs.reduce((a, b) => a + (b.diff - mean) ** 2, 0) / Math.max(diffs.length, 1);
    const std = Math.sqrt(variance);
    const threshold = mean + 1.6 * std;
    const cutTimes = diffs.filter(d => d.diff > threshold).map(d => +d.t.toFixed(2));

    return { ok: true, cutTimes, duration };
  } catch (e) {
    return { ok: false, error: e.message || "Error detectando cortes" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function computeSyncRatio(cutTimes, onsetTimes, toleranceMs = 200) {
  if (!cutTimes?.length || !onsetTimes?.length) return null;
  const tol = toleranceMs / 1000;
  let matched = 0;
  for (const c of cutTimes) {
    for (const o of onsetTimes) {
      if (Math.abs(c - o) < tol) { matched++; break; }
    }
  }
  return Math.round((matched / cutTimes.length) * 100);
}

async function callClaude(systemPrompt, userContent) {
  // Llama a tu propio backend (api/analyze.js), que a su vez llama a Anthropic
  // con la API key server-side. Nunca poner la key acá en el frontend.
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 2500,
      system: systemPrompt,
      messages: [{ role: "user", content: userContent }],
    }),
  });
  const data = await res.json();
  const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
  return text.replace(/```json|```/g, "").trim();
}

// Analiza patrones cruzando toda la biblioteca — 1 sola llamada a Claude
// que resume las últimas piezas y devuelve insights a nivel estudio.
// Se dispara manualmente desde el Dashboard (no automático) para no gastar créditos.
async function analyzeStudioPatterns(entries) {
  if (!entries?.length) return null;

  // Nos quedamos con las últimas 25 piezas para no mandar demasiado contexto
  const recent = [...entries].sort((a, b) => b.createdAt - a.createdAt).slice(0, 25);

  // Resumen compacto de cada pieza (nada de imágenes, solo texto)
  const summaries = recent.map(e => ({
    titulo: e.title,
    autor: e.author,
    categoria: e.category,
    tipo: e.pieceType || e.mode || "video",
    formato: e.format?.platform,
    tags: (e.tags || []).map(t => t.value),
    indice: e.overallIndex,
    scores: e.scores,
    resumen: e.summary,
    fortalezas: e.strengths || [],
    riesgos: e.risks || [],
    consejos_prioritarios: (e.advice || []).filter(a => a.priority === "prioritario").map(a => a.text),
    fecha: new Date(e.createdAt).toLocaleDateString("es-AR"),
  }));

  const systemPrompt = `Sos un director creativo senior mirando el conjunto completo del trabajo reciente de FUZIA (estudio de Buenos Aires dirigido por Matt y Juli). Tu tarea es identificar PATRONES a nivel estudio, no evaluar piezas sueltas.

Tenés los resúmenes de las últimas piezas analizadas por el panel. Devolvé SOLO un objeto JSON válido:

{
  "patterns": [
    {"kind": "fortaleza"|"debilidad"|"tendencia", "title": "<título corto>", "text": "<qué patrón viste, con evidencia concreta (ej. 'en 4 de las últimas 5 piezas de social')>", "actionable": "<qué hacer al respecto — 1 frase directa>"}
  ],
  "estudio_hoy": "<3-4 frases describiendo dónde está FUZIA hoy según lo que muestran las piezas: rango técnico, fortalezas visibles, huecos claros. Tono de mentor, no de consultor.>",
  "que_priorizar": ["<3 prioridades concretas para las próximas piezas>"]
}

Devolvé entre 4 y 7 patrones. Sé específico — nada de "cuidar la calidad general" o "seguir explorando". Los patrones tienen que apuntar a algo concreto: "el cierre pierde retención en las piezas de 60s+", "las piezas de moda tienen craft alto pero pacing bajo", "los últimos 3 videos de social tienen sync corte-beat menor a 40%". Tono directo, argentino, sin jerga de agencia.`;

  const raw = await callClaude(systemPrompt, [{ type: "text", text: JSON.stringify(summaries) }]);
  try { return JSON.parse(raw); }
  catch {
    const m = raw.match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

// Comprime/redimensiona una imagen en el navegador antes de mandarla a análisis.
// Necesario porque archivos pesados (ej. exports de Magnific/Higgsfield en 2K+)
// superan el límite de tamaño de body de la función serverless de Vercel una vez
// convertidos a base64. No toca el archivo original — solo genera una copia liviana
// para la llamada a Claude.
function resizeImageForAnalysis(file, maxDim = 1568, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) { height = Math.round(height * (maxDim / width)); width = maxDim; }
        else { width = Math.round(width * (maxDim / height)); height = maxDim; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("No se pudo comprimir la imagen")); return; }
        const r = new FileReader();
        r.onload = () => resolve(r.result.split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(blob);
      }, "image/jpeg", quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

function formatCutDistribution(cutTimes, duration) {
  if (!cutTimes?.length || !duration) return "n/a";
  const buckets = 4;
  const counts = new Array(buckets).fill(0);
  cutTimes.forEach(t => {
    const b = Math.min(Math.floor((t / duration) * buckets), buckets - 1);
    counts[b]++;
  });
  return counts.map((c, i) => `Q${i + 1}: ${c}`).join(" · ");
}

// ---------- TELEMETRY UI PRIMITIVES ----------

function SegmentBar({ value, segments = 24, color, height = 10, gap = 2 }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  const filled = Math.round((v / 100) * segments);
  const barColor = color || scoreColor(v);
  return (
    <div style={{ display: "flex", gap, width: "100%" }}>
      {Array.from({ length: segments }).map((_, i) => (
        <div key={i} style={{
          flex: 1, height,
          background: i < filled ? barColor : BORDER,
          transition: `background .45s cubic-bezier(0.19, 1, 0.22, 1) ${i * 15}ms`,
        }} />
      ))}
    </div>
  );
}

function IconBadge({ icon: Icon, size = 30, invert = false }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: invert ? ACCENT : "#fff",
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
    }}>
      <Icon size={Math.round(size * 0.5)} color={invert ? "#fff" : "#000"} strokeWidth={2.2} />
    </div>
  );
}

function TelemetryCard({ label, value, unit, icon, barValue, hint, valueColor }) {
  const numColor = valueColor || scoreColor(barValue ?? value);
  const isNumeric = typeof value === "number";
  const animated = useCountUp(isNumeric ? value : 0);
  const display = isNumeric ? animated : value;
  return (
    <div style={{
      background: SURFACE, border: `1px solid ${BORDER}`, padding: "18px 20px 20px",
      display: "flex", flexDirection: "column", gap: 14, minHeight: 138,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.65 }}>{label}</div>
        {icon && <IconBadge icon={icon} />}
      </div>
      <div className="fz-num" style={{ fontSize: 46, fontWeight: 700, lineHeight: 0.95, color: numColor }}>
        {display}{unit && <span style={{ fontSize: 20, opacity: 0.55, marginLeft: 2, fontFamily: FONT_DISPLAY }}>{unit}</span>}
      </div>
      {barValue != null && <SegmentBar value={barValue} color={numColor} />}
      {hint && <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55 }}>{hint}</div>}
    </div>
  );
}

function RadialGauge({ value, size = 120, thickness = 8, color, label }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  const c = color || scoreColor(v);
  const r = (size - thickness) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (v / 100) * circ * 0.75; // 3/4 arc
  const rotation = -225;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: `rotate(${rotation}deg)` }}>
        <circle cx={size/2} cy={size/2} r={r} stroke={BORDER} strokeWidth={thickness} fill="none"
          strokeDasharray={`${circ * 0.75} ${circ}`} strokeLinecap="round" />
        <circle cx={size/2} cy={size/2} r={r} stroke={c} strokeWidth={thickness} fill="none"
          strokeDasharray={`${circ * 0.75} ${circ}`} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset .5s ease" }} />
      </svg>
      <div style={{
        position: "absolute", inset: 0, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
      }}>
        <div style={{ fontSize: 32, fontWeight: 800, color: c, lineHeight: 1 }}>{Math.round(v)}</div>
        {label && <div style={{ fontSize: 9, opacity: 0.5, letterSpacing: "0.12em", marginTop: 4, textTransform: "uppercase" }}>{label}</div>}
      </div>
    </div>
  );
}

// ---------- MAIN ----------

export default function FuziaMetrics() {
  const [currentUser, setCurrentUser] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("dashboard");
  const [activeId, setActiveId] = useState(null);
  const [error, setError] = useState("");

  const [pieceType, setPieceType] = useState("video");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState([]); // [{group, value}]
  const [tagRegistry, setTagRegistry] = useState(null); // { [group]: [values] }
  const [images, setImages] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoMeta, setVideoMeta] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  const [graphicFile, setGraphicFile] = useState(null);
  const [graphicMeta, setGraphicMeta] = useState(null);
  const [graphicPreviewUrl, setGraphicPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState({ step: "", pct: 0 });
  const [warnings, setWarnings] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Filtros + ordenamiento + selección múltiple (Nivel 1 v3.5)
  const [searchText, setSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPieceType, setFilterPieceType] = useState("all");
  const [filterAuthor, setFilterAuthor] = useState("all");
  const [filterTag, setFilterTag] = useState("all");
  const [scoreRange, setScoreRange] = useState([0, 100]);
  const [sortBy, setSortBy] = useState("date-desc"); // date-desc | date-asc | score-desc | score-asc | title-asc | category
  const [showFilters, setShowFilters] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [editingId, setEditingId] = useState(null);
  const [analysisMode, setAnalysisMode] = useState("completo"); // "completo" | "draft" | "preflight"
  const [versioningOf, setVersioningOf] = useState(null); // id de la pieza anterior si estamos analizando una nueva versión
  const [compareId, setCompareId] = useState(null);        // id de la pieza vieja para comparar con la activa
  const [upgradeChoice, setUpgradeChoice] = useState(null); // {newId, oldId} — cuando graduamos un draft a completo/preflight

  // Load current user & entries
  useEffect(() => {
    (async () => {
      try {
        const savedUser = localStorage.getItem("fuzia_current_user");
        if (savedUser) setCurrentUser(savedUser);
      } catch {}
      await refreshEntries();
      await loadTagRegistry();
      setLoaded(true);
    })();
  }, []);

  const refreshEntries = async () => {
    try {
      const res = await storage.list("entry:");
      if (res?.keys?.length) {
        const results = await Promise.all(res.keys.map(async (k) => {
          try {
            const r = await storage.get(k);
            return r ? JSON.parse(r.value) : null;
          } catch { return null; }
        }));
        setEntries(results.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt));
      } else {
        setEntries([]);
      }
    } catch {}
  };

  const loadTagRegistry = async () => {
    // El registro global de tags se guarda en la clave "tag_registry".
    // Si no existe todavía, arrancamos con las semillas definidas en TAG_GROUP_DEFS.
    try {
      const r = await storage.get("tag_registry");
      if (r?.value) {
        setTagRegistry(JSON.parse(r.value));
        return;
      }
    } catch {}
    const seed = {};
    TAG_GROUP_DEFS.forEach(g => { seed[g.key] = [...g.seeds]; });
    setTagRegistry(seed);
  };

  const addNewTagValue = async (groupKey, newValue) => {
    // Agrega un tag nuevo al registro global si no existía.
    const clean = newValue.trim();
    if (!clean) return;
    const current = tagRegistry || {};
    const existing = current[groupKey] || [];
    if (existing.some(v => v.toLowerCase() === clean.toLowerCase())) return;
    const updated = { ...current, [groupKey]: [...existing, clean] };
    setTagRegistry(updated);
    try { await storage.set("tag_registry", JSON.stringify(updated)); } catch {}
  };

  const selectUser = (name) => {
    if (name) localStorage.setItem("fuzia_current_user", name);
    else localStorage.removeItem("fuzia_current_user");
    setCurrentUser(name);
    setMenuOpen(false);
  };

  const resetForm = () => {
    setTitle(""); setCategory(CATEGORIES[0]); setNotes(""); setImages([]); setTags([]);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null); setVideoMeta(null); setVideoPreviewUrl(null);
    if (graphicPreviewUrl) URL.revokeObjectURL(graphicPreviewUrl);
    setGraphicFile(null); setGraphicMeta(null); setGraphicPreviewUrl(null);
    setError(""); setWarnings([]); setProgress({ step: "", pct: 0 });
  };

  const handleImages = async (fileList) => {
    const files = Array.from(fileList).filter(f => f.type.startsWith("image/")).slice(0, 4);
    if (!files.length) return;
    const converted = await Promise.all(files.map(async (f) => ({
      name: f.name, mediaType: f.type || "image/jpeg", base64: await fileToBase64(f),
    })));
    setImages((prev) => [...prev, ...converted].slice(0, 4));
  };

  const handleVideo = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("video/")) { setError("Ese archivo no es video."); return; }
    if (file.size > 100 * 1024 * 1024) { setError("El video pesa más de 100MB."); return; }
    setError("");
    setVideoFile(file);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);
    const v = document.createElement("video");
    v.src = url; v.muted = true;
    await new Promise((r) => { v.onloadedmetadata = r; setTimeout(r, 5000); });
    const format = detectFormat(v.videoWidth, v.videoHeight, v.duration);
    setVideoMeta({ duration: v.duration || 0, size: file.size, name: file.name, width: v.videoWidth, height: v.videoHeight, format });
  };

  const handleGraphic = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Ese archivo no es una imagen."); return; }
    if (file.size > 20 * 1024 * 1024) { setError("La imagen pesa más de 20MB."); return; }
    setError("");
    setGraphicFile(file);
    if (graphicPreviewUrl) URL.revokeObjectURL(graphicPreviewUrl);
    const url = URL.createObjectURL(file);
    setGraphicPreviewUrl(url);
    // Leer dimensiones para detectar formato/plataforma (misma lógica que para video pero sin duración)
    const img = new window.Image();
    img.src = url;
    await new Promise((r) => { img.onload = r; setTimeout(r, 5000); });
    const format = detectFormat(img.naturalWidth, img.naturalHeight, 0);
    setGraphicMeta({ width: img.naturalWidth, height: img.naturalHeight, size: file.size, name: file.name, format, mediaType: file.type || "image/jpeg" });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    if (pieceType === "video") handleVideo(file);
    else if (pieceType === "graphic") handleGraphic(file);
  };

  const runAnalysis = async () => {
    if (!currentUser) { setError("Elegí quién sos primero."); return; }
    if (!title.trim()) { setError("Poné un título."); return; }
    if (pieceType === "video" && !videoFile) { setError("Subí un video."); return; }
    if (pieceType === "graphic" && !graphicFile) { setError("Subí una imagen."); return; }
    if (pieceType === "audio") { setError("El análisis de audio suelto todavía no está disponible."); return; }

    setAnalyzing(true);
    setError("");
    setWarnings([]);

    const runWarnings = [];

    try {
      let framesForClaude = [];
      let audio = null;
      let cuts = null;
      let syncRatio = null;
      let thumb = null;
      let duration = null;

      const isDraft = analysisMode === "draft";
      const isPreflightRun = analysisMode === "preflight";
      const isLightweight = isDraft || isPreflightRun; // ambos skipean audio/cortes y usan menos frames

      if (pieceType === "graphic") {
        // Ruta gráfica: una sola imagen, sin frames/audio/cortes.
        // Comprimimos antes de mandar a Claude — archivos pesados (2K+, exports de
        // Magnific/Higgsfield) superan el límite de payload de la función serverless.
        setProgress({ step: "Comprimiendo la imagen para análisis…", pct: 0.2 });
        let base64;
        try {
          base64 = await resizeImageForAnalysis(graphicFile, 1568, 0.85);
        } catch (e) {
          // Si falla la compresión (raro), probamos con el archivo original como último recurso
          base64 = await fileToBase64(graphicFile);
          runWarnings.push("No se pudo comprimir la imagen antes de analizar — si es muy pesada, el análisis puede fallar.");
        }
        framesForClaude = [{ time: 0, base64, mediaType: "image/jpeg" }];
        // El thumb que se guarda en la biblioteca usa la misma versión comprimida
        // (más liviano para guardar en la base de datos y carga más rápido en las cards)
        thumb = `data:image/jpeg;base64,${base64}`;
        setProgress({ step: "Enviando a Claude para evaluación…", pct: 0.9 });
      } else {
        // Ruta video: pipeline completo (frames + audio + cortes)
        // Draft y Pre-flight extraen menos frames y skipean audio/cortes para ganar velocidad
        const extractLabel = isLightweight ? `Extrayendo frames clave (${isDraft ? "draft" : "pre-flight"})…` : "Extrayendo frames del video…";
        setProgress({ step: extractLabel, pct: 0 });
        const numFrames = isPreflightRun ? 4 : isDraft ? 6 : Math.min(10, Math.max(6, Math.floor((videoMeta?.duration || 30) / 8)));
        const extracted = await extractFramesFromVideo(videoFile, numFrames, (p) =>
          setProgress({ step: extractLabel, pct: p * (isLightweight ? 0.6 : 0.30) })
        );

        if (!extracted.ok) {
          throw new Error("No se pudieron extraer frames del video: " + extracted.error);
        }
        duration = extracted.duration;
        framesForClaude = extracted.frames.map(f => ({ ...f, mediaType: "image/jpeg" }));
        thumb = `data:image/jpeg;base64,${extracted.frames[0]?.base64}`;

        if (!isLightweight) {
          setProgress({ step: "Analizando música y audio…", pct: 0.35 });
          audio = await analyzeAudioFromFile(videoFile);
          if (!audio.ok) {
            runWarnings.push("Audio: " + audio.error + ". El análisis sigue sin datos de música.");
            audio = null;
          }

          setProgress({ step: "Detectando cortes del video…", pct: 0.5 });
          cuts = await detectCuts(videoFile, 4, (p) =>
            setProgress({ step: "Detectando cortes del video…", pct: 0.5 + p * 0.35 })
          );
          if (!cuts.ok) {
            runWarnings.push("Cortes: " + cuts.error + ".");
            cuts = null;
          }

          if (audio?.onsets && cuts?.cutTimes) {
            syncRatio = computeSyncRatio(cuts.cutTimes, audio.onsets, 200);
          }
        }

        setProgress({ step: isPreflightRun ? "Consultando el veredicto…" : "Enviando a Claude para evaluación…", pct: 0.9 });
      }

      const fmt = pieceType === "graphic" ? graphicMeta?.format : videoMeta?.format;
      const technicalContext = pieceType === "video" ? `
FORMATO Y PLATAFORMA DETECTADOS:
- Aspecto: ${fmt?.aspect || "?"} (${fmt?.orientation || "?"})
- Plataforma probable: ${fmt?.platform || "?"}
- Benchmark de retención a aplicar: ${fmt?.retentionBenchmark || "mid-form"} — ${RETENTION_BENCHMARK_NOTES[fmt?.retentionBenchmark] || ""}

DATOS TÉCNICOS EXTRAÍDOS DEL VIDEO:
- Duración: ${duration?.toFixed(1)}s
- Cortes detectados: ${cuts?.cutTimes?.length ?? "no calculable"} ${cuts?.cutTimes ? `(promedio 1 cada ${(duration / Math.max(cuts.cutTimes.length, 1)).toFixed(1)}s)` : ""}
- BPM estimado: ${audio?.bpm || "no detectado"}
- Sync corte-beat: ${syncRatio != null ? syncRatio + "%" : "no calculable"}
- Rango dinámico del audio: ${audio?.dynamicRange != null ? audio.dynamicRange + " dB" : "n/a"}
- Nivel promedio de audio: ${audio?.meanRms || "n/a"}/100
- Final del audio: ${audio?.tailSilent ? "termina en silencio" : "mantiene nivel"}
- Distribución de cortes: ${cuts?.cutTimes ? formatCutDistribution(cuts.cutTimes, duration) : "n/a"}
` : `
FORMATO DE LA PIEZA GRÁFICA:
- Aspecto: ${fmt?.aspect || "?"} (${fmt?.orientation || "?"})
- Dimensiones: ${graphicMeta?.width}×${graphicMeta?.height}
- Plataforma probable: ${fmt?.platform || "?"}
`;

      const isSandbox = category === "Sandbox";
      const isGraphic = pieceType === "graphic";
      const hasAiTag = tags.some(t => t.value === "IA Generativa");
      // Heurística simple: si es SNDBX y (es gráfica, o es video con muy pocos cortes / muy corto),
      // tratamos la pieza como "esencialmente estática" — ahí no aplican música/pacing/persuasion.
      const isEssentiallyStatic = isSandbox && (isGraphic || (duration != null && duration < 12 && (cuts?.cutTimes?.length ?? 0) <= 1));

      const tagsInPrompt = tags.length > 0
        ? "TAGS: " + tags.map(t => `${t.value} (${TAG_GROUP_DEFS.find(g => g.key === t.group)?.label || t.group})`).join(", ")
        : "TAGS: (sin tags)";

      const systemPrompt = isPreflightRun ? `Sos un editor senior haciendo un check rápido de pre-publicación de una pieza ${isGraphic ? "gráfica" : "audiovisual"} de FUZIA. Tenés 10 segundos: tu única tarea es dar un veredicto claro para ayudar a decidir si publicar YA, revisar antes, o no publicar así.

Analizá ${isGraphic ? "la imagen provista" : "los frames del video"} y devolvé SOLO este JSON, sin texto extra:

{
  "verdict": "GO" | "REVISAR" | "NO_PUBLICAR",
  "confidence": <0-100>,
  "one_liner": "<1 frase corta, tono directo argentino, con el porqué del veredicto>",
  "goEs": ["<1-3 razones cortas por las que ESTÁ para publicar>"],
  "noGoEs": ["<1-3 razones cortas por las que NO está / debería revisarse>"],
  "quickFix": "<si es REVISAR, 1 frase con el cambio más chico que la haría GO. Si es GO o NO_PUBLICAR, poné null>"
}

Reglas para el veredicto:
- GO: pieza sólida, sin problemas evidentes de craft/hook/mensaje. Publicaría hoy mismo.
- REVISAR: algo puntual la baja de nivel, pero es arreglable rápido.
- NO_PUBLICAR: problema estructural — hook muerto, mensaje confuso, craft por debajo del estándar del estudio.

Sé exigente. FUZIA compite con Foreal y estudios de primer nivel, no con freelancers cualquiera. La vara es alta.` : `Sos un panel de evaluación profesional de piezas ${isGraphic ? "gráficas (imágenes estáticas: posters, key visuals, posts, thumbnails, gráfica de campaña)" : "audiovisuales"} para FUZIA (estudio creativo de Buenos Aires, dirigido por Matt y Juli), usando una versión adaptada del framework ACE de Meta (Attention, Branding, Processing Ease, Emotional Engagement, Persuasion, Strategic Fit) — el mismo tipo de framework que se usa en la industria para medir creativos publicitarios.
${isDraft ? "\nEsta es una pasada DRAFT — Matt/Juli están iterando todavía, no es la pieza final. Evaluá igual con el mismo rigor, pero enmarcá el resumen y los consejos sabiendo que esto puede seguir cambiando." : ""}

IMPORTANTE SOBRE EL CONTEXTO: el campo CONTEXTO que te paso más abajo lo escribió el estudio a propósito para darte la intención real de la pieza. Leelo ANTES de evaluar y ajustá tu criterio a esa intención — no apliques reglas genéricas de "pieza comercial final" si el contexto dice que es un test, un draft, un ejercicio de estilo, o una pieza pensada para otra cosa. El contexto pesa más que tus supuestos por defecto.

${isSandbox ? `IMPORTANTE — esta pieza es de SNDBX, el universo experimental de FUZIA (sin cliente, sin brief, sin funnel comercial). NO la evalúes con lógica de conversión/venta. Para SNDBX, reinterpretá las métricas así: "attention" = qué tan atrapante es visualmente sin depender de venta, "branding" = coherencia con la voz visual de FUZIA, "processingEase" = si la idea se entiende como exploración (no como mensaje comercial), "emotionalEngagement" = impacto/sorpresa, "persuasion" = poné null (no aplica), "strategicFit" = qué tan bien cumple el rol de mostrar rango técnico y ambición creativa del estudio. Priorizá craft/composición y originalidad por sobre métricas de conversión.

${isEssentiallyStatic ? `Esta pieza SNDBX es esencialmente estática (imagen fija o video con prácticamente sin movimiento/cortes) — poné "musicSync" y "pacing" en null, no midas ritmo de edición donde no hay edición.` : ""}

Además, para SNDBX incluí en "scores" el campo "styleRealism": un número de 0 a 100 donde 0 = hiperrealista/fotográfico y 100 = full caricatura/estilizado sin intento de realismo. Es descriptivo, no es "bueno" ni "malo" en sí mismo — pero en "metricTips" o en el resumen comentá si ese nivel de estilización parece una decisión a propósito o un problema de ejecución (ej. un intento de foto-realismo que no llega, vs. una estilización consciente y lograda).` : ""}

Analizá ${isGraphic ? "la imagen provista (pieza gráfica única)" : "las imágenes (frames clave extraídos del video)"} y los datos técnicos, y devolvé SOLO un objeto JSON válido, sin texto antes ni después:

{
  "scores": {
    "attention": <0-100>, "branding": <0-100>, "processingEase": <0-100>,
    "emotionalEngagement": <0-100>, "persuasion": <0-100 o null si es SNDBX>, "strategicFit": <0-100>,
    ${isGraphic
      ? `"composition": <0-100>, "colorType": <0-100>, "craftQuality": <0-100>`
      : `"craftQuality": <0-100>, "musicSync": <0-100 o null>, "pacing": <0-100 o null>`}${isSandbox ? `, "styleRealism": <0-100>` : ""}
  },
  "overallIndex": <0-100>,
  "summary": "<2-3 frases en español rioplatense, directo, sin adular>",
  "metricTips": {
    "<metricKey de cualquier score por debajo de 60>": "<acción concreta y específica para mejorar esa métrica en esta pieza, 1 frase>"
  },
  "advice": [
    {"priority": "prioritario", "area": "${isGraphic ? "composicion|creatividad|habilidad|tecnica_visual" : "edición|creatividad|habilidad|tecnica_visual"}", "text": "<problema concreto + qué hacer, tono directo tipo 'esto está mal, arreglalo así' — sin vueltas, lenguaje simple y coloquial argentino>"${!isGraphic ? `, "t": <segundo exacto si el problema es puntual en un momento del video, o null si es un problema general de toda la pieza>` : ""}},
    {"priority": "puede_zafar", "area": "...", "text": "<lo mismo pero para cosas que no rompen la pieza>"${!isGraphic ? `, "t": <segundo o null>` : ""}}
  ],
  ${!isGraphic ? `"retentionCurve": [{"t": 0, "retention": 100}, {"t": <s>, "retention": <0-100>}, ...],
  "retentionDrops": [{"t": <s>, "reason": "<causa concreta>"}],
  "musicNotes": "<1-2 frases sobre música y sync, o omitir si no hay datos>",` : ""}
  ${hasAiTag ? `"promptImprovement": {
    "model_suggestion": "<qué modelo/plataforma conviene para esto: Nano Banana, Soul, Higgsfield Cinema Studio, Kling, Seedance, etc.>",
    "improved_prompt": "<un prompt mejorado en inglés, listo para pegar, que corrija lo que está flojo en esta pieza — específico, no genérico>",
    "notes": "<1-2 frases explicando qué cambiaste del enfoque original y por qué>"
  },` : ""}
  "pieceType": "<'showreel'|'ad'|'social'|'presentation'|'internal'|'sandbox'|'graphic'>"
}

"advice" debe tener entre 4 y 7 items combinando prioritario y puede_zafar, cubriendo distintas áreas (${isGraphic ? "composición, tipografía, color, jerarquía visual, no solo lo obvio" : "no solo edición"}) — señalá errores concretos de técnica visual cuando los veas, no solo lo obvio. El tono es "apto para cualquiera" — directo, sin jerga de agencia, como si se lo dijeras a un compañero de estudio, pero sin insultar ni ser cruel.

${!isGraphic ? `Curva de retención: puntos cada 2-4s, realista tipo analytics de la plataforma detectada (te paso el benchmark en los datos técnicos). Ajustá la curva al benchmark de la plataforma — un video de 15s para Instagram Feed no se evalúa igual que un Reel de 30s ni un video de YouTube de 3min. Un hook débil en Reel/TikTok drop 100→45; en Feed drop 100→65; en YouTube drop 100→75.

Considerá el aspect ratio en tu evaluación: un video vertical se está mirando en celular (probablemente sin sonido inicialmente), un video landscape puede ser desktop/TV. Si es 4:5 o 9:16 y no tiene texto/gráfica clara sin audio, marcá riesgo. Si es 21:9 esperá calidad cinematográfica alta.` : `Para gráfica, tomá en cuenta jerarquía visual, contraste, legibilidad del texto (si hay), calidad de la imagen/render, uso del espacio negativo, coherencia del sistema visual, y la relación entre elementos. Si es un post de feed, ¿funciona a tamaño pequeño en el scroll? Si es un poster, ¿la jerarquía dirige el ojo bien?`}

${hasAiTag ? `Esta pieza tiene el tag "IA Generativa" — es una pieza generada con IA, no filmada/diseñada tradicionalmente. Por eso te pido también "promptImprovement": pensá qué prompt habría producido un resultado mejor dado lo que ves de flojo en la pieza actual.` : ""}

Los tags que Matt/Juli le pusieron a esta pieza (útiles para entender el contexto): ${tagsInPrompt}

Sé exigente. No infles scores.`;

      const content = [
        ...framesForClaude.map(img => ({
          type: "image", source: { type: "base64", media_type: img.mediaType, data: img.base64 },
        })),
        { type: "text", text: `Título: ${title}\nCategoría: ${category}\nContexto: ${notes || "(sin notas)"}\n${technicalContext}` },
      ];

      const raw = await callClaude(systemPrompt, content);
      let parsed;
      try { parsed = JSON.parse(raw); }
      catch { const m = raw.match(/\{[\s\S]*\}/); parsed = m ? JSON.parse(m[0]) : null; }
      if (!parsed) throw new Error("No se pudo parsear la respuesta de Claude");

      // Subir el video original a Supabase Storage para poder reproducirlo
      // en la vista de resultados (player + scrubber de audio).
      let videoUrl = null;
      if (pieceType === "video" && videoFile) {
        setProgress({ step: "Guardando el video para reproducción…", pct: 0.95 });
        try {
          videoUrl = await storage.uploadVideo(`video_${Date.now()}_${videoFile.name}`, videoFile);
        } catch (e) {
          // Si el upload a Supabase Storage falla (bucket no existe, policies mal, etc.),
          // guardamos el video como base64 dataURL en el entry — pesa más en la DB pero al
          // menos el player funciona. Solo para videos < 10MB para no romper Supabase entries.
          const errMsg = e?.message || String(e);
          console.error("Upload video a Storage falló:", errMsg);
          runWarnings.push(`Video storage: ${errMsg}. ${videoFile.size < 10 * 1024 * 1024 ? "Se guardó una copia local — el player va a funcionar igual." : "El video es muy pesado para guardarlo como fallback — el player no va a estar disponible."}`);
          
          if (videoFile.size < 10 * 1024 * 1024) {
            // Fallback: guardar como data URL
            try {
              const b64 = await fileToBase64(videoFile);
              videoUrl = `data:${videoFile.type || "video/mp4"};base64,${b64}`;
            } catch { /* si ni esto funciona, videoUrl queda null */ }
          }
        }
      }

      const sourceEntry = versioningOf ? entries.find(e => e.id === versioningOf) : null;
      const sourceWasDraft = !!sourceEntry?.draftOnly;

      const entry = {
        id: `entry_${Date.now()}`,
        title, category, notes,
        pieceType,           // "video" | "graphic" | "audio"
        tags,                // [{group, value}]
        mode: pieceType,     // legacy alias — algunas partes viejas del código todavía leen "mode"
        thumb, duration,
        createdAt: Date.now(),
        author: currentUser,
        format: fmt || null,
        videoUrl,
        preflightOnly: isPreflightRun,
        draftOnly: isDraft,
        versionOf: versioningOf || null,
        technical: pieceType === "video" ? {
          bpm: audio?.bpm, syncRatio, cutCount: cuts?.cutTimes?.length,
          dynamicRange: audio?.dynamicRange, tailSilent: audio?.tailSilent,
          audioEnvelope: audio?.envelope?.filter((_, i) => i % 2 === 0),
          cutTimes: cuts?.cutTimes,
        } : null,
        analysisWarnings: runWarnings,
        ...parsed,
      };

      await storage.set(`entry:${entry.id}`, JSON.stringify(entry));
      await refreshEntries();
      setActiveId(entry.id);
      setView("detail");
      resetForm();
      setAnalysisMode("completo");
      setVersioningOf(null);

      // Si veníamos de "graduar" un draft a algo más completo, preguntamos qué hacer con el draft viejo
      if (sourceWasDraft && !isDraft) {
        setUpgradeChoice({ newId: entry.id, oldId: sourceEntry.id, oldTitle: sourceEntry.title });
      }
    } catch (e) {
      setError(e.message || "No se pudo completar el análisis.");
      setWarnings(runWarnings);
    } finally {
      setAnalyzing(false);
      setProgress({ step: "", pct: 0 });
    }
  };

  const deleteEntry = async (id) => {
    try { await storage.delete(`entry:${id}`); } catch {}
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (activeId === id) { setView("dashboard"); setActiveId(null); }
  };

  const active = entries.find((e) => e.id === activeId);
  const trendData = [...entries].sort((a, b) => a.createdAt - b.createdAt).map((e, i) => ({
    name: `#${i + 1}`, index: e.overallIndex, title: e.title,
  }));

  // -------- Nivel 1: filtro + orden derivados --------
  const allAuthors = Array.from(new Set(entries.map(e => e.author).filter(Boolean)));
  const allTags = Array.from(new Set(entries.flatMap(e => (e.tags || []).map(t => t.value))));

  const filteredEntries = entries.filter(e => {
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      const hay = [
        e.title, e.category, e.notes, e.author, e.summary,
        ...(e.tags || []).map(t => t.value),
      ].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (filterPieceType !== "all") {
      const pt = e.pieceType || e.mode || "video";
      if (pt !== filterPieceType) return false;
    }
    if (filterAuthor !== "all" && e.author !== filterAuthor) return false;
    if (filterTag !== "all") {
      const hasIt = (e.tags || []).some(t => t.value === filterTag);
      if (!hasIt) return false;
    }
    const idx = e.overallIndex ?? 0;
    if (idx < scoreRange[0] || idx > scoreRange[1]) return false;
    return true;
  }).sort((a, b) => {
    switch (sortBy) {
      case "date-asc": return a.createdAt - b.createdAt;
      case "score-desc": return (b.overallIndex || 0) - (a.overallIndex || 0);
      case "score-asc": return (a.overallIndex || 0) - (b.overallIndex || 0);
      case "title-asc": return (a.title || "").localeCompare(b.title || "");
      case "category": return (a.category || "").localeCompare(b.category || "");
      case "date-desc":
      default: return b.createdAt - a.createdAt;
    }
  });

  const activeFilterCount = [
    searchText.trim() ? 1 : 0,
    filterCategory !== "all" ? 1 : 0,
    filterPieceType !== "all" ? 1 : 0,
    filterAuthor !== "all" ? 1 : 0,
    filterTag !== "all" ? 1 : 0,
    (scoreRange[0] > 0 || scoreRange[1] < 100) ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const clearFilters = () => {
    setSearchText(""); setFilterCategory("all"); setFilterPieceType("all");
    setFilterAuthor("all"); setFilterTag("all"); setScoreRange([0, 100]);
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const bulkDelete = async () => {
    if (!selectedIds.size) return;
    if (!confirm(`¿Eliminar ${selectedIds.size} pieza${selectedIds.size !== 1 ? "s" : ""}? No se puede deshacer.`)) return;
    for (const id of selectedIds) {
      try { await storage.delete(`entry:${id}`); } catch {}
    }
    setEntries(prev => prev.filter(e => !selectedIds.has(e.id)));
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const updateEntry = async (id, patch) => {
    // Edit metadata sin re-analizar — solo mergea los campos permitidos
    const current = entries.find(e => e.id === id);
    if (!current) return;
    const updated = { ...current, ...patch };
    try {
      await storage.set(`entry:${id}`, JSON.stringify(updated));
      setEntries(prev => prev.map(e => e.id === id ? updated : e));
    } catch (e) {
      alert("No se pudo guardar el cambio: " + e.message);
    }
  };

  const resolveUpgradeReplace = async () => {
    if (!upgradeChoice) return;
    const { newId, oldId } = upgradeChoice;
    try { await storage.delete(`entry:${oldId}`); } catch {}
    await updateEntry(newId, { versionOf: null });
    setEntries(prev => prev.filter(e => e.id !== oldId));
    setUpgradeChoice(null);
  };

  const resolveUpgradeKeep = () => {
    // No hace falta tocar nada — versionOf ya apunta al draft, queda como "versión anterior"
    setUpgradeChoice(null);
  };

  // ---------- USER SELECT SCREEN ----------
  if (loaded && !currentUser) {
    return (
      <div style={{ minHeight: "100vh", background: BG, color: TEXT, fontFamily: FONT_BODY, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div style={{ maxWidth: 380, width: "100%", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}><FuziaLogo size={40} /></div>
          <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.5, marginBottom: 4 }}>FUZIA STUDIO</div>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 8 }}>Panel de Métricas</div>
          <div style={{ fontSize: 13, opacity: 0.6, marginBottom: 40 }}>Elegí quién sos para continuar</div>
          <div style={{ display: "flex", gap: 12 }}>
            {USERS.map((u) => (
              <button key={u} onClick={() => selectUser(u)}
                style={{ flex: 1, padding: "24px 12px", background: SURFACE, border: `1px solid ${BORDER}`, color: TEXT, cursor: "pointer", fontSize: 15, fontWeight: 700, letterSpacing: "0.05em", transition: "all .15s" }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = ACCENT; e.currentTarget.style.background = SURFACE_2; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.background = SURFACE; }}>
                <User size={20} style={{ opacity: 0.6, marginBottom: 8, display: "block", margin: "0 auto 8px" }} />
                {u}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 24, fontSize: 11, opacity: 0.4 }}>Biblioteca compartida — los dos ven todo</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: BG, color: TEXT, fontFamily: FONT_BODY }}>
      <style>{`
        * { box-sizing: border-box; }
        body { background: ${BG}; }
        .fz-btn { background: ${ACCENT}; color: #fff; border: none; padding: 12px 20px; font-weight: 700; font-size: 13px; letter-spacing: 0.03em; text-transform: uppercase; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: opacity .15s, transform .1s; font-family: ${FONT_DISPLAY}; }
        .fz-btn:hover:not(:disabled) { opacity: .88; }
        .fz-btn:active:not(:disabled) { transform: translateY(1px); }
        .fz-btn:disabled { opacity: .4; cursor: not-allowed; }
        .fz-btn:focus-visible, button:focus-visible, a:focus-visible, [role=button]:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 3px; }
        input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 1px solid ${ACCENT}; outline-offset: 2px; }
        .fz-btn-ghost { background: transparent; color: ${TEXT}; border: 1px solid ${BORDER}; }
        .fz-btn-ghost:hover:not(:disabled) { border-color: ${TEXT}; opacity: 1; }
        .fz-input { width: 100%; border: none; border-bottom: 1px solid ${BORDER}; background: transparent; padding: 10px 2px; font-size: 15px; color: ${TEXT}; font-family: inherit; }
        .fz-input:focus { outline: none; border-color: ${ACCENT}; }
        .fz-input option { background: ${SURFACE}; color: ${TEXT}; }
        .fz-card { background: ${SURFACE}; border: 1px solid ${BORDER}; transition: border-color .18s, transform .15s; }
        .fz-tab { flex: 1; padding: 11px; text-align: center; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; background: transparent; border: 1px solid ${BORDER}; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; color: ${TEXT_DIM}; transition: all .15s; font-family: ${FONT_DISPLAY}; }
        .fz-tab:hover { color: ${TEXT}; border-color: ${TEXT_DIM}; }
        .fz-tab.active { background: ${ACCENT}; color: #fff; border-color: ${ACCENT}; }
        .fz-drop { border: 1.5px dashed ${BORDER}; background: ${SURFACE}; transition: all .15s; }
        .fz-drop:hover, .fz-drop.over { border-color: ${ACCENT}; background: ${SURFACE_2}; }
        .fz-entry { animation: fzslidein .35s cubic-bezier(0.19, 1, 0.22, 1); }
        .fz-entry:hover { border-color: ${ACCENT}; transform: translateY(-2px); }
        .fz-view-enter { animation: fzfadein .35s ease-out; }
        .fz-num { font-family: ${FONT_MONO}; letter-spacing: -0.03em; font-feature-settings: "tnum" 1; }
        .fz-eyebrow { font-family: ${FONT_DISPLAY}; letter-spacing: 0.15em; text-transform: uppercase; font-weight: 700; }
        .fz-cat-stripe { position: absolute; left: 0; top: 0; bottom: 0; width: 3px; }
        @keyframes fzspin { to { transform: rotate(360deg); } }
        @keyframes fzslidein { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fzfadein { from { opacity: 0; } to { opacity: 1; } }
        .fz-spin { animation: fzspin 1s linear infinite; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: ${BG}; }
        ::-webkit-scrollbar-thumb { background: ${BORDER}; }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
        }
        @media (max-width: 900px) {
          .fz-two-col { grid-template-columns: 1fr !important; }
        }
        /* PRINT — para "Exportar PDF" desde el navegador */
        @media print {
          body { background: #fff !important; color: #000 !important; }
          .fz-noprint { display: none !important; }
          .fz-card { border-color: #ddd !important; background: #fff !important; box-shadow: none !important; }
          video, audio { display: none !important; }
          .fz-print-only { display: block !important; }
          header, aside, footer { display: none !important; }
          * { color: #111 !important; background-image: none !important; }
        }
        .fz-print-only { display: none; }
      `}</style>

      {/* HEADER */}
      <header style={{ borderBottom: `1px solid ${BORDER}`, padding: "18px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", background: BG, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
            style={{ background: "transparent", border: "none", color: TEXT, cursor: "pointer", padding: 6, display: "flex", alignItems: "center", gap: 10 }}
          >
            <MenuIcon size={18} />
            <FuziaLogo size={22} />
          </button>
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.2em", opacity: 0.5, fontWeight: 700 }}>FUZIA STUDIO</div>
            <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-0.02em", display: "flex", alignItems: "center", gap: 8 }}>
              Panel de Métricas
              <span style={{ background: ACCENT, color: "#fff", fontSize: 9, padding: "2px 6px", letterSpacing: "0.05em", fontWeight: 700 }}>v3.6</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => setMenuOpen(true)} style={{ background: "transparent", border: `1px solid ${BORDER}`, color: TEXT_DIM, padding: "8px 12px", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <User size={13} /> {currentUser}
          </button>
          {view !== "new" && (
            <button className="fz-btn" onClick={() => { resetForm(); setView("new"); }}>
              <Plus size={16} /> Analizar
            </button>
          )}
        </div>
      </header>

      {/* SIDE MENU */}
      {menuOpen && (
        <SideMenu
          currentUser={currentUser}
          entriesCount={entries.length}
          onGoBiblioteca={() => { setMenuOpen(false); setView("dashboard"); setActiveId(null); }}
          onGoStudio={() => { setMenuOpen(false); setView("studio"); setActiveId(null); }}
          onSwitchUser={() => selectUser(null)}
          onClose={() => setMenuOpen(false)}
        />
      )}

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 28px 80px" }}>
        {!loaded && (<div style={{ textAlign: "center", padding: 60, opacity: 0.5 }}><Loader2 className="fz-spin" size={24} /></div>)}

        {/* DASHBOARD */}
        {loaded && view === "dashboard" && (
          <>
            {entries.length === 0 ? (
              <div style={{ textAlign: "center", padding: "80px 20px" }}>
                <Film size={40} style={{ opacity: 0.25, marginBottom: 16 }} />
                <div style={{ fontSize: 15, marginBottom: 24, opacity: 0.6 }}>Todavía no hay piezas analizadas.</div>
                <button className="fz-btn" onClick={() => setView("new")}><Plus size={16} /> Analizar la primera</button>
              </div>
            ) : (
              <>
                {trendData.length > 1 && (
                  <div className="fz-card" style={{ padding: "22px 18px 12px", marginBottom: 24 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
                      <TrendingUp size={14} /> ÍNDICE GENERAL — TENDENCIA DEL STUDIO
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="2 4" stroke={BORDER} vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: TEXT_DIM }} axisLine={{ stroke: BORDER }} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: TEXT_DIM }} axisLine={false} tickLine={false} width={30} />
                        <Tooltip contentStyle={{ fontSize: 12, background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 0, color: TEXT }} formatter={(v) => [`${v}`, "Índice"]} labelFormatter={() => ""} />
                        <Line type="monotone" dataKey="index" stroke={ACCENT} strokeWidth={2.5} dot={{ r: 4, fill: ACCENT }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* TOOLBAR: search + filters + sort + select */}
                <FilterToolbar
                  searchText={searchText} setSearchText={setSearchText}
                  showFilters={showFilters} setShowFilters={setShowFilters}
                  activeFilterCount={activeFilterCount}
                  filterCategory={filterCategory} setFilterCategory={setFilterCategory}
                  filterPieceType={filterPieceType} setFilterPieceType={setFilterPieceType}
                  filterAuthor={filterAuthor} setFilterAuthor={setFilterAuthor}
                  filterTag={filterTag} setFilterTag={setFilterTag}
                  scoreRange={scoreRange} setScoreRange={setScoreRange}
                  sortBy={sortBy} setSortBy={setSortBy}
                  allAuthors={allAuthors} allTags={allTags}
                  clearFilters={clearFilters}
                  selectionMode={selectionMode} setSelectionMode={setSelectionMode}
                  selectedCount={selectedIds.size}
                  onBulkDelete={bulkDelete}
                  onCancelSelection={() => { setSelectionMode(false); setSelectedIds(new Set()); }}
                />

                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 12 }}>
                  BIBLIOTECA COMPARTIDA · {filteredEntries.length}
                  {filteredEntries.length !== entries.length && (
                    <span style={{ opacity: 0.6, marginLeft: 6, fontWeight: 400 }}>de {entries.length}</span>
                  )}
                </div>

                {filteredEntries.length === 0 ? (
                  <div className="fz-card" style={{ padding: "40px 20px", textAlign: "center", opacity: 0.6 }}>
                    <div style={{ fontSize: 13, marginBottom: 10 }}>Ninguna pieza coincide con los filtros actuales.</div>
                    {activeFilterCount > 0 && (
                      <button className="fz-btn-ghost fz-btn" onClick={clearFilters}>Limpiar filtros</button>
                    )}
                  </div>
                ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
                  {filteredEntries.map((e) => {
                    const isSel = selectedIds.has(e.id);
                    const clickCard = () => {
                      if (selectionMode) toggleSelect(e.id);
                      else { setActiveId(e.id); setView("detail"); }
                    };
                    return (
                    <button key={e.id} onClick={clickCard} className="fz-card fz-entry"
                      style={{ textAlign: "left", cursor: "pointer", color: TEXT, transition: "border-color .15s, transform .15s", padding: 0, display: "flex", flexDirection: "column", position: "relative", borderColor: isSel ? ACCENT : undefined }}>
                      <div className="fz-cat-stripe" style={{ background: categoryColor(e.category) }} />
                      {selectionMode && (
                        <div style={{ position: "absolute", top: 10, left: 10, zIndex: 2 }}>
                          {isSel ? <CheckSquare size={22} color={ACCENT} fill={ACCENT + "20"} /> : <Square size={22} color={TEXT_DIM} />}
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 14, padding: "14px 14px 14px 20px", alignItems: "flex-start" }}>
                        {e.thumb ? <img src={e.thumb} alt="" style={{ width: 76, height: 76, objectFit: "cover", flexShrink: 0, marginLeft: selectionMode ? 24 : 0 }} />
                          : <div style={{ width: 76, height: 76, background: SURFACE_2, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginLeft: selectionMode ? 24 : 0 }}><Film size={22} color={TEXT_DIM} /></div>}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}{e.versionOf && <span style={{ fontSize: 10, opacity: 0.6, marginLeft: 6, fontFamily: FONT_MONO, color: OK }}>v2+</span>}{e.draftOnly && <span style={{ fontSize: 9, marginLeft: 6, fontFamily: FONT_MONO, color: OK, border: `1px solid ${OK}`, padding: "1px 5px" }}>DRAFT</span>}</div>
                          <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, marginTop: 4 }}>
                            <span style={{ color: categoryColor(e.category) }}>{e.category}</span>
                            {e.duration ? ` · ${Math.round(e.duration)}s` : ""}
                            {e.technical?.bpm ? ` · ${e.technical.bpm}bpm` : ""}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                            {e.format && (
                              <span style={{ background: `${ACCENT}25`, color: ACCENT, fontSize: 9, padding: "2px 6px", fontWeight: 700, letterSpacing: "0.05em" }}>{e.format.aspect}</span>
                            )}
                            {(e.tags || []).slice(0, 2).map((tg, i) => (
                              <span key={i} style={{ background: SURFACE_2, border: `1px solid ${BORDER}`, fontSize: 9, padding: "2px 5px", opacity: 0.75 }}>{tg.value}</span>
                            ))}
                            <span className="fz-eyebrow" style={{ fontSize: 9, opacity: 0.45 }}>por {e.author || "?"}</span>
                          </div>
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div className="fz-num" style={{ fontSize: 32, fontWeight: 700, color: scoreColor(e.overallIndex), lineHeight: 1 }}>{e.overallIndex}</div>
                          <div className="fz-eyebrow" style={{ fontSize: 8, opacity: 0.5, marginTop: 3 }}>ÍNDICE</div>
                        </div>
                      </div>
                      <div style={{ padding: "0 14px 14px 20px" }}>
                        <SegmentBar value={e.overallIndex} segments={26} height={5} />
                      </div>
                    </button>
                    );
                  })}
                </div>
                )}
              </>
            )}
          </>
        )}

        {/* NEW ENTRY */}
        {view === "new" && (
          <div>
            <button className="fz-btn-ghost fz-btn" style={{ marginBottom: 24 }} onClick={() => { resetForm(); setView("dashboard"); }}>Volver</button>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 22 }}>Nueva pieza</div>

            <div className="fz-two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
              {/* LEFT: metadata */}
              <div>
                {versioningOf && (
                  <div style={{ marginBottom: 18, padding: "12px 14px", background: `${OK}15`, border: `1px solid ${OK}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <div style={{ fontSize: 12 }}>
                      <span className="fz-eyebrow" style={{ color: OK, fontSize: 10, marginRight: 6 }}>NUEVA VERSIÓN</span>
                      de "<strong>{entries.find(e => e.id === versioningOf)?.title || "pieza anterior"}</strong>". Cuando termine, vas a poder comparar.
                    </div>
                    <button onClick={() => setVersioningOf(null)} style={{ background: "transparent", border: "none", color: TEXT_DIM, cursor: "pointer" }}><X size={16} /></button>
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
                  {PIECE_TYPES.map(pt => {
                    const Icon = pt.icon;
                    const isActive = pieceType === pt.key;
                    return (
                      <button
                        key={pt.key}
                        className={`fz-tab ${isActive ? "active" : ""}`}
                        onClick={() => !pt.disabled && setPieceType(pt.key)}
                        disabled={pt.disabled}
                        style={pt.disabled ? { opacity: 0.4, cursor: "not-allowed" } : {}}
                        title={pt.hint || ""}
                      >
                        <Icon size={14} /> {pt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Toggle 3 vías: Completo / Draft / Pre-flight */}
                <div style={{ display: "flex", gap: 0, marginBottom: 10, border: `1px solid ${BORDER}` }}>
                  <button
                    onClick={() => setAnalysisMode("completo")}
                    className="fz-tab"
                    style={{ flex: 1, borderColor: "transparent", background: analysisMode === "completo" ? SURFACE_2 : "transparent", color: analysisMode === "completo" ? TEXT : TEXT_DIM, borderRight: `1px solid ${BORDER}` }}
                  >
                    Completo
                  </button>
                  <button
                    onClick={() => setAnalysisMode("draft")}
                    className="fz-tab"
                    style={{ flex: 1, borderColor: "transparent", background: analysisMode === "draft" ? SURFACE_2 : "transparent", color: analysisMode === "draft" ? OK : TEXT_DIM, borderRight: `1px solid ${BORDER}` }}
                    title="Análisis completo pero liviano — para iterar rápido"
                  >
                    Draft
                  </button>
                  <button
                    onClick={() => setAnalysisMode("preflight")}
                    className="fz-tab"
                    style={{ flex: 1, borderColor: "transparent", background: analysisMode === "preflight" ? SURFACE_2 : "transparent", color: analysisMode === "preflight" ? WARN : TEXT_DIM }}
                    title="Rápido: solo veredicto GO / REVISAR / NO"
                  >
                    <Zap size={13} /> Pre-flight
                  </button>
                </div>
                {analysisMode === "preflight" && (
                  <div style={{ marginBottom: 22, fontSize: 11, opacity: 0.55, lineHeight: 1.4 }}>
                    Modo rápido: solo veredicto <strong style={{ color: OK }}>GO</strong> / <strong style={{ color: WARN }}>REVISAR</strong> / <strong style={{ color: ACCENT }}>NO PUBLICAR</strong>. Salta audio y cortes, gasta menos crédito.
                  </div>
                )}
                {analysisMode === "draft" && (
                  <div style={{ marginBottom: 22, fontSize: 11, opacity: 0.55, lineHeight: 1.4 }}>
                    Análisis completo (scores + consejos) pero con menos frames — para iterar mientras seguís editando, sin gastar como si fuera la versión final.
                  </div>
                )}
                {analysisMode === "completo" && tags.some(t => t.value === "IA Generativa") && (
                  <div style={{ marginBottom: 22, padding: "10px 12px", background: `${OK}12`, border: `1px solid ${OK}60`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 12 }}>
                    <span>Esta pieza es <strong>IA Generativa</strong> — ¿probamos <strong style={{ color: OK }}>Draft</strong> primero para iterar más barato?</span>
                    <button onClick={() => setAnalysisMode("draft")} style={{ background: OK, color: "#000", border: "none", padding: "6px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>Usar Draft</button>
                  </div>
                )}

                <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>TÍTULO</label>
                <input className="fz-input" style={{ marginBottom: 20 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ej. Showreel FUZIA v3" />

                <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>CATEGORÍA</label>
                <select className="fz-input" style={{ marginBottom: 20 }} value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>

                <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>TAGS</label>
                <div style={{ marginBottom: 20 }}>
                  <TagPicker
                    tags={tags}
                    onChange={setTags}
                    registry={tagRegistry || {}}
                    onAddNew={addNewTagValue}
                  />
                </div>

                <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>CONTEXTO (opcional)</label>
                <textarea className="fz-input" style={{ marginBottom: 20, minHeight: 90, resize: "vertical" }} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder="a quién va dirigida, música, si es draft o final, para qué cliente…" />

                <div style={{ fontSize: 11, opacity: 0.5, padding: "10px 12px", border: `1px solid ${BORDER}`, marginBottom: 20 }}>
                  <User size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  Analizando como <strong style={{ color: TEXT }}>{currentUser}</strong>. Va a la biblioteca compartida.
                </div>

                {error && <div style={{ color: ACCENT, fontSize: 13, marginBottom: 12, display: "flex", gap: 6, alignItems: "flex-start" }}><AlertCircle size={14} style={{ flexShrink: 0, marginTop: 2 }} /> {error}</div>}
                {warnings.length > 0 && warnings.map((w, i) => (
                  <div key={i} style={{ color: WARN, fontSize: 12, marginBottom: 8, display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <AlertCircle size={13} style={{ flexShrink: 0, marginTop: 2 }} /> {w}
                  </div>
                ))}

                {analyzing && progress.step && (
                  <div className="fz-card" style={{ padding: 14, marginBottom: 12 }}>
                    <div style={{ fontSize: 12, marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
                      <span>{progress.step}</span><span style={{ opacity: 0.55 }}>{Math.round(progress.pct * 100)}%</span>
                    </div>
                    <div style={{ height: 3, background: BORDER }}>
                      <div style={{ height: "100%", width: `${progress.pct * 100}%`, background: ACCENT, transition: "width .3s" }} />
                    </div>
                  </div>
                )}

                <button className="fz-btn" style={{ width: "100%", justifyContent: "center", marginTop: 4 }} onClick={runAnalysis} disabled={analyzing}>
                  {analyzing ? <><Loader2 size={16} className="fz-spin" /> Analizando…</> : "Analizar pieza"}
                </button>
              </div>

              {/* RIGHT: upload / preview */}
              <div>
                {pieceType === "video" && (
                  videoFile && videoPreviewUrl ? (
                    <div>
                      <div style={{ position: "relative", background: "#000", marginBottom: 12 }}>
                        <video src={videoPreviewUrl} muted loop autoPlay playsInline controls
                          style={{ width: "100%", display: "block", maxHeight: 420, objectFit: "contain", background: "#000" }} />
                        {!analyzing && (
                          <button onClick={() => { setVideoFile(null); setVideoMeta(null); if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl); setVideoPreviewUrl(null); }}
                            style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.7)", color: "#fff", border: "none", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <X size={16} />
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: TEXT_DIM, display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
                        <span>{videoFile.name}</span>
                        {videoMeta && <span>{videoMeta.duration?.toFixed(1)}s</span>}
                        {videoMeta && <span>{videoMeta.width}×{videoMeta.height}</span>}
                        <span>{(videoFile.size / 1024 / 1024).toFixed(1)}MB</span>
                      </div>
                      {videoMeta?.format && (
                        <div style={{ border: `1px solid ${ACCENT}`, padding: "10px 12px", background: `${ACCENT}15` }}>
                          <div style={{ fontSize: 10, color: ACCENT, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 4 }}>FORMATO DETECTADO</div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{videoMeta.format.aspect} · {videoMeta.format.platform}</div>
                          <div style={{ fontSize: 11, opacity: 0.55, marginTop: 3 }}>Se evaluará con benchmarks de {videoMeta.format.retentionBenchmark.replace("-", " ")}</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <label className={`fz-drop ${dragOver ? "over" : ""}`}
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px", textAlign: "center", cursor: "pointer", minHeight: 320 }}>
                      <Upload size={32} style={{ opacity: 0.4, marginBottom: 12 }} />
                      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Arrastrá el video acá</div>
                      <div style={{ fontSize: 12, opacity: 0.5, marginBottom: 12 }}>o hacé click para elegir</div>
                      <div style={{ fontSize: 11, opacity: 0.4, maxWidth: 260 }}>
                        MP4 hasta 100MB · frames + audio + cortes + retención estimada
                      </div>
                      <input type="file" accept="video/*" style={{ display: "none" }} onChange={(e) => handleVideo(e.target.files?.[0])} />
                    </label>
                  )
                )}

                {pieceType === "graphic" && (
                  graphicFile && graphicPreviewUrl ? (
                    <div>
                      <div style={{ position: "relative", background: "#000", marginBottom: 12 }}>
                        <img src={graphicPreviewUrl} alt="" style={{ width: "100%", display: "block", maxHeight: 520, objectFit: "contain", background: "#000" }} />
                        {!analyzing && (
                          <button onClick={() => { setGraphicFile(null); setGraphicMeta(null); if (graphicPreviewUrl) URL.revokeObjectURL(graphicPreviewUrl); setGraphicPreviewUrl(null); }}
                            style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.7)", color: "#fff", border: "none", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <X size={16} />
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: TEXT_DIM, display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
                        <span>{graphicFile.name}</span>
                        {graphicMeta && <span>{graphicMeta.width}×{graphicMeta.height}</span>}
                        <span>{(graphicFile.size / 1024 / 1024).toFixed(1)}MB</span>
                      </div>
                      {graphicMeta?.format && (
                        <div style={{ border: `1px solid ${ACCENT}`, padding: "10px 12px", background: `${ACCENT}15` }}>
                          <div style={{ fontSize: 10, color: ACCENT, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 4 }}>FORMATO DETECTADO</div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{graphicMeta.format.aspect} · {graphicMeta.format.platform}</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <label className={`fz-drop ${dragOver ? "over" : ""}`}
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px", textAlign: "center", cursor: "pointer", minHeight: 320 }}>
                      <Upload size={32} style={{ opacity: 0.4, marginBottom: 12 }} />
                      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Arrastrá la imagen acá</div>
                      <div style={{ fontSize: 12, opacity: 0.5, marginBottom: 12 }}>o hacé click para elegir</div>
                      <div style={{ fontSize: 11, opacity: 0.4, maxWidth: 260 }}>
                        JPG, PNG, WEBP hasta 20MB · posters, key visuals, posts, thumbnails
                      </div>
                      <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleGraphic(e.target.files?.[0])} />
                    </label>
                  )
                )}

                {pieceType === "audio" && (
                  <div className="fz-card" style={{ padding: "60px 20px", textAlign: "center", opacity: 0.5 }}>
                    <Music size={32} style={{ marginBottom: 12 }} />
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Análisis de audio suelto</div>
                    <div style={{ fontSize: 11, marginTop: 6 }}>Próximamente — jingles, tracks, voice-overs.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* DETAIL */}
        {view === "detail" && active && (
          <DetailView active={active} entries={entries} deleteEntry={deleteEntry} updateEntry={updateEntry} tagRegistry={tagRegistry || {}} onAddTagValue={addNewTagValue}
            onNewVersion={() => {
              setVersioningOf(active.id);
              setTitle(active.title.replace(/\s*v\d+(\.\d+)?$/, "") + " · nueva versión");
              setCategory(active.category);
              setNotes(active.notes || "");
              setTags(active.tags || []);
              setPieceType(active.pieceType || "video");
              setView("new");
            }}
            onCompareWithPrevious={(previousId) => { setActiveId(active.id); setCompareId(previousId); setView("compare"); }}
            onOpenEntry={(id) => setActiveId(id)}
            onBack={() => { setView("dashboard"); setActiveId(null); }} />
        )}

        {view === "studio" && (
          <StudioDashboard
            entries={entries}
            onBack={() => setView("dashboard")}
            onOpenEntry={(id) => { setActiveId(id); setView("detail"); }}
          />
        )}

        {view === "compare" && active && compareId && (
          <CompareView
            newer={active}
            older={entries.find(e => e.id === compareId)}
            onBack={() => { setView("detail"); setCompareId(null); }}
            onOpenEntry={(id) => { setActiveId(id); setView("detail"); setCompareId(null); }}
          />
        )}
      </main>

      {/* MODAL: qué hacer con el draft al graduarlo a análisis completo/preflight */}
      {upgradeChoice && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div className="fz-card" style={{ maxWidth: 440, width: "100%", padding: 26 }}>
            <div className="fz-eyebrow" style={{ fontSize: 11, color: OK, marginBottom: 8 }}>DRAFT GRADUADO</div>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 10, fontFamily: FONT_DISPLAY }}>
              ¿Qué hacemos con "{upgradeChoice.oldTitle}"?
            </div>
            <div style={{ fontSize: 13, opacity: 0.7, lineHeight: 1.5, marginBottom: 20 }}>
              Ya tenés el análisis completo de la versión final. El draft anterior puede quedar
              como referencia para comparar, o podés borrarlo si ya no lo necesitás.
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button className="fz-btn" onClick={resolveUpgradeKeep} style={{ justifyContent: "center" }}>
                Guardar como versión anterior
              </button>
              <button className="fz-btn-ghost fz-btn" onClick={resolveUpgradeReplace} style={{ justifyContent: "center" }}>
                Reemplazar — borrar el draft
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Barra de marcadores tipo "capítulos de YouTube" debajo del video —
// junta puntos de fuga + consejos con timestamp, click salta el player a ese segundo.
function MarkerBar({ duration, markers, onSeek }) {
  const clean = (markers || []).filter(m => m.t != null && duration > 0);
  if (!clean.length) return null;
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ position: "relative", height: 8, background: BORDER, marginBottom: 6 }}>
        {clean.map((m, i) => (
          <button
            key={i}
            onClick={() => onSeek(m.t)}
            title={`${m.t}s — ${m.label}`}
            style={{
              position: "absolute", top: -2, left: `${Math.min(98, (m.t / duration) * 100)}%`,
              width: 4, height: 12, background: m.color, border: "none", cursor: "pointer", padding: 0,
            }}
          />
        ))}
      </div>
      <div className="fz-eyebrow" style={{ fontSize: 9, opacity: 0.4 }}>
        {clean.length} punto{clean.length !== 1 ? "s" : ""} marcado{clean.length !== 1 ? "s" : ""} — click en el video o en un consejo para saltar ahí
      </div>
    </div>
  );
}

function AudioScrubber({ envelope, videoUrl, dynamicRange, tailSilent }) {
  const audioRef = useRef(null);
  const [playingAt, setPlayingAt] = useState(null);

  const playSegment = (t) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(t - 0.2, 0);
    audioRef.current.play().catch(() => {});
    setPlayingAt(t);
    clearTimeout(playSegment._timer);
    playSegment._timer = setTimeout(() => {
      audioRef.current?.pause();
      setPlayingAt(null);
    }, 2200);
  };

  const handleClick = (e) => {
    if (!videoUrl || !e?.activeLabel) return;
    playSegment(Number(e.activeLabel));
  };

  return (
    <div className="fz-card" style={{ padding: "16px 12px", marginTop: 24 }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 4, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 6px" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Music size={14} /> ENVOLVENTE DE AUDIO</span>
        {videoUrl && <span style={{ color: ACCENT, fontWeight: 700, fontSize: 10 }}>{playingAt != null ? `▶ reproduciendo ${playingAt}s` : "click para escuchar ese tramo"}</span>}
      </div>
      <ResponsiveContainer width="100%" height={110}>
        <AreaChart data={envelope} onClick={videoUrl ? handleClick : undefined} style={{ cursor: videoUrl ? "pointer" : "default" }}>
          <XAxis dataKey="t" tick={{ fontSize: 9, fill: TEXT_DIM }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} hide />
          <Area type="monotone" dataKey="level" stroke={TEXT} strokeWidth={1.2} fill={TEXT} fillOpacity={0.12} />
        </AreaChart>
      </ResponsiveContainer>
      <div style={{ fontSize: 11, opacity: 0.55, padding: "0 6px", marginTop: 4 }}>
        {dynamicRange != null && `Rango dinámico: ${dynamicRange}dB`}
        {tailSilent && " · termina en silencio"}
      </div>
      {videoUrl ? (
        <audio ref={audioRef} src={videoUrl} preload="none" />
      ) : (
        <div style={{ fontSize: 11, opacity: 0.4, padding: "6px 6px 0" }}>Esta pieza no tiene video guardado para reproducir por tramo — subida antes de esta función, o falló el guardado.</div>
      )}
    </div>
  );
}

const ADVICE_AREA_LABEL = {
  edición: "Edición", "edición.": "Edición",
  creatividad: "Creatividad",
  habilidad: "Habilidad",
  tecnica_visual: "Técnica visual",
};

function DetailView({ active, entries, deleteEntry, updateEntry, tagRegistry, onAddTagValue, onNewVersion, onCompareWithPrevious, onOpenEntry, onBack }) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(active.title);
  const [editCategory, setEditCategory] = useState(active.category);
  const [editNotes, setEditNotes] = useState(active.notes || "");
  const [editTags, setEditTags] = useState(active.tags || []);
  const [saving, setSaving] = useState(false);
  const videoRef = useRef(null);

  const seekTo = (t) => {
    if (t == null || !videoRef.current) return;
    videoRef.current.currentTime = Math.max(t - 0.15, 0);
    videoRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    videoRef.current.play().catch(() => {});
  };

  useEffect(() => {
    // Si cambia la pieza activa, resetear el form de edición
    setEditing(false);
    setEditTitle(active.title);
    setEditCategory(active.category);
    setEditNotes(active.notes || "");
    setEditTags(active.tags || []);
  }, [active.id]);

  const saveEdits = async () => {
    setSaving(true);
    try {
      await updateEntry(active.id, {
        title: editTitle.trim() || active.title,
        category: editCategory,
        notes: editNotes,
        tags: editTags,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const cancelEdits = () => {
    setEditTitle(active.title);
    setEditCategory(active.category);
    setEditNotes(active.notes || "");
    setEditTags(active.tags || []);
    setEditing(false);
  };

  const t = active.technical;
  const isGraphic = active.pieceType === "graphic" || active.mode === "graphic";
  const isPreflight = !!active.preflightOnly;
  const isDraftEntry = !!active.draftOnly;
  const previousVersion = active.versionOf ? entries.find(e => e.id === active.versionOf) : null;
  const avgRetention = active.retentionCurve?.length
    ? Math.round(active.retentionCurve.reduce((a, b) => a + b.retention, 0) / active.retentionCurve.length)
    : null;
  const qualLabel = qualitativeLabel(active.overallIndex);
  const isSandbox = active.category === "Sandbox";
  const catColor = categoryColor(active.category);
  const metricsToShow = isGraphic ? METRIC_KEYS_GRAPHIC : METRIC_KEYS;
  const additionalToShow = isGraphic ? ADDITIONAL_METRICS_GRAPHIC : ADDITIONAL_METRICS_VIDEO;

  const prioritario = (active.advice || []).filter(a => a.priority === "prioritario");
  const puedeZafar = (active.advice || []).filter(a => a.priority === "puede_zafar");

  const printPDF = () => {
    window.print();
  };

  return (
    <div className="fz-view-enter">
      {/* Print header — solo visible al imprimir */}
      <div className="fz-print-only" style={{ marginBottom: 20, borderBottom: `2px solid #111`, paddingBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <FuziaLogo size={32} color="#111" />
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.2em", opacity: 0.6 }}>FUZIA STUDIO · Reporte de análisis</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{active.title}</div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 3 }}>
              {new Date(active.createdAt).toLocaleDateString("es-AR", { year: 'numeric', month: 'long', day: 'numeric' })}
              {" · "}Por {active.author || "?"}{" · "}{active.category}
            </div>
          </div>
        </div>
      </div>

      <div className="fz-noprint" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
        <button className="fz-btn-ghost fz-btn" onClick={onBack}>Volver</button>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {previousVersion && (
            <button className="fz-btn-ghost fz-btn" onClick={() => onCompareWithPrevious(previousVersion.id)} title={`Comparar con "${previousVersion.title}"`}>
              <ArrowUpDown size={13} /> Comparar con anterior
            </button>
          )}
          {!isPreflight && (
            <button className="fz-btn-ghost fz-btn" onClick={onNewVersion} title="Analizar una nueva versión de esta pieza">
              <Plus size={13} /> Nueva versión
            </button>
          )}
          <button className="fz-btn-ghost fz-btn" onClick={printPDF} title="Guardar como PDF desde el navegador">
            Exportar PDF
          </button>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4, gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {!editing ? (
            <>
              <div style={{ fontSize: 11, opacity: 0.55, fontWeight: 700, letterSpacing: "0.05em" }}>
                <span style={{ color: catColor }}>{active.category}</span> · {isGraphic ? "Gráfica" : "Video"} · por {active.author || "?"}
                {isPreflight && <span style={{ marginLeft: 8, color: WARN, fontFamily: FONT_MONO }}>· PRE-FLIGHT</span>}
                {isDraftEntry && <span style={{ marginLeft: 8, color: OK, fontFamily: FONT_MONO }}>· DRAFT</span>}
                {previousVersion && <span style={{ marginLeft: 8, color: OK, fontFamily: FONT_MONO }}>· NUEVA VERSIÓN</span>}
              </div>
              <div className="fz-num" style={{ fontSize: 32, fontWeight: 700, wordBreak: "break-word", fontFamily: FONT_DISPLAY, letterSpacing: "-0.01em" }}>{active.title}</div>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 8 }}>
                {active.format && (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 10px", background: `${ACCENT}15`, border: `1px solid ${ACCENT}40` }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: ACCENT }}>{active.format.aspect}</span>
                    <span style={{ fontSize: 11, opacity: 0.8 }}>{active.format.platform}</span>
                  </div>
                )}
                {(active.tags || []).map((tg, i) => (
                  <span key={i} style={{ background: SURFACE_2, border: `1px solid ${BORDER}`, padding: "5px 10px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <TagIcon size={10} style={{ opacity: 0.5 }} /> {tg.value}
                  </span>
                ))}
              </div>
              {active.notes && <div style={{ fontSize: 13, opacity: 0.6, marginTop: 8, maxWidth: 640 }}>{active.notes}</div>}
            </>
          ) : (
            <div className="fz-card" style={{ padding: 18, marginBottom: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", opacity: 0.55, marginBottom: 12 }}>EDITAR METADATA</div>

              <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>TÍTULO</label>
              <input className="fz-input" style={{ marginBottom: 16 }} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />

              <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>CATEGORÍA</label>
              <select className="fz-input" style={{ marginBottom: 16 }} value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>

              <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>TAGS</label>
              <div style={{ marginBottom: 16 }}>
                <TagPicker tags={editTags} onChange={setEditTags} registry={tagRegistry} onAddNew={onAddTagValue} />
              </div>

              <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>NOTAS / CONTEXTO</label>
              <textarea className="fz-input" style={{ minHeight: 70, resize: "vertical", marginBottom: 14 }} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />

              <div style={{ display: "flex", gap: 8 }}>
                <button className="fz-btn" onClick={saveEdits} disabled={saving}>
                  {saving ? <><Loader2 size={14} className="fz-spin" /> Guardando…</> : <><Check size={14} /> Guardar</>}
                </button>
                <button className="fz-btn-ghost fz-btn" onClick={cancelEdits} disabled={saving}>Cancelar</button>
              </div>
              <div style={{ fontSize: 10, opacity: 0.4, marginTop: 10 }}>
                Solo cambia la metadata — no se re-analiza la pieza, no gasta créditos.
              </div>
            </div>
          )}
        </div>
        {!editing && (
          <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
            <button onClick={() => setEditing(true)}
              style={{ background: "none", border: "none", cursor: "pointer", opacity: 0.55, padding: 6, color: TEXT }}
              title="Editar metadata"
              onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
              onMouseLeave={(e) => e.currentTarget.style.opacity = 0.55}>
              <Edit3 size={18} />
            </button>
            <button onClick={() => { if (confirm("¿Eliminar esta pieza?")) deleteEntry(active.id); }}
              style={{ background: "none", border: "none", cursor: "pointer", opacity: 0.4, padding: 6, color: TEXT }}
              title="Eliminar"
              onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
              onMouseLeave={(e) => e.currentTarget.style.opacity = 0.4}>
              <Trash2 size={18} />
            </button>
          </div>
        )}
      </div>

      {/* VIDEO PLAYER (solo video) */}
      {!isGraphic && active.videoUrl && (
        <div style={{ marginTop: 16 }}>
          <div style={{ background: "#000" }}>
            <video ref={videoRef} src={active.videoUrl} controls playsInline style={{ width: "100%", maxHeight: 460, display: "block" }} />
          </div>
          <MarkerBar
            duration={active.duration}
            markers={[
              ...(active.retentionDrops || []).map(d => ({ t: d.t, label: d.reason, color: ACCENT })),
              ...(active.advice || []).filter(a => a.t != null).map(a => ({ t: a.t, label: a.text, color: a.priority === "prioritario" ? ACCENT : WARN })),
            ]}
            onSeek={seekTo}
          />
        </div>
      )}

      {/* GRÁFICA - imagen completa */}
      {isGraphic && active.thumb && (
        <div style={{ marginTop: 16, background: "#000", display: "flex", justifyContent: "center" }}>
          <img src={active.thumb} alt="" style={{ width: "100%", maxHeight: 600, objectFit: "contain", display: "block" }} />
        </div>
      )}

      {active.analysisWarnings?.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, border: `1px solid ${WARN}40`, background: `${WARN}10` }}>
          <div style={{ fontSize: 11, color: WARN, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 6 }}>ANÁLISIS PARCIAL</div>
          {active.analysisWarnings.map((w, i) => (
            <div key={i} style={{ fontSize: 12, opacity: 0.75, marginBottom: 2 }}>{w}</div>
          ))}
        </div>
      )}

      {/* PRE-FLIGHT VERDICT — pieza en modo rápido */}
      {isPreflight && <PreflightVerdict active={active} />}

      {/* SCORE DESTACADO */}
      {!isPreflight && (
      <div style={{
        marginTop: 20, padding: "26px 24px", background: SURFACE, border: `1px solid ${BORDER}`,
        display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, position: "relative", overflow: "hidden",
      }}>
        <div className="fz-cat-stripe" style={{ background: catColor, width: 5 }} />
        <div style={{ marginLeft: 8 }}>
          <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.65, marginBottom: 6 }}>ÍNDICE GENERAL</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
            <div className="fz-num" style={{ fontSize: 84, fontWeight: 700, lineHeight: 1, color: scoreColor(active.overallIndex) }}>
              <AnimatedNumber value={active.overallIndex} />
            </div>
            <div className="fz-eyebrow" style={{ padding: "6px 14px", background: `${qualLabel.color}20`, border: `1px solid ${qualLabel.color}`, color: qualLabel.color, fontSize: 13 }}>
              {qualLabel.text}
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 340, fontSize: 12, opacity: 0.6, lineHeight: 1.5 }}>
          {isSandbox
            ? "Para piezas SNDBX, este índice mide ambición técnica, coherencia de voz y nivel de publicación — no potencial comercial."
            : "Combina las 6 métricas ACE (Attention, Branding, Processing Ease, Engagement, Persuasion, Strategic Fit) ponderadas según el tipo de pieza, más craft, sync y pacing como factores adicionales."}
        </div>
      </div>
      )}

      {/* TELEMETRY GRID — solo video, no pre-flight */}
      {!isGraphic && !isPreflight && (
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: 12, marginTop: 16,
      }}>
        {avgRetention != null && (
          <TelemetryCard label="Retención promedio" value={avgRetention} unit="%" barValue={avgRetention} icon={TrendingUp} />
        )}
        {t?.syncRatio != null && (
          <TelemetryCard label="Sync corte-beat" value={t.syncRatio} unit="%" barValue={t.syncRatio} icon={Zap} />
        )}
        {t?.bpm != null && (
          <TelemetryCard label="BPM" value={t.bpm} icon={Music} valueColor={TEXT}
            hint={t.bpm < 90 ? "downtempo" : t.bpm < 120 ? "mid" : t.bpm < 140 ? "uptempo" : "high energy"} />
        )}
        {t?.cutCount != null && (
          <TelemetryCard label="Cortes totales" value={t.cutCount} icon={Film} valueColor={TEXT}
            hint={active.duration ? `1 cada ${(active.duration / Math.max(t.cutCount, 1)).toFixed(1)}s` : null} />
        )}
        {t?.dynamicRange != null && (
          <TelemetryCard label="Rango dinámico" value={t.dynamicRange} unit="dB" icon={Music}
            valueColor={t.dynamicRange > 15 ? OK : t.dynamicRange > 8 ? WARN : ACCENT}
            hint={t.dynamicRange > 15 ? "bien dinámico" : t.dynamicRange > 8 ? "moderado" : "muy comprimido"} />
        )}
      </div>
      )}

      {!isPreflight && (<>
      <div style={{ display: "grid", gridTemplateColumns: isGraphic ? "1fr" : "1fr 1fr", gap: 20, marginTop: 28 }} className="fz-two-col">
        {!isGraphic && active.retentionCurve?.length > 0 && (
          <div className="fz-card" style={{ padding: "18px 14px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 12, display: "flex", alignItems: "center", gap: 6, padding: "0 6px" }}>
              <Activity size={14} /> CURVA DE RETENCIÓN ESTIMADA
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={active.retentionCurve} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="retGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={ACCENT} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke={BORDER} vertical={false} />
                <XAxis dataKey="t" tick={{ fontSize: 10, fill: TEXT_DIM }} axisLine={{ stroke: BORDER }} tickLine={false} label={{ value: "segundos", position: "insideBottom", offset: -2, fontSize: 10, fill: TEXT_DIM }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: TEXT_DIM }} axisLine={false} tickLine={false} width={30} unit="%" />
                <Tooltip contentStyle={{ fontSize: 12, background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 0, color: TEXT }} formatter={(v) => [`${v}%`, "Retención"]} labelFormatter={(l) => `${l}s`} />
                <Area type="monotone" dataKey="retention" stroke={ACCENT} strokeWidth={2} fill="url(#retGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="fz-card" style={{ padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 6 }}>DIAGNÓSTICO POR MÉTRICA</div>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={metricsToShow.map(m => ({ metric: m.label, value: active.scores?.[m.key] ?? 0 }))}>
              <PolarGrid stroke={BORDER} />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: TEXT }} />
              <Radar dataKey="value" stroke={ACCENT} fill={ACCENT} fillOpacity={0.35} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {!isGraphic && active.retentionDrops?.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 8 }}>PUNTOS DE FUGA</div>
          {active.retentionDrops.map((d, i) => (
            <button key={i} onClick={() => seekTo(d.t)} className="fz-card"
              style={{ padding: 12, marginBottom: 6, display: "flex", gap: 12, alignItems: "flex-start", width: "100%", textAlign: "left", cursor: active.videoUrl ? "pointer" : "default", color: TEXT }}>
              <div className="fz-num" style={{ background: ACCENT, color: "#fff", padding: "4px 10px", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{d.t}s</div>
              <div style={{ fontSize: 13, lineHeight: 1.4 }}>{d.reason}</div>
            </button>
          ))}
        </div>
      )}

      {/* MÉTRICAS ACE + ADICIONALES CON TIPS */}
      <div style={{ marginTop: 28 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 4 }}>MÉTRICAS ACE</div>
        <div style={{ fontSize: 11, opacity: 0.4, marginBottom: 14 }}>Attention, Branding, Processing Ease, Engagement, Persuasion, Strategic Fit — el mismo framework que usa Meta para medir creativos.</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px 28px", marginBottom: 26 }} className="fz-two-col">
          {ACE_METRICS.map((m) => {
            const v = active.scores?.[m.key];
            if (v == null) return null;
            const tip = active.metricTips?.[m.key];
            return (
              <div key={m.key}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", opacity: 0.85 }}>{m.label}</span>
                  <span style={{ color: scoreColor(v), fontSize: 20, fontWeight: 800, letterSpacing: "-0.01em" }}>{v}</span>
                </div>
                <SegmentBar value={v} segments={20} height={8} />
                <div style={{ fontSize: 10, opacity: 0.45, marginTop: 6, letterSpacing: "0.02em" }}>{m.desc}</div>
                {tip && (
                  <div style={{ marginTop: 8, padding: "8px 10px", background: `${WARN}12`, borderLeft: `2px solid ${WARN}`, fontSize: 11.5, lineHeight: 1.5 }}>
                    💡 {tip}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 14 }}>MÉTRICAS ADICIONALES</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px 28px" }} className="fz-two-col">
          {additionalToShow.map((m) => {
            const v = active.scores?.[m.key];
            if (v == null) return null;
            const tip = active.metricTips?.[m.key];
            return (
              <div key={m.key}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", opacity: 0.85 }}>{m.label}</span>
                  <span style={{ color: scoreColor(v), fontSize: 20, fontWeight: 800, letterSpacing: "-0.01em" }}>{v}</span>
                </div>
                <SegmentBar value={v} segments={20} height={8} />
                <div style={{ fontSize: 10, opacity: 0.45, marginTop: 6, letterSpacing: "0.02em" }}>{m.desc}</div>
                {tip && (
                  <div style={{ marginTop: 8, padding: "8px 10px", background: `${WARN}12`, borderLeft: `2px solid ${WARN}`, fontSize: 11.5, lineHeight: 1.5 }}>
                    💡 {tip}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* REALISMO ↔ ESTILIZACIÓN — solo SNDBX, es descriptivo, no bueno/malo */}
        {isSandbox && active.scores?.styleRealism != null && (
          <div style={{ marginTop: 22, padding: 16, border: `1px solid ${CATEGORY_COLORS["Sandbox"]}50`, background: `${CATEGORY_COLORS["Sandbox"]}0A` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
              <span className="fz-eyebrow" style={{ fontSize: 11, color: CATEGORY_COLORS["Sandbox"] }}>REALISMO ↔ ESTILIZACIÓN</span>
              <span className="fz-num" style={{ color: CATEGORY_COLORS["Sandbox"], fontSize: 18 }}>{active.scores.styleRealism}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 10, opacity: 0.5, whiteSpace: "nowrap" }}>Hiperrealista</span>
              <SegmentBar value={active.scores.styleRealism} segments={26} height={7} color={CATEGORY_COLORS["Sandbox"]} />
              <span style={{ fontSize: 10, opacity: 0.5, whiteSpace: "nowrap" }}>Caricatura</span>
            </div>
            <div style={{ fontSize: 10, opacity: 0.45, marginTop: 8 }}>
              Es descriptivo, no un score de calidad — mide dónde se para la pieza en ese eje, no si eso está bien o mal.
            </div>
            {active.metricTips?.styleRealism && (
              <div style={{ marginTop: 10, padding: "8px 10px", background: `${CATEGORY_COLORS["Sandbox"]}15`, borderLeft: `2px solid ${CATEGORY_COLORS["Sandbox"]}`, fontSize: 11.5, lineHeight: 1.5 }}>
                💡 {active.metricTips.styleRealism}
              </div>
            )}
          </div>
        )}
      </div>

      {/* AUDIO SCRUBBER */}
      {t?.audioEnvelope?.length > 0 && (
        <AudioScrubber envelope={t.audioEnvelope} videoUrl={active.videoUrl} dynamicRange={t.dynamicRange} tailSilent={t.tailSilent} />
      )}

      {/* CONSEJOS — PRIORITARIO vs PUEDE ZAFAR */}
      {active.advice?.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 14 }}>CONSEJOS</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }} className="fz-two-col">
            {prioritario.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: ACCENT, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <AlertCircle size={13} /> PRIORITARIO
                </div>
                {prioritario.map((a, i) => (
                  <div key={i} className="fz-card" style={{ padding: 12, marginBottom: 8, borderLeft: `3px solid ${ACCENT}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.5, textTransform: "uppercase" }}>
                        {ADVICE_AREA_LABEL[a.area] || a.area}
                      </div>
                      {a.t != null && !isGraphic && (
                        <button onClick={() => seekTo(a.t)} className="fz-num"
                          style={{ background: `${ACCENT}20`, border: `1px solid ${ACCENT}`, color: ACCENT, fontSize: 10, padding: "2px 8px", cursor: active.videoUrl ? "pointer" : "default" }}>
                          ▶ {a.t}s
                        </button>
                      )}
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.5 }}>{a.text}</div>
                  </div>
                ))}
              </div>
            )}
            {puedeZafar.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: WARN, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle2 size={13} /> PUEDE ZAFAR
                </div>
                {puedeZafar.map((a, i) => (
                  <div key={i} className="fz-card" style={{ padding: 12, marginBottom: 8, borderLeft: `3px solid ${WARN}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.5, textTransform: "uppercase" }}>
                        {ADVICE_AREA_LABEL[a.area] || a.area}
                      </div>
                      {a.t != null && !isGraphic && (
                        <button onClick={() => seekTo(a.t)} className="fz-num"
                          style={{ background: `${WARN}20`, border: `1px solid ${WARN}`, color: WARN, fontSize: 10, padding: "2px 8px", cursor: active.videoUrl ? "pointer" : "default" }}>
                          ▶ {a.t}s
                        </button>
                      )}
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.5 }}>{a.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CÓMO MEJORAR EL PROMPT — piezas con tag IA Generativa */}
      {active.promptImprovement && (
        <div style={{ marginTop: 28, padding: 22, background: SURFACE_2, border: `1px solid ${BORDER}` }}>
          <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55, marginBottom: 4 }}>CÓMO MEJORAR EL PROMPT</div>
          <div style={{ fontSize: 12, opacity: 0.5, marginBottom: 16 }}>Para volver a generar esta pieza con un resultado más sólido.</div>

          {active.promptImprovement.model_suggestion && (
            <div style={{ marginBottom: 14 }}>
              <span className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, marginRight: 8 }}>MODELO SUGERIDO</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{active.promptImprovement.model_suggestion}</span>
            </div>
          )}

          {active.promptImprovement.improved_prompt && (
            <div style={{ marginBottom: 14 }}>
              <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, marginBottom: 8 }}>PROMPT MEJORADO</div>
              <div style={{ position: "relative" }}>
                <div style={{ background: BG, border: `1px solid ${BORDER}`, padding: 14, fontFamily: FONT_MONO, fontSize: 12.5, lineHeight: 1.6, color: TEXT, paddingRight: 90 }}>
                  {active.promptImprovement.improved_prompt}
                </div>
                <button
                  onClick={() => navigator.clipboard?.writeText(active.promptImprovement.improved_prompt)}
                  className="fz-btn-ghost fz-btn"
                  style={{ position: "absolute", top: 10, right: 10, padding: "6px 10px", fontSize: 10 }}
                >
                  Copiar
                </button>
              </div>
            </div>
          )}

          {active.promptImprovement.notes && (
            <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.8 }}>{active.promptImprovement.notes}</div>
          )}
        </div>
      )}

      {/* RESUMEN + MÚSICA */}
      <div style={{ marginTop: 28, padding: 22, background: SURFACE_2, border: `1px solid ${BORDER}` }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 8 }}>RESUMEN</div>
        <div style={{ fontSize: 15, lineHeight: 1.55 }}>{active.summary}</div>

        {active.musicNotes && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 6 }}>MÚSICA</div>
            <div style={{ fontSize: 13, lineHeight: 1.5 }}>{active.musicNotes}</div>
          </div>
        )}
      </div>
      </>)}
    </div>
  );
}

// ---------- TAG PICKER ----------
function TagPicker({ tags, onChange, registry, onAddNew }) {
  const [openGroup, setOpenGroup] = useState(null);
  const [newValue, setNewValue] = useState("");

  const isSelected = (group, value) =>
    tags.some(t => t.group === group && t.value.toLowerCase() === value.toLowerCase());

  const toggle = (group, value) => {
    if (isSelected(group, value)) {
      onChange(tags.filter(t => !(t.group === group && t.value.toLowerCase() === value.toLowerCase())));
    } else {
      onChange([...tags, { group, value }]);
    }
  };

  const submitNew = async (group) => {
    if (!newValue.trim()) return;
    await onAddNew(group, newValue);
    onChange([...tags, { group, value: newValue.trim() }]);
    setNewValue("");
  };

  return (
    <div>
      {tags.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {tags.map((tg, i) => (
            <span key={i} style={{ background: `${ACCENT}25`, color: ACCENT, border: `1px solid ${ACCENT}60`, padding: "5px 8px 5px 10px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
              {tg.value}
              <button onClick={() => onChange(tags.filter((_, j) => j !== i))}
                style={{ background: "transparent", border: "none", color: ACCENT, cursor: "pointer", padding: 0, display: "flex", alignItems: "center" }}>
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {TAG_GROUP_DEFS.map(g => (
          <button key={g.key}
            onClick={() => setOpenGroup(openGroup === g.key ? null : g.key)}
            style={{
              background: openGroup === g.key ? SURFACE_2 : "transparent",
              border: `1px solid ${openGroup === g.key ? ACCENT : BORDER}`,
              color: openGroup === g.key ? ACCENT : TEXT_DIM,
              padding: "6px 10px", fontSize: 11, letterSpacing: "0.05em", textTransform: "uppercase", fontWeight: 700, cursor: "pointer",
            }}>
            + {g.label}
          </button>
        ))}
      </div>
      {openGroup && (
        <div style={{ marginTop: 12, padding: 12, background: SURFACE_2, border: `1px solid ${BORDER}` }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            {(registry[openGroup] || []).map(v => (
              <button key={v} onClick={() => toggle(openGroup, v)}
                style={{
                  background: isSelected(openGroup, v) ? ACCENT : "transparent",
                  border: `1px solid ${isSelected(openGroup, v) ? ACCENT : BORDER}`,
                  color: isSelected(openGroup, v) ? "#fff" : TEXT,
                  padding: "5px 10px", fontSize: 12, cursor: "pointer",
                }}>
                {v}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submitNew(openGroup); } }}
              placeholder="+ nuevo tag"
              style={{ flex: 1, background: BG, border: `1px solid ${BORDER}`, padding: "6px 10px", fontSize: 12, color: TEXT, fontFamily: "inherit" }}
            />
            <button onClick={() => submitNew(openGroup)}
              style={{ background: ACCENT, color: "#fff", border: "none", padding: "6px 12px", fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", cursor: "pointer" }}>
              Agregar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- SIDE MENU ----------
function SideMenu({ currentUser, entriesCount, onGoBiblioteca, onGoStudio, onSwitchUser, onClose }) {
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 90 }} />
      <aside style={{
        position: "fixed", top: 0, left: 0, bottom: 0, width: 280, background: SURFACE, borderRight: `1px solid ${BORDER}`,
        zIndex: 100, padding: 22, display: "flex", flexDirection: "column",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <FuziaLogo size={26} />
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: TEXT, cursor: "pointer" }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ marginBottom: 8, fontSize: 10, opacity: 0.5, letterSpacing: "0.12em", fontWeight: 700 }}>NAVEGACIÓN</div>
        <button onClick={onGoBiblioteca}
          style={{ display: "flex", alignItems: "center", gap: 12, background: "transparent", border: "none", color: TEXT, padding: "12px 8px", cursor: "pointer", textAlign: "left", fontSize: 14, borderBottom: `1px solid ${BORDER}` }}>
          <Layers size={16} /> Biblioteca <span style={{ opacity: 0.5, fontSize: 12, marginLeft: "auto" }}>{entriesCount}</span>
        </button>
        <button onClick={onGoStudio}
          style={{ display: "flex", alignItems: "center", gap: 12, background: "transparent", border: "none", color: TEXT, padding: "12px 8px", cursor: "pointer", textAlign: "left", fontSize: 14, borderBottom: `1px solid ${BORDER}` }}>
          <LayoutDashboard size={16} /> Dashboard del estudio
        </button>

        <div style={{ marginTop: 32, marginBottom: 8, fontSize: 10, opacity: 0.5, letterSpacing: "0.12em", fontWeight: 700 }}>CUENTA</div>
        <div style={{ padding: "12px 8px", fontSize: 13, opacity: 0.7, borderBottom: `1px solid ${BORDER}` }}>
          Sos <strong style={{ color: TEXT }}>{currentUser}</strong>
        </div>
        <button onClick={onSwitchUser}
          style={{ display: "flex", alignItems: "center", gap: 12, background: "transparent", border: "none", color: TEXT_DIM, padding: "12px 8px", cursor: "pointer", textAlign: "left", fontSize: 13 }}>
          <User size={14} /> Cambiar de usuario
        </button>
      </aside>
    </>
  );
}

// ---------- STUDIO DASHBOARD ----------
function StudioDashboard({ entries, onBack, onOpenEntry }) {
  const [patterns, setPatterns] = useState(null);
  const [patternsLoading, setPatternsLoading] = useState(false);
  const [patternsError, setPatternsError] = useState("");
  const [patternsUpdatedAt, setPatternsUpdatedAt] = useState(null);

  useEffect(() => {
    // Cargar el último análisis de patrones cacheado (si existe)
    (async () => {
      try {
        const r = await storage.get("studio_patterns");
        if (r?.value) {
          const parsed = JSON.parse(r.value);
          setPatterns(parsed.data);
          setPatternsUpdatedAt(parsed.updatedAt);
        }
      } catch {}
    })();
  }, []);

  const runPatternAnalysis = async () => {
    setPatternsLoading(true);
    setPatternsError("");
    try {
      const result = await analyzeStudioPatterns(entries);
      if (!result) throw new Error("Sin respuesta");
      setPatterns(result);
      const stamp = Date.now();
      setPatternsUpdatedAt(stamp);
      try {
        await storage.set("studio_patterns", JSON.stringify({ data: result, updatedAt: stamp }));
      } catch {}
    } catch (e) {
      setPatternsError("No se pudo generar el análisis. Probá de nuevo en un momento.");
    } finally {
      setPatternsLoading(false);
    }
  };

  if (!entries.length) {
    return (
      <div>
        <button className="fz-btn-ghost fz-btn" style={{ marginBottom: 22 }} onClick={onBack}>Volver</button>
        <div style={{ textAlign: "center", padding: 60, opacity: 0.5 }}>
          <LayoutDashboard size={40} style={{ marginBottom: 12 }} />
          <div>El dashboard del estudio se llena cuando tengan al menos una pieza analizada.</div>
        </div>
      </div>
    );
  }

  // Métricas agregadas
  const total = entries.length;
  const avgIndex = Math.round(entries.reduce((a, e) => a + (e.overallIndex || 0), 0) / total);
  const byCategory = {};
  const byPieceType = { video: 0, graphic: 0, audio: 0 };
  const tagCount = {};
  const weakMetrics = {};
  const byAuthor = {};
  const sortedByDate = [...entries].sort((a, b) => a.createdAt - b.createdAt);
  const trendData = sortedByDate.map((e, i) => ({ n: i + 1, idx: e.overallIndex, title: e.title }));

  entries.forEach(e => {
    byCategory[e.category] = (byCategory[e.category] || 0) + 1;
    const pt = e.pieceType || e.mode || "video";
    if (byPieceType[pt] != null) byPieceType[pt]++;
    byAuthor[e.author || "?"] = (byAuthor[e.author || "?"] || 0) + 1;
    (e.tags || []).forEach(tg => {
      tagCount[tg.value] = (tagCount[tg.value] || 0) + 1;
    });
    // métricas débiles: cualquier score < 55 cuenta
    Object.entries(e.scores || {}).forEach(([k, v]) => {
      if (v != null && v < 55) weakMetrics[k] = (weakMetrics[k] || 0) + 1;
    });
  });

  // Agregados por cliente — cada pieza con un tag del grupo "client" cuenta
  const byClient = {};
  entries.forEach(e => {
    const clientTags = (e.tags || []).filter(tg => tg.group === "client");
    clientTags.forEach(tg => {
      if (!byClient[tg.value]) byClient[tg.value] = { pieces: [], scores: [], weakByMetric: {} };
      byClient[tg.value].pieces.push(e);
      if (e.overallIndex != null) byClient[tg.value].scores.push(e.overallIndex);
      Object.entries(e.scores || {}).forEach(([k, v]) => {
        if (v != null && v < 55) byClient[tg.value].weakByMetric[k] = (byClient[tg.value].weakByMetric[k] || 0) + 1;
      });
    });
  });

  const clients = Object.entries(byClient)
    .map(([name, d]) => ({
      name,
      count: d.pieces.length,
      avgScore: d.scores.length ? Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length) : null,
      weakestMetric: Object.entries(d.weakByMetric).sort((a, b) => b[1] - a[1])[0],
      pieces: d.pieces,
    }))
    .sort((a, b) => b.count - a.count);

  const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const topWeak = Object.entries(weakMetrics).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const metricLabel = (k) => METRIC_KEYS_GRAPHIC.find(m => m.key === k)?.label || METRIC_KEYS.find(m => m.key === k)?.label || k;

  // Piezas top / bottom
  const top3 = [...entries].sort((a, b) => (b.overallIndex || 0) - (a.overallIndex || 0)).slice(0, 3);
  const bottom3 = [...entries].sort((a, b) => (a.overallIndex || 0) - (b.overallIndex || 0)).slice(0, 3);

  return (
    <div>
      <button className="fz-btn-ghost fz-btn" style={{ marginBottom: 22 }} onClick={onBack}>Volver</button>

      <div style={{ fontSize: 11, opacity: 0.55, fontWeight: 700, letterSpacing: "0.12em", marginBottom: 4 }}>DASHBOARD</div>
      <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 22 }}>Panorama del estudio</div>

      {/* KPIs top */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 28 }}>
        <TelemetryCard label="Piezas analizadas" value={total} icon={Layers} valueColor={TEXT} />
        <TelemetryCard label="Índice promedio" value={avgIndex} barValue={avgIndex} icon={Activity} />
        <TelemetryCard label="Videos" value={byPieceType.video} icon={Film} valueColor={TEXT} />
        <TelemetryCard label="Gráficas" value={byPieceType.graphic} icon={ImageIcon} valueColor={TEXT} />
      </div>

      {/* Tendencia */}
      {trendData.length > 1 && (
        <div className="fz-card" style={{ padding: "22px 18px 12px", marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
            <TrendingUp size={14} /> ÍNDICE GENERAL — TENDENCIA
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="2 4" stroke={BORDER} vertical={false} />
              <XAxis dataKey="n" tick={{ fontSize: 10, fill: TEXT_DIM }} axisLine={{ stroke: BORDER }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: TEXT_DIM }} axisLine={false} tickLine={false} width={30} />
              <Tooltip contentStyle={{ fontSize: 12, background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 0, color: TEXT }} formatter={(v) => [`${v}`, "Índice"]} labelFormatter={(l) => `Pieza #${l}`} />
              <Line type="monotone" dataKey="idx" stroke={ACCENT} strokeWidth={2.5} dot={{ r: 4, fill: ACCENT }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Grid: Categorías + Métricas débiles */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }} className="fz-two-col">
        <div className="fz-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 14 }}>DISTRIBUCIÓN POR CATEGORÍA</div>
          {Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([cat, count]) => {
            const pct = Math.round((count / total) * 100);
            return (
              <div key={cat} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                  <span>{cat}</span>
                  <span style={{ opacity: 0.6 }}>{count} · {pct}%</span>
                </div>
                <SegmentBar value={pct} segments={20} height={5} color={ACCENT} />
              </div>
            );
          })}
        </div>

        <div className="fz-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 14 }}>MÉTRICAS QUE MÁS CUESTAN</div>
          {topWeak.length === 0 ? (
            <div style={{ fontSize: 12, opacity: 0.5 }}>Ninguna métrica está apareciendo consistentemente débil — buen síntoma.</div>
          ) : (
            topWeak.map(([k, n]) => (
              <div key={k} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                  <span>{metricLabel(k)}</span>
                  <span style={{ opacity: 0.6 }}>{n} de {total} piezas</span>
                </div>
                <SegmentBar value={Math.round((n / total) * 100)} segments={20} height={5} color={WARN} />
              </div>
            ))
          )}
          <div style={{ fontSize: 10, opacity: 0.5, marginTop: 8 }}>Cuenta piezas donde el score fue menor a 55.</div>
        </div>
      </div>

      {/* Tags */}
      {topTags.length > 0 && (
        <div className="fz-card" style={{ padding: 18, marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 14 }}>TAGS MÁS USADOS</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {topTags.map(([tag, count]) => (
              <span key={tag} style={{ background: SURFACE_2, border: `1px solid ${BORDER}`, padding: "5px 10px", fontSize: 12 }}>
                {tag} <span style={{ opacity: 0.5, marginLeft: 4 }}>×{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top / Bottom */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }} className="fz-two-col">
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: OK, marginBottom: 10 }}>MEJORES PIEZAS</div>
          {top3.map(e => (
            <button key={e.id} onClick={() => onOpenEntry(e.id)} className="fz-card"
              style={{ display: "flex", gap: 10, padding: 10, marginBottom: 6, alignItems: "center", cursor: "pointer", color: TEXT, textAlign: "left", width: "100%" }}>
              {e.thumb && <img src={e.thumb} alt="" style={{ width: 44, height: 44, objectFit: "cover", flexShrink: 0 }} />}
              <div style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
                <div style={{ fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}</div>
                <div style={{ fontSize: 10, opacity: 0.5 }}>{e.category}</div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: scoreColor(e.overallIndex) }}>{e.overallIndex}</div>
            </button>
          ))}
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: ACCENT, marginBottom: 10 }}>PARA REVISITAR</div>
          {bottom3.map(e => (
            <button key={e.id} onClick={() => onOpenEntry(e.id)} className="fz-card"
              style={{ display: "flex", gap: 10, padding: 10, marginBottom: 6, alignItems: "center", cursor: "pointer", color: TEXT, textAlign: "left", width: "100%" }}>
              {e.thumb && <img src={e.thumb} alt="" style={{ width: 44, height: 44, objectFit: "cover", flexShrink: 0 }} />}
              <div style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
                <div style={{ fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}</div>
                <div style={{ fontSize: 10, opacity: 0.5 }}>{e.category}</div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: scoreColor(e.overallIndex) }}>{e.overallIndex}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Por cliente */}
      {clients.length > 0 && (
        <div className="fz-card" style={{ padding: 18, marginBottom: 24 }}>
          <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
            <TagIcon size={13} /> POR CLIENTE
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {clients.map(cli => {
              const weakLabel = cli.weakestMetric
                ? (METRIC_KEYS_GRAPHIC.find(m => m.key === cli.weakestMetric[0])?.label
                    || METRIC_KEYS.find(m => m.key === cli.weakestMetric[0])?.label
                    || cli.weakestMetric[0])
                : null;
              return (
                <div key={cli.name} className="fz-card" style={{ padding: 14, background: SURFACE_2 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em" }}>{cli.name}</div>
                      <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, marginTop: 3 }}>{cli.count} pieza{cli.count !== 1 ? "s" : ""}</div>
                    </div>
                    {cli.avgScore != null && (
                      <div style={{ textAlign: "right" }}>
                        <div className="fz-num" style={{ fontSize: 26, fontWeight: 700, color: scoreColor(cli.avgScore), lineHeight: 1 }}>{cli.avgScore}</div>
                        <div className="fz-eyebrow" style={{ fontSize: 9, opacity: 0.5, marginTop: 2 }}>PROMEDIO</div>
                      </div>
                    )}
                  </div>
                  {cli.avgScore != null && <SegmentBar value={cli.avgScore} segments={20} height={5} />}
                  {weakLabel && (
                    <div style={{ marginTop: 10, fontSize: 11, opacity: 0.7 }}>
                      <span className="fz-eyebrow" style={{ color: WARN, fontSize: 9, marginRight: 6 }}>PATRÓN</span>
                      {weakLabel} bajo en {cli.weakestMetric[1]} de {cli.count} pieza{cli.count !== 1 ? "s" : ""}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 4, marginTop: 12, flexWrap: "wrap" }}>
                    {cli.pieces.slice(0, 5).map(p => (
                      <button key={p.id} onClick={() => onOpenEntry(p.id)}
                        style={{ background: "transparent", border: `1px solid ${BORDER}`, padding: 0, cursor: "pointer" }}
                        title={p.title}>
                        {p.thumb ? <img src={p.thumb} alt="" style={{ width: 36, height: 36, objectFit: "cover", display: "block" }} />
                          : <div style={{ width: 36, height: 36, background: SURFACE, display: "flex", alignItems: "center", justifyContent: "center" }}><Film size={12} color={TEXT_DIM} /></div>}
                      </button>
                    ))}
                    {cli.pieces.length > 5 && (
                      <div style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, opacity: 0.5, border: `1px solid ${BORDER}` }}>
                        +{cli.pieces.length - 5}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 10, opacity: 0.4, marginTop: 12 }}>
            Los clientes aparecen acá cuando taggeás una pieza con el grupo "Cliente" al analizarla.
          </div>
        </div>
      )}

      {/* Autores */}
      {Object.keys(byAuthor).length > 1 && (
        <div className="fz-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 14 }}>APORTE POR AUTOR</div>
          {Object.entries(byAuthor).sort((a, b) => b[1] - a[1]).map(([author, count]) => (
            <div key={author} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span>{author}</span>
                <span style={{ opacity: 0.6 }}>{count} pieza{count !== 1 ? "s" : ""}</span>
              </div>
              <SegmentBar value={Math.round((count / total) * 100)} segments={20} height={5} />
            </div>
          ))}
        </div>
      )}

      {/* POR CLIENTE — historial agregado */}
      {Object.keys(byClient).length > 0 && (
        <div style={{ marginTop: 32 }}>
          <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55, marginBottom: 4 }}>POR CLIENTE</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4, fontFamily: FONT_DISPLAY }}>Historial agregado</div>
          <div style={{ fontSize: 12, opacity: 0.55, marginBottom: 16 }}>
            Cada pieza tageada con un cliente se agrupa acá — patrones que solo aparecen mirando el conjunto.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {Object.entries(byClient).sort((a, b) => b[1].pieces.length - a[1].pieces.length).map(([clientName, data]) => {
              const avgScore = data.scores.length ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length) : null;
              const topWeakForClient = Object.entries(data.weakByMetric).sort((a, b) => b[1] - a[1])[0];
              const metricLabel = (k) => METRIC_KEYS_GRAPHIC.find(m => m.key === k)?.label || METRIC_KEYS.find(m => m.key === k)?.label || k;
              return (
                <div key={clientName} className="fz-card" style={{ padding: 18, position: "relative", overflow: "hidden" }}>
                  <div className="fz-cat-stripe" style={{ background: ACCENT }} />
                  <div style={{ marginLeft: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div>
                        <div className="fz-eyebrow" style={{ fontSize: 9, color: ACCENT, marginBottom: 4 }}>CLIENTE</div>
                        <div style={{ fontSize: 18, fontWeight: 800, fontFamily: FONT_DISPLAY, letterSpacing: "-0.01em" }}>{clientName}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="fz-num" style={{ fontSize: 32, fontWeight: 700, color: scoreColor(avgScore), lineHeight: 1 }}>{avgScore ?? "—"}</div>
                        <div className="fz-eyebrow" style={{ fontSize: 8, opacity: 0.5, marginTop: 3 }}>PROMEDIO</div>
                      </div>
                    </div>
                    <SegmentBar value={avgScore ?? 0} segments={20} height={5} />
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 11, opacity: 0.65 }}>
                      <span>{data.pieces.length} pieza{data.pieces.length !== 1 ? "s" : ""}</span>
                      {topWeakForClient && (
                        <span>Flojea en <strong style={{ color: WARN }}>{metricLabel(topWeakForClient[0])}</strong></span>
                      )}
                    </div>
                    {/* Últimas 3 piezas del cliente en mini-lista */}
                    <div style={{ marginTop: 12, borderTop: `1px solid ${BORDER}`, paddingTop: 10 }}>
                      {data.pieces.slice(-3).reverse().map(p => (
                        <button key={p.id} onClick={() => onOpenEntry(p.id)}
                          style={{ display: "flex", justifyContent: "space-between", width: "100%", background: "transparent", border: "none", color: TEXT, padding: "6px 0", cursor: "pointer", textAlign: "left", fontSize: 12, alignItems: "center" }}>
                          <span style={{ opacity: 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1 }}>{p.title}</span>
                          <span className="fz-num" style={{ color: scoreColor(p.overallIndex), fontSize: 13, marginLeft: 8 }}>{p.overallIndex}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MÁS ALLÁ DEL VIDEO — patrones a nivel estudio */}
      <div style={{ marginTop: 32, padding: 22, background: SURFACE_2, border: `1px solid ${BORDER}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", opacity: 0.55 }}>MÁS ALLÁ DEL VIDEO</div>
            <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>Patrones a nivel estudio</div>
            <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4, maxWidth: 560 }}>
              No una pieza sola — qué está mostrando el conjunto del trabajo reciente sobre cómo está el estudio.
            </div>
          </div>
          <button className="fz-btn" onClick={runPatternAnalysis} disabled={patternsLoading || entries.length < 2}>
            {patternsLoading ? <><Loader2 size={14} className="fz-spin" /> Analizando…</> : (patterns ? "Actualizar análisis" : "Analizar el estudio")}
          </button>
        </div>

        {patternsUpdatedAt && (
          <div style={{ fontSize: 10, opacity: 0.4, marginBottom: 12 }}>
            Último análisis: {new Date(patternsUpdatedAt).toLocaleString("es-AR")} · basado en {Math.min(entries.length, 25)} piezas
          </div>
        )}
        {entries.length < 2 && (
          <div style={{ fontSize: 12, opacity: 0.5, marginTop: 12 }}>
            Cuando tengan al menos 2-3 piezas analizadas, este bloque va a poder cruzar los datos y sacar patrones.
          </div>
        )}
        {patternsError && (
          <div style={{ color: ACCENT, fontSize: 13, marginTop: 12, display: "flex", gap: 6, alignItems: "flex-start" }}>
            <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 2 }} /> {patternsError}
          </div>
        )}

        {patterns && !patternsLoading && (
          <div style={{ marginTop: 20 }}>
            {patterns.estudio_hoy && (
              <div style={{ padding: 16, background: BG, border: `1px solid ${BORDER}`, marginBottom: 20 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", opacity: 0.55, marginBottom: 8 }}>DÓNDE ESTÁ FUZIA HOY</div>
                <div style={{ fontSize: 14, lineHeight: 1.55 }}>{patterns.estudio_hoy}</div>
              </div>
            )}

            {patterns.patterns?.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", opacity: 0.55, marginBottom: 12 }}>PATRONES DETECTADOS</div>
                {patterns.patterns.map((p, i) => {
                  const kindColor = p.kind === "fortaleza" ? OK : p.kind === "debilidad" ? ACCENT : WARN;
                  const kindLabel = p.kind === "fortaleza" ? "FORTALEZA" : p.kind === "debilidad" ? "DEBILIDAD" : "TENDENCIA";
                  return (
                    <div key={i} className="fz-card" style={{ padding: 14, marginBottom: 8, borderLeft: `3px solid ${kindColor}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6, gap: 12, flexWrap: "wrap" }}>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{p.title}</div>
                        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: kindColor }}>{kindLabel}</div>
                      </div>
                      <div style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 8, opacity: 0.85 }}>{p.text}</div>
                      {p.actionable && (
                        <div style={{ fontSize: 12, lineHeight: 1.4, padding: "8px 10px", background: `${kindColor}12`, borderLeft: `2px solid ${kindColor}` }}>
                          💡 {p.actionable}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {patterns.que_priorizar?.length > 0 && (
              <div style={{ padding: 16, background: BG, border: `1px solid ${ACCENT}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: ACCENT, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <Zap size={11} /> QUÉ PRIORIZAR EN LAS PRÓXIMAS PIEZAS
                </div>
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.7 }}>
                  {patterns.que_priorizar.map((p, i) => <li key={i}>{p}</li>)}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- FILTER TOOLBAR (Nivel 1) ----------
function FilterToolbar({
  searchText, setSearchText,
  showFilters, setShowFilters,
  activeFilterCount,
  filterCategory, setFilterCategory,
  filterPieceType, setFilterPieceType,
  filterAuthor, setFilterAuthor,
  filterTag, setFilterTag,
  scoreRange, setScoreRange,
  sortBy, setSortBy,
  allAuthors, allTags,
  clearFilters,
  selectionMode, setSelectionMode,
  selectedCount, onBulkDelete, onCancelSelection,
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      {/* Fila 1: buscador + botones */}
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: showFilters ? 12 : 0, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 240px", minWidth: 240 }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", opacity: 0.4, pointerEvents: "none" }} />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por título, notas, tags…"
            style={{
              width: "100%", background: SURFACE, border: `1px solid ${BORDER}`,
              padding: "10px 32px 10px 34px", fontSize: 13, color: TEXT, fontFamily: "inherit",
            }}
          />
          {searchText && (
            <button onClick={() => setSearchText("")}
              style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", cursor: "pointer", opacity: 0.5, color: TEXT, padding: 4 }}>
              <X size={14} />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilters(!showFilters)}
          style={{
            background: showFilters ? ACCENT : "transparent",
            color: showFilters ? "#fff" : TEXT,
            border: `1px solid ${showFilters ? ACCENT : BORDER}`,
            padding: "10px 14px", fontSize: 12, letterSpacing: "0.05em", fontWeight: 700,
            textTransform: "uppercase", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6,
          }}>
          <Filter size={14} /> Filtros
          {activeFilterCount > 0 && (
            <span style={{ background: showFilters ? "#fff" : ACCENT, color: showFilters ? ACCENT : "#fff", padding: "1px 6px", fontSize: 10, fontWeight: 800, marginLeft: 2 }}>
              {activeFilterCount}
            </span>
          )}
        </button>

        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <ArrowUpDown size={13} style={{ position: "absolute", left: 10, opacity: 0.5, pointerEvents: "none" }} />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              background: SURFACE, border: `1px solid ${BORDER}`, color: TEXT,
              padding: "10px 14px 10px 32px", fontSize: 12, fontFamily: "inherit", cursor: "pointer",
              appearance: "none", paddingRight: 28,
            }}>
            <option value="date-desc">Más recientes primero</option>
            <option value="date-asc">Más antiguas primero</option>
            <option value="score-desc">Mayor score primero</option>
            <option value="score-asc">Menor score primero</option>
            <option value="title-asc">Título A-Z</option>
            <option value="category">Por categoría</option>
          </select>
        </div>

        {!selectionMode ? (
          <button
            onClick={() => setSelectionMode(true)}
            style={{
              background: "transparent", color: TEXT_DIM, border: `1px solid ${BORDER}`,
              padding: "10px 14px", fontSize: 12, letterSpacing: "0.05em", fontWeight: 700,
              textTransform: "uppercase", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 6,
            }}>
            <CheckSquare size={14} /> Seleccionar
          </button>
        ) : (
          <>
            <button onClick={onBulkDelete} disabled={!selectedCount}
              style={{
                background: selectedCount ? ACCENT : "transparent",
                color: selectedCount ? "#fff" : TEXT_DIM,
                border: `1px solid ${selectedCount ? ACCENT : BORDER}`,
                padding: "10px 14px", fontSize: 12, letterSpacing: "0.05em", fontWeight: 700,
                textTransform: "uppercase", cursor: selectedCount ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", gap: 6,
              }}>
              <Trash2 size={14} /> Borrar {selectedCount || ""}
            </button>
            <button onClick={onCancelSelection}
              style={{ background: "transparent", color: TEXT_DIM, border: `1px solid ${BORDER}`, padding: "10px 14px", fontSize: 12, letterSpacing: "0.05em", fontWeight: 700, textTransform: "uppercase", cursor: "pointer" }}>
              Cancelar
            </button>
          </>
        )}
      </div>

      {/* Fila 2: filtros expandibles */}
      {showFilters && (
        <div className="fz-card" style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
          <div>
            <div style={{ fontSize: 10, opacity: 0.55, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 6 }}>CATEGORÍA</div>
            <select className="fz-input" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={{ padding: "6px 2px" }}>
              <option value="all">Todas</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 10, opacity: 0.55, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 6 }}>TIPO DE PIEZA</div>
            <select className="fz-input" value={filterPieceType} onChange={(e) => setFilterPieceType(e.target.value)} style={{ padding: "6px 2px" }}>
              <option value="all">Todos</option>
              <option value="video">Video</option>
              <option value="graphic">Gráfica</option>
              <option value="audio">Audio</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 10, opacity: 0.55, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 6 }}>AUTOR</div>
            <select className="fz-input" value={filterAuthor} onChange={(e) => setFilterAuthor(e.target.value)} style={{ padding: "6px 2px" }}>
              <option value="all">Todos</option>
              {allAuthors.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 10, opacity: 0.55, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 6 }}>TAG</div>
            <select className="fz-input" value={filterTag} onChange={(e) => setFilterTag(e.target.value)} style={{ padding: "6px 2px" }}>
              <option value="all">Todos</option>
              {allTags.sort().map(tg => <option key={tg} value={tg}>{tg}</option>)}
            </select>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <div style={{ fontSize: 10, opacity: 0.55, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 8 }}>
              RANGO DE ÍNDICE: {scoreRange[0]} — {scoreRange[1]}
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <input type="range" min="0" max="100" value={scoreRange[0]}
                onChange={(e) => setScoreRange([Math.min(+e.target.value, scoreRange[1]), scoreRange[1]])}
                style={{ flex: 1, accentColor: ACCENT }} />
              <input type="range" min="0" max="100" value={scoreRange[1]}
                onChange={(e) => setScoreRange([scoreRange[0], Math.max(+e.target.value, scoreRange[0])])}
                style={{ flex: 1, accentColor: ACCENT }} />
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button onClick={clearFilters}
              style={{ gridColumn: "1 / -1", background: "transparent", color: ACCENT, border: `1px solid ${ACCENT}`, padding: "8px", fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", cursor: "pointer", marginTop: 6 }}>
              Limpiar todos los filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- ANIMATED NUMBER (para score destacado) ----------
function AnimatedNumber({ value }) {
  const v = useCountUp(value ?? 0);
  return <>{v}</>;
}

// ---------- PRE-FLIGHT VERDICT ----------
function PreflightVerdict({ active }) {
  const verdict = active.verdict || "REVISAR";
  const conf = active.confidence ?? null;
  const config = {
    GO: { label: "GO", color: OK, sub: "Está para publicar" },
    REVISAR: { label: "REVISAR", color: WARN, sub: "Algo puntual la baja de nivel" },
    NO_PUBLICAR: { label: "NO PUBLICAR", color: ACCENT, sub: "Problema estructural" },
  }[verdict] || { label: verdict, color: TEXT_DIM, sub: "" };

  return (
    <div style={{ marginTop: 20, background: SURFACE, border: `1px solid ${BORDER}`, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${config.color}20 0%, transparent 60%)`, pointerEvents: "none" }} />
      <div style={{ position: "relative", padding: "36px 28px" }}>
        <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, marginBottom: 12 }}>VEREDICTO PRE-FLIGHT</div>
        <div className="fz-num" style={{ fontSize: 96, fontWeight: 700, lineHeight: 1, color: config.color, fontFamily: FONT_DISPLAY, letterSpacing: "-0.02em" }}>
          {config.label}
        </div>
        <div style={{ fontSize: 14, marginTop: 12, opacity: 0.85 }}>{config.sub}</div>
        {conf != null && (
          <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 12, maxWidth: 320 }}>
            <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, whiteSpace: "nowrap" }}>CONFIANZA</div>
            <SegmentBar value={conf} segments={20} height={6} color={config.color} />
            <span className="fz-num" style={{ fontSize: 14, color: config.color }}>{conf}%</span>
          </div>
        )}
        {active.one_liner && (
          <div style={{ fontSize: 16, lineHeight: 1.5, marginTop: 26, maxWidth: 640, fontStyle: "italic", opacity: 0.9, borderLeft: `3px solid ${config.color}`, paddingLeft: 14 }}>
            {active.one_liner}
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 28 }} className="fz-two-col">
          {active.goEs?.length > 0 && (
            <div>
              <div className="fz-eyebrow" style={{ fontSize: 10, color: OK, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={12} /> A FAVOR
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
                {active.goEs.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
          {active.noGoEs?.length > 0 && (
            <div>
              <div className="fz-eyebrow" style={{ fontSize: 10, color: ACCENT, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <AlertCircle size={12} /> EN CONTRA
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
                {active.noGoEs.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
        </div>
        {active.quickFix && (
          <div style={{ marginTop: 20, padding: 14, background: BG, border: `1px solid ${WARN}` }}>
            <div className="fz-eyebrow" style={{ fontSize: 10, color: WARN, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
              <Zap size={12} /> ARREGLO RÁPIDO
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.5, fontWeight: 600 }}>{active.quickFix}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- COMPARE VIEW (v1 vs v2) ----------
function CompareView({ newer, older, onBack, onOpenEntry }) {
  if (!older) {
    return (
      <div>
        <button className="fz-btn-ghost fz-btn" style={{ marginBottom: 22 }} onClick={onBack}>Volver</button>
        <div style={{ opacity: 0.5 }}>No se encontró la versión anterior.</div>
      </div>
    );
  }

  const isGraphic = newer.pieceType === "graphic" || newer.mode === "graphic";
  const metrics = isGraphic ? METRIC_KEYS_GRAPHIC : METRIC_KEYS;

  // Delta por métrica
  const deltas = metrics.map(m => {
    const nv = newer.scores?.[m.key];
    const ov = older.scores?.[m.key];
    if (nv == null || ov == null) return null;
    return { key: m.key, label: m.label, older: ov, newer: nv, diff: nv - ov };
  }).filter(Boolean);

  // Datos para el radar superpuesto
  const radarData = metrics.map(m => ({
    metric: m.label,
    v2: newer.scores?.[m.key] ?? 0,
    v1: older.scores?.[m.key] ?? 0,
  }));

  const overallDiff = (newer.overallIndex ?? 0) - (older.overallIndex ?? 0);
  const overallColor = overallDiff > 0 ? OK : overallDiff < 0 ? ACCENT : TEXT_DIM;
  const overallSign = overallDiff > 0 ? "+" : "";

  const daysBetween = Math.round((newer.createdAt - older.createdAt) / (1000 * 60 * 60 * 24));

  return (
    <div className="fz-view-enter">
      <button className="fz-btn-ghost fz-btn" style={{ marginBottom: 22 }} onClick={onBack}>Volver al detalle</button>

      <div style={{ marginBottom: 6 }}>
        <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55 }}>COMPARACIÓN DE VERSIONES</div>
        <div style={{ fontSize: 28, fontWeight: 800, fontFamily: FONT_DISPLAY, letterSpacing: "-0.01em" }}>Qué cambió entre las dos versiones</div>
        <div style={{ fontSize: 12, opacity: 0.55, marginTop: 4 }}>
          {daysBetween === 0 ? "El mismo día" : `${daysBetween} día${daysBetween !== 1 ? "s" : ""} después`}
        </div>
      </div>

      {/* Comparación cabecera: dos piezas lado a lado */}
      <div className="fz-two-col" style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 16, alignItems: "center", marginTop: 20 }}>
        <VersionCard entry={older} label="ANTERIOR" onOpen={() => onOpenEntry(older.id)} />
        <div className="fz-num" style={{ fontSize: 34, fontWeight: 700, color: overallColor, textAlign: "center", padding: "0 4px" }}>
          {overallSign}{overallDiff}
        </div>
        <VersionCard entry={newer} label="NUEVA" onOpen={() => onOpenEntry(newer.id)} />
      </div>

      {/* Radar superpuesto */}
      <div className="fz-card" style={{ padding: 20, marginTop: 24 }}>
        <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55, marginBottom: 12 }}>MÉTRICAS SUPERPUESTAS</div>
        <ResponsiveContainer width="100%" height={280}>
          <RadarChart data={radarData}>
            <PolarGrid stroke={BORDER} />
            <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: TEXT }} />
            <Radar name="Anterior" dataKey="v1" stroke={TEXT_DIM} fill={TEXT_DIM} fillOpacity={0.15} strokeWidth={1.5} strokeDasharray="4 3" />
            <Radar name="Nueva" dataKey="v2" stroke={ACCENT} fill={ACCENT} fillOpacity={0.35} strokeWidth={2} />
            <Tooltip contentStyle={{ fontSize: 12, background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 0, color: TEXT }} />
          </RadarChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 20, marginTop: 8, fontSize: 11, justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 20, height: 2, background: TEXT_DIM, borderTop: `1px dashed ${TEXT_DIM}` }} />
            <span style={{ opacity: 0.65 }}>Anterior</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 20, height: 2, background: ACCENT }} />
            <span style={{ color: ACCENT }}>Nueva</span>
          </div>
        </div>
      </div>

      {/* Delta por métrica */}
      <div style={{ marginTop: 24 }}>
        <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55, marginBottom: 14 }}>DELTA POR MÉTRICA</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 24px" }} className="fz-two-col">
          {deltas.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).map(d => {
            const color = d.diff > 0 ? OK : d.diff < 0 ? ACCENT : TEXT_DIM;
            return (
              <div key={d.key} className="fz-card" style={{ padding: 14, display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>{d.label}</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span className="fz-num" style={{ fontSize: 22, color: scoreColor(d.older), opacity: 0.6 }}>{d.older}</span>
                    <span style={{ color: TEXT_DIM }}>→</span>
                    <span className="fz-num" style={{ fontSize: 22, color: scoreColor(d.newer) }}>{d.newer}</span>
                  </div>
                </div>
                <div className="fz-num" style={{ fontSize: 24, fontWeight: 700, color, minWidth: 60, textAlign: "right" }}>
                  {d.diff > 0 ? "+" : ""}{d.diff}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cambio narrativo */}
      <div style={{ marginTop: 28, padding: 22, background: SURFACE_2, border: `1px solid ${BORDER}` }}>
        <div className="fz-eyebrow" style={{ fontSize: 11, opacity: 0.55, marginBottom: 10 }}>RESUMEN DEL CAMBIO</div>
        <div style={{ fontSize: 15, lineHeight: 1.55, marginBottom: 12 }}>
          {overallDiff > 5 && `Subió ${overallDiff} puntos en total. La versión nueva está mejor.`}
          {overallDiff <= 5 && overallDiff >= -5 && `Casi no se movió el índice general (${overallSign}${overallDiff}) — los cambios son puntuales por métrica.`}
          {overallDiff < -5 && `Bajó ${Math.abs(overallDiff)} puntos. Vale la pena revisar qué se perdió al iterar.`}
        </div>
        {deltas.filter(d => d.diff >= 10).length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div className="fz-eyebrow" style={{ fontSize: 10, color: OK, marginBottom: 6 }}>MEJORAS FUERTES</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
              {deltas.filter(d => d.diff >= 10).map(d => (
                <li key={d.key}><strong>{d.label}</strong>: {d.older} → {d.newer} (<span style={{ color: OK }}>+{d.diff}</span>)</li>
              ))}
            </ul>
          </div>
        )}
        {deltas.filter(d => d.diff <= -10).length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="fz-eyebrow" style={{ fontSize: 10, color: ACCENT, marginBottom: 6 }}>SE PERDIÓ EN</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
              {deltas.filter(d => d.diff <= -10).map(d => (
                <li key={d.key}><strong>{d.label}</strong>: {d.older} → {d.newer} (<span style={{ color: ACCENT }}>{d.diff}</span>)</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function VersionCard({ entry, label, onOpen }) {
  const qual = qualitativeLabel(entry.overallIndex);
  return (
    <button onClick={onOpen} className="fz-card"
      style={{ display: "block", padding: 16, textAlign: "left", cursor: "pointer", color: TEXT, width: "100%", position: "relative", overflow: "hidden" }}>
      <div className="fz-cat-stripe" style={{ background: categoryColor(entry.category) }} />
      <div style={{ marginLeft: 8 }}>
        <div className="fz-eyebrow" style={{ fontSize: 10, opacity: 0.55, marginBottom: 6 }}>{label}</div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          {entry.thumb && <img src={entry.thumb} alt="" style={{ width: 56, height: 56, objectFit: "cover", flexShrink: 0 }} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entry.title}</div>
            <div style={{ fontSize: 10, opacity: 0.55, marginTop: 4 }}>{new Date(entry.createdAt).toLocaleDateString("es-AR")}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="fz-num" style={{ fontSize: 32, fontWeight: 700, color: scoreColor(entry.overallIndex), lineHeight: 1 }}>{entry.overallIndex}</div>
            <div className="fz-eyebrow" style={{ fontSize: 8, color: qual.color, marginTop: 3 }}>{qual.text}</div>
          </div>
        </div>
      </div>
    </button>
  );
}
