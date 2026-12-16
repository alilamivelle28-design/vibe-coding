"use client";

import { useLangue, useTextes } from "@/lib/i18n/client";
import { COOKIE_LANGUE, LANGUES, NOMS_LANGUES, type Langue } from "@/lib/i18n/langues";

// Garde la langue un an dans un cookie, puis recharge la page dans la nouvelle langue.
function changerLangue(langue: Langue) {
  document.cookie = `${COOKIE_LANGUE}=${langue}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge";

// FR · EN · ES : la langue est gardée un an dans un cookie, puis la page est rechargée dans la nouvelle langue.
// L'adresse de la page ne change pas.
export default function ChoixLangue({ className = "" }: { className?: string }) {
  const actuelle = useLangue();
  const t = useTextes();

  function choisir(langue: Langue) {
    if (langue !== actuelle) changerLangue(langue);
  }

  return (
    <div role="group" aria-label={t.langue.choisir} className={`flex items-center text-xs font-bold uppercase ${className}`}>
      {LANGUES.map((langue, i) => (
        <span key={langue} className="flex items-center">
          {i > 0 && (
            <span aria-hidden className="px-0.5 text-noir/30">
              ·
            </span>
          )}
          <button
            type="button"
            lang={langue}
            onClick={() => choisir(langue)}
            aria-pressed={langue === actuelle}
            title={NOMS_LANGUES[langue]}
            className={`px-1 py-1 pointer-coarse:min-w-11 ${langue === actuelle ? "text-noir underline decoration-2 underline-offset-4" : "text-noir/60 hover:text-rouge"} ${focus}`}
          >
            {langue}
            <span className="sr-only"> ({NOMS_LANGUES[langue]})</span>
          </button>
        </span>
      ))}
    </div>
  );
}
