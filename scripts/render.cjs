// Rendu de la vidéo à partir de <dossier>/montage.html + la voix off (premier .mp3 trouvé dans <dossier> ou son parent, ou variable AUDIO).
// Usage : node render.cjs <dossier>                 → <dossier>/video.mp4
//         node render.cjs <dossier> 2.6,16,33.9     → images tests <dossier>/test-<t>.png seulement
// Variables : PW (chemin de playwright-core), CHROME, FFMPEG, AUDIO, FRAMES (images temporaires), OUT (nom du mp4), FPS
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require(process.env.PW || "playwright-core");

const DIR = path.resolve(process.argv[2] || ".");
const stills = (process.argv[3] || "").split(",").filter(Boolean).map(Number);
const FPS = Number(process.env.FPS || 30);
const FRAMES = process.env.FRAMES || path.join(DIR, "frames");

function findChrome() {
  const c = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"];
  const f = c.find((p) => p && fs.existsSync(p));
  if (!f) throw new Error("Chrome introuvable : définir la variable CHROME");
  return f;
}
function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return "ffmpeg"; } catch {}
  const cc = path.join(process.env.LOCALAPPDATA || "", "CapCut/Apps");
  if (fs.existsSync(cc)) {
    const v = fs.readdirSync(cc).filter((d) => /^\d/.test(d)).sort().pop();
    if (v && fs.existsSync(path.join(cc, v, "ffmpeg.exe"))) return path.join(cc, v, "ffmpeg.exe");
  }
  throw new Error("ffmpeg introuvable : installer ffmpeg ou définir FFMPEG");
}
function findAudio() {
  if (process.env.AUDIO) return process.env.AUDIO;
  for (const d of [DIR, path.dirname(DIR)]) {
    const f = fs.readdirSync(d).find((x) => x.toLowerCase().endsWith(".mp3"));
    if (f) return path.join(d, f);
  }
  throw new Error("Aucune voix off .mp3 trouvée : définir AUDIO");
}
function encoder(ff) {
  const list = execFileSync(ff, ["-hide_banner", "-encoders"], { encoding: "utf8" });
  const opts = {
    libx264: ["-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p"],
    h264_qsv: ["-c:v", "h264_qsv", "-global_quality", "20", "-preset", "slow", "-pix_fmt", "nv12"],
    h264_nvenc: ["-c:v", "h264_nvenc", "-cq", "20", "-preset", "slow", "-pix_fmt", "yuv420p"],
    h264_amf: ["-c:v", "h264_amf", "-quality", "quality", "-rc", "cqp", "-qp_i", "20", "-qp_p", "20", "-pix_fmt", "yuv420p"],
    h264_mf: ["-c:v", "h264_mf", "-b:v", "12M", "-pix_fmt", "nv12"],
  };
  const name = Object.keys(opts).find((k) => new RegExp("\\s" + k + "\\s").test(list));
  if (!name) throw new Error("Aucun encodeur H.264 dans ce ffmpeg");
  return { name, args: opts[name] };
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto("file:///" + path.join(DIR, "montage.html").replace(/\\/g, "/"));
  await page.evaluate(() => window.ready);
  await page.waitForTimeout(300);

  if (stills.length) {
    for (const t of stills) {
      await page.evaluate((t) => window.render(t), t);
      await page.screenshot({ path: path.join(DIR, `test-${t}.png`) });
      console.log("image test", t);
    }
    await browser.close();
    return;
  }

  const ff = findFfmpeg(), audio = findAudio(), enc = encoder(ff);
  console.log("ffmpeg :", ff, "| encodeur :", enc.name, "| voix :", path.basename(audio));
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });
  const total = Math.round((await page.evaluate(() => window.DURATION)) * FPS);
  for (let i = 0; i < total; i++) {
    await page.evaluate((t) => window.render(t), i / FPS);
    await page.screenshot({ path: path.join(FRAMES, String(i).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 92 });
    if (i % 300 === 0) console.log(`image ${i}/${total}`);
  }
  await browser.close();

  const out = path.join(DIR, process.env.OUT || "video.mp4");
  execFileSync(ff, ["-y", "-hide_banner", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(FRAMES, "%05d.jpg"), "-i", audio,
    ...enc.args, "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
  fs.rmSync(FRAMES, { recursive: true, force: true });
  console.log("vidéo prête :", out);
})().catch((e) => { console.error("Erreur :", e.message); process.exit(1); });
