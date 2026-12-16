"use client";

import { useEffect, useRef, useState } from "react";
import { chargerGifs, GrilleGif, MentionGiphy, useTexteErreurGif, type GifCharge } from "./GalerieGif";
import { useTextes } from "@/lib/i18n/client";

// Le bouton GIF de la messagerie : une fenêtre au-dessus de la case, les GIF du moment, puis la recherche GIPHY.
// Un clic sur un GIF l'envoie (comme sur Teams). La recherche part après une petite pause de frappe.
export default function ChoixGif({ desactive, envoyer }: { desactive: boolean; envoyer: (id: string) => void }) {
  const textesSite = useTextes();
  const t = textesSite.gif;
  const texteErreur = useTexteErreurGif();
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [gifs, setGifs] = useState<GifCharge[] | null>(null);
  const [erreur, setErreur] = useState<"sans_cle" | "panne" | null>(null);
  const boite = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);

  // La fenêtre se ferme en touchant ailleurs ou avec Échap.
  useEffect(() => {
    if (!ouvert) return;
    champ.current?.focus();
    const clic = (e: PointerEvent) => {
      if (!boite.current?.contains(e.target as Node)) setOuvert(false);
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("pointerdown", clic);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("pointerdown", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  // Les GIF du moment quand la case est vide, sinon la recherche (400 ms après la dernière touche).
  useEffect(() => {
    if (!ouvert) return;
    let actif = true;
    const q = recherche.trim();
    const minuteur = window.setTimeout(
      () => {
        chargerGifs(q ? { mode: "recherche", q } : { mode: "tendances" }).then((r) => {
          if (!actif) return;
          if ("gifs" in r) {
            setGifs(r.gifs);
            setErreur(null);
          } else setErreur(r.erreur);
        });
      },
      q ? 400 : 0,
    );
    return () => {
      actif = false;
      window.clearTimeout(minuteur);
    };
  }, [ouvert, recherche]);

  return (
    // Sur téléphone, la fenêtre se cale sur toute la zone d'écriture (pas sur le bouton), pour ne pas déborder.
    <div ref={boite} className="shrink-0 sm:relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        disabled={desactive}
        aria-expanded={ouvert}
        aria-haspopup="dialog"
        aria-label={t.bouton}
        title={t.bouton}
        className="grid h-11 w-11 place-items-center rounded-full border-2 border-violet-fonce bg-lavande text-xs font-black hover:bg-violet disabled:cursor-not-allowed disabled:opacity-50"
      >
        GIF
      </button>
      {ouvert && (
        <div
          role="dialog"
          aria-label={t.bouton}
          className="absolute inset-x-3 bottom-full z-20 mb-2 flex max-h-[60dvh] flex-col sm:inset-x-auto sm:left-0 sm:w-[22rem] rounded-[20px] border-2 border-noir/10 bg-white p-3 shadow-lg"
        >
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="recherche-gif" className="text-xs font-bold uppercase tracking-wide text-violet-fonce">
              {t.titre}
            </label>
            <MentionGiphy />
          </div>
          <input
            ref={champ}
            id="recherche-gif"
            type="search"
            value={recherche}
            maxLength={50}
            onChange={(e) => setRecherche(e.target.value)}
            onKeyDown={(e) => {
              // Entrée ne doit pas envoyer le message en cours d'écriture.
              if (e.key === "Enter") e.preventDefault();
            }}
            placeholder={t.placeholder}
            className="mt-2 rounded-full border border-noir/30 bg-papier px-4 py-2 text-base outline-none focus:border-noir focus:ring-2 focus:ring-violet"
          />
          <div className="mt-3 min-h-24 overflow-y-auto" aria-live="polite">
            {erreur ? (
              <p className="text-sm text-noir/70">{texteErreur(erreur)}</p>
            ) : gifs === null ? (
              <p className="text-sm text-noir/70">{t.chargement}</p>
            ) : gifs.length === 0 ? (
              <p className="text-sm text-noir/70">{t.aucun}</p>
            ) : (
              <GrilleGif
                gifs={gifs}
                choisir={(g) => {
                  setOuvert(false);
                  envoyer(g.id);
                }}
                etiquette={(g) => t.envoyerGif(g.titre || "GIF")}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
