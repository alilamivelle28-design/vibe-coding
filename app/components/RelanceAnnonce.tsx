"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";

// Dans « Mes annonces » : prévient quand l'annonce expire bientôt (ou a expiré) et propose de la relancer.
// Relancer = réenregistrer le même titre : la base remet la date de modification à maintenant
// (002_annonces.sql), l'annonce repart pour 30 jours. La règle « seulement mes annonces » reste celle de la base.
export default function RelanceAnnonce({ id, titre, jours }: { id: string; titre: string; jours: number }) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(false);
  const router = useRouter();
  const t = useTextes().relanceAnnonce;
  const expiree = jours <= 0;

  async function relancer() {
    setEnvoi(true);
    const { error } = await createClient().from("annonces").update({ titre }).eq("id", id);
    setEnvoi(false);
    setErreur(Boolean(error));
    if (!error) router.refresh();
  }

  return (
    <div className={`mt-4 rounded-[20px] px-4 py-3 text-sm ${expiree ? "bg-rose" : "bg-jaune"}`}>
      <p className="font-semibold">{expiree ? t.expiree : t.bientot(jours)}</p>
      <button
        type="button"
        onClick={relancer}
        disabled={envoi}
        className="mt-2 min-h-11 bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
      >
        {envoi ? t.enCours : t.relancer}
      </button>
      {erreur && (
        <p role="alert" className="mt-2 font-semibold text-rouge">
          {t.echec}
        </p>
      )}
    </div>
  );
}
