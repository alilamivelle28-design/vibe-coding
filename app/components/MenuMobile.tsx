"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTextes } from "@/lib/i18n/client";

// Sur téléphone seulement : bouton « Menu » (trois traits) qui déroule la liste des pages sous l'en-tête.
// `children` reçoit la liste des liens, préparée côté serveur (avec la pastille des messages non lus).
// Le menu se ferme quand on choisit un lien, qu'on touche ailleurs, ou qu'on appuie sur Échap.
// `aCote` : les icônes Favoris et Messagerie, posées à droite du bouton « Menu ».
export default function MenuMobile({ children, aCote }: { children: React.ReactNode; aCote?: React.ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const idMenu = useId();
  const t = useTextes().entete;

  useEffect(() => {
    if (!ouvert) return;
    function clicDehors(e: PointerEvent) {
      if (!zone.current?.contains(e.target as Node)) setOuvert(false);
    }
    function touche(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOuvert(false);
        bouton.current?.focus();
      }
    }
    document.addEventListener("pointerdown", clicDehors);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("pointerdown", clicDehors);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  return (
    // Le bouton « Menu » prend la place libre, les icônes restent à droite (en haut si le menu est ouvert).
    <div className="mt-3 flex items-start gap-2 md:hidden">
      <div ref={zone} className="min-w-0 flex-1">
        <button
          ref={bouton}
          type="button"
          aria-expanded={ouvert}
          aria-controls={idMenu}
          onClick={() => setOuvert((o) => !o)}
          className="flex w-full items-center justify-between border border-noir bg-white px-4 py-2.5 text-sm font-semibold uppercase tracking-wide hover:bg-gris focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
        >
          <span className="inline-flex items-center gap-2">
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
              {ouvert ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
            {t.menu}
          </span>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-4 transition-transform ${ouvert ? "rotate-180" : ""}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        <div
          id={idMenu}
          hidden={!ouvert}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOuvert(false);
          }}
          className="border-x border-b border-noir bg-white shadow-lg"
        >
          {children}
        </div>
      </div>
      {aCote}
    </div>
  );
}
