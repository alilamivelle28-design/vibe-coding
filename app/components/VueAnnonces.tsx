"use client";

import { useEffect, useRef, useState } from "react";
import { CLE_ECARTEES, decisionSwipe, lireEcartees, type Decision } from "@/lib/swipe";
import CarteAnnonce, { LigneAnnonce, type Annonce } from "./CarteAnnonce";
import JaugeGain, { type Progression } from "./JaugeGain";
import FenetreDemande from "./FenetreDemande";
import BoutonFavori from "./BoutonFavori";
import { useTextes } from "@/lib/i18n/client";
import type { Dictionnaire } from "@/lib/i18n/textes";

type Mode = "liste" | "swipe";

function lireMemoire(): string[] {
  try {
    return lireEcartees(window.localStorage.getItem(CLE_ECARTEES));
  } catch {
    return [];
  }
}

function ecrireMemoire(ids: string[]) {
  try {
    window.localStorage.setItem(CLE_ECARTEES, JSON.stringify(ids));
  } catch {
    // Navigation privée ou mémoire pleine : le choix ne vaut que pour cette visite.
  }
}

// Liste des annonces, et sur téléphone un mode « Swipe » : à droite je demande le contact, à gauche pas intéressée.
// `demandees` : les annonces pour lesquelles j'ai déjà envoyé une demande.
export default function VueAnnonces({
  annonces,
  moi,
  demandees,
  progression,
  favoris,
  sansSwipe = false,
}: {
  annonces: Annonce[];
  moi: string;
  demandees: string[];
  // Les annonces que j'ai mises en favori ; null si la base ne les a pas données (pas de cœur affiché).
  favoris: string[] | null;
  // Page « Mes favoris » : seulement la liste, sans le mode « Swipe ».
  sansSwipe?: boolean;
  // Pour la jauge « ce que tu y gagnes » ; null si mes missions n'ont pas pu être lues.
  progression: Progression | null;
}) {
  const [mode, setMode] = useState<Mode>("liste");
  const textesSite = useTextes();
  const t = textesSite.annonces;
  // Écartées : mémorisées sur ce téléphone. Vues : passées à droite pendant cette visite.
  const [ecartees, setEcartees] = useState<string[]>([]);
  const [vues, setVues] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  // Demandes envoyées pendant cette visite, et l'annonce dont la pop-in de demande est ouverte.
  const [envoyees, setEnvoyees] = useState<string[]>([]);
  const [enDemande, setEnDemande] = useState<{ annonce: Annonce; depuisSwipe: boolean } | null>(null);
  const dejaDemandee = (id: string) => demandees.includes(id) || envoyees.includes(id);

  useEffect(() => {
    // La mémoire du téléphone n'existe pas côté serveur : on la lit une fois la page affichée.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEcartees(lireMemoire());
  }, []);

  const pile = annonces.filter(
    (a) => a.auteur !== moi && !dejaDemandee(a.id) && !ecartees.includes(a.id) && !vues.includes(a.id),
  );

  function decider(annonce: Annonce, decision: Decision) {
    if (decision === "pas-interessee") {
      const nouvelles = [...ecartees, annonce.id];
      setEcartees(nouvelles);
      ecrireMemoire(nouvelles);
      setMessage(null);
    } else {
      setVues((actuelles) => [...actuelles, annonce.id]);
      setMessage(null);
      setEnDemande({ annonce, depuisSwipe: true });
    }
  }

  function fermerDemande(envoyee: boolean) {
    if (!enDemande) return;
    const { annonce, depuisSwipe } = enDemande;
    if (envoyee) {
      setEnvoyees((actuelles) => [...actuelles, annonce.id]);
      setMessage(t.demandeEnvoyeeA(annonce.profils_publics?.prenom ?? null));
    } else if (depuisSwipe) {
      // Demande annulée : la carte revient en haut de la pile.
      setVues((actuelles) => actuelles.filter((id) => id !== annonce.id));
    }
    setEnDemande(null);
  }

  function toutRevoir() {
    setEcartees([]);
    setVues([]);
    ecrireMemoire([]);
    setMessage(null);
  }

  return (
    <>
      {!sansSwipe && (
      <div role="group" aria-label={t.affichage} className="mt-6 grid grid-cols-2 border border-noir md:hidden">
        {(["liste", "swipe"] as const).map((choix) => (
          <button
            key={choix}
            type="button"
            aria-pressed={mode === choix}
            onClick={() => setMode(choix)}
            className={`py-2.5 font-titres text-lg uppercase tracking-wide ${
              mode === choix ? "bg-noir text-white" : "bg-white"
            }`}
          >
            {choix === "liste" ? t.liste : t.swipe}
          </button>
        ))}
      </div>
      )}

      {mode === "liste" && message && (
        <p role="status" className="mt-6 border border-noir bg-white px-4 py-3 text-center text-sm font-semibold">
          {message}
        </p>
      )}
      {mode === "swipe" && (
        <div className="-mx-5 mt-6 overflow-x-hidden px-5 pb-2 md:hidden">
          {pile.length > 0 ? (
            <PileSwipe t={textesSite} annonce={pile[0]} suivante={pile[1]} reste={pile.length} decider={decider} progression={progression} moi={moi} />
          ) : (
            <div className="rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
              <p className="font-manuscrit text-3xl text-rouge">{t.toutVu}</p>
              <p className="mt-2 text-noir/70">{t.revienPlusTard}</p>
              {(ecartees.length > 0 || vues.length > 0) && (
                <button
                  type="button"
                  onClick={toutRevoir}
                  className="mt-4 border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
                >
                  {t.toutRevoir}
                </button>
              )}
            </div>
          )}
          <p role="status" aria-live="polite" className="mt-4 min-h-6 text-center text-sm font-semibold">
            {message}
          </p>
        </div>
      )}

      {/* Le flux : une annonce par ligne, sur toute la largeur. */}
      <ul className={`mt-8 flex-col gap-4 ${mode === "swipe" ? "hidden md:flex" : "flex"}`}>
        {annonces.map((annonce) => (
          <li key={annonce.id}>
            <LigneAnnonce
              t={textesSite}
              annonce={annonce}
              moi={moi}
              favori={
                favoris && annonce.auteur !== moi ? (
                  <BoutonFavori annonce={annonce.id} favori={favoris.includes(annonce.id)} />
                ) : null
              }
              jauge={
                progression && annonce.type === "cherche" && annonce.auteur !== moi ? (
                  <JaugeGain t={textesSite} categorie={annonce.categorie} progression={progression} />
                ) : null
              }
            >
              {annonce.auteur === moi ? (
                <p className="text-sm font-semibold text-noir/60 sm:text-center">{t.tonAnnonce}</p>
              ) : dejaDemandee(annonce.id) ? (
                <p className="text-sm font-semibold sm:text-center">{t.demandeEnvoyee}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setEnDemande({ annonce, depuisSwipe: false })}
                  className="w-full bg-noir px-4 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge"
                >
                  {t.demanderContact}
                </button>
              )}
            </LigneAnnonce>
          </li>
        ))}
      </ul>

      <FenetreDemande annonce={enDemande?.annonce ?? null} fermer={fermerDemande} />
    </>
  );
}

