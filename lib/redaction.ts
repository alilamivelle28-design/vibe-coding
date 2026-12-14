// L'assistant de rédaction d'annonce : contrôle de la phrase brute envoyée à l'IA et de la proposition qu'elle renvoie.
// Rien n'est publié ici : la proposition remplit le formulaire, l'étudiant la relit et la modifie avant de publier.
import { CATEGORIES, DESCRIPTION_MAX, DESCRIPTION_MIN, TITRE_MAX, TITRE_MIN } from "./annonces.ts";

export const PHRASE_MAX = 300;

export type PropositionAnnonce = { titre: string; description: string; categorie: string };

const nettoyerLigne = (texte: string) => texte.replace(/\s+/g, " ").trim();
// La description garde ses retours à la ligne, mais pas les espaces en trop.
const nettoyerTexte = (texte: string) =>
  texte
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// Retire e-mails, liens et numéros de téléphone (9 chiffres ou plus, pour garder « 2025-2026 ») : l'IA ne doit jamais voir ni écrire de coordonnées.
export function masquerCoordonnees(texte: string): string {
  return texte
    .replace(/[^\s@]+@[^\s@]+/g, "[coordonnées retirées]")
    .replace(/(https?:\/\/|www\.)\S+/gi, "[coordonnées retirées]")
    .replace(/\+?\d[\d .-]{6,}\d/g, (nombre) =>
      nombre.replace(/\D/g, "").length >= 9 ? "[coordonnées retirées]" : nombre,
    );
}

// Vérifie la phrase brute avant de l'envoyer à l'IA. Renvoie un message d'erreur ou null.
export function verifierPhrase(phrase: unknown): string | null {
  if (typeof phrase !== "string" || !nettoyerLigne(phrase)) {
    return "Écris d'abord quelques mots sur ce que tu proposes ou cherches (ex. : « je fais des photos »).";
  }
  if (phrase.length > PHRASE_MAX) return `Résume en ${PHRASE_MAX} caractères au plus.`;
  return null;
}

function couper(texte: string, max: number): string {
  if (texte.length <= max) return texte;
  const coupe = texte.slice(0, max - 1);
  const dernierEspace = coupe.lastIndexOf(" ");
  return `${(dernierEspace > max / 2 ? coupe.slice(0, dernierEspace) : coupe).trimEnd()}…`;
}

// Lit la réponse brute de l'IA. Renvoie une proposition utilisable par le formulaire, ou null si elle est inutilisable.
export function lireReponseRedaction(reponse: string): PropositionAnnonce | null {
  const texte = reponse.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let donnees: unknown;
  try {
    donnees = JSON.parse(texte);
  } catch {
    return null;
  }
  if (typeof donnees !== "object" || donnees === null || Array.isArray(donnees)) return null;
  const { titre, description, categorie } = donnees as Record<string, unknown>;
  if (typeof titre !== "string" || typeof description !== "string") return null;

  const propreTitre = couper(nettoyerLigne(masquerCoordonnees(titre)), TITRE_MAX);
  const propreDescription = couper(nettoyerTexte(masquerCoordonnees(description)), DESCRIPTION_MAX);
  if (propreTitre.length < TITRE_MIN || propreDescription.length < DESCRIPTION_MIN) return null;

  // Une catégorie inconnue n'empêche pas d'utiliser le texte : on range dans « Autre », l'étudiant corrige.
  const propreCategorie =
    typeof categorie === "string" && Object.hasOwn(CATEGORIES, categorie.trim()) ? categorie.trim() : "autre";

  return { titre: propreTitre, description: propreDescription, categorie: propreCategorie };
}
