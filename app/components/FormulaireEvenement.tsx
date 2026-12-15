"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CAMPUS } from "@/lib/annonces";
import {
  EVENEMENT_DESCRIPTION_MAX,
  EVENEMENT_TITRE_MAX,
  HORAIRES_MAX,
  LIEN_MAX,
  LIEU_MAX,
  validateEvenement,
  valeursEvenement,
  type BrouillonEvenement,
} from "@/lib/evenements";
import { createClient } from "@/lib/supabase/client";

const champ = "mt-1 w-full border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge";
const etiquette = "mt-5 block font-titres text-base uppercase tracking-wide";

const vide: BrouillonEvenement = {
  titre: "",
  description: "",
  debut: "",
  fin: "",
  horaires: "",
  lieu: "",
  campus: "",
  lien: "",
};

// Créer (sans id) ou modifier (avec id) un événement. Réservé aux administrateurs : la base refuse les autres.
export default function FormulaireEvenement({ id, initiale = vide }: { id?: string; initiale?: BrouillonEvenement }) {
  const [evenement, setEvenement] = useState<BrouillonEvenement>(initiale);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const router = useRouter();

  function changer(cle: keyof BrouillonEvenement, valeur: string) {
    setEvenement((actuel) => ({ ...actuel, [cle]: valeur }));
    setErreur(null);
    setInfo(null);
  }

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const probleme = validateEvenement(evenement);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    const supabase = createClient();
    setEnvoi(true);
    if (id) {
      const { error } = await supabase.from("evenements").update(valeursEvenement(evenement)).eq("id", id);
      setEnvoi(false);
      if (error) {
        setErreur(`L'enregistrement n'a pas marché. (Détail : ${error.code ?? "?"} · ${error.message})`);
        return;
      }
      setInfo("Événement enregistré ✓ Les annonces de ses tâches sont à jour.");
      router.refresh();
      return;
    }
    const { data, error } = await supabase.from("evenements").insert(valeursEvenement(evenement)).select("id").single();
    setEnvoi(false);
    if (error || !data) {
      setErreur(
        `L'enregistrement n'a pas marché. Seuls les administrateurs peuvent ajouter un événement. (Détail : ${error?.code ?? "?"} · ${error?.message ?? ""})`,
      );
      return;
    }
    // On enchaîne sur la page de l'événement pour y ajouter des tâches.
    router.push(`/evenements/${data.id}#taches`);
  }

  return (
    <form onSubmit={envoyer} noValidate className="border border-noir bg-white p-6">
      <label htmlFor="ev-titre" className="block font-titres text-base uppercase tracking-wide">
        Titre
      </label>
      <input
        id="ev-titre"
        value={evenement.titre}
        maxLength={EVENEMENT_TITRE_MAX}
        onChange={(e) => changer("titre", e.target.value)}
        placeholder="Ex. : Portes ouvertes · Lyon"
        className={champ}
      />

      <div className="grid gap-x-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ev-debut" className={etiquette}>
            Date
          </label>
          <input id="ev-debut" type="date" value={evenement.debut} onChange={(e) => changer("debut", e.target.value)} className={champ} />
        </div>
        <div>
          <label htmlFor="ev-fin" className={etiquette}>
            Jusqu&apos;au <span className="font-sans text-sm normal-case">(facultatif)</span>
          </label>
          <input
            id="ev-fin"
            type="date"
            value={evenement.fin}
            min={evenement.debut || undefined}
            onChange={(e) => changer("fin", e.target.value)}
            className={champ}
          />
        </div>
        <div>
          <label htmlFor="ev-horaires" className={etiquette}>
            Horaires <span className="font-sans text-sm normal-case">(facultatif)</span>
          </label>
          <input
            id="ev-horaires"
            value={evenement.horaires}
            maxLength={HORAIRES_MAX}
            onChange={(e) => changer("horaires", e.target.value)}
            placeholder="Ex. : De 10h à 17h"
            className={champ}
          />
        </div>
        <div>
          <label htmlFor="ev-campus" className={etiquette}>
            Campus
          </label>
          <select id="ev-campus" value={evenement.campus} onChange={(e) => changer("campus", e.target.value)} className={champ}>
            <option value="">Tous les campus</option>
            {Object.entries(CAMPUS).map(([valeur, texte]) => (
              <option key={valeur} value={valeur}>
                {texte}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label htmlFor="ev-lieu" className={etiquette}>
        Lieu <span className="font-sans text-sm normal-case">(facultatif)</span>
      </label>
      <input
        id="ev-lieu"
        value={evenement.lieu}
        maxLength={LIEU_MAX}
        onChange={(e) => changer("lieu", e.target.value)}
        placeholder="Ex. : Campus ESP Lyon, amphi B"
        className={champ}
      />

      <label htmlFor="ev-description" className={etiquette}>
        Description
      </label>
      <textarea
        id="ev-description"
        rows={5}
        value={evenement.description}
        maxLength={EVENEMENT_DESCRIPTION_MAX}
        onChange={(e) => changer("description", e.target.value)}
        className={champ}
      />

      <label htmlFor="ev-lien" className={etiquette}>
        Lien <span className="font-sans text-sm normal-case">(facultatif, https://…)</span>
      </label>
      <input
        id="ev-lien"
        type="url"
        value={evenement.lien}
        maxLength={LIEN_MAX}
        onChange={(e) => changer("lien", e.target.value)}
        placeholder="https://espub.org/evenements/…"
        className={champ}
      />

      <p role="status" aria-live="polite" className="mt-4 text-sm font-semibold">
        {erreur && <span className="text-rouge">{erreur}</span>}
        {info && <span>{info}</span>}
      </p>
      <button
        type="submit"
        disabled={envoi}
        className="mt-2 w-full bg-noir px-5 py-3 font-titres text-xl uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
      >
        {envoi ? "Enregistrement…" : id ? "Enregistrer l'événement" : "Créer l'événement"}
      </button>
    </form>
  );
}
