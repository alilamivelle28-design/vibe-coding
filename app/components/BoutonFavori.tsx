"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";

// Le cœur d'une annonce : un clic l'enregistre dans « Mes favoris », un autre l'en retire.
// Le cœur change tout de suite ; si la base refuse, il revient à son état et un petit message le dit.
// La base (019_favoris.sql, RLS) garantit que mes favoris ne sont lus et modifiés que par moi.
export default function BoutonFavori({ annonce, favori: depart }: { annonce: string; favori: boolean }) {
  const [favori, setFavori] = useState(depart);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(false);
  const t = useTextes().favoris;

  async function basculer() {
    if (enCours) return;
    const nouveau = !favori;
    setFavori(nouveau);
    setErreur(false);
    setEnCours(true);
    const supabase = createClient();
    const { error } = nouveau
      ? await supabase.from("favoris").insert({ annonce })
      : await supabase.from("favoris").delete().eq("annonce", annonce);
    // Déjà en favori (double clic sur un autre onglet…) : ce n'est pas une erreur.
    if (error && error.code !== "23505") {
      setFavori(!nouveau);
      setErreur(true);
    }
    setEnCours(false);
  }

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        onClick={basculer}
        aria-pressed={favori}
        aria-label={favori ? t.retirer : t.ajouter}
        title={favori ? t.retirer : t.ajouter}
        className={`grid size-11 place-items-center rounded-full transition hover:bg-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge ${
          favori ? "text-rouge" : "text-noir/60 hover:text-rouge"
        }`}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill={favori ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          className={`size-6 transition-transform ${favori ? "scale-110" : ""}`}
        >
          <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z" />
        </svg>
      </button>
      <p role="status" aria-live="polite" className="max-w-40 text-right text-xs font-semibold text-rouge">
        {erreur ? t.erreur : ""}
      </p>
    </div>
  );
}
