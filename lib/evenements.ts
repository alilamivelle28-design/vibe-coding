import { CAMPUS, estCampus, estCategorie, type Campus } from "./annonces.ts";

// Limites identiques à supabase/migrations/014_evenements.sql (vérifié par un test).
export const EVENEMENT_TITRE_MIN = 3;
export const EVENEMENT_TITRE_MAX = 100;
export const EVENEMENT_DESCRIPTION_MIN = 10;
export const EVENEMENT_DESCRIPTION_MAX = 1500;
export const HORAIRES_MAX = 60;
export const LIEU_MAX = 150;
export const LIEN_MAX = 300;
export const TACHE_TITRE_MIN = 3;
export const TACHE_TITRE_MAX = 80;
export const TACHE_DESCRIPTION_MIN = 10;
export const TACHE_DESCRIPTION_MAX = 600;

export type Tache = {
  id: string;
  evenement: string;
  titre: string;
  description: string;
  categorie: string;
  remunere: boolean;
  pourvue: boolean;
};

export type Evenement = {
  id: string;
  titre: string;
  description: string;
  debut: string; // AAAA-MM-JJ
  fin: string | null;
  horaires: string | null;
  lieu: string | null;
  campus: Campus | null;
  lien: string | null;
  source: "admin" | "espub";
  taches_evenement?: Tache[];
};

export const COLONNES_EVENEMENT =
  "id, titre, description, debut, fin, horaires, lieu, campus, lien, source, taches_evenement(id, evenement, titre, description, categorie, remunere, pourvue)";

// Ce que le formulaire manipule : des textes (un campus vide = tous les campus).
export type BrouillonEvenement = {
  titre: string;
  description: string;
  debut: string;
  fin: string;
  horaires: string;
  lieu: string;
  campus: string;
  lien: string;
};

export type BrouillonTache = {
  titre: string;
  description: string;
  categorie: string;
  remunere: boolean;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function estDate(valeur: string): boolean {
  if (!DATE.test(valeur)) return false;
  const d = new Date(`${valeur}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valeur;
}

export function validateEvenement(e: BrouillonEvenement): string | null {
  const titre = e.titre.trim();
  if (titre.length < EVENEMENT_TITRE_MIN) return `Le titre doit faire au moins ${EVENEMENT_TITRE_MIN} caractères.`;
  if (titre.length > EVENEMENT_TITRE_MAX) return `Le titre doit faire au plus ${EVENEMENT_TITRE_MAX} caractères.`;
  const description = e.description.trim();
  if (description.length < EVENEMENT_DESCRIPTION_MIN) {
    return `La description doit faire au moins ${EVENEMENT_DESCRIPTION_MIN} caractères.`;
  }
  if (description.length > EVENEMENT_DESCRIPTION_MAX) {
    return `La description doit faire au plus ${EVENEMENT_DESCRIPTION_MAX} caractères.`;
  }
  if (!estDate(e.debut)) return "Choisis la date de début.";
  if (e.fin && !estDate(e.fin)) return "La date de fin n'est pas valide.";
  if (e.fin && e.fin < e.debut) return "La date de fin doit être après la date de début.";
  if (e.horaires.trim().length > HORAIRES_MAX) return `Les horaires doivent faire au plus ${HORAIRES_MAX} caractères.`;
  if (e.lieu.trim().length > LIEU_MAX) return `Le lieu doit faire au plus ${LIEU_MAX} caractères.`;
  if (e.campus && !estCampus(e.campus)) return "Choisis un campus de la liste.";
  const lien = e.lien.trim();
  if (lien && (!/^https:\/\/\S+$/.test(lien) || lien.length > LIEN_MAX)) {
    return "Le lien doit commencer par https:// (sans espace).";
  }
  return null;
}

export function validateTache(t: BrouillonTache): string | null {
  const titre = t.titre.trim();
  if (titre.length < TACHE_TITRE_MIN) return `Le nom de la tâche doit faire au moins ${TACHE_TITRE_MIN} caractères.`;
  if (titre.length > TACHE_TITRE_MAX) return `Le nom de la tâche doit faire au plus ${TACHE_TITRE_MAX} caractères.`;
  const description = t.description.trim();
  if (description.length < TACHE_DESCRIPTION_MIN) {
    return `La description doit faire au moins ${TACHE_DESCRIPTION_MIN} caractères.`;
  }
  if (description.length > TACHE_DESCRIPTION_MAX) {
    return `La description doit faire au plus ${TACHE_DESCRIPTION_MAX} caractères.`;
  }
  if (!estCategorie(t.categorie)) return "Choisis une catégorie.";
  return null;
}

// Valeurs envoyées à la base : textes nettoyés, champs facultatifs vides → null.
export function valeursEvenement(e: BrouillonEvenement) {
  const ouNull = (texte: string) => texte.trim() || null;
  return {
    titre: e.titre.trim(),
    description: e.description.trim(),
    debut: e.debut,
    fin: e.fin && e.fin !== e.debut ? e.fin : null,
    horaires: ouNull(e.horaires),
    lieu: ouNull(e.lieu),
    campus: e.campus || null,
    lien: ouNull(e.lien),
  };
}

// La date du jour à Paris (AAAA-MM-JJ), pour ne montrer que les événements à venir.
export function aujourdhuiParis(maintenant = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant);
}

// Un événement est à venir tant que son dernier jour n'est pas passé.
export function estAVenir(e: Pick<Evenement, "debut" | "fin">, aujourdhui: string): boolean {
  return (e.fin ?? e.debut) >= aujourdhui;
}


function enDate(valeur: string) {
  return new Date(`${valeur}T00:00:00Z`);
}

// « mer. 16 décembre », « du lun. 21 au mar. 22 décembre », « du mer. 30 décembre au ven. 1 janvier ».
// `mots` : la langue du site (le français par défaut).
export function formatPeriode(
  debut: string,
  fin: string | null,
  mots: { locale: string; periode: (debut: string, fin: string) => string } = {
    locale: "fr-FR",
    periode: (d, f) => `du ${d} au ${f}`,
  },
): string {
  const jourMois = new Intl.DateTimeFormat(mots.locale, { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
  const jourSeul = new Intl.DateTimeFormat(mots.locale, { weekday: "short", day: "numeric", timeZone: "UTC" });
  if (!fin || fin === debut) return jourMois.format(enDate(debut));
  const memeMois = debut.slice(0, 7) === fin.slice(0, 7);
  return mots.periode((memeMois ? jourSeul : jourMois).format(enDate(debut)), jourMois.format(enDate(fin)));
}

// Pour la pastille de date des cartes : le jour (« 16 ») et le mois court (« déc. »).
export function pastilleDate(debut: string, locale = "fr-FR"): { jour: string; mois: string } {
  const d = enDate(debut);
  return {
    jour: String(d.getUTCDate()),
    mois: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(d),
  };
}

export function nomCampus(campus: Campus | null, tous = "Tous les campus"): string {
  return campus ? CAMPUS[campus] : tous;
}
