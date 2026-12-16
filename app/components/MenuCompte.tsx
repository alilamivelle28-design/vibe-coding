"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useTextes } from "@/lib/i18n/client";
import BoutonTheme from "./BoutonTheme";
import ChoixLangue from "./ChoixLangue";

const element = "block w-full px-4 py-3 text-left text-sm font-semibold uppercase tracking-wide hover:bg-gris focus-visible:bg-gris focus-visible:outline-none";

// Icône du compte en haut à droite : ouvre un petit menu (mon profil, le modifier, mes demandes, déconnexion).
// `children` reçoit la pastille du nombre de demandes en attente (sur l'icône) ;
// `pastilleMenu` la même info en clair (« 1 reçue »), à côté de « Mes demandes » dans le menu ouvert.
export default function MenuCompte({ children, pastilleMenu }: { children?: React.ReactNode; pastilleMenu?: React.ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const idMenu = useId();
  const t = useTextes().menuCompte;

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
    <div
      ref={zone}
      className="relative"
      onBlur={(e) => {
        if (!zone.current?.contains(e.relatedTarget as Node | null)) setOuvert(false);
      }}
    >
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls={idMenu}
        onClick={() => setOuvert((o) => !o)}
        className="relative grid size-11 place-items-center rounded-full bg-lavande text-violet-fonce hover:bg-violet hover:text-noir focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
      >
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" strokeLinecap="round" />
        </svg>
        <span className="sr-only">{t.monCompte}</span>
        {children}
      </button>

      <div
        id={idMenu}
        hidden={!ouvert}
        className="absolute right-0 z-20 mt-2 w-56 border border-noir bg-white shadow-lg"
      >
        <ul>
          <li>
            <Link href="/profil" onClick={() => setOuvert(false)} className={element}>
              {t.monProfil}
            </Link>
          </li>
          <li>
            <Link href="/profil/modifier" onClick={() => setOuvert(false)} className={element}>
              {t.modifierProfil}
            </Link>
          </li>
          <li>
            <Link
              href="/profil/modifier#demandes-recues"
              onClick={() => setOuvert(false)}
              className={`${element} flex items-center justify-between gap-2`}
            >
              {t.mesDemandes}
              {pastilleMenu}
            </Link>
          </li>
          <li className="border-t border-noir/15">
            <BoutonTheme className={element} />
          </li>
          {/* Sur téléphone, la langue se choisit ici (sur ordinateur, elle est aussi dans l'en-tête). */}
          <li className="border-t border-noir/15 px-4 py-2">
            <ChoixLangue />
          </li>
          <li className="border-t border-noir/15">
            <form action="/auth/deconnexion" method="post">
              <button type="submit" className={element}>
                {t.deconnexion}
              </button>
            </form>
          </li>
        </ul>
      </div>
    </div>
  );
}
