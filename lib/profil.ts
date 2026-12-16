// Le profil public (façon LinkedIn) : alternance, formation, campus, à propos et expériences.
// Les mêmes limites sont vérifiées par la base (supabase/migrations/007_profil_public.sql).
import { estCampus, type Campus } from "./annonces.ts";

// « titre » n'est plus affiché (remplacé par l'alternance, 011_alternance.sql) mais reste en base.
export const ALTERNANCE_MAX = 80;
export const FORMATION_MAX = 100;
export const A_PROPOS_MIN = 10;
export const A_PROPOS_MAX = 800;
export const EXPERIENCES_MAX = 10;
export const INTITULE_MAX = 80;
export const STRUCTURE_MAX = 80;
export const PERIODE_MAX = 40;
export const DESCRIPTION_EXPERIENCE_MAX = 400;

// Les 9 couleurs de personnage. Relevées dans le CSS d'espub.org (décembre 2026) : jaune #f4f14c (accent-1),
// violet #c3a9e3 et prune #9465cd (accent-2), caramel #b26704 (accent-3), rouge #d10014 et rose #f2d4d7 (secondary).
// Ciel, lavande et nuage viennent des couleurs de l'appli (app/globals.css).
// Les clés doivent rester identiques à la liste de supabase/migrations/010_personnages_couleurs.sql (vérifié par un test).
export const PERSONNAGES = {
  violet: { nom: "Violet", corps: "#c3a9e3", rayures: "#a687cf", joues: "#f59aa8", fond: "#f2ecf9" },
  prune: { nom: "Prune", corps: "#9465cd", rayures: "#7a4cb4", joues: "#f7b6c6", fond: "#f2ecf9" },
  ciel: { nom: "Ciel", corps: "#6ea6c8", rayures: "#538cb0", joues: "#f59aa8", fond: "#e4eff6" },
  rouge: { nom: "Rouge", corps: "#d10014", rayures: "#94000e", joues: "#ffc2cb", fond: "#f9ebec" },
  lavande: { nom: "Lavande", corps: "#f2ecf9", rayures: "#d9c8ef", joues: "#f59aa8", fond: "#c3a9e3" },
  nuage: { nom: "Nuage", corps: "#efefec", rayures: "#d4d4cf", joues: "#f59aa8", fond: "#6ea6c8" },
  jaune: { nom: "Jaune", corps: "#f4f14c", rayures: "#d6d22c", joues: "#f59aa8", fond: "#c3a9e3" },
  caramel: { nom: "Caramel", corps: "#b26704", rayures: "#965703", joues: "#f7b6c6", fond: "#fdf2e3" },
  rose: { nom: "Rose", corps: "#f2d4d7", rayures: "#e3b3b8", joues: "#f59aa8", fond: "#d10014" },
} as const;

export type Personnage = keyof typeof PERSONNAGES;

// Les accessoires, combinables avec n'importe quelle couleur. Mêmes clés que 009_accessoire.sql (vérifié par un test).
export const ACCESSOIRES = {
  couronne: "Couronne",
  baguette: "Baguette magique",
  chapeau: "Chapeau de sorcier",
  lunettes: "Lunettes",
  noeud: "Nœud",
  fleur: "Fleur",
} as const;

export type Accessoire = keyof typeof ACCESSOIRES;

export function estAccessoire(valeur: unknown): valeur is Accessoire {
  return typeof valeur === "string" && Object.hasOwn(ACCESSOIRES, valeur);
}

export function estPersonnage(valeur: unknown): valeur is Personnage {
  return typeof valeur === "string" && Object.hasOwn(PERSONNAGES, valeur);
}

// La photo est réduite dans le navigateur avant l'envoi (carré de 480 px, JPEG) : 2 Mo au plus côté base.
export const PHOTO_COTE = 480;
export const PHOTO_TAILLE_MAX = 2 * 1024 * 1024;

export type ProfilPublic = {
  id: string;
  prenom: string;
  alternance: boolean;
  alternance_entreprise: string | null;
  alternance_poste: string | null;
  formation: string | null;
  campus: Campus | null;
  a_propos: string | null;
  personnage: Personnage | null;
  accessoire: Accessoire | null;
  photo: string | null; // chemin dans l'espace de stockage « photos »
  cree_le: string;
};

export type Experience = {
  id: string;
  intitule: string;
  structure: string | null;
  periode: string | null;
  description: string | null;
};

export const COLONNES_PROFIL = "id, prenom, alternance, alternance_entreprise, alternance_poste, formation, campus, a_propos, personnage, accessoire, photo, cree_le";
export const COLONNES_EXPERIENCE = "id, intitule, structure, periode, description";

