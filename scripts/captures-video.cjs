// Captures d'écran format téléphone pour la vidéo TikTok de BabiCourse.
// Prérequis : appli lancée en local (port 3200) + playwright-core (variable PW) + Chrome.
// Usage : PW=<chemin>/playwright-core node scripts/captures-video.cjs   → PNG 1170x2532 dans marketing/video-captures
// Données : entreprise fictive « Saveurs d'Abidjan », supprimée à la fin (compte test-video@babicourse.test).
const path = require("path");
const fs = require("fs");
const { chromium } = require(process.env.PW || "playwright-core");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "marketing/video-captures");
const BASE = "http://localhost:3200";
const TEST_EMAIL = "test-video@babicourse.test";
const SHOWN_EMAIL = "contact@saveurs-abidjan.ci";
const W = 390;

// Accès admin à Supabase (clé secrète lue dans .env.local, jamais affichée) pour vieillir une position et nettoyer.
function env() {
  const e = {};
  for (const l of fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").split(/\r?\n/)) {
    const m = l.match(/^([A-Z_]+)=(.*)$/);
    if (m) e[m[1]] = m[2].trim();
  }
  return e;
}
const E = env();
const { createClient } = require(path.join(ROOT, "node_modules/@supabase/supabase-js"));
const sb = createClient(E.SUPABASE_URL, E.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

async function deleteTestAccount() {
  await sb.from("entreprises").delete().eq("email", TEST_EMAIL);
  const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) if (u.email === TEST_EMAIL) await sb.auth.admin.deleteUser(u.id);
}

