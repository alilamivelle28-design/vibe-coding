// Notes en étoiles, badges et classements (voir supabase/migrations/016_notes.sql).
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

// Le top des campus de l'accueil, calculé à partir du classement « missions » de chaque campus (top 10).
// Un campus est classé par missions remplies par ses étudiants, puis par sa moyenne.
// Sa meilleure personne : la mieux notée parmi celles qui ont au moins 3 notes, sinon celle qui a le plus de missions.
export type TopCampus<C extends string = string> = {
  campus: C;
  missions: number;
  moyenne: number | null;
  nbNotes: number;
  meilleur: LigneClassement;
};

export function meilleurDuCampus(lignes: LigneClassement[]): LigneClassement | null {
  const notes = lignes.filter((l) => l.nb_notes >= NOTES_MIN_CLASSEMENT && l.moyenne !== null);
  if (notes.length) {
    return [...notes].sort((a, b) => Number(b.moyenne) - Number(a.moyenne) || b.nb_notes - a.nb_notes || b.nb_missions - a.nb_missions)[0];
  }
  return lignes[0] ?? null;
}

export function classerCampus<C extends string>(parCampus: [C, LigneClassement[]][]): TopCampus<C>[] {
  const top: TopCampus<C>[] = [];
  for (const [campus, lignes] of parCampus) {
    const meilleur = meilleurDuCampus(lignes);
    if (!meilleur) continue;
    const missions = lignes.reduce((s, l) => s + l.nb_missions, 0);
    const nbNotes = lignes.reduce((s, l) => s + l.nb_notes, 0);
    const somme = lignes.reduce((s, l) => s + (l.moyenne === null ? 0 : Number(l.moyenne) * l.nb_notes), 0);
    top.push({ campus, missions, nbNotes, moyenne: nbNotes ? Math.round((somme / nbNotes) * 10) / 10 : null, meilleur });
  }
  return top.sort((a, b) => b.missions - a.missions || (b.moyenne ?? 0) - (a.moyenne ?? 0));
}

// L'emoji de chaque badge, par catégorie (mêmes clés que lib/annonces.ts).
export const EMOJIS_BADGE: Record<string, string> = {
  photo: "📸",
  video: "🎬",
  graphisme: "🎨",
  web: "💻",
  reseaux: "📱",
  redaction: "✍️",
  evenementiel: "🎉",
  marketing: "📈",
  ia: "🤖",
  langues: "🗣️",
  logement: "🔑",
  covoiturage: "🚗",
  materiel: "🎒",
  coup_de_main: "💪",
  autre: "🧰",
};

// ——— La jauge « ce que tu y gagnes » des annonces « Je cherche » ———
export type GainMission = {
  avant: number; // mes missions déjà remplies dans la catégorie
  apres: number; // après ce service
  restant: number; // missions qui manqueront encore pour le badge (0 = badge gagné)
  dejaBadge: boolean;
  rangApres: number | null; // ma place dans le classement de mon campus après ce service (null : pas de campus)
  rangAvant: number | null; // ma place aujourd'hui (null : pas de campus, ou pas encore de mission)
};

// `classementCampus` : le top 10 « missions » de mon campus (classement('missions', campus)).
export function calculerGain(
  avant: number,
  totalMissions: number,
  classementCampus: { id: string; nb_missions: number }[] | null,
  moi: string,
): GainMission {
  const apres = avant + 1;
  const total = totalMissions + 1;
  const rangApres = classementCampus
    ? 1 + classementCampus.filter((l) => l.id !== moi && l.nb_missions > total).length
    : null;
  const rangAvant =
    classementCampus && totalMissions > 0
      ? 1 + classementCampus.filter((l) => l.id !== moi && l.nb_missions > totalMissions).length
      : null;
  return { avant, apres, restant: Math.max(MISSIONS_BADGE - apres, 0), dejaBadge: avant >= MISSIONS_BADGE, rangApres, rangAvant };
}
