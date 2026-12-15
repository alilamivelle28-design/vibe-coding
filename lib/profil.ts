// Le profil public (façon LinkedIn) : titre, formation, campus, à propos et expériences.
// Les mêmes limites sont vérifiées par la base (supabase/migrations/007_profil_public.sql).
import { estCampus, type Campus } from "./annonces.ts";

export const TITRE_MAX = 100;
export const FORMATION_MAX = 100;
export const A_PROPOS_MIN = 10;
export const A_PROPOS_MAX = 800;
export const EXPERIENCES_MAX = 10;
export const INTITULE_MAX = 80;
export const STRUCTURE_MAX = 80;
export const PERIODE_MAX = 40;
export const DESCRIPTION_EXPERIENCE_MAX = 400;

export type ProfilPublic = {
  id: string;
  prenom: string;
  titre: string | null;
  formation: string | null;
  campus: Campus | null;
  a_propos: string | null;
  cree_le: string;
};

export type Experience = {
  id: string;
  intitule: string;
  structure: string | null;
  periode: string | null;
  description: string | null;
};

export const COLONNES_PROFIL = "id, prenom, titre, formation, campus, a_propos, cree_le";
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

export type ChampsProfil = { titre: string; formation: string; campus: string; a_propos: string };

// Renvoie un message d'erreur, ou null si le profil peut être enregistré. Tous les champs sont facultatifs.
export function validerProfil(champs: ChampsProfil): string | null {
  if (champs.campus && !estCampus(champs.campus)) return "Choisis un campus de la liste.";
  return (
    verifier({ nom: "Le titre", valeur: nettoyer(champs.titre), min: 2, max: TITRE_MAX }) ??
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
