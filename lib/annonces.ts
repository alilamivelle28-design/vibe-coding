export const TYPES_ANNONCE = {
  propose: "Je propose",
  cherche: "Je cherche",
} as const;

export type TypeAnnonce = keyof typeof TYPES_ANNONCE;

// Les clés doivent rester identiques à la liste de supabase/migrations/002_annonces.sql (vérifié par un test).
export const FAMILLES_CATEGORIES = [
  {
    nom: "Savoir-faire",
    categories: {
      photo: "Photo",
      video: "Vidéo, montage et motion design",
      graphisme: "Graphisme et direction artistique",
      web: "Web, UX/UI et dev",
      reseaux: "Réseaux sociaux et influence",
      redaction: "Rédaction et stratégie de marque",
      evenementiel: "Événementiel",
      marketing: "Marketing digital et data",
      ia: "IA générative",
      langues: "Langues et soutien",
    },
  },
  {
    nom: "Vie étudiante",
    categories: {
      logement: "Logement et coloc",
      covoiturage: "Covoiturage et trajets",
      materiel: "Prêt de matériel",
      coup_de_main: "Coup de main",
      autre: "Autre",
    },
  },
] as const;

export const CATEGORIES: Record<string, string> = Object.assign(
  {},
  ...FAMILLES_CATEGORIES.map((famille) => famille.categories),
);

// Les 7 campus de l'ESP (liste officielle : https://espub.org/).
// Les clés doivent rester identiques à la liste de supabase/migrations/006_campus.sql (vérifié par un test).
export const CAMPUS = {
  paris: "Paris",
  lyon: "Lyon",
  bordeaux: "Bordeaux",
  toulouse: "Toulouse",
  nantes: "Nantes",
  lille: "Lille",
  strasbourg: "Strasbourg",
} as const;

export type Campus = keyof typeof CAMPUS;

// Page officielle de chaque campus sur le site de l'école.
export function lienCampus(campus: Campus): string {
  return `https://espub.org/campus/${campus}/`;
}

export const TITRE_MIN = 3;
export const TITRE_MAX = 80;
export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 1000;

export type BrouillonAnnonce = {
  type: string;
  categorie: string;
  titre: string;
  description: string;
  remunere: boolean;
  // Absent : on ne vérifie pas le campus (ex. la proposition de l'IA). Présent : il doit faire partie de la liste.
  campus?: string;
};

export function estTypeAnnonce(valeur: unknown): valeur is TypeAnnonce {
  return typeof valeur === "string" && Object.hasOwn(TYPES_ANNONCE, valeur);
}

export function estCategorie(valeur: unknown): valeur is string {
  return typeof valeur === "string" && Object.hasOwn(CATEGORIES, valeur);
}

export function estCampus(valeur: unknown): valeur is Campus {
  return typeof valeur === "string" && Object.hasOwn(CAMPUS, valeur);
}

export function validateAnnonce(annonce: BrouillonAnnonce): string | null {
  if (!estTypeAnnonce(annonce.type)) return "Choisis si tu proposes ou si tu cherches.";
  if (!estCategorie(annonce.categorie)) return "Choisis une catégorie.";
  if (annonce.campus !== undefined && !estCampus(annonce.campus)) return "Choisis ton campus.";

  const titre = annonce.titre.trim();
  if (titre.length < TITRE_MIN) return `Le titre doit faire au moins ${TITRE_MIN} caractères.`;
  if (titre.length > TITRE_MAX) return `Le titre doit faire au plus ${TITRE_MAX} caractères.`;

  const description = annonce.description.trim();
  if (description.length < DESCRIPTION_MIN) {
    return `La description doit faire au moins ${DESCRIPTION_MIN} caractères.`;
  }
  if (description.length > DESCRIPTION_MAX) {
    return `La description doit faire au plus ${DESCRIPTION_MAX} caractères.`;
  }

  return null;
}

// Choisit une case d'une liste « au hasard », mais toujours la même pour un même id d'annonce
// (sinon l'étiquette changerait à chaque affichage, et entre le serveur et le navigateur).
export function choixStable(id: string, taille: number): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return taille > 0 ? h % taille : 0;
}

// Une annonce sans modification depuis 30 jours sort de la liste ; son auteur peut la relancer
// (toute modification remet modifie_le à maintenant, voir 002_annonces.sql). Les tâches d'événements
// ne sont pas concernées : elles vivent avec leur événement.
export const JOURS_AVANT_EXPIRATION = 30;
// L'auteur est prévenu quand il reste ce nombre de jours, ou moins.
export const JOURS_RAPPEL = 7;
const JOUR = 86_400_000;

// Jours restants avant expiration (0 ou moins : expirée).
export function joursAvantExpiration(modifieLe: string, maintenant: number): number {
  return Math.ceil((new Date(modifieLe).getTime() + JOURS_AVANT_EXPIRATION * JOUR - maintenant) / JOUR);
}

export function estEnLigne(annonce: { modifie_le?: string | null; evenement?: string | null }, maintenant: number): boolean {
  if (annonce.evenement || !annonce.modifie_le) return true;
  return joursAvantExpiration(annonce.modifie_le, maintenant) > 0;
}

// La date avant laquelle une annonce (hors événement) est expirée, pour un filtre de la base.
export function dateLimiteEnLigne(maintenant: number): string {
  return new Date(maintenant - JOURS_AVANT_EXPIRATION * JOUR).toISOString();
}

export const RECHERCHE_MAX = 60;

// Le mot-clé de la recherche (?q=…), prêt à être mis dans un filtre de la base.
// On garde lettres, chiffres, espaces, tirets, apostrophes et points ; le reste (virgules, parenthèses,
// %, *, guillemets…) changerait le sens du filtre : on le remplace par un espace.
export function nettoyerRecherche(valeur: unknown): string {
  if (typeof valeur !== "string") return "";
  return valeur
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s'’.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, RECHERCHE_MAX)
    .trim();
}
