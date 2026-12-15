"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, FAMILLES_CATEGORIES } from "@/lib/annonces";
import {
  TACHE_DESCRIPTION_MAX,
  TACHE_TITRE_MAX,
  validateTache,
  type BrouillonTache,
  type Tache,
} from "@/lib/evenements";
import { createClient } from "@/lib/supabase/client";

const champ = "mt-1 w-full border border-noir bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-rouge";
const etiquette = "mt-4 block font-titres text-base uppercase tracking-wide";
const vide: BrouillonTache = { titre: "", description: "", categorie: "", remunere: false };

// Les tâches d'un événement (administrateurs). Chaque tâche devient une annonce « Je cherche » à ton nom ;
// « Pourvue » la retire du flux (les demandes déjà reçues restent), « Supprimer » l'efface avec son annonce.
export default function GestionTaches({ evenement, taches }: { evenement: string; taches: Tache[] }) {
  const [tache, setTache] = useState<BrouillonTache>(vide);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [enCours, setEnCours] = useState<string | null>(null);
  const router = useRouter();

  function changer<K extends keyof BrouillonTache>(cle: K, valeur: BrouillonTache[K]) {
    setTache((actuelle) => ({ ...actuelle, [cle]: valeur }));
    setErreur(null);
    setInfo(null);
  }

  async function ajouter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const probleme = validateTache(tache);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    setEnvoi(true);
    const { error } = await createClient()
      .from("taches_evenement")
      .insert({
        evenement,
        titre: tache.titre.trim(),
        description: tache.description.trim(),
        categorie: tache.categorie,
        remunere: tache.remunere,
      });
    setEnvoi(false);
    if (error) {
      setErreur(`La tâche n'a pas été ajoutée. (Détail : ${error.code ?? "?"} · ${error.message})`);
      return;
    }
    setTache(vide);
    setInfo("Tâche ajoutée ✓ Elle est aussi publiée dans les annonces.");
    router.refresh();
  }

  async function basculer(t: Tache) {
    setEnCours(t.id);
    const { error } = await createClient().from("taches_evenement").update({ pourvue: !t.pourvue }).eq("id", t.id);
    setEnCours(null);
    if (error) setErreur("Le changement n'a pas marché, réessaie.");
    else router.refresh();
  }

  async function supprimer(t: Tache) {
    if (!window.confirm(`Supprimer la tâche « ${t.titre} » et son annonce ? Ce n'est pas réversible.`)) return;
    setEnCours(t.id);
    const { error } = await createClient().from("taches_evenement").delete().eq("id", t.id);
    setEnCours(null);
    if (error) setErreur("La suppression n'a pas marché, réessaie.");
    else router.refresh();
  }

  return (
    <div>
      {taches.length === 0 ? (
        <p className="text-noir/70">Pas encore de tâche. Ajoute la première ci-dessous (ex. : photographe, aide à l&apos;accueil).</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {taches.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-white p-4">
              <div className="min-w-0 flex-1">
                <p className={`font-titres text-xl uppercase ${t.pourvue ? "text-noir/50 line-through" : ""}`}>{t.titre}</p>
                <p className="text-xs font-semibold text-noir/70">
                  {CATEGORIES[t.categorie] ?? t.categorie}
                  {t.remunere && " · Rémunéré"}
                  {t.pourvue ? " · Pourvue, retirée des annonces" : " · Publiée dans les annonces"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => basculer(t)}
                disabled={enCours === t.id}
                className="border border-noir px-3 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60"
              >
                {t.pourvue ? "Rouvrir" : "Pourvue ✓"}
              </button>
              <button
                type="button"
                onClick={() => supprimer(t)}
                disabled={enCours === t.id}
                className="border border-rouge px-3 py-2 text-sm font-bold uppercase tracking-wide text-rouge hover:bg-rouge hover:text-white disabled:opacity-60"
              >
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}
      {taches.some((t) => !t.pourvue) && (
        <Link href={`/annonces?evenement=${evenement}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4 hover:text-rouge">
          Voir ces annonces dans le flux
        </Link>
      )}

      <form onSubmit={ajouter} noValidate className="mt-6 border border-noir bg-white p-6">
        <h3 className="font-titres text-2xl uppercase">Ajouter une tâche</h3>
        <label htmlFor="t-titre" className={etiquette}>
          Tâche
        </label>
        <input
          id="t-titre"
          value={tache.titre}
          maxLength={TACHE_TITRE_MAX}
          onChange={(e) => changer("titre", e.target.value)}
          placeholder="Ex. : Photographe pour la journée"
          className={champ}
        />
        <label htmlFor="t-categorie" className={etiquette}>
          Catégorie
        </label>
        <select id="t-categorie" value={tache.categorie} onChange={(e) => changer("categorie", e.target.value)} className={champ}>
          <option value="">Choisir…</option>
          {FAMILLES_CATEGORIES.map((famille) => (
            <optgroup key={famille.nom} label={famille.nom}>
              {Object.entries(famille.categories).map(([valeur, texte]) => (
                <option key={valeur} value={valeur}>
                  {texte}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <label htmlFor="t-description" className={etiquette}>
          Ce qu&apos;il y a à faire
        </label>
        <textarea
          id="t-description"
          rows={4}
          value={tache.description}
          maxLength={TACHE_DESCRIPTION_MAX}
          onChange={(e) => changer("description", e.target.value)}
          placeholder="Ex. : Prendre des photos de la visite et des ateliers, pour les réseaux de l'école."
          className={champ}
        />
        <label className="mt-4 flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={tache.remunere} onChange={(e) => changer("remunere", e.target.checked)} className="size-5 accent-noir" />
          Rémunéré
        </label>
        <p className="mt-3 text-sm text-noir/70">
          La tâche sera publiée dans les annonces en « Je cherche », à ton nom, sur le campus de l&apos;événement, avec sa date
          et son lieu.
        </p>
        <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold">
          {erreur && <span className="text-rouge">{erreur}</span>}
          {info && <span>{info}</span>}
        </p>
        <button
          type="submit"
          disabled={envoi}
          className="mt-2 w-full bg-noir px-5 py-3 font-titres text-xl uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60"
        >
          {envoi ? "Ajout…" : "Ajouter et publier"}
        </button>
      </form>
    </div>
  );
}

// Supprimer l'événement entier : ses tâches et leurs annonces partent avec.
export function BoutonSupprimerEvenement({ id, titre }: { id: string; titre: string }) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(false);
  const router = useRouter();

  async function supprimer() {
    if (!window.confirm(`Supprimer « ${titre} », ses tâches et leurs annonces ? Ce n'est pas réversible.`)) return;
    setEnvoi(true);
    const { error } = await createClient().from("evenements").delete().eq("id", id);
    setEnvoi(false);
    setErreur(Boolean(error));
    if (!error) {
      router.push("/evenements");
      router.refresh();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={supprimer}
        disabled={envoi}
        className="border border-rouge px-4 py-2 text-sm font-bold uppercase tracking-wide text-rouge hover:bg-rouge hover:text-white disabled:opacity-60"
      >
        {envoi ? "Suppression…" : "Supprimer l'événement"}
      </button>
      {erreur && <p role="alert" className="w-full text-sm font-semibold text-rouge">La suppression n&apos;a pas marché, réessaie.</p>}
    </>
  );
}
