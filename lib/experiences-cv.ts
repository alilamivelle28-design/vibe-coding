// Les expériences que l'IA trouve dans le CV : contrôle de sa réponse avant de les proposer à la relecture.
// Rien n'est enregistré ici : l'étudiant coche, corrige, puis valide. La base revérifie tout (007_profil_public.sql).
import { EXPERIENCES_MAX, nettoyer, validerExperience, type ChampsExperience } from "./profil.ts";

const texte = (valeur: unknown, lignes = false) => (typeof valeur === "string" ? nettoyer(valeur, lignes) : "");

// Deux expériences sont « la même » si elles ont le même intitulé et la même structure (sans tenir compte
// des majuscules, des accents ni des espaces).
export function cleExperience({ intitule, structure }: { intitule: string; structure: string | null }): string {
  const simple = (t: string) => nettoyer(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return `${simple(intitule)}|${simple(structure ?? "")}`;
}

// Garde une expérience proposée par l'IA si son intitulé est correct. Un champ facultatif qui pose problème
// (trop long, coordonnées…) est vidé plutôt que de faire perdre toute l'expérience.
function experienceCorrecte(brute: unknown): ChampsExperience | null {
  if (typeof brute !== "object" || brute === null || Array.isArray(brute)) return null;
  const b = brute as Record<string, unknown>;
  const champs: ChampsExperience = {
    intitule: texte(b.intitule),
    structure: texte(b.structure),
    periode: texte(b.periode),
    description: texte(b.description, true),
  };
  if (validerExperience({ ...champs, structure: "", periode: "", description: "" })) return null;
  for (const nom of ["structure", "periode", "description"] as const) {
    if (champs[nom] && validerExperience({ ...vide, intitule: champs.intitule, [nom]: champs[nom] })) champs[nom] = "";
  }
  return champs;
}

const vide: ChampsExperience = { intitule: "", structure: "", periode: "", description: "" };

// Lit la réponse brute de l'IA (le même JSON que les compétences). Renvoie les expériences nettoyées, sans doublon
// ni expérience déjà sur le profil ; [] si l'IA n'en a pas donné ; null si la réponse n'est pas du JSON objet.
export function lireExperiencesIA(reponse: string, existantes: { intitule: string; structure: string | null }[] = []) {
  const brut = reponse
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let donnees: unknown;
  try {
    donnees = JSON.parse(brut);
  } catch {
    return null;
  }
  if (typeof donnees !== "object" || donnees === null || Array.isArray(donnees)) return null;
  const liste = (donnees as { experiences?: unknown }).experiences;
  if (!Array.isArray(liste)) return [];

  const dejaVues = new Set(existantes.map(cleExperience));
  const gardees: ChampsExperience[] = [];
  for (const element of liste) {
    const experience = experienceCorrecte(element);
    if (!experience) continue;
    const cle = cleExperience(experience);
    if (dejaVues.has(cle)) continue;
    dejaVues.add(cle);
    gardees.push(experience);
    if (gardees.length === EXPERIENCES_MAX) break;
  }
  return gardees;
}

// Vérifie les expériences cochées juste avant l'enregistrement. Renvoie un message d'erreur ou null.
export function validerExperiencesCochees(cochees: ChampsExperience[], nombreExistantes: number): string | null {
  if (nombreExistantes + cochees.length > EXPERIENCES_MAX) {
    const place = Math.max(0, EXPERIENCES_MAX - nombreExistantes);
    return `Ton profil garde ${EXPERIENCES_MAX} expériences au plus : coche-en ${place} au maximum.`;
  }
  const dejaVues = new Set<string>();
  for (const experience of cochees) {
    const probleme = validerExperience(experience);
    if (probleme) return `« ${nettoyer(experience.intitule) || "Expérience sans intitulé"} » : ${probleme}`;
    const cle = cleExperience(experience);
    if (dejaVues.has(cle)) return `« ${nettoyer(experience.intitule)} » apparaît deux fois.`;
    dejaVues.add(cle);
  }
  return null;
}
