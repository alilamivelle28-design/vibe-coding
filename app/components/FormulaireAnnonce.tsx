"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CAMPUS,
  DESCRIPTION_MAX,
  FAMILLES_CATEGORIES,
  TITRE_MAX,
  TYPES_ANNONCE,
  validateAnnonce,
  type BrouillonAnnonce,
} from "@/lib/annonces";
import { PHRASE_MAX, type PropositionAnnonce } from "@/lib/redaction";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";
import AttenteIA from "./AttenteIA";

const champ =
  "mt-1 w-full border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge";
const etiquette = "mt-5 block font-titres text-base uppercase tracking-wide";
const vide: BrouillonAnnonce = {
  type: "propose",
  categorie: "",
  titre: "",
  description: "",
  remunere: false,
  campus: "",
};

// Sert à publier (sans id) et à modifier (avec l'id de l'annonce).
// Sans `apresEnvoi`, on part sur « Mes annonces » une fois l'annonce enregistrée.
// `phraseInitiale` et `typeInitial` : la phrase pour l'IA déjà écrite et « Je cherche » déjà choisi
// (lien « Publie ta demande en 30 s avec l'IA » d'une recherche sans résultat).
export default function FormulaireAnnonce({
  id,
  initiale = vide,
  phraseInitiale = "",
  typeInitial,
  apresEnvoi,
}: {
  id?: string;
  initiale?: BrouillonAnnonce;
  phraseInitiale?: string;
  typeInitial?: BrouillonAnnonce["type"];
  apresEnvoi?: () => void;
}) {
  // Le formulaire envoie toujours un campus : vide tant que l'étudiant n'a rien choisi (anciennes annonces comprises).
  const [annonce, setAnnonce] = useState<BrouillonAnnonce>({
    ...initiale,
    type: typeInitial ?? initiale.type,
    campus: initiale.campus ?? "",
  });
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  // L'assistant de rédaction : une phrase brute → une proposition qui remplit les champs, à relire avant de publier.
  const [phrase, setPhrase] = useState(phraseInitiale);
  const [redaction, setRedaction] = useState(false);
  const [infoIA, setInfoIA] = useState<string | null>(null);
  const [erreurIA, setErreurIA] = useState<string | null>(null);
  const router = useRouter();
  const textesSite = useTextes();
  const t = textesSite.formulaireAnnonce;
  const listes = textesSite.listes;

  function changer<K extends keyof BrouillonAnnonce>(cle: K, valeur: BrouillonAnnonce[K]) {
    setAnnonce((actuelle) => ({ ...actuelle, [cle]: valeur }));
    setErreur(null);
  }

  // N'empêche jamais d'écrire à la main : les champs restent modifiables pendant que l'IA rédige.
  async function proposer() {
    setInfoIA(null);
    setErreurIA(null);
    if (!phrase.trim()) {
      setErreurIA(t.iaPhraseVide);
      return;
    }
    setRedaction(true);
    let message: string | null = null;
    try {
      const reponse = await fetch("/api/annonce-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phrase, type: annonce.type }),
        signal: AbortSignal.timeout(50_000),
      });
      const resultat = (await reponse.json()) as Partial<PropositionAnnonce> & { erreur?: string };
      if (reponse.ok && resultat.titre && resultat.description && resultat.categorie) {
        setAnnonce((actuelle) => ({
          ...actuelle,
          titre: resultat.titre!,
          description: resultat.description!,
          categorie: resultat.categorie!,
        }));
        setErreur(null);
        setInfoIA(t.iaProposition);
      } else {
        message = resultat.erreur ? traduireErreur(textesSite, resultat.erreur) : t.iaEchec;
      }
    } catch {
      message = t.iaMuette;
    }
    setErreurIA(message);
    setRedaction(false);
  }

  async function envoyer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const probleme = validateAnnonce(annonce);
    if (probleme) {
      setErreur(traduireErreur(textesSite, probleme));
      return;
    }

    const valeurs = {
      type: annonce.type,
      categorie: annonce.categorie,
      titre: annonce.titre.trim(),
      description: annonce.description.trim(),
      remunere: annonce.remunere,
      campus: annonce.campus,
    };
    const supabase = createClient();
    setEnvoi(true);
    const { error } = id
      ? await supabase.from("annonces").update(valeurs).eq("id", id)
      : await supabase.from("annonces").insert(valeurs);
    setEnvoi(false);

    if (error) {
      // Le détail technique aide à comprendre un refus de la base (règle, table absente…).
      setErreur(t.echecEnregistrement(`${error.code ?? "?"} · ${error.message}`));
      return;
    }
    if (apresEnvoi) {
      apresEnvoi();
      return;
    }
    router.push("/profil/modifier#mes-annonces");
    router.refresh();
  }

  return (
    <form onSubmit={envoyer} noValidate className="border border-noir bg-white p-6">
      <fieldset>
        <legend className="font-titres text-base uppercase tracking-wide">{t.tu}</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {Object.keys(TYPES_ANNONCE).map((valeur) => (
            <label
              key={valeur}
              className={`flex cursor-pointer items-center justify-center border border-noir px-4 py-3 font-semibold has-focus-visible:ring-2 has-focus-visible:ring-rouge ${
                annonce.type === valeur ? "bg-noir text-white" : "bg-white hover:bg-gris"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={valeur}
                checked={annonce.type === valeur}
                onChange={() => changer("type", valeur)}
                className="sr-only"
              />
              {listes.types[valeur]}
            </label>
          ))}
        </div>
      </fieldset>

      {!id && (
        <div className="mt-5 border-l-8 border-rouge bg-gris/40 p-4">
          <label htmlFor="phrase" className="block font-titres text-base uppercase tracking-wide">
            {t.iaTitre}
          </label>
          <p className="text-sm text-noir/70">
            {t.iaTexte}
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="phrase"
              value={phrase}
              maxLength={PHRASE_MAX}
              onChange={(e) => {
                setPhrase(e.target.value);
                setErreurIA(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!redaction) proposer();
                }
              }}
              placeholder={t.exemplePhrase}
              className="min-w-0 flex-1 border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge"
            />
            <button
              type="button"
              onClick={proposer}
              disabled={redaction}
              className="border border-noir bg-white px-4 py-3 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60"
            >
              {redaction ? t.iaRedige : t.proposer}
            </button>
          </div>
          <p role="status" aria-live="polite" className="mt-2 text-sm">
            {redaction && (
              <AttenteIA consigne={t.iaRedigeAttente} />
            )}
            {!redaction && infoIA && <span className="font-semibold">{infoIA}</span>}
            {!redaction && erreurIA && <span className="font-semibold text-rouge">{erreurIA}</span>}
          </p>
        </div>
      )}

      <label htmlFor="campus" className={etiquette}>
        {t.campus}
      </label>
      <select
        id="campus"
        value={annonce.campus}
        onChange={(e) => changer("campus", e.target.value)}
        aria-describedby="erreur-annonce"
        className={champ}
      >
        <option value="" disabled>
          {t.choisisCampus}
        </option>
        {Object.entries(CAMPUS).map(([valeur, texte]) => (
          <option key={valeur} value={valeur}>
            {texte}
          </option>
        ))}
      </select>

      <label htmlFor="categorie" className={etiquette}>
        {t.categorie}
      </label>
      <select
        id="categorie"
        value={annonce.categorie}
        onChange={(e) => changer("categorie", e.target.value)}
        aria-describedby="erreur-annonce"
        className={champ}
      >
        <option value="" disabled>
          {t.choisisCategorie}
        </option>
        {FAMILLES_CATEGORIES.map((famille, i) => (
          <optgroup key={famille.nom} label={listes.familles[i]}>
            {Object.keys(famille.categories).map((valeur) => (
              <option key={valeur} value={valeur}>
                {listes.categories[valeur]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <label htmlFor="titre" className={etiquette}>
        {t.titre}
      </label>
      <input
        id="titre"
        value={annonce.titre}
        maxLength={TITRE_MAX}
        onChange={(e) => changer("titre", e.target.value)}
        placeholder={t.exempleTitre}
        aria-describedby="erreur-annonce"
        className={champ}
      />
      <p className="mt-1 text-right text-xs text-noir/60">
        {annonce.titre.length} / {TITRE_MAX}
      </p>

      <label htmlFor="description" className="mt-1 block font-titres text-base uppercase tracking-wide">
        {t.description}
      </label>
      <textarea
        id="description"
        value={annonce.description}
        maxLength={DESCRIPTION_MAX}
        rows={6}
        onChange={(e) => changer("description", e.target.value)}
        placeholder={t.exempleDescription}
        aria-describedby="erreur-annonce"
        className={champ}
      />
      <p className="mt-1 text-right text-xs text-noir/60">
        {annonce.description.length} / {DESCRIPTION_MAX}
      </p>

      <label className="mt-3 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={annonce.remunere}
          onChange={(e) => changer("remunere", e.target.checked)}
          className="mt-1 size-5 accent-rouge"
        />
        <span>
          <span className="font-semibold">{t.remunere}</span>
          <span className="block text-sm text-noir/70">
            {t.remunereTexte}
          </span>
        </span>
      </label>

      <p id="erreur-annonce" role="alert" aria-live="polite" className="mt-4 min-h-5 text-sm font-semibold text-rouge">
        {erreur}
      </p>

      <button
        type="submit"
        disabled={envoi}
        className="mt-2 flex w-full items-center justify-center gap-2 bg-noir px-5 py-3 font-titres text-lg uppercase tracking-wide text-white transition hover:bg-rouge disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
      >
        {envoi ? textesSite.commun.envoi : id ? t.enregistrerModifs : t.publierAnnonce}
      </button>
    </form>
  );
}
