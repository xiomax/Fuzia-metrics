import React, { useState, useEffect, useRef } from "react";
import { storage } from "./storage.js";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, AreaChart, Area } from "recharts";
import { Upload, X, Loader2, TrendingUp, Trash2, Plus, ChevronRight, Film, Image as ImageIcon, Music, Activity, Zap, AlertCircle, User, CheckCircle2 } from "lucide-react";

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

const USERS = ["Matt", "Juli"];

const CATEGORIES = ["Showreel", "Hook / Opening", "Video Presentation", "Social AI", "Marca / Cliente", "Moda / Beauty", "Sandbox", "Interno", "Otro"];

const ACE_METRICS = [
  { key: "attention", label: "Attention", desc: "Frena el scroll en los primeros 3s" },
  { key: "branding", label: "Branding", desc: "Qué claro queda de quién es la pieza" },
  { key: "processingEase", label: "Processing Ease", desc: "Se entiende sin esfuerzo qué comunica" },
  { key: "emotionalEngagement", label: "Engagement", desc: "Genera reacción / conexión real" },
  { key: "persuasion", label: "Persuasion", desc: "Empuja hacia la acción (comprar, probar, seguir)" },
  { key: "strategicFit", label: "Strategic Fit", desc: "Está alineada con el objetivo de la pieza" },
];

const ADDITIONAL_METRICS = [
  { key: "craftQuality", label: "Craft", desc: "Nivel técnico: edición, sonido, VFX, ritmo" },
  { key: "musicSync", label: "Music Sync", desc: "Los cortes acompañan la música" },
  { key: "pacing", label: "Pacing", desc: "Ritmo de edición sostiene atención" },
];

const METRIC_KEYS = [...ACE_METRICS, ...ADDITIONAL_METRICS];

