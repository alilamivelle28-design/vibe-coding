// Notes en étoiles, badges et classements (voir supabase/migrations/015_notes.sql).
// Les mêmes limites sont vérifiées par la base.
export const COMMENTAIRE_MAX = 140;
// Il faut au moins 3 notes pour entrer dans le classement des mieux notés.
export const NOTES_MIN_CLASSEMENT = 3;
// Un badge par catégorie, à partir de 3 missions remplies dans cette catégorie.
export const MISSIONS_BADGE = 3;

export type NiveauBadge = "or" | "argent" | "bronze";
export type CritereClassement = "notes" | "missions";

// Ce que renvoie etat_mission() : seulement pour l'un des deux participants d'une demande acceptée.
export type EtatMission = {
  terminee_le: string | null;
  categorie: string;
  je_rends_service: boolean;
  mes_etoiles: number | null;
  mon_commentaire: string | null;
};

export type StatsProfil = { moyenne: number | null; nb_notes: number; nb_missions: number };
export type Avis = { etoiles: number; commentaire: string | null; categorie: string; cree_le: string };
export type Badge = { categorie: string; missions: number; moyenne: number | null; niveau: NiveauBadge };
export type LigneClassement = {
  rang: number;
  id: string;
  prenom: string;
  personnage: string | null;
  accessoire: string | null;
  photo: string | null;
  campus: string | null;
  moyenne: number | null;
  nb_notes: number;
  nb_missions: number;
};

export function estCritere(valeur: unknown): valeur is CritereClassement {
  return valeur === "notes" || valeur === "missions";
}

export function estEtoiles(valeur: unknown): valeur is number {
  return typeof valeur === "number" && Number.isInteger(valeur) && valeur >= 1 && valeur <= 5;
}

// Les mots proposés pour le commentaire dépendent des étoiles : « bien » (4-5), « moyen » (3), « mal » (1-2).
export type Ton = "bien" | "moyen" | "mal";
export function tonDesEtoiles(etoiles: number): Ton {
  if (etoiles >= 4) return "bien";
  if (etoiles === 3) return "moyen";
  return "mal";
}

// Ajoute un mot proposé au commentaire (séparé par une virgule), sans doublon ni dépassement.
// Un mot déjà présent est retiré : cliquer deux fois sur un mot l'enlève.
export function basculerMot(commentaire: string, mot: string, max = COMMENTAIRE_MAX): string {
  const morceaux = commentaire
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  const deja = morceaux.findIndex((m) => m.toLowerCase() === mot.toLowerCase());
  if (deja >= 0) {
    morceaux.splice(deja, 1);
    return morceaux.join(", ");
  }
  const suite = [...morceaux, mot].join(", ");
  return suite.length > max ? commentaire : suite;
}

export function contientMot(commentaire: string, mot: string): boolean {
  return commentaire
    .split(",")
    .some((m) => m.trim().toLowerCase() === mot.toLowerCase());
}

// Le commentaire envoyé à la base : sans espaces autour, vide = pas de commentaire.
export function nettoyerCommentaire(commentaire: string): string | null {
  const propre = commentaire.trim();
  return propre ? propre.slice(0, COMMENTAIRE_MAX) : null;
}

// 4.67 → « 4,7 » en français, « 4.7 » en anglais.
export function formaterMoyenne(moyenne: number | string | null, locale = "fr-FR"): string {
  if (moyenne === null || moyenne === "") return "–";
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(moyenne));
}

export const MEDAILLES: Record<NiveauBadge, string> = { or: "🥇", argent: "🥈", bronze: "🥉" };