function PileSwipe({
  t: textesSite,
  annonce,
  suivante,
  reste,
  decider,
  progression,
  moi,
}: {
  moi: string;
  t: Dictionnaire;
  annonce: Annonce;
  suivante?: Annonce;
  reste: number;
  decider: (annonce: Annonce, decision: Decision) => void;
  progression: Progression | null;
}) {
  const [deplacement, setDeplacement] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const [sortie, setSortie] = useState<Decision | null>(null);
  const depart = useRef<number | null>(null);
  const t = textesSite.annonces;

  function lancer(decision: Decision) {
    setSortie(decision);
    // Laisse la carte s'envoler avant de passer à la suivante.
    window.setTimeout(() => {
      decider(annonce, decision);
      setSortie(null);
      setDeplacement(0);
    }, 250);
  }

  function poser(e: React.PointerEvent<HTMLDivElement>) {
    if (sortie) return;
    depart.current = e.clientX;
    setGlisse(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function bouger(e: React.PointerEvent<HTMLDivElement>) {
    if (depart.current === null) return;
    setDeplacement(e.clientX - depart.current);
  }

  function lacher() {
    if (depart.current === null) return;
    depart.current = null;
    setGlisse(false);
    const decision = decisionSwipe(deplacement);
    if (decision) lancer(decision);
    else setDeplacement(0);
  }

  const x = sortie === "interessee" ? 600 : sortie === "pas-interessee" ? -600 : deplacement;
  const intensite = Math.min(Math.abs(x) / 100, 1);

  return (
    <>
      <p className="mb-3 text-center text-sm text-noir/60">
        {t.aDecouvrir(reste)}
      </p>
      <div className="relative">
        {suivante && (
          <div aria-hidden className="pointer-events-none absolute inset-0 scale-95 opacity-60">
            <CarteAnnonce t={textesSite} annonce={suivante} moi={moi} />
          </div>
        )}
        <div
          data-testid="carte-swipe"
          onPointerDown={poser}
          onPointerMove={bouger}
          onPointerUp={lacher}
          onPointerCancel={lacher}
          style={{
            transform: `translateX(${x}px) rotate(${x / 20}deg)`,
            transition: glisse ? "none" : "transform 250ms ease-out",
            touchAction: "pan-y",
          }}
          className="relative cursor-grab select-none active:cursor-grabbing"
        >
          <CarteAnnonce t={textesSite} annonce={annonce} moi={moi}>
            {progression && annonce.type === "cherche" && (
              <JaugeGain t={textesSite} categorie={annonce.categorie} progression={progression} />
            )}
          </CarteAnnonce>
          <span
            aria-hidden
            style={{ opacity: x > 0 ? intensite : 0 }}
            className="absolute left-5 top-5 -rotate-12 border-4 border-noir bg-white px-3 py-1 font-titres text-2xl uppercase"
          >
            {t.jeReponds}
          </span>
          <span
            aria-hidden
            style={{ opacity: x < 0 ? intensite : 0 }}
            className="absolute right-5 top-5 rotate-12 border-4 border-rouge bg-white px-3 py-1 font-titres text-2xl uppercase text-rouge"
          >
            {t.pasPourMoi}
          </span>
        </div>
      </div>
      <div className="mt-5 flex justify-center gap-6">
        <button
          type="button"
          onClick={() => lancer("pas-interessee")}
          aria-label={t.pasInteressee}
          className="size-16 rounded-full border-2 border-rouge bg-white text-2xl text-rouge hover:bg-rouge hover:text-white"
        >
          ✕
        </button>
        <button
          type="button"
          onClick={() => lancer("interessee")}
          aria-label={t.demanderContact}
          className="size-16 rounded-full border-2 border-noir bg-noir text-2xl text-white hover:bg-rouge hover:border-rouge"
        >
          ✓
        </button>
      </div>
    </>
  );
}
