"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CAMPUS } from "@/lib/annonces";
import { estFormationDeLaListe, FAMILLES_FORMATIONS } from "@/lib/formations";
import {
  A_PROPOS_MAX,
  FORMATION_MAX,
  ouNull,
  TITRE_MAX,
  validerProfil,
  type ChampsProfil,
} from "@/lib/profil";
import { createClient } from "@/lib/supabase/client";

const champ = "mt-1 w-full border border-noir bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-rouge";
const AUTRE = "__autre__";
const etiquette = "block font-titres text-base uppercase tracking-wide";
const bouton =
  "bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60";

// Les champs publics du profil (titre, formation, campus, à propos). La base vérifie que c'est bien ma ligne.
export default function FormulaireProfil({ id, initial }: { id: string; initial: ChampsProfil }) {
  const [champs, setChamps] = useState<ChampsProfil>(initial);
  // Une formation déjà écrite à la main (hors liste) reste lisible : on ouvre directement « Autre ».
  const [autre, setAutre] = useState(Boolean(initial.formation) && !estFormationDeLaListe(initial.formation));
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const router = useRouter();

  function changer(nom: keyof ChampsProfil, valeur: string) {
    setChamps((c) => ({ ...c, [nom]: valeur }));
    setErreur(null);
    setSucces(false);
  }

  async function enregistrer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const probleme = validerProfil(champs);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    setEnvoi(true);
    const { error } = await createClient()
      .from("profils_publics")
      .update({
        titre: ouNull(champs.titre),
        formation: ouNull(champs.formation),
        campus: champs.campus || null,
        a_propos: ouNull(champs.a_propos, true),
      })
      .eq("id", id);
    setEnvoi(false);
    if (error) {
      setErreur(`L'enregistrement n'a pas marché, réessaie. (Détail : ${error.code ?? "?"} · ${error.message})`);
      return;
    }
    setSucces(true);
    router.refresh();
  }

  return (
    <form onSubmit={enregistrer} className="mt-5 grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={`${etiquette} sm:col-span-2`}>
          Titre
          <input
            value={champs.titre}
            maxLength={TITRE_MAX}
            placeholder="Ex. : Photographe et monteuse vidéo"
            onChange={(e) => changer("titre", e.target.value)}
            className={`${champ} font-sans normal-case tracking-normal`}
          />
        </label>
        <div className="sm:col-span-2">
          <label className={etiquette}>
            Formation
            <select
              value={autre ? AUTRE : champs.formation}
              onChange={(e) => {
                if (e.target.value === AUTRE) {
                  setAutre(true);
                  changer("formation", "");
                } else {
                  setAutre(false);
                  changer("formation", e.target.value);
                }
              }}
              className={`${champ} font-sans normal-case tracking-normal`}
            >
              <option value="">Pas précisée</option>
              {FAMILLES_FORMATIONS.map((famille) => (
                <optgroup key={famille.nom} label={famille.nom}>
                  {famille.formations.map((formation) => (
                    <option key={formation} value={formation}>
                      {formation}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={AUTRE}>Autre (je l&apos;écris)</option>
            </select>
          </label>
          {autre && (
            <label className="mt-3 block text-sm font-semibold">
              Ta formation
              <input
                value={champs.formation}
                maxLength={FORMATION_MAX}
                placeholder="Ex. : M2 Data"
                onChange={(e) => changer("formation", e.target.value)}
                className={champ}
              />
            </label>
          )}
        </div>
      </div>
      <fieldset>
        <legend className={etiquette}>Mon campus</legend>
        <p className="mt-1 text-sm text-noir/70">Affiché sur ton profil, pour qu&apos;on sache où te trouver.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {[["", "Pas précisé"] as const, ...Object.entries(CAMPUS)].map(([valeur, texte]) => {
            const choisi = champs.campus === valeur;
            return (
              <label
                key={valeur || "aucun"}
                className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rouge ${
                  choisi ? "border-noir bg-noir text-white" : "border-noir/30 bg-white hover:border-noir"
                }`}
              >
                <input
                  type="radio"
                  name="campus"
                  value={valeur}
                  checked={choisi}
                  onChange={() => changer("campus", valeur)}
                  className="sr-only"
                />
                {valeur && <span aria-hidden>📍 </span>}
                {texte}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div>
        <label className={etiquette}>
          À propos
          <textarea
            value={champs.a_propos}
            maxLength={A_PROPOS_MAX}
            rows={5}
            placeholder="Quelques lignes sur toi : ce que tu aimes faire, ce que tu proposes, ce que tu cherches."
            onChange={(e) => changer("a_propos", e.target.value)}
            className={`${champ} font-sans normal-case tracking-normal`}
          />
        </label>
        <p className="mt-1 text-right text-xs text-noir/60">
          {champs.a_propos.length}/{A_PROPOS_MAX}
        </p>
      </div>

      {erreur && (
        <p role="alert" className="text-sm font-semibold text-rouge">
          {erreur}
        </p>
      )}
      {succes && (
        <p role="status" className="text-sm font-semibold">
          Profil enregistré ✓
        </p>
      )}
      <div>
        <button type="submit" disabled={envoi} className={bouton}>
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
