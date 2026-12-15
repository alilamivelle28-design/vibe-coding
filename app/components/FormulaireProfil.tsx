"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CAMPUS } from "@/lib/annonces";
import { estFormationDeLaListe, FAMILLES_FORMATIONS } from "@/lib/formations";
import { A_PROPOS_MAX, FORMATION_MAX, ouNull, ALTERNANCE_MAX, validerProfil, type ChampsProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

const champ =
  "mt-1 w-full border border-noir bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-rouge";
const AUTRE = "__autre__";
const etiquette = "block font-titres text-base uppercase tracking-wide";
const bouton =
  "bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60";

// Les champs publics du profil (alternance, formation, campus, à propos). La base vérifie que c'est bien ma ligne.
export default function FormulaireProfil({ id, initial }: { id: string; initial: ChampsProfil }) {
  const [champs, setChamps] = useState<ChampsProfil>(initial);
  // Une formation déjà écrite à la main (hors liste) reste lisible : on ouvre directement « Autre ».
  const [autre, setAutre] = useState(Boolean(initial.formation) && !estFormationDeLaListe(initial.formation));
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const router = useRouter();
  const textesSite = useTextes();
  const t = textesSite.formulaireProfil;

  function changer(nom: Exclude<keyof ChampsProfil, "alternance">, valeur: string) {
    setChamps((c) => ({ ...c, [nom]: valeur }));
    setErreur(null);
    setSucces(false);
  }

  async function enregistrer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const probleme = validerProfil(champs);
    if (probleme) {
      setErreur(traduireErreur(textesSite, probleme));
      return;
    }
    setEnvoi(true);
    const { error } = await createClient()
      .from("profils_publics")
      .update({
        alternance: champs.alternance,
        // Hors alternance, la base exige que l'entreprise et le poste soient vides.
        alternance_entreprise: champs.alternance ? ouNull(champs.entreprise) : null,
        alternance_poste: champs.alternance ? ouNull(champs.poste) : null,
        formation: ouNull(champs.formation),
        campus: champs.campus || null,
        a_propos: ouNull(champs.a_propos, true),
      })
      .eq("id", id);
    setEnvoi(false);
    if (error) {
      setErreur(t.echec(`${error.code ?? "?"} · ${error.message}`));
      return;
    }
    setSucces(true);
    router.refresh();
  }

  return (
    <form onSubmit={enregistrer} className="mt-5 grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className={etiquette}>{t.alternance}</legend>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-3 text-sm font-semibold">
            <button
              type="button"
              role="switch"
              aria-checked={champs.alternance}
              onClick={() => {
                setChamps((c) => ({ ...c, alternance: !c.alternance }));
                setErreur(null);
                setSucces(false);
              }}
              className={`relative h-7 w-12 shrink-0 rounded-full border-2 border-noir transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge ${
                champs.alternance ? "bg-violet-fonce" : "bg-white"
              }`}
            >
              <span
                aria-hidden
                className={`absolute top-0.5 size-5 rounded-full bg-noir transition-all ${
                  champs.alternance ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
            {t.jeSuisEnAlternance(champs.alternance)}
          </label>
          {champs.alternance && (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                {t.entreprise}
                <input
                  value={champs.entreprise}
                  maxLength={ALTERNANCE_MAX}
                  placeholder={t.exempleEntreprise}
                  onChange={(e) => changer("entreprise", e.target.value)}
                  className={champ}
                />
              </label>
              <label className="block text-sm font-semibold">
                {t.poste}
                <input
                  value={champs.poste}
                  maxLength={ALTERNANCE_MAX}
                  placeholder={t.exemplePoste}
                  onChange={(e) => changer("poste", e.target.value)}
                  className={champ}
                />
              </label>
            </div>
          )}
        </fieldset>
        <div className="sm:col-span-2">
          <label className={etiquette}>
            {t.formation}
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
              <option value="">{t.pasPrecisee}</option>
              {FAMILLES_FORMATIONS.map((famille) => (
                <optgroup key={famille.nom} label={famille.nom}>
                  {famille.formations.map((formation) => (
                    <option key={formation} value={formation}>
                      {formation}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={AUTRE}>{t.autre}</option>
            </select>
          </label>
          {autre && (
            <label className="mt-3 block text-sm font-semibold">
              {t.taFormation}
              <input
                value={champs.formation}
                maxLength={FORMATION_MAX}
                placeholder={t.exempleFormation}
                onChange={(e) => changer("formation", e.target.value)}
                className={champ}
              />
            </label>
          )}
        </div>
      </div>
      <fieldset>
        <legend className={etiquette}>{t.monCampus}</legend>
        <p className="mt-1 text-sm text-noir/70">{t.monCampusTexte}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {[["", t.pasPrecise] as const, ...Object.entries(CAMPUS)].map(([valeur, texte]) => {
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
          {t.aPropos}
          <textarea
            value={champs.a_propos}
            maxLength={A_PROPOS_MAX}
            rows={5}
            placeholder={t.exempleAPropos}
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
          {t.enregistre}
        </p>
      )}
      <div>
        <button type="submit" disabled={envoi} className={bouton}>
          {envoi ? textesSite.commun.enregistrement : textesSite.commun.enregistrer}
        </button>
      </div>
    </form>
  );
}
