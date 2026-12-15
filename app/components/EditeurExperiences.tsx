"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DESCRIPTION_EXPERIENCE_MAX,
  EXPERIENCES_MAX,
  INTITULE_MAX,
  ouNull,
  PERIODE_MAX,
  STRUCTURE_MAX,
  validerExperience,
  type ChampsExperience,
  type Experience,
} from "@/lib/profil";
import { createClient } from "@/lib/supabase/client";

const champ = "mt-1 w-full border border-noir bg-white px-3 py-2 text-base outline-none focus:ring-2 focus:ring-rouge";
const etiquette = "block text-sm font-semibold";
const bouton =
  "bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60";
const boutonSecondaire =
  "border border-noir bg-white px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60";

const vide: ChampsExperience = { intitule: "", structure: "", periode: "", description: "" };

// Ajouter, modifier ou retirer mes expériences. La base refuse de toucher à celles des autres (RLS).
export default function EditeurExperiences({ experiences }: { experiences: Experience[] }) {
  // null : formulaire fermé ; "" : nouvelle expérience ; sinon l'id de l'expérience modifiée.
  const [edition, setEdition] = useState<string | null>(null);
  const [champs, setChamps] = useState<ChampsExperience>(vide);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const router = useRouter();

  function ouvrir(experience?: Experience) {
    setEdition(experience?.id ?? "");
    setChamps(
      experience
        ? {
            intitule: experience.intitule,
            structure: experience.structure ?? "",
            periode: experience.periode ?? "",
            description: experience.description ?? "",
          }
        : vide,
    );
    setErreur(null);
  }

  function changer(nom: keyof ChampsExperience, valeur: string) {
    setChamps((c) => ({ ...c, [nom]: valeur }));
    setErreur(null);
  }

  async function enregistrer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const probleme = validerExperience(champs);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    const valeurs = {
      intitule: ouNull(champs.intitule) ?? "",
      structure: ouNull(champs.structure),
      periode: ouNull(champs.periode),
      description: ouNull(champs.description, true),
    };
    setEnvoi(true);
    const supabase = createClient();
    const { error } = edition
      ? await supabase.from("experiences").update(valeurs).eq("id", edition)
      : await supabase.from("experiences").insert(valeurs);
    setEnvoi(false);
    if (error) {
      setErreur(
        error.message.includes("10 expériences")
          ? `Tu as déjà ${EXPERIENCES_MAX} expériences : retires-en une avant d'en ajouter.`
          : `L'enregistrement n'a pas marché, réessaie. (Détail : ${error.code ?? "?"} · ${error.message})`,
      );
      return;
    }
    setEdition(null);
    router.refresh();
  }

  async function retirer(experience: Experience) {
    if (!window.confirm(`Retirer « ${experience.intitule} » de ton profil ?`)) return;
    setEnvoi(true);
    const { error } = await createClient().from("experiences").delete().eq("id", experience.id);
    setEnvoi(false);
    if (error) {
      setErreur("La suppression n'a pas marché, réessaie.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-4">
      {experiences.length ? (
        <ul className="grid gap-3">
          {experiences.map((experience) => (
            <li key={experience.id} className="flex flex-wrap items-start justify-between gap-3 bg-white p-4">
              <div className="min-w-0">
                <p className="font-semibold">{experience.intitule}</p>
                <p className="text-sm text-noir/70">
                  {[experience.structure, experience.periode].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={envoi} onClick={() => ouvrir(experience)} className={boutonSecondaire}>
                  Modifier
                </button>
                <button
                  type="button"
                  disabled={envoi}
                  onClick={() => retirer(experience)}
                  aria-label={`Retirer ${experience.intitule}`}
                  className="border border-noir px-3 font-bold hover:bg-rouge hover:text-white"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-noir/80">
          Pas encore d&apos;expérience. Un stage, une alternance, un job, un projet d&apos;école ou une asso : tout compte.
        </p>
      )}

      {edition === null ? (
        experiences.length < EXPERIENCES_MAX && (
          <button type="button" onClick={() => ouvrir()} className={`${bouton} mt-5`}>
            + Ajouter une expérience
          </button>
        )
      ) : (
        <form onSubmit={enregistrer} noValidate className="mt-5 grid gap-4 border-t-8 border-rouge bg-white p-5">
          <p className="font-titres text-lg uppercase">{edition ? "Modifier l'expérience" : "Nouvelle expérience"}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`${etiquette} sm:col-span-2`}>
              Intitulé *
              <input
                value={champs.intitule}
                maxLength={INTITULE_MAX}
                placeholder="Ex. : Stage photographe"
                onChange={(e) => changer("intitule", e.target.value)}
                className={champ}
              />
            </label>
            <label className={etiquette}>
              Entreprise, école ou asso
              <input
                value={champs.structure}
                maxLength={STRUCTURE_MAX}
                placeholder="Ex. : BDE de l'ESP"
                onChange={(e) => changer("structure", e.target.value)}
                className={champ}
              />
            </label>
            <label className={etiquette}>
              Période
              <input
                value={champs.periode}
                maxLength={PERIODE_MAX}
                placeholder="Ex. : sept. 2024 – juin 2025"
                onChange={(e) => changer("periode", e.target.value)}
                className={champ}
              />
            </label>
            <label className={`${etiquette} sm:col-span-2`}>
              Ce que tu y as fait
              <textarea
                value={champs.description}
                maxLength={DESCRIPTION_EXPERIENCE_MAX}
                rows={3}
                onChange={(e) => changer("description", e.target.value)}
                className={champ}
              />
            </label>
          </div>
          {erreur && (
            <p role="alert" className="text-sm font-semibold text-rouge">
              {erreur}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={envoi} className={bouton}>
              {envoi ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button type="button" onClick={() => setEdition(null)} className={boutonSecondaire}>
              Annuler
            </button>
          </div>
        </form>
      )}
      {edition === null && erreur && (
        <p role="alert" className="mt-3 text-sm font-semibold text-rouge">
          {erreur}
        </p>
      )}
      <p className="mt-3 text-xs text-noir/60">
        {experiences.length}/{EXPERIENCES_MAX} expériences · visibles par les étudiants connectés. Jamais de coordonnées.
      </p>
    </div>
  );
}
