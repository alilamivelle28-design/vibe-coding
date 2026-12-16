"use client";

import { useTextes } from "@/lib/i18n/client";
import { EVENEMENT_OUVRIR } from "./FenetreFonctionnement";

// Sur téléphone, le lien « Comment ça marche » n'a pas la place dans l'en-tête : ce bouton, sous l'en-tête,
// rouvre la même fenêtre.
export default function BoutonFonctionnement({ className }: { className?: string }) {
  const v = useTextes().vitrine;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(EVENEMENT_OUVRIR))} className={className}>
      {v.lienFonctionnement}
    </button>
  );
}
