"use client";

import { useEffect, useState } from "react";
import { lienGifFixe, type Gif } from "@/lib/giphy";
import { useTextes } from "@/lib/i18n/client";

export type GifCharge = Gif & { cle?: string; image?: string }; // image : mème rangé sur le site (public/memes)
type Reponse = { gifs: GifCharge[] } | { erreur: "sans_cle" | "panne" };

// Demande des GIF au site (app/api/gif/route.ts), qui interroge GIPHY avec la clé cachée côté serveur.
export async function chargerGifs(parametres: Record<string, string>): Promise<Reponse> {
  try {
    const reponse = await fetch(`/api/gif?${new URLSearchParams(parametres)}`);
    const corps = (await reponse.json()) as Partial<{ gifs: GifCharge[]; erreur: string }>;
    if (reponse.ok && Array.isArray(corps.gifs)) return { gifs: corps.gifs };
    return { erreur: corps.erreur === "sans_cle" ? "sans_cle" : "panne" };
  } catch {
    return { erreur: "panne" };
  }
}

// La mention demandée par GIPHY à côté de chaque choix de GIF.
export function MentionGiphy() {
  return <p className="text-[11px] font-bold uppercase tracking-wide text-noir/60">Powered by GIPHY</p>;
}

// Le choix d'un GIF au clavier comme à la souris : une grille de vignettes.
export function GrilleGif({
  gifs,
  choisi,
  desactive,
  choisir,
  etiquette,
  rondes = false,
  fixes = false,
}: {
  gifs: GifCharge[];
  choisi?: string | null;
  desactive?: boolean;
  choisir: (gif: GifCharge) => void;
  etiquette: (gif: GifCharge) => string;
  rondes?: boolean;
  fixes?: boolean; // images fixes (pdp) au lieu des GIF animés
}) {
  return (
    <ul className={rondes ? "flex flex-wrap gap-3" : "grid grid-cols-3 gap-2 sm:grid-cols-4"}>
      {gifs.map((g) => {
        const actif = choisi === g.id;
        return (
          <li key={g.id}>
            <button
              type="button"
              disabled={desactive}
              aria-pressed={choisi === undefined ? undefined : actif}
              aria-label={etiquette(g)}
              title={etiquette(g)}
              onClick={() => choisir(g)}
              // Rondes : même taille et même contour que les pastilles du personnage (size-16).
              className={`block overflow-hidden bg-gris transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge disabled:opacity-60 ${
                rondes ? `size-16 rounded-full border-4 ${actif ? "border-noir" : "border-white"}` : "aspect-square w-full rounded-xl"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- GIF animé hébergé par GIPHY */}
              <img src={g.image ?? (fixes ? lienGifFixe(g.id) : g.apercu)} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// Les mèmes GIPHY proposés en pdp, chargés une fois.
export function useMemesGif() {
  const [etat, setEtat] = useState<Reponse | null>(null);
  useEffect(() => {
    let actif = true;
    chargerGifs({ mode: "memes" }).then((r) => actif && setEtat(r));
    return () => {
      actif = false;
    };
  }, []);
  return etat;
}

// Le message à montrer quand les GIF ne viennent pas.
export function useTexteErreurGif() {
  const t = useTextes().gif;
  return (erreur: "sans_cle" | "panne") => (erreur === "sans_cle" ? t.sansCle : t.panne);
}
