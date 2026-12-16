// Reçoit une phrase brute (« je fais des photos ») et renvoie une proposition d'annonce : titre, description, catégorie.
// Rien n'est enregistré ici : la proposition remplit le formulaire, l'étudiant la relit et la modifie avant de publier.
import { estTypeAnnonce } from "@/lib/annonces";
import { proposerAnnonce } from "@/lib/ia/gemini";
import { lireReponseRedaction, masquerCoordonnees, verifierPhrase } from "@/lib/redaction";
import { COOKIE_LANGUE, langueDuCookie } from "@/lib/i18n/langues";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export const maxDuration = 60;

const SUITE = " Tu peux écrire ton annonce à la main.";
const MESSAGES_PANNE = {
  sans_cle: "L'assistant IA n'est pas encore branché." + SUITE,
  lente: "L'IA met trop de temps à répondre." + SUITE,
  panne: "L'IA ne répond pas pour le moment." + SUITE,
} as const;

export async function POST(requete: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return Response.json({ erreur: "Connecte-toi pour utiliser l'assistant." }, { status: 401 });
  }

  let corps: { phrase?: unknown; type?: unknown } = {};
  try {
    corps = await requete.json();
  } catch {
    corps = {};
  }
  const probleme = verifierPhrase(corps.phrase);
  if (probleme) return Response.json({ erreur: probleme }, { status: 400 });

  // L'IA ne reçoit que la phrase, vidée de toute coordonnée, et le type d'annonce : jamais le nom ni le profil.
  const phrase = masquerCoordonnees(String(corps.phrase).trim());
  // Les réponses de l'IA suivent la langue choisie sur le site (le français par défaut).
  const langue = langueDuCookie((await cookies()).get(COOKIE_LANGUE)?.value);
  const resultat = await proposerAnnonce(phrase, estTypeAnnonce(corps.type) ? corps.type : "propose", langue);
  if (!resultat.ok) {
    return Response.json({ erreur: MESSAGES_PANNE[resultat.raison] }, { status: 503 });
  }

  const proposition = lireReponseRedaction(resultat.texte);
  if (!proposition) {
    return Response.json({ erreur: "La proposition de l'IA était inutilisable." + SUITE }, { status: 502 });
  }
  return Response.json(proposition);
}
