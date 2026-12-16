// Reçoit l'annonce visée (son identifiant) et, facultatif, une idée brute de l'étudiant (« dispo le week-end »),
// et renvoie une proposition de message poli pour demander le contact.
// Rien n'est envoyé ici : la proposition remplit la case du message, l'étudiant la relit, la modifie et clique sur « Envoyer ».
import { CATEGORIES, TYPES_ANNONCE, estTypeAnnonce } from "@/lib/annonces";
import { proposerDemande } from "@/lib/ia/gemini";
import { lireReponseDemande, masquerCoordonnees, verifierIdee } from "@/lib/redaction";
import { COOKIE_LANGUE, langueDuCookie } from "@/lib/i18n/langues";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export const maxDuration = 60;

const SUITE = " Tu peux écrire ton message à la main.";
const MESSAGES_PANNE = {
  sans_cle: "L'assistant IA n'est pas encore branché." + SUITE,
  lente: "L'IA met trop de temps à répondre." + SUITE,
  panne: "L'IA ne répond pas pour le moment." + SUITE,
} as const;

export async function POST(requete: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const moi = data?.claims?.sub;
  if (!moi) {
    return Response.json({ erreur: "Connecte-toi pour utiliser l'assistant." }, { status: 401 });
  }

  let corps: { annonce?: unknown; idee?: unknown } = {};
  try {
    corps = await requete.json();
  } catch {
    corps = {};
  }
  const probleme = verifierIdee(corps.idee);
  if (probleme) return Response.json({ erreur: probleme }, { status: 400 });
  if (typeof corps.annonce !== "string" || !corps.annonce) {
    return Response.json({ erreur: "Annonce introuvable." + SUITE }, { status: 400 });
  }

  // L'annonce est relue dans la base (avec les droits de l'étudiant connecté), pas reprise du navigateur :
  // on n'envoie à l'IA que son contenu public et le prénom de l'auteur, jamais de coordonnées.
  const { data: annonce } = await supabase
    .from("annonces")
    .select("auteur, type, categorie, titre, description, profils_publics(prenom)")
    .eq("id", corps.annonce)
    .maybeSingle();
  if (!annonce) return Response.json({ erreur: "Cette annonce n'existe plus." }, { status: 404 });
  if (annonce.auteur === moi) {
    return Response.json({ erreur: "C'est ton annonce : tu ne peux pas te demander le contact." }, { status: 400 });
  }

  const profil = annonce.profils_publics as { prenom?: string } | { prenom?: string }[] | null;
  const prenom = (Array.isArray(profil) ? profil[0]?.prenom : profil?.prenom) ?? "";
  // Les réponses de l'IA suivent la langue choisie sur le site (le français par défaut).
  const langue = langueDuCookie((await cookies()).get(COOKIE_LANGUE)?.value);
  const resultat = await proposerDemande(
    {
      type: estTypeAnnonce(annonce.type) ? TYPES_ANNONCE[annonce.type] : "",
      categorie: CATEGORIES[annonce.categorie] ?? "",
      titre: masquerCoordonnees(annonce.titre),
      description: masquerCoordonnees(annonce.description),
      prenom: masquerCoordonnees(prenom),
    },
    masquerCoordonnees(typeof corps.idee === "string" ? corps.idee.trim() : ""),
    langue,
  );
  if (!resultat.ok) {
    return Response.json({ erreur: MESSAGES_PANNE[resultat.raison] }, { status: 503 });
  }

  const message = lireReponseDemande(resultat.texte);
  if (!message) {
    return Response.json({ erreur: "La proposition de l'IA était inutilisable." + SUITE }, { status: 502 });
  }
  return Response.json({ message });
}