// Retire les espaces en trop ; garde les retours à la ligne si `lignes` (pour « à propos » et les descriptions).
export function nettoyer(texte: string, lignes = false): string {
  if (!lignes) return texte.replace(/\s+/g, " ").trim();
  return texte
    .split("\n")
    .map((ligne) => ligne.replace(/[^\S\n]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Règle d'or n°1 : jamais de coordonnées dans le profil public. Même règle que la base :
// pas de @ (e-mail, pseudo), pas de lien, pas de numéro de 9 chiffres ou plus (téléphone).
export function contientCoordonnees(texte: string, sansNumero = false): boolean {
  if (/@/.test(texte) || /(https?:\/\/|www\.)/i.test(texte)) return true;
  return !sansNumero && /[0-9]([\s.-]?[0-9]){8,}/.test(texte);
}

type Champ = { nom: string; valeur: string; min: number; max: number; sansNumero?: boolean };

function verifier({ nom, valeur, min, max, sansNumero }: Champ): string | null {
  if (!valeur) return null;
  if (valeur.length < min) return `${nom} : au moins ${min} caractères (ou laisse vide).`;
  if (valeur.length > max) return `${nom} : au plus ${max} caractères.`;
  if (contientCoordonnees(valeur, sansNumero)) {
    return `${nom} ressemble à des coordonnées (e-mail, lien ou téléphone) : elles restent privées, retire-les.`;
  }
  return null;
}

export type ChampsProfil = {
  alternance: boolean;
  entreprise: string;
  poste: string;
  formation: string;
  campus: string;
  a_propos: string;
};

// Renvoie un message d'erreur, ou null si le profil peut être enregistré. Tous les champs sont facultatifs.
export function validerProfil(champs: ChampsProfil): string | null {
  if (champs.campus && !estCampus(champs.campus)) return "Choisis un campus de la liste.";
  return (
    (champs.alternance
      ? (verifier({ nom: "L'entreprise", valeur: nettoyer(champs.entreprise), min: 2, max: ALTERNANCE_MAX }) ??
        verifier({ nom: "L'intitulé du poste", valeur: nettoyer(champs.poste), min: 2, max: ALTERNANCE_MAX }))
      : null) ??
    verifier({ nom: "La formation", valeur: nettoyer(champs.formation), min: 2, max: FORMATION_MAX }) ??
    verifier({ nom: "« À propos »", valeur: nettoyer(champs.a_propos, true), min: A_PROPOS_MIN, max: A_PROPOS_MAX })
  );
}

export type ChampsExperience = { intitule: string; structure: string; periode: string; description: string };

export function validerExperience(champs: ChampsExperience): string | null {
  if (!nettoyer(champs.intitule)) return "Donne un intitulé à ton expérience (ex. : Stage photo).";
  return (
    verifier({ nom: "L'intitulé", valeur: nettoyer(champs.intitule), min: 2, max: INTITULE_MAX }) ??
    verifier({ nom: "La structure", valeur: nettoyer(champs.structure), min: 2, max: STRUCTURE_MAX }) ??
    // Une période (« 2023 – 2025 ») contient des chiffres : seuls l'e-mail et le lien y sont refusés.
    verifier({ nom: "La période", valeur: nettoyer(champs.periode), min: 2, max: PERIODE_MAX, sansNumero: true }) ??
    verifier({
      nom: "La description",
      valeur: nettoyer(champs.description, true),
      min: 2,
      max: DESCRIPTION_EXPERIENCE_MAX,
    })
  );
}

// Valeur à envoyer à la base : null quand le champ est vide.
export function ouNull(texte: string, lignes = false): string | null {
  return nettoyer(texte, lignes) || null;
}

// Les initiales du prénom, pour la pastille qui remplace la photo.
export function initiales(prenom: string): string {
  const morceaux = prenom.trim().split(/[\s-]+/).filter(Boolean);
  return morceaux
    .slice(0, 2)
    .map((m) => m[0].toUpperCase())
    .join("");
}

// La ligne affichée sous le prénom : « En alternance chez X · Poste », ou null si la personne n'est pas en alternance.
// `mots` : la formulation dans la langue du site (le français par défaut).
export function ligneAlternance(
  profil: {
    alternance: boolean;
    alternance_entreprise: string | null;
    alternance_poste: string | null;
  },
  mots: { seule: string; chez: (entreprise: string) => string } = {
    seule: "En alternance",
    chez: (entreprise) => `En alternance chez ${entreprise}`,
  },
): string | null {
  if (!profil.alternance) return null;
  const chez = profil.alternance_entreprise ? mots.chez(profil.alternance_entreprise) : mots.seule;
  return profil.alternance_poste ? `${chez} · ${profil.alternance_poste}` : chez;
}
