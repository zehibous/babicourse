"use client";
import { useEffect, useState } from "react";
import BadgeStatut from "@/components/BadgeStatut";
import { formatDuree } from "@/lib/geo";
import type { LivraisonAvecLivreur } from "@/lib/types";

function date(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/** Durée entre le démarrage et l'arrivée (ou la livraison), en secondes. */
function dureeTrajet(l: LivraisonAvecLivreur) {
  const finTrajet = l.arriveLe ?? l.livreLe;
  if (!l.demarreLe || !finTrajet) return null;
  return (new Date(finTrajet).getTime() - new Date(l.demarreLe).getTime()) / 1000;
}

export default function Historique() {
  const [liste, setListe] = useState<LivraisonAvecLivreur[] | null>(null);

  useEffect(() => {
    fetch("/api/livraisons?vue=terminees", { cache: "no-store" })
      .then((r) => r.json())
      .then(setListe);
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold">Historique</h1>
      <p className="mt-1 text-sm text-discret">Les livraisons terminées ou annulées.</p>

      {/* Téléphone : une fiche par livraison (le tableau serait trop large) */}
      <div className="mt-6 space-y-3 md:hidden">
        {liste === null && <p className="text-sm text-discret">Chargement…</p>}
        {liste?.length === 0 && (
          <p className="carte-bloc p-6 text-center text-sm text-discret">Aucune livraison terminée pour l&apos;instant.</p>
        )}
        {liste?.map((l) => {
          const fin = l.livreLe ?? l.annuleLe;
          const d = dureeTrajet(l);
          return (
            <div key={l.id} className="carte-bloc p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold">{l.livreur?.nom ?? "Livreur supprimé"}</div>
                  <div className="font-mono text-xs text-discret">{l.livreur?.immatriculation}</div>
                </div>
                <BadgeStatut statut={l.statut} />
              </div>
              <div className="mt-2 text-sm">🏁 {l.destination.label}</div>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-fond p-2 text-center">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-discret">Terminée</div>
                  <div className="text-sm font-bold">{date(fin)}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-discret">Durée du trajet</div>
                  <div className="text-sm font-bold">{d !== null ? formatDuree(d) : "—"}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ordinateur : tableau */}
      <div className="carte-bloc mt-6 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-bord text-xs uppercase tracking-wide text-discret">
            <tr>
              <th className="p-3">Livreur</th>
              <th className="p-3">Destination</th>
              <th className="p-3">Créée</th>
              <th className="p-3">Terminée</th>
              <th className="p-3">Durée du trajet</th>
              <th className="p-3">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bord">
            {liste === null && (
              <tr><td colSpan={6} className="p-4 text-discret">Chargement…</td></tr>
            )}
            {liste?.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-discret">Aucune livraison terminée pour l&apos;instant.</td></tr>
            )}
            {liste?.map((l) => {
              const fin = l.livreLe ?? l.annuleLe;
              const duree = dureeTrajet(l);
              return (
                <tr key={l.id}>
                  <td className="p-3">
                    <div className="font-medium">{l.livreur?.nom ?? "Livreur supprimé"}</div>
                    <div className="font-mono text-xs text-discret">{l.livreur?.immatriculation}</div>
                  </td>
                  <td className="p-3">{l.destination.label}</td>
                  <td className="p-3 whitespace-nowrap">{date(l.creeLe)}</td>
                  <td className="p-3 whitespace-nowrap">{date(fin)}</td>
                  <td className="p-3">{duree !== null ? formatDuree(duree) : "—"}</td>
                  <td className="p-3"><BadgeStatut statut={l.statut} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
