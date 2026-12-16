"use client";

import { useEffect, useRef, useState } from "react";
import { useTextes } from "@/lib/i18n/client";

// Un autre bouton de la page (sur téléphone) peut ouvrir la fenêtre avec cet événement.
export const EVENEMENT_OUVRIR = "ouvrir-fonctionnement";

// Retenu sur l'appareil quand le visiteur coche « Ne plus afficher ».
const CLE_MASQUEE = "fonctionnement-masque";

// Une couleur de la palette ESP par étape (les mêmes que l'ancienne section ; lisibles en clair comme en sombre).
const PASTILLES_ETAPES = ["bg-rouge text-white", "bg-violet text-noir", "bg-jaune text-noir", "bg-caramel-fonce text-white"];

function estMasquee(): boolean {
  try {
    return localStorage.getItem(CLE_MASQUEE) === "1";
  } catch {
    // Stockage bloqué (navigation privée) : on affiche la fenêtre, sans rien retenir.
    return false;
  }
}

// « Comment ça marche » : avec `ouvrirAuto` (page d'accueil des connectés), s'ouvre tout seul à chaque arrivée
// tant que l'étudiant n'a pas coché « Ne plus afficher ». Le lien le rouvre à tout moment.
export default function FenetreFonctionnement({
  classeLien,
  ouvrirAuto = false,
}: {
  classeLien?: string;
  ouvrirAuto?: boolean;
}) {
  const v = useTextes().vitrine;
  const fenetre = useRef<HTMLDialogElement>(null);
  const [nePlusAfficher, setNePlusAfficher] = useState(false);

  // À la première visite (case jamais cochée), la fenêtre s'ouvre toute seule ; la case est alors décochée.
  // Rouverte depuis le menu : la case reflète le choix déjà fait.
  function ouvrir() {
    setNePlusAfficher(estMasquee());
    fenetre.current?.showModal();
  }

  useEffect(() => {
    if (ouvrirAuto && !estMasquee()) fenetre.current?.showModal();
    const surDemande = () => {
      setNePlusAfficher(estMasquee());
      fenetre.current?.showModal();
    };
    window.addEventListener(EVENEMENT_OUVRIR, surDemande);
    return () => window.removeEventListener(EVENEMENT_OUVRIR, surDemande);
  }, [ouvrirAuto]);

  function fermer() {
    try {
      if (nePlusAfficher) localStorage.setItem(CLE_MASQUEE, "1");
      else localStorage.removeItem(CLE_MASQUEE);
    } catch {
      // Rien à faire : la fenêtre se fermera quand même.
    }
    fenetre.current?.close();
  }

  return (
    <>
      <button type="button" onClick={ouvrir} className={classeLien}>
        {v.lienFonctionnement}
      </button>
      <dialog
        ref={fenetre}
        aria-labelledby="titre-fonctionnement"
        onCancel={(e) => {
          e.preventDefault();
          fermer();
        }}
        onClick={(e) => e.target === e.currentTarget && fermer()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl bg-transparent p-0 normal-case tracking-normal backdrop:bg-encre/60"
      >
        <div className="relative rounded-[28px] bg-papier p-6 text-left font-normal text-noir sm:p-9">
          <button
            type="button"
            onClick={fermer}
            aria-label={v.fonctionnementFermer}
            className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full text-2xl leading-none text-noir/60 hover:bg-noir/10 hover:text-noir"
          >
            ×
          </button>
          <h2 id="titre-fonctionnement" className="pr-10 font-titres text-4xl uppercase leading-[1.1] sm:text-5xl">
            {v.fonctionnementTitre1} {v.fonctionnementTitre2}
          </h2>
          <p className="mt-2 leading-relaxed text-noir/70">{v.fonctionnementIntro}</p>
          <ol className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {v.etapes.map((etape, i) => (
              <li key={etape.titre} className="flex gap-4">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-titres text-lg ${PASTILLES_ETAPES[i]}`}
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{etape.titre}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-noir/70">{etape.texte}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={nePlusAfficher}
                onChange={(e) => setNePlusAfficher(e.target.checked)}
                className="h-4 w-4 accent-violet-fonce"
              />
              {v.fonctionnementNePlusAfficher}
            </label>
            <button
              type="button"
              onClick={fermer}
              className="bg-noir px-6 py-3 font-titres text-lg uppercase tracking-wide text-white transition hover:bg-rouge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
            >
              {v.fonctionnementCompris}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
