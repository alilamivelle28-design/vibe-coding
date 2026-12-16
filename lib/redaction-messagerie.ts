// L'aide à l'écriture dans la messagerie, comme sur Teams :
// (a) des idées de réponse rapides sous le dernier message reçu ;
// (b) l'aide au brouillon : reformuler, plus poli, plus court, plus fun.
// Rien n'est envoyé ici : la proposition remplit la case d'écriture, l'étudiant la relit et clique sur « Envoyer ».
import { TEXTE_MAX } from "./messagerie.ts";
import { masquerCoordonnees } from "./redaction.ts";
import { gifDuMessage } from "./giphy.ts";

export const ACTIONS_BROUILLON = ["reformuler", "poli", "court", "fun"] as const;
export type ActionBrouillon = (typeof ACTIONS_BROUILLON)[number];
export const estActionBrouillon = (x: unknown): x is ActionBrouillon =>
  typeof x === "string" && (ACTIONS_BROUILLON as readonly string[]).includes(x);

// Ce que l'IA voit de la conversation : les derniers messages seulement, chacun raccourci et sans coordonnées.
export const HISTORIQUE_MAX = 6;
export const LIGNE_HISTORIQUE_MAX = 300;
export const REPONSES_RAPIDES = 3;
export const REPONSE_RAPIDE_MAX = 120;

export type LigneHistorique = { deMoi: boolean; texte: string };

const nettoyerLigne = (texte: string) => texte.replace(/\s+/g, " ").trim();
// Les balises < et > sont neutralisées : un message ne peut pas fermer <conversation> pour glisser des ordres.
const neutraliser = (texte: string) => texte.replaceAll("<", "‹").replaceAll(">", "›");

function couper(texte: string, max: number): string {
  if (texte.length <= max) return texte;
  const coupe = texte.slice(0, max - 1);
  const dernierEspace = coupe.lastIndexOf(" ");
  return `${(dernierEspace > max / 2 ? coupe.slice(0, dernierEspace) : coupe).trimEnd()}…`;
}

// Met la conversation en forme pour l'IA : « Toi : … » / « Léa : … », les plus récents à la fin.
export function preparerHistorique(lignes: LigneHistorique[], prenomAutre: string): string {
  const autre = nettoyerLigne(masquerCoordonnees(prenomAutre)) || "L'autre";
  return lignes
    .slice(-HISTORIQUE_MAX)
    .map(({ deMoi, texte }) => {
      // Un GIF n'a pas de texte à lire : on dit seulement qu'il y en a eu un.
      const propre = gifDuMessage(texte) ? "(un GIF)" : couper(nettoyerLigne(masquerCoordonnees(texte)), LIGNE_HISTORIQUE_MAX);
      return `${deMoi ? "Moi" : autre} : ${neutraliser(propre)}`;
    })
    .join("\n");
}

// Vérifie le brouillon avant de l'envoyer à l'IA. Renvoie un message d'erreur ou null.
export function verifierBrouillon(brouillon: unknown): string | null {
  if (typeof brouillon !== "string" || !nettoyerLigne(brouillon)) {
    return "Écris d'abord un brouillon, l'IA l'améliore ensuite.";
  }
  if (brouillon.trim().length > TEXTE_MAX) return `Ton message doit faire au plus ${TEXTE_MAX} caractères.`;
  return null;
}

function lireObjet(reponse: string): Record<string, unknown> | null {
  const texte = reponse.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const donnees: unknown = JSON.parse(texte);
    if (typeof donnees !== "object" || donnees === null || Array.isArray(donnees)) return null;
    return donnees as Record<string, unknown>;
  } catch {
    return null;
  }
}

// Lit les idées de réponse de l'IA : de 1 à 3 phrases courtes, sans doublon ni coordonnées, ou null si rien n'est utilisable.
export function lireReponsesRapides(reponse: string): string[] | null {
  const donnees = lireObjet(reponse);
  if (!donnees || !Array.isArray(donnees.reponses)) return null;
  const vues = new Set<string>();
  const reponses: string[] = [];
  for (const brute of donnees.reponses) {
    if (typeof brute !== "string") continue;
    const propre = couper(nettoyerLigne(masquerCoordonnees(brute)), REPONSE_RAPIDE_MAX);
    const cle = propre.toLowerCase();
    if (propre.length < 2 || vues.has(cle)) continue;
    vues.add(cle);
    reponses.push(propre);
    if (reponses.length === REPONSES_RAPIDES) break;
  }
  return reponses.length ? reponses : null;
}

// Lit le brouillon retravaillé par l'IA : un message prêt à relire, ou null s'il est inutilisable.
export function lireBrouillon(reponse: string): string | null {
  const donnees = lireObjet(reponse);
  if (!donnees || typeof donnees.message !== "string") return null;
  const propre = couper(
    masquerCoordonnees(donnees.message)
      .replace(/[ \t]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
    TEXTE_MAX,
  );
  return propre.length >= 2 ? propre : null;
}
