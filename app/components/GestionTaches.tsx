"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FAMILLES_CATEGORIES } from "@/lib/annonces";
import {
  TACHE_DESCRIPTION_MAX,
  TACHE_TITRE_MAX,
  validateTache,
  type BrouillonTache,
  type Tache,
} from "@/lib/evenements";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";
import { traduireErreur } from "@/lib/i18n/textes";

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
  const textesSite = useTextes();
  const tx = textesSite.taches;

  function changer<K extends keyof BrouillonTache>(cle: K, valeur: BrouillonTache[K]) {
    setTache((actuelle) => ({ ...actuelle, [cle]: valeur }));
    setErreur(null);
    setInfo(null);
  }

  async function ajouter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const probleme = validateTache(tache);
    if (probleme) {
      setErreur(traduireErreur(textesSite, probleme));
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
      setErreur(tx.echecAjout(`${error.code ?? "?"} · ${error.message}`));
      return;
    }
    setTache(vide);
    setInfo(tx.ajoutee);
    router.refresh();
  }

  async function basculer(t: Tache) {
    setEnCours(t.id);
    const { error } = await createClient().from("taches_evenement").update({ pourvue: !t.pourvue }).eq("id", t.id);
    setEnCours(null);
    if (error) setErreur(tx.echecChangement);
    else router.refresh();
  }

  async function supprimer(t: Tache) {
    if (!window.confirm(tx.confirmerSuppression(t.titre))) return;
    setEnCours(t.id);
    const { error } = await createClient().from("taches_evenement").delete().eq("id", t.id);
    setEnCours(null);
    if (error) setErreur(tx.echecSuppression);
    else router.refresh();
  }

  return (
    <div>
      {taches.length === 0 ? (
        <p className="text-noir/70">{tx.aucune}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {taches.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-white p-4">
              <div className="min-w-0 flex-1">
                <p className={`font-titres text-xl uppercase ${t.pourvue ? "text-noir/50 line-through" : ""}`}>{t.titre}</p>
                <p className="text-xs font-semibold text-noir/70">
                  {textesSite.listes.categories[t.categorie] ?? t.categorie}
                  {t.remunere && tx.remunere}
                  {t.pourvue ? tx.pourvueRetiree : tx.publiee}
                </p>
              </div>
              <button
                type="button"
                onClick={() => basculer(t)}
                disabled={enCours === t.id}
                className="border border-noir px-3 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60"
              >
                {t.pourvue ? tx.rouvrir : tx.pourvue}
              </button>
              <button
                type="button"
                onClick={() => supprimer(t)}
                disabled={enCours === t.id}
                className="border border-rouge px-3 py-2 text-sm font-bold uppercase tracking-wide text-rouge hover:bg-rouge hover:text-white disabled:opacity-60"
              >
                {textesSite.commun.supprimer}
              </button>
            </li>
          ))}
        </ul>
      )}
      {taches.some((t) => !t.pourvue) && (
        <Link href={`/annonces?evenement=${evenement}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4 hover:text-rouge">
          {tx.voirFlux}
        </Link>
      )}

      <form onSubmit={ajouter} noValidate className="mt-6 border border-noir bg-white p-6">
        <h3 className="font-titres text-2xl uppercase">{tx.ajouterTache}</h3>
        <label htmlFor="t-titre" className={etiquette}>
          {tx.tache}
        </label>
        <input
          id="t-titre"
          value={tache.titre}
          maxLength={TACHE_TITRE_MAX}
          onChange={(e) => changer("titre", e.target.value)}
          placeholder={tx.exempleTache}
          className={champ}
        />
        <label htmlFor="t-categorie" className={etiquette}>
          {tx.categorie}
        </label>
        <select id="t-categorie" value={tache.categorie} onChange={(e) => changer("categorie", e.target.value)} className={champ}>
          <option value="">{tx.choisir}</option>
          {FAMILLES_CATEGORIES.map((famille, i) => (
            <optgroup key={famille.nom} label={textesSite.listes.familles[i]}>
              {Object.keys(famille.categories).map((valeur) => (
                <option key={valeur} value={valeur}>
                  {textesSite.listes.categories[valeur]}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <label htmlFor="t-description" className={etiquette}>
          {tx.aFaire}
        </label>
        <textarea
          id="t-description"
          rows={4}
          value={tache.description}
          maxLength={TACHE_DESCRIPTION_MAX}
          onChange={(e) => changer("description", e.target.value)}
          placeholder={tx.exempleAFaire}
          className={champ}
        />
        <label className="mt-4 flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={tache.remunere} onChange={(e) => changer("remunere", e.target.checked)} className="size-5 accent-noir" />
          {tx.remunereCase}
        </label>
        <p className="mt-3 text-sm text-noir/70">
          {tx.publication}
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
          {envoi ? tx.ajout : tx.ajouterPublier}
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
  const textesSite = useTextes();
  const tx = textesSite.taches;

  async function supprimer() {
    if (!window.confirm(tx.confirmerSuppressionEvenement(titre))) return;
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
        {envoi ? textesSite.supprimerAnnonce.suppression : tx.supprimerEvenement}
      </button>
      {erreur && <p role="alert" className="w-full text-sm font-semibold text-rouge">{tx.echecSuppression}</p>}
    </>
  );
}
