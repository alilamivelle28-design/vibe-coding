"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { COMPETENCE_MAX, COMPETENCES_MAX, validerCompetences } from "@/lib/competences";
import { validerExperiencesCochees } from "@/lib/experiences-cv";
import {
  DESCRIPTION_EXPERIENCE_MAX,
  EXPERIENCES_MAX,
  INTITULE_MAX,
  ouNull,
  PERIODE_MAX,
  STRUCTURE_MAX,
  type ChampsExperience,
} from "@/lib/profil";
import { createClient } from "@/lib/supabase/client";

const bouton =
  "bg-noir px-5 py-2.5 font-titres text-lg uppercase tracking-wide text-white hover:bg-rouge disabled:opacity-60";
const boutonSecondaire =
  "border border-noir bg-white px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60";

type Etape = "repos" | "analyse" | "relecture";
type ExperienceProposee = ChampsExperience & { cochee: boolean };

const champ = "mt-1 w-full border border-noir bg-white px-3 py-2 text-base outline-none focus:ring-2 focus:ring-rouge";

// Écran de relecture : l'IA propose des compétences et des expériences à partir du CV, l'étudiant les corrige,
// décoche celles qu'il ne veut pas, puis valide. Rien n'est enregistré avant le clic sur « Valider ».
// Si l'IA échoue, on passe en saisie manuelle.
export default function EditeurCompetences({
  actuelles,
  nombreExperiences,
}: {
  actuelles: string[];
  nombreExperiences: number;
}) {
  const [etape, setEtape] = useState<Etape>("repos");
  const [liste, setListe] = useState<string[]>(actuelles);
  const [nouvelle, setNouvelle] = useState("");
  // Les expériences trouvées dans le CV (déjà sans doublon avec celles du profil), toutes cochées au départ
  // dans la limite de la place qui reste.
  const [experiences, setExperiences] = useState<ExperienceProposee[]>([]);
  const [info, setInfo] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const router = useRouter();

  async function analyser(fichier: File | undefined) {
    if (!fichier) return;
    setErreur(null);
    setInfo(null);
    setEtape("analyse");
    let message: string | null = null;
    try {
      const donnees = new FormData();
      donnees.append("cv", fichier);
      const reponse = await fetch("/api/cv", { method: "POST", body: donnees });
      const resultat = (await reponse.json()) as {
        competences?: string[];
        experiences?: ChampsExperience[];
        erreur?: string;
      };
      if (reponse.ok && Array.isArray(resultat.competences)) {
        const trouvees = Array.isArray(resultat.experiences) ? resultat.experiences : [];
        const place = Math.max(0, EXPERIENCES_MAX - nombreExperiences);
        setListe(resultat.competences);
        setExperiences(trouvees.map((e, i) => ({ ...e, cochee: i < place })));
        setInfo(
          resultat.competences.length || trouvees.length
            ? "Voici ce que l'IA a trouvé dans ton CV. Corrige, supprime ou ajoute, décoche ce que tu ne veux pas, puis valide."
            : "L'IA n'a rien trouvé dans ce CV. Ajoute tes compétences à la main ci-dessous.",
        );
      } else {
        message = resultat.erreur ?? "L'IA n'a pas pu lire ton CV.";
      }
    } catch {
      message = "L'IA ne répond pas pour le moment.";
    }
    if (message) {
      setErreur(`${message} Tu peux écrire tes compétences à la main ci-dessous.`);
    }
    setEtape("relecture");
  }

  function modifier(index: number, valeur: string) {
    setListe((l) => l.map((c, i) => (i === index ? valeur : c)));
    setErreur(null);
  }

  function retirer(index: number) {
    setListe((l) => l.filter((_, i) => i !== index));
    setErreur(null);
  }

  function ajouter(evenement: React.FormEvent) {
    evenement.preventDefault();
    if (!nouvelle.trim()) return;
    setListe((l) => [...l, nouvelle.trim()]);
    setNouvelle("");
    setErreur(null);
  }

  function changerExperience(index: number, modif: Partial<ExperienceProposee>) {
    setExperiences((l) => l.map((e, i) => (i === index ? { ...e, ...modif } : e)));
    setErreur(null);
  }

  async function valider() {
    const propres = liste.map((c) => c.replace(/\s+/g, " ").trim());
    const cochees = experiences.filter((e) => e.cochee);
    const probleme = validerCompetences(propres) ?? validerExperiencesCochees(cochees, nombreExperiences);
    if (probleme) {
      setErreur(probleme);
      return;
    }
    setEnvoi(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("enregistrer_mes_competences", { liste: propres });
    if (error) {
      setEnvoi(false);
      setErreur(`L'enregistrement n'a pas marché, réessaie. (Détail : ${error.code ?? "?"} · ${error.message})`);
      return;
    }
    if (cochees.length) {
      // Un seul envoi : soit toutes les expériences cochées sont enregistrées, soit aucune.
      const { error: erreurExperiences } = await supabase.from("experiences").insert(
        cochees.map((e) => ({
          intitule: ouNull(e.intitule) ?? "",
          structure: ouNull(e.structure),
          periode: ouNull(e.periode),
          description: ouNull(e.description, true),
        })),
      );
      if (erreurExperiences) {
        setEnvoi(false);
        setErreur(
          `Tes compétences sont enregistrées, mais pas les expériences : réessaie. (Détail : ${erreurExperiences.code ?? "?"} · ${erreurExperiences.message})`,
        );
        return;
      }
    }
    setEnvoi(false);
    setExperiences([]);
    setEtape("repos");
    setInfo(null);
    router.refresh();
  }

  function annuler() {
    setListe(actuelles);
    setExperiences([]);
    setErreur(null);
    setInfo(null);
    setEtape("repos");
  }

  if (etape === "repos") {
    return (
      <div>
        {actuelles.length ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {actuelles.map((c) => (
              <li key={c} className="rounded-full bg-noir px-3 py-1 text-sm font-semibold text-white">
                {c}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-noir/80">
            Pas encore de compétences. Dépose ton CV en PDF : l&apos;IA te propose une liste, tu la relis avant
            qu&apos;elle soit enregistrée.
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className={`${bouton} cursor-pointer`}>
            {actuelles.length ? "Refaire avec mon CV" : "Remplir avec mon CV"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                analyser(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button type="button" className={boutonSecondaire} onClick={() => setEtape("relecture")}>
            {actuelles.length ? "Modifier à la main" : "Écrire à la main"}
          </button>
        </div>
        <p className="mt-3 text-xs text-noir/80">
          PDF de 5 Mo au plus. L&apos;IA propose tes compétences et tes expériences. Ton CV n&apos;est pas conservé :
          seul ce que tu valides est enregistré.
        </p>
      </div>
    );
  }

  if (etape === "analyse") {
    return (
      <p role="status" className="mt-4 animate-pulse rounded-full bg-white px-4 py-2 font-semibold">
        L&apos;IA lit ton CV… (jusqu&apos;à 20 secondes)
      </p>
    );
  }

  return (
    <div className="mt-4 border-t-8 border-rouge bg-white p-5">
      <p className="font-titres text-lg uppercase">Relis avant d&apos;enregistrer</p>
      {info && <p className="mt-1 text-sm text-noir/80">{info}</p>}
      {erreur && (
        <p role="alert" className="mt-2 text-sm font-semibold text-rouge">
          {erreur}
        </p>
      )}

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {liste.map((c, i) => (
          <li key={i} className="flex gap-2">
            <input
              value={c}
              maxLength={COMPETENCE_MAX}
              aria-label={`Compétence ${i + 1}`}
              onChange={(e) => modifier(i, e.target.value)}
              className="min-w-0 flex-1 border border-noir px-3 py-2 outline-none focus:ring-2 focus:ring-rouge"
            />
            <button
              type="button"
              onClick={() => retirer(i)}
              aria-label={`Supprimer ${c || "cette compétence"}`}
              className="border border-noir px-3 font-bold hover:bg-rouge hover:text-white"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      {liste.length < COMPETENCES_MAX && (
        <form onSubmit={ajouter} className="mt-4 flex gap-2">
          <input
            value={nouvelle}
            maxLength={COMPETENCE_MAX}
            placeholder="Ajouter une compétence (ex. : Montage vidéo)"
            onChange={(e) => setNouvelle(e.target.value)}
            className="min-w-0 flex-1 border border-noir px-3 py-2 outline-none focus:ring-2 focus:ring-rouge"
          />
          <button type="submit" className={boutonSecondaire}>
            Ajouter
          </button>
        </form>
      )}
      <p className="mt-2 text-xs text-noir/60">
        {liste.length}/{COMPETENCES_MAX} compétences · visibles par les étudiants connectés, avec ton prénom.
      </p>

      {experiences.length > 0 && (
        <fieldset className="mt-6 border-t border-noir/15 pt-5">
          <legend className="font-titres text-lg uppercase">Expériences trouvées dans ton CV</legend>
          <p className="text-sm text-noir/80">
            Décoche celles que tu ne veux pas montrer. Elles s&apos;ajoutent à « Mes expériences »
            {nombreExperiences > 0 && ` (tu en as déjà ${nombreExperiences}, ${EXPERIENCES_MAX} au plus)`}.
          </p>
          <ul className="mt-3 grid gap-3">
            {experiences.map((e, i) => (
              <li key={i} className={`border border-noir p-4 ${e.cochee ? "bg-lavande" : "bg-gris opacity-70"}`}>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={e.cochee}
                    onChange={(ev) => changerExperience(i, { cochee: ev.target.checked })}
                    className="size-5 accent-noir"
                  />
                  Ajouter à mon profil
                </label>
                {e.cochee && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-semibold">
                      Intitulé
                      <input
                        value={e.intitule}
                        maxLength={INTITULE_MAX}
                        onChange={(ev) => changerExperience(i, { intitule: ev.target.value })}
                        className={champ}
                      />
                    </label>
                    <label className="text-sm font-semibold">
                      Structure
                      <input
                        value={e.structure}
                        maxLength={STRUCTURE_MAX}
                        onChange={(ev) => changerExperience(i, { structure: ev.target.value })}
                        className={champ}
                      />
                    </label>
                    <label className="text-sm font-semibold">
                      Période
                      <input
                        value={e.periode}
                        maxLength={PERIODE_MAX}
                        onChange={(ev) => changerExperience(i, { periode: ev.target.value })}
                        className={champ}
                      />
                    </label>
                    <label className="text-sm font-semibold sm:col-span-2">
                      Description
                      <textarea
                        value={e.description}
                        maxLength={DESCRIPTION_EXPERIENCE_MAX}
                        rows={2}
                        onChange={(ev) => changerExperience(i, { description: ev.target.value })}
                        className={champ}
                      />
                    </label>
                  </div>
                )}
                {!e.cochee && <p className="mt-1 text-sm">{[e.intitule, e.structure].filter(Boolean).join(" · ")}</p>}
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={valider} disabled={envoi} className={bouton}>
          {envoi ? "Enregistrement…" : "Valider"}
        </button>
        <button type="button" onClick={annuler} disabled={envoi} className={boutonSecondaire}>
          Annuler
        </button>
      </div>
    </div>
  );
}