// Lieux d'Abidjan (départ = restaurant au Plateau)
const DEPART = { lat: 5.3205, lng: -4.0175 };
const LIEUX = {
  palmeraie: { label: "Riviera Palmeraie, Cocody", lat: 5.3711, lng: -3.969 },
  treichville: { label: "Marché de Treichville", lat: 5.2985, lng: -4.009 },
  zone4: { label: "Zone 4, Marcory", lat: 5.2955, lng: -3.98 },
  angre: { label: "Angré 8e tranche, Cocody", lat: 5.3955, lng: -3.988 },
  deuxPlateaux: { label: "Deux Plateaux Vallon, Cocody", lat: 5.3625, lng: -3.999 },
  yopougon: { label: "Yopougon Siporex", lat: 5.3435, lng: -4.0705 },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (f.endsWith(".png")) fs.unlinkSync(path.join(OUT, f));
  await deleteTestAccount();

  const browser = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const ctx = await browser.newContext({
    viewport: { width: W, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR",
    geolocation: { latitude: 5.35, longitude: -4.0 }, permissions: ["geolocation"],
  });
  await ctx.addInitScript(() => {
    const s = document.createElement("style");
    s.textContent = "nextjs-portal{display:none!important}";
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(s));
  });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept()); // « Quitter la page ? » quand on quitte la course du livreur
  let n = 0;

  const shot = async (name, opts = {}) => {
    await page.waitForTimeout(opts.wait ?? 1500);
    const w = await page.evaluate(([from, to]) => {
      for (const el of document.querySelectorAll("*")) if (el.childNodes.length === 1 && el.textContent === from) el.textContent = to;
      return document.documentElement.scrollWidth;
    }, [TEST_EMAIL, SHOWN_EMAIL]);
    if (w > W) {
      console.log("  ATTENTION débordement :", w, "px sur", name);
      console.log(await page.evaluate((W) => [...document.querySelectorAll("body *")]
        .filter((e) => e.getBoundingClientRect().right > W + 2 && e.parentElement.getBoundingClientRect().right <= W + 2)
        .slice(0, 6).map((e) => e.tagName + "." + e.className + " w=" + Math.round(e.getBoundingClientRect().width)).join("\n"), W));
    }
    n++;
    const file = path.join(OUT, `${String(n).padStart(2, "0")}-${name}.png`);
    await page.screenshot({ path: file });
    console.log("ok", path.basename(file));
  };
  const go = (url) => page.goto(BASE + url, { waitUntil: "networkidle" });
  const api = async (url, method = "GET", data) => {
    const r = await page.request.fetch(BASE + url, { method, data });
    const j = await r.json().catch(() => null);
    if (!r.ok()) throw new Error(`${method} ${url} → ${r.status()} ${JSON.stringify(j)}`);
    return j;
  };
  // Trajet par la route (OSRM), calculé dans le navigateur
  const trajet = (a, b) => page.evaluate(async ([a, b]) => {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`);
    const d = await r.json();
    return d.routes[0].geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
  }, [a, b]);
  // Le livreur roule jusqu'à `part` du trajet (positions envoyées comme son téléphone)
  const rouler = async (token, depart, dest, part) => {
    const pts = await trajet(depart, dest);
    const fin = Math.max(2, Math.floor(pts.length * part));
    const pas = Math.max(1, Math.floor(fin / 12));
    for (let i = 0; i < fin; i += pas) await api(`/api/course/${token}`, "POST", pts[i]);
    await api(`/api/course/${token}`, "POST", pts[fin - 1]);
  };

  try {
    // 1. Page d'accueil
    await go("/");
    await shot("accueil", { wait: 2500 });

    // 2. Questionnaire d'essai (étape 1 remplie)
    await go("/essai");
    await page.fill("#nom-entreprise", "Saveurs d'Abidjan");
    await page.getByRole("radio", { name: "Restaurant / fast-food" }).click();
    await page.fill("#communes", "Plateau, Cocody, Marcory");
    await shot("essai-etape1");

    // Compte fictif + données de démo
    await api("/api/auth/inscription", "POST", {
      entreprise: { nom: "Saveurs d'Abidjan", secteur: "Restaurant / fast-food", ville: "Abidjan", communes: "Plateau, Cocody, Marcory" },
      activite: { nbLivreurs: "4 à 10", livraisonsJour: "10 à 50", outilActuel: "Appels téléphoniques", source: "Réseaux sociaux" },
      compte: { nom: "Aya Kouassi", email: TEST_EMAIL, telephone: "0700000000", motDePasse: "VideoTest2026!" },
      site: "",
    });
    const L = {};
    for (const [cle, nom, immat, tel] of [
      ["konan", "Konan Yao", "1234 AB 01", "0700000001"],
      ["awa", "Awa Traoré", "5678 CD 01", "0700000002"],
      ["ibrahim", "Ibrahim Koné", "9012 EF 01", "0700000003"],
      ["moussa", "Moussa Bamba", "3456 GH 01", "0700000004"],
      ["fatou", "Fatou Diabaté", "7890 JK 01", "0700000005"],
    ]) L[cle] = await api("/api/livreurs", "POST", { nom, telephone: tel, immatriculation: immat });

    // Historique : deux livraisons terminées par Fatou
    for (const lieu of [LIEUX.yopougon, LIEUX.deuxPlateaux]) {
      const d = await api("/api/livraisons", "POST", { livreurId: L.fatou.id, destination: lieu });
      await rouler(d.token, DEPART, lieu, 1);
      await api(`/api/course/${d.token}`, "PATCH", { action: "livree" });
    }

    // Trois livreurs en route, un arrivé
    const dk = await api("/api/livraisons", "POST", { livreurId: L.konan.id, destination: { ...LIEUX.palmeraie, repere: "Portail bleu, près de la pharmacie" }, client: { nom: "M. Kouadio" } });
    const da = await api("/api/livraisons", "POST", { livreurId: L.awa.id, destination: LIEUX.treichville });
    const di = await api("/api/livraisons", "POST", { livreurId: L.ibrahim.id, destination: LIEUX.zone4 });
    await rouler(dk.token, DEPART, LIEUX.palmeraie, 0.55);
    await rouler(di.token, DEPART, LIEUX.zone4, 0.4);
    await rouler(da.token, DEPART, LIEUX.treichville, 1); // arrivée détectée

    // 3. Carte en direct (téléphone : carte en haut)
    await go("/espace");
    await shot("carte-en-direct", { wait: 7000 });
    // 4. Liste des courses avec distance / temps / arrivée
    await page.evaluate(() => window.scrollTo(0, 430));
    await shot("courses-en-cours", { wait: 2000 });

    // 5. Livreurs
    await go("/espace/livreurs");
    await shot("livreurs", { wait: 2500 });

    // 6. Nouvelle livraison remplie
    await go("/espace/livraisons/nouvelle");
    await page.waitForTimeout(2000);
    await page.locator("#livreur").selectOption({ label: "Moussa Bamba · 3456 GH 01" });
    await page.fill('input[placeholder="Ex : Riviera Palmeraie, Cocody"]', "Angré 8e tranche");
    await page.getByRole("button", { name: "Chercher" }).click();
    await page.waitForTimeout(3000);
    const resultat = page.locator("button", { hasText: "Angré" }).first();
    if (await resultat.count()) await resultat.click();
    else await page.locator(".leaflet-container").click({ position: { x: 200, y: 150 } });
    await page.fill("#repere", "Immeuble jaune, 2e étage").catch(() => {});
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot("nouvelle-livraison", { wait: 2500 });

    // 7. Livraison créée → envoi WhatsApp
    await page.getByRole("button", { name: "Créer la livraison" }).click();
    await page.waitForSelector("text=Livraison créée");
    await shot("livraison-creee");
    const lienSimu = await page.locator('a:has-text("Tester avec un trajet simulé")').getAttribute("href");
    const tokenM = lienSimu.split("/l/")[1].split("?")[0];

    // 8. Téléphone du livreur : avant de démarrer
    await ctx.setGeolocation({ latitude: 5.3555, longitude: -4.004 });
    await go(`/l/${tokenM}`);
    await shot("livreur-demarrer", { wait: 3000 });
    // 9. Course démarrée : position partagée
    await page.getByRole("button", { name: /Démarrer la course/ }).click();
    await page.waitForSelector("text=Position partagée en direct");
    await shot("livreur-en-route", { wait: 4000 });

    // 10. Alerte signal perdu (position d'Ibrahim vieillie de 3 minutes)
    const { data: li } = await sb.from("livraisons").select("id, derniere_position").eq("token", di.token).single();
    await sb.from("livraisons").update({ derniere_position: { ...li.derniere_position, le: new Date(Date.now() - 3 * 60000).toISOString() } }).eq("id", li.id);
    await go("/espace");
    await page.waitForTimeout(12000);
    await page.evaluate(() => window.scrollTo(0, 475)); // carte (et notification) hors de l'écran
    await shot("signal-perdu", { wait: 1500 });

    // 11. Historique
    await go("/espace/historique");
    await shot("historique", { wait: 2500 });

    // 12. Menu latéral
    await go("/espace/livreurs");
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
    await shot("menu", { wait: 1200 });
  } finally {
    await browser.close();
    await deleteTestAccount();
  }
  console.log("fini, compte de test supprimé");
})().catch(async (e) => { console.error("Erreur :", e.message); await deleteTestAccount().catch(() => {}); process.exit(1); });
