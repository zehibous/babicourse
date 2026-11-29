// Repère les phrases d'une voix off grâce aux silences, pour caler le montage.
// Usage : node timing.cjs voix.mp3 [--db -35] [--min 0.3]
// Affiche la durée totale et chaque segment parlé : n°, début → fin (s).
const fs = require("fs");
const path = require("path");
const { spawnSync, execFileSync } = require("child_process");

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && !/^-?\d/.test(a));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DB = opt("--db", "-35"), MIN = opt("--min", "0.3");
if (!file) { console.log("Usage : node timing.cjs voix.mp3 [--db -35] [--min 0.3]"); process.exit(1); }

function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return "ffmpeg"; } catch {}
  const cc = path.join(process.env.LOCALAPPDATA || "", "CapCut/Apps");
  const v = fs.existsSync(cc) && fs.readdirSync(cc).filter((d) => /^\d/.test(d)).sort().pop();
  if (v) return path.join(cc, v, "ffmpeg.exe");
  throw new Error("ffmpeg introuvable : définir FFMPEG");
}

const r = spawnSync(findFfmpeg(), ["-hide_banner", "-i", file, "-af", `silencedetect=noise=${DB}dB:d=${MIN}`, "-f", "null", "-"], { encoding: "utf8" });
const log = r.stderr;
const dur = (() => { const m = log.match(/Duration: (\d+):(\d+):([\d.]+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; })();
const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);

// Segments parlés = entre la fin d'un silence et le début du suivant
const segs = [];
let cur = 0;
for (let i = 0; i < starts.length; i++) {
  if (starts[i] - cur > 0.15) segs.push([cur, starts[i]]);
  cur = ends[i] ?? dur;
}
if (dur - cur > 0.15) segs.push([cur, dur]);

console.log(`Durée : ${dur.toFixed(2)} s  →  CFG.duration = ${Math.ceil(dur + 0.5)}`);
console.log(`${segs.length} segments parlés (silence < ${DB} dB pendant ${MIN} s) :`);
segs.forEach(([a, b], i) => console.log(`${String(i + 1).padStart(2)}  ${a.toFixed(2).padStart(6)} → ${b.toFixed(2).padStart(6)}  (${(b - a).toFixed(1)} s)`));
