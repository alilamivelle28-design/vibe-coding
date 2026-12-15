// La messagerie : une conversation par demande de contact acceptée (voir supabase/migrations/012_messagerie.sql).
// Les mêmes limites sont vérifiées par la base.
export const TEXTE_MAX = 1000;
// Rafraîchissement de secours si le temps réel ne répond pas.
export const RAFRAICHISSEMENT_MS = 20_000;

// Une conversation = une demande de contact. Elle apparaît dès l'envoi de la demande,
// mais on ne peut écrire qu'une fois la demande acceptée (013_messagerie_demandes.sql).
// Le demandeur ne voit jamais « refusee » : sa demande reste « en_attente ».
export type StatutConversation = "en_attente" | "acceptee" | "refusee";

// Une ligne renvoyée par mes_conversations() : seulement des infos publiques sur l'autre personne.
export type Conversation = {
  id: string; // l'identifiant de la demande
  annonce: string;
  titre: string;
  autre: string;
  prenom: string;
  personnage: string | null;
  accessoire: string | null;
  photo: string | null; // chemin dans l'espace « photos »
  statut: StatutConversation;
  je_demande: boolean; // true si c'est moi qui ai envoyé la demande
  demande_texte: string; // le message de la demande de contact
  demande_le: string;
  dernier_texte: string | null;
  dernier_auteur: string | null;
  dernier_le: string;
  non_lus: number;
};

// L'étiquette affichée dans la liste et en haut du fil (rien pour une conversation ouverte).
// Deux cas bien distincts : ma demande envoyée (« En attente », jaune) et une demande reçue à traiter
// (« Demande reçue », violet foncé).
export type Etiquette = { texte: string; couleur: "jaune" | "violet" | "gris" };
// `mots` : la langue du site (le français par défaut).
export type MotsStatut = { enAttente: string; demandeRecue: string; refusee: string };
const MOTS_STATUT: MotsStatut = { enAttente: "En attente", demandeRecue: "Demande reçue", refusee: "Refusée" };
export function etiquetteStatut(c: Pick<Conversation, "statut" | "je_demande">, mots: MotsStatut = MOTS_STATUT): Etiquette | null {
  if (c.statut === "en_attente") return c.je_demande ? { texte: mots.enAttente, couleur: "jaune" } : { texte: mots.demandeRecue, couleur: "violet" };
  if (c.statut === "refusee") return { texte: mots.refusee, couleur: "gris" };
  return null;
}

export const CLASSES_ETIQUETTE: Record<Etiquette["couleur"], string> = {
  jaune: "bg-jaune text-noir",
  violet: "bg-violet-fonce text-white",
  gris: "bg-gris text-noir/70",
};

// La phrase qui explique pourquoi on ne peut pas (encore) écrire.
export type MotsExplication = { refusee: (p: string) => string; envoyee: (p: string) => string; recue: (p: string) => string };
const MOTS_EXPLICATION: MotsExplication = {
  refusee: (p) => `Tu as refusé la demande de ${p}. La conversation reste fermée.`,
  envoyee: (p) => `En attente de la réponse de ${p}. Tu pourras écrire dès que ta demande sera acceptée.`,
  recue: (p) => `${p} attend ta réponse. Accepte pour discuter : vous verrez aussi le téléphone et l'e-mail de l'autre.`,
};
export function explicationStatut(
  c: Pick<Conversation, "statut" | "je_demande" | "prenom">,
  mots: MotsExplication = MOTS_EXPLICATION,
): string | null {
  if (c.statut === "acceptee") return null;
  if (c.statut === "refusee") return mots.refusee(c.prenom);
  if (c.je_demande) return mots.envoyee(c.prenom);
  return mots.recue(c.prenom);
}

export type Message = {
  id: string;
  demande: string;
  auteur: string;
  texte: string;
  cree_le: string;
  lu_le: string | null;
};

export const COLONNES_MESSAGE = "id, demande, auteur, texte, cree_le, lu_le";

export function validerTexte(texte: string): string | null {
  const propre = texte.trim();
  if (!propre) return "Écris quelque chose avant d'envoyer.";
  if (propre.length > TEXTE_MAX) return `Ton message doit faire au plus ${TEXTE_MAX} caractères.`;
  return null;
}

// Ajoute un message à la liste sans doublon (il peut arriver deux fois : envoi + temps réel), puis trie par date.
export function ajouterMessage(liste: Message[], nouveau: Message): Message[] {
  if (liste.some((m) => m.id === nouveau.id)) return liste;
  return [...liste, nouveau].sort((a, b) => a.cree_le.localeCompare(b.cree_le));
}

// Le total des messages non lus, pour la pastille du menu.
export function totalNonLus(conversations: Pick<Conversation, "non_lus">[]): number {
  return conversations.reduce((total, c) => total + (c.non_lus > 0 ? c.non_lus : 0), 0);
}

const JOUR_MS = 24 * 60 * 60 * 1000;
// Dates et heures dans la langue du site (`locale`, le français par défaut).
const heure = (locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const jourSemaine = (locale: string) => new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "Europe/Paris" });
const jourMois = (locale: string) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Paris" });
export type MotsDates = { locale: string; aujourdhui: string; hier: string; hierCourt: string };
const MOTS_DATES: MotsDates = { locale: "fr-FR", aujourdhui: "Aujourd'hui", hier: "Hier", hierCourt: "hier" };
const jourParis = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ

// Date courte de la liste : l'heure si c'est aujourd'hui, « hier », le jour de la semaine, sinon « 3 déc. ».
export function dateCourte(iso: string, maintenant: Date = new Date(), mots: MotsDates = MOTS_DATES): string {
  const date = new Date(iso);
  const jour = jourParis.format(date);
  if (jour === jourParis.format(maintenant)) return heure(mots.locale).format(date);
  if (jour === jourParis.format(new Date(maintenant.getTime() - JOUR_MS))) return mots.hierCourt;
  if (maintenant.getTime() - date.getTime() < 6 * JOUR_MS) return jourSemaine(mots.locale).format(date).replace(".", "");
  return jourMois(mots.locale).format(date);
}

export function heureMessage(iso: string, locale = "fr-FR"): string {
  return heure(locale).format(new Date(iso));
}

// Le séparateur de jour dans le fil (« Aujourd'hui », « Hier », « lundi 14 décembre »).
export function jourMessage(iso: string, maintenant: Date = new Date(), mots: MotsDates = MOTS_DATES): string {
  const date = new Date(iso);
  const jour = jourParis.format(date);
  if (jour === jourParis.format(maintenant)) return mots.aujourdhui;
  if (jour === jourParis.format(new Date(maintenant.getTime() - JOUR_MS))) return mots.hier;
  return new Intl.DateTimeFormat(mots.locale, { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(date);
}

export function memeJour(a: string, b: string): boolean {
  return jourParis.format(new Date(a)) === jourParis.format(new Date(b));
}