function qualitativeLabel(v) {
  if (v == null) return { text: "Sin datos", color: TEXT_DIM };
  if (v >= 80) return { text: "Muy bueno", color: OK };
  if (v >= 60) return { text: "Bueno", color: OK };
  if (v >= 40) return { text: "Regular", color: WARN };
  return { text: "No bueno", color: ACCENT };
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

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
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
          transition: "background .25s ease",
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
  return (
    <div style={{
      background: SURFACE, border: `1px solid ${BORDER}`, padding: "18px 20px 20px",
      display: "flex", flexDirection: "column", gap: 14, minHeight: 138,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", opacity: 0.6, textTransform: "uppercase" }}>{label}</div>
        {icon && <IconBadge icon={icon} />}
      </div>
      <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 0.95, color: numColor, letterSpacing: "-0.02em" }}>
        {value}{unit && <span style={{ fontSize: 22, opacity: 0.55, marginLeft: 2 }}>{unit}</span>}
      </div>
      {barValue != null && <SegmentBar value={barValue} color={numColor} />}
      {hint && <div style={{ fontSize: 10, opacity: 0.5, letterSpacing: "0.08em", textTransform: "uppercase" }}>{hint}</div>}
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

  const [mode, setMode] = useState("video");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [notes, setNotes] = useState("");
  const [images, setImages] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoMeta, setVideoMeta] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState({ step: "", pct: 0 });
  const [warnings, setWarnings] = useState([]);
  const [dragOver, setDragOver] = useState(false);

  // Load current user & entries
  useEffect(() => {
    (async () => {
      try {
        const savedUser = localStorage.getItem("fuzia_current_user");
        if (savedUser) setCurrentUser(savedUser);
      } catch {}
      await refreshEntries();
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

  const selectUser = (name) => {
    if (name) localStorage.setItem("fuzia_current_user", name);
    else localStorage.removeItem("fuzia_current_user");
    setCurrentUser(name);
  };

  const resetForm = () => {
    setTitle(""); setCategory(CATEGORIES[0]); setNotes(""); setImages([]);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null); setVideoMeta(null); setVideoPreviewUrl(null);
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

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    if (mode === "video") handleVideo(file);
    else handleImages(e.dataTransfer.files);
  };

  const runAnalysis = async () => {
    if (!currentUser) { setError("Elegí quién sos primero."); return; }
    if (!title.trim()) { setError("Poné un título."); return; }
    if (mode === "image" && images.length === 0) { setError("Subí al menos un frame."); return; }
    if (mode === "video" && !videoFile) { setError("Subí un video."); return; }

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

      if (mode === "image") {
        framesForClaude = images.map((img, i) => ({ time: i, base64: img.base64, mediaType: img.mediaType }));
        thumb = images[0] ? `data:${images[0].mediaType};base64,${images[0].base64}` : null;
      } else {
        setProgress({ step: "Extrayendo frames del video…", pct: 0 });
        const numFrames = Math.min(10, Math.max(6, Math.floor((videoMeta?.duration || 30) / 8)));
        const extracted = await extractFramesFromVideo(videoFile, numFrames, (p) =>
          setProgress({ step: "Extrayendo frames del video…", pct: p * 0.30 })
        );

        if (!extracted.ok) {
          throw new Error("No se pudieron extraer frames del video: " + extracted.error);
        }
        duration = extracted.duration;
        framesForClaude = extracted.frames.map(f => ({ ...f, mediaType: "image/jpeg" }));
        thumb = `data:image/jpeg;base64,${extracted.frames[0]?.base64}`;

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

        setProgress({ step: "Enviando a Claude para evaluación…", pct: 0.9 });
      }

      const fmt = videoMeta?.format;
      const technicalContext = mode === "video" ? `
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
` : "";

      const isSandbox = category === "Sandbox";

      const systemPrompt = `Sos un panel de evaluación profesional de piezas audiovisuales para FUZIA (estudio creativo de Buenos Aires, dirigido por Matt y Juli), usando una versión adaptada del framework ACE de Meta (Attention, Branding, Processing Ease, Emotional Engagement, Persuasion, Strategic Fit) — el mismo tipo de framework que se usa en la industria para medir creativos publicitarios.

${isSandbox ? `IMPORTANTE — esta pieza es de SNDBX, el universo experimental de FUZIA (sin cliente, sin brief, sin funnel comercial). NO la evalúes con lógica de conversión/venta. Para SNDBX, reinterpretá las métricas así: "attention" = qué tan atrapante es visualmente sin depender de venta, "branding" = coherencia con la voz visual de FUZIA, "processingEase" = si la idea se entiende como exploración (no como mensaje comercial), "emotionalEngagement" = impacto/sorpresa, "persuasion" = poné null (no aplica), "strategicFit" = qué tan bien cumple el rol de mostrar rango técnico y ambición creativa del estudio. Priorizá craftQuality y originalidad por sobre métricas de conversión.` : ""}

Analizá las imágenes (${mode === "video" ? "frames clave extraídos del video" : "frames provistos"}) y los datos técnicos, y devolvé SOLO un objeto JSON válido, sin texto antes ni después:

{
  "scores": {
    "attention": <0-100>, "branding": <0-100>, "processingEase": <0-100>,
    "emotionalEngagement": <0-100>, "persuasion": <0-100 o null si es SNDBX>, "strategicFit": <0-100>,
    "craftQuality": <0-100>, "musicSync": <0-100>, "pacing": <0-100>
  },
  "overallIndex": <0-100>,
  "summary": "<2-3 frases en español rioplatense, directo, sin adular>",
  "metricTips": {
    "<metricKey de cualquier score por debajo de 60>": "<acción concreta y específica para mejorar esa métrica en esta pieza, 1 frase>"
  },
  "advice": [
    {"priority": "prioritario", "area": "edición|creatividad|habilidad|tecnica_visual", "text": "<problema concreto + qué hacer, tono directo tipo 'esto está mal, arreglalo así' — sin vueltas, lenguaje simple y coloquial argentino>"},
    {"priority": "puede_zafar", "area": "edición|creatividad|habilidad|tecnica_visual", "text": "<lo mismo pero para cosas que no rompen la pieza>"}
  ],
  "retentionCurve": [{"t": 0, "retention": 100}, {"t": <s>, "retention": <0-100>}, ...],
  "retentionDrops": [{"t": <s>, "reason": "<causa concreta>"}],
  "musicNotes": "<1-2 frases sobre música y sync, o omitir si no hay datos>",
  "pieceType": "<'showreel'|'ad'|'social'|'presentation'|'internal'|'sandbox'>"
}

"advice" debe tener entre 4 y 7 items combinando prioritario y puede_zafar, cubriendo distintas áreas (no solo edición) — señalá errores concretos de técnica visual (composición, color, iluminación, VFX) cuando los veas en los frames, no solo cortes y audio. El tono es "apto para cualquiera" — directo, sin jerga de agencia, como si se lo dijeras a un compañero de estudio, pero sin insultar ni ser cruel.

Curva de retención: puntos cada 2-4s, realista tipo analytics de la plataforma detectada (te paso el benchmark en los datos técnicos). Ajustá la curva al benchmark de la plataforma — un video de 15s para Instagram Feed no se evalúa igual que un Reel de 30s ni un video de YouTube de 3min. Un hook débil en Reel/TikTok drop 100→45; en Feed drop 100→65; en YouTube drop 100→75.

Considerá el aspect ratio en tu evaluación: un video vertical se está mirando en celular (probablemente sin sonido inicialmente), un video landscape puede ser desktop/TV. Si es 4:5 o 9:16 y no tiene texto/gráfica clara sin audio, marcá riesgo. Si es 21:9 esperá calidad cinematográfica alta.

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
      // en la vista de resultados (player + scrubber de audio). Si falla,
      // seguimos igual — la pieza queda sin video jugable pero con el análisis completo.
      let videoUrl = null;
      if (mode === "video" && videoFile) {
        setProgress({ step: "Guardando el video para reproducción…", pct: 0.95 });
        try {
          videoUrl = await storage.uploadVideo(`video_${Date.now()}_${videoFile.name}`, videoFile);
        } catch (e) {
          runWarnings.push("No se pudo guardar el video para reproducirlo después (el análisis sí quedó completo).");
        }
      }

      const entry = {
        id: `entry_${Date.now()}`,
        title, category, notes, mode, thumb, duration,
        createdAt: Date.now(),
        author: currentUser,
        format: videoMeta?.format || null,
        videoUrl,
        technical: mode === "video" ? {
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

  // ---------- USER SELECT SCREEN ----------
  if (loaded && !currentUser) {
    return (
      <div style={{ minHeight: "100vh", background: BG, color: TEXT, fontFamily: "'Neue Haas Grotesk','Helvetica Neue',Arial,sans-serif", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div style={{ maxWidth: 380, width: "100%", textAlign: "center" }}>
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
    <div style={{ minHeight: "100vh", background: BG, color: TEXT, fontFamily: "'Neue Haas Grotesk','Helvetica Neue',Arial,sans-serif" }}>
      <style>{`
        * { box-sizing: border-box; }
        body { background: ${BG}; }
        .fz-btn { background: ${ACCENT}; color: #fff; border: none; padding: 12px 20px; font-weight: 700; font-size: 13px; letter-spacing: 0.03em; text-transform: uppercase; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: opacity .15s; }
        .fz-btn:hover:not(:disabled) { opacity: .85; }
        .fz-btn:disabled { opacity: .4; cursor: not-allowed; }
        .fz-btn:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 3px; }
        .fz-btn-ghost { background: transparent; color: ${TEXT}; border: 1px solid ${BORDER}; }
        .fz-btn-ghost:hover:not(:disabled) { border-color: ${TEXT}; opacity: 1; }
        .fz-input { width: 100%; border: none; border-bottom: 1px solid ${BORDER}; background: transparent; padding: 10px 2px; font-size: 15px; color: ${TEXT}; font-family: inherit; }
        .fz-input:focus { outline: none; border-color: ${ACCENT}; }
        .fz-input option { background: ${SURFACE}; color: ${TEXT}; }
        .fz-card { background: ${SURFACE}; border: 1px solid ${BORDER}; }
        .fz-tab { flex: 1; padding: 11px; text-align: center; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; background: transparent; border: 1px solid ${BORDER}; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; color: ${TEXT_DIM}; transition: all .15s; }
        .fz-tab:hover { color: ${TEXT}; border-color: ${TEXT_DIM}; }
        .fz-tab.active { background: ${ACCENT}; color: #fff; border-color: ${ACCENT}; }
        .fz-drop { border: 1.5px dashed ${BORDER}; background: ${SURFACE}; transition: all .15s; }
        .fz-drop:hover, .fz-drop.over { border-color: ${ACCENT}; background: ${SURFACE_2}; }
        .fz-entry:hover { border-color: ${ACCENT}; }
        @keyframes fzspin { to { transform: rotate(360deg); } }
        .fz-spin { animation: fzspin 1s linear infinite; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: ${BG}; }
        ::-webkit-scrollbar-thumb { background: ${BORDER}; }
        @media (max-width: 900px) {
          .fz-two-col { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* HEADER */}
      <header style={{ borderBottom: `1px solid ${BORDER}`, padding: "18px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", background: BG, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: "0.2em", opacity: 0.5, fontWeight: 700 }}>FUZIA STUDIO</div>
            <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "-0.02em", display: "flex", alignItems: "center", gap: 8 }}>
              Panel de Métricas
              <span style={{ background: ACCENT, color: "#fff", fontSize: 9, padding: "2px 6px", letterSpacing: "0.05em", fontWeight: 700 }}>v3.2</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => selectUser(null)} style={{ background: "transparent", border: `1px solid ${BORDER}`, color: TEXT_DIM, padding: "8px 12px", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <User size={13} /> {currentUser}
          </button>
          {view !== "new" && (
            <button className="fz-btn" onClick={() => { resetForm(); setView("new"); }}>
              <Plus size={16} /> Analizar
            </button>
          )}
        </div>
      </header>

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

                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 12 }}>
                  BIBLIOTECA COMPARTIDA ({entries.length})
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
                  {entries.map((e) => (
                    <button key={e.id} onClick={() => { setActiveId(e.id); setView("detail"); }} className="fz-card fz-entry"
                      style={{ textAlign: "left", cursor: "pointer", color: TEXT, transition: "border-color .15s", padding: 0, display: "flex", flexDirection: "column" }}>
                      <div style={{ display: "flex", gap: 14, padding: 14, alignItems: "flex-start" }}>
                        {e.thumb ? <img src={e.thumb} alt="" style={{ width: 76, height: 76, objectFit: "cover", flexShrink: 0 }} />
                          : <div style={{ width: 76, height: 76, background: SURFACE_2, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Film size={22} color={TEXT_DIM} /></div>}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}</div>
                          <div style={{ fontSize: 10, opacity: 0.5, marginTop: 4, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            {e.category}
                            {e.duration ? ` · ${Math.round(e.duration)}s` : ""}
                            {e.technical?.bpm ? ` · ${e.technical.bpm}bpm` : ""}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
                            {e.format && (
                              <span style={{ background: `${ACCENT}25`, color: ACCENT, fontSize: 9, padding: "2px 6px", fontWeight: 700, letterSpacing: "0.05em" }}>{e.format.aspect}</span>
                            )}
                            <span style={{ fontSize: 9, opacity: 0.45, textTransform: "uppercase", letterSpacing: "0.08em" }}>por {e.author || "?"}</span>
                          </div>
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div style={{ fontSize: 30, fontWeight: 800, color: scoreColor(e.overallIndex), lineHeight: 1, letterSpacing: "-0.02em" }}>{e.overallIndex}</div>
                          <div style={{ fontSize: 8, opacity: 0.5, letterSpacing: "0.1em", marginTop: 3 }}>ÍNDICE</div>
                        </div>
                      </div>
                      <div style={{ padding: "0 14px 14px" }}>
                        <SegmentBar value={e.overallIndex} segments={26} height={5} />
                      </div>
                    </button>
                  ))}
                </div>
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
                <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
                  <button className={`fz-tab ${mode === "video" ? "active" : ""}`} onClick={() => setMode("video")}><Film size={14} /> Video MP4</button>
                  <button className={`fz-tab ${mode === "image" ? "active" : ""}`} onClick={() => setMode("image")}><ImageIcon size={14} /> Frames</button>
                </div>

                <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>TÍTULO</label>
                <input className="fz-input" style={{ marginBottom: 20 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ej. Showreel FUZIA v3" />

                <label style={{ fontSize: 10, fontWeight: 700, opacity: 0.55, letterSpacing: "0.1em" }}>CATEGORÍA</label>
                <select className="fz-input" style={{ marginBottom: 20 }} value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>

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
                {mode === "video" ? (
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
                ) : (
                  <div>
                    <label className={`fz-drop ${dragOver ? "over" : ""}`}
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 20px", textAlign: "center", cursor: "pointer", marginBottom: 12 }}>
                      <Upload size={26} style={{ opacity: 0.4, marginBottom: 10 }} />
                      <div style={{ fontSize: 14, fontWeight: 700 }}>Arrastrá frames o hacé click</div>
                      <div style={{ fontSize: 11, opacity: 0.5, marginTop: 4 }}>hasta 4 imágenes</div>
                      <input type="file" accept="image/*" multiple style={{ display: "none" }} onChange={(e) => handleImages(e.target.files)} />
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                      {images.map((img, i) => (
                        <div key={i} style={{ position: "relative", aspectRatio: "1 / 1" }}>
                          <img src={`data:${img.mediaType};base64,${img.base64}`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          <button onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                            style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", color: "#fff", border: "none", width: 22, height: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* DETAIL */}
        {view === "detail" && active && (
          <DetailView active={active} deleteEntry={deleteEntry} onBack={() => { setView("dashboard"); setActiveId(null); }} />
        )}
      </main>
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

function DetailView({ active, deleteEntry, onBack }) {
  const t = active.technical;
  const avgRetention = active.retentionCurve?.length
    ? Math.round(active.retentionCurve.reduce((a, b) => a + b.retention, 0) / active.retentionCurve.length)
    : null;
  const qualLabel = qualitativeLabel(active.overallIndex);
  const isSandbox = active.category === "Sandbox";

  const prioritario = (active.advice || []).filter(a => a.priority === "prioritario");
  const puedeZafar = (active.advice || []).filter(a => a.priority === "puede_zafar");

  return (
    <div>
      <button className="fz-btn-ghost fz-btn" style={{ marginBottom: 22 }} onClick={onBack}>Volver</button>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4, gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11, opacity: 0.55, fontWeight: 700, letterSpacing: "0.05em" }}>
            {active.category} · por {active.author || "?"}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, wordBreak: "break-word" }}>{active.title}</div>
          {active.format && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 8, padding: "6px 10px", background: `${ACCENT}15`, border: `1px solid ${ACCENT}40` }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: ACCENT }}>{active.format.aspect}</span>
              <span style={{ fontSize: 11, opacity: 0.8 }}>{active.format.platform}</span>
            </div>
          )}
          {active.notes && <div style={{ fontSize: 13, opacity: 0.6, marginTop: 8, maxWidth: 640 }}>{active.notes}</div>}
        </div>
        <button onClick={() => { if (confirm("¿Eliminar esta pieza?")) deleteEntry(active.id); }}
          style={{ background: "none", border: "none", cursor: "pointer", opacity: 0.4, padding: 6, color: TEXT }}
          onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
          onMouseLeave={(e) => e.currentTarget.style.opacity = 0.4}>
          <Trash2 size={18} />
        </button>
      </div>

      {/* VIDEO PLAYER */}
      {active.videoUrl && (
        <div style={{ marginTop: 16, background: "#000" }}>
          <video src={active.videoUrl} controls playsInline style={{ width: "100%", maxHeight: 460, display: "block" }} />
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

      {/* SCORE DESTACADO */}
      <div style={{
        marginTop: 20, padding: "26px 24px", background: SURFACE, border: `1px solid ${BORDER}`,
        display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16,
      }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", opacity: 0.55, marginBottom: 6 }}>ÍNDICE GENERAL</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
            <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, color: scoreColor(active.overallIndex), letterSpacing: "-0.03em" }}>
              {active.overallIndex}
            </div>
            <div style={{ padding: "6px 14px", background: `${qualLabel.color}20`, border: `1px solid ${qualLabel.color}`, color: qualLabel.color, fontWeight: 700, fontSize: 14, letterSpacing: "0.02em" }}>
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

      {/* TELEMETRY GRID */}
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

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 28 }} className="fz-two-col">
        {active.retentionCurve?.length > 0 && (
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
            <RadarChart data={METRIC_KEYS.map(m => ({ metric: m.label, value: active.scores?.[m.key] ?? 0 }))}>
              <PolarGrid stroke={BORDER} />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: TEXT }} />
              <Radar dataKey="value" stroke={ACCENT} fill={ACCENT} fillOpacity={0.35} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {active.retentionDrops?.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 8 }}>PUNTOS DE FUGA</div>
          {active.retentionDrops.map((d, i) => (
            <div key={i} className="fz-card" style={{ padding: 12, marginBottom: 6, display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ background: ACCENT, color: "#fff", padding: "4px 10px", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{d.t}s</div>
              <div style={{ fontSize: 13, lineHeight: 1.4 }}>{d.reason}</div>
            </div>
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
          {ADDITIONAL_METRICS.map((m) => {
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
                    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.5, textTransform: "uppercase", marginBottom: 4 }}>
                      {ADVICE_AREA_LABEL[a.area] || a.area}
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
                    <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", opacity: 0.5, textTransform: "uppercase", marginBottom: 4 }}>
                      {ADVICE_AREA_LABEL[a.area] || a.area}
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.5 }}>{a.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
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
    </div>
  );
}
