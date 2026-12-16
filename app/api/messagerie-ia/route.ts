// L'aide à l'écriture dans la messagerie, comme sur Teams. Deux usages :
// - { conversation, mode: "reponses" } : 3 idées de réponse au dernier message reçu ;
// - { conversation, mode: "brouillon", action, brouillon } : le brouillon reformulé, plus poli, plus court ou plus fun.
// Rien n'est envoyé ici : la proposition remplit la case d'écriture, l'étudiant la relit, la modifie et clique sur « Envoyer ».
import { proposerReponsesRapides, retravaillerBrouillon } from "@/lib/ia/gemini";
import { masquerCoordonnees } from "@/lib/redaction";
import {
  HISTORIQUE_MAX,
  estActionBrouillon,
  lireBrouillon,
  lireReponsesRapides,
  preparerHistorique,
  verifierBrouillon,
  type LigneHistorique,
} from "@/lib/redaction-messagerie";
import { COOKIE_LANGUE, langueDuCookie } from "@/lib/i18n/langues";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export const maxDuration = 30;

const SUITE = " Tu peux écrire ton message à la main.";
const MESSAGES_PANNE = {
  sans_cle: "L'assistant IA n'est pas encore branché." + SUITE,
  lente: "L'IA met trop de temps à répondre." + SUITE,
  panne: "L'IA ne répond pas pour le moment." + SUITE,
} as const;

type ConversationLue = { id: string; titre: string; prenom: string; statut: string; je_demande: boolean; demande_texte: string };

export async function POST(requete: Request) {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  const moi = session?.claims?.sub;
  if (!moi) {
    return Response.json({ erreur: "Connecte-toi pour utiliser l'assistant." }, { status: 401 });
  }

  let corps: { conversation?: unknown; mode?: unknown; action?: unknown; brouillon?: unknown } = {};
  try {
    corps = await requete.json();
  } catch {
    corps = {};
  }
  const mode = corps.mode === "brouillon" ? "brouillon" : corps.mode === "reponses" ? "reponses" : null;
  if (!mode || typeof corps.conversation !== "string" || !corps.conversation) {
    return Response.json({ erreur: "Conversation introuvable." + SUITE }, { status: 400 });
  }
  if (mode === "brouillon") {
    const probleme = verifierBrouillon(corps.brouillon);
    if (probleme) return Response.json({ erreur: probleme }, { status: 400 });
    if (!estActionBrouillon(corps.action)) return Response.json({ erreur: "Conversation introuvable." + SUITE }, { status: 400 });
  }

  // La conversation et ses messages sont relus dans la base avec les droits de l'étudiant connecté : la base ne renvoie
  // que ses propres conversations (règle d'or n°3). On n'envoie à l'IA que les prénoms et les textes, jamais de coordonnées.
  const { data: conversations } = await supabase.rpc("mes_conversations");
  const conversation = (conversations as ConversationLue[] | null)?.find((c) => c.id === corps.conversation);
  if (!conversation || conversation.statut !== "acceptee") {
    return Response.json({ erreur: "Conversation introuvable." + SUITE }, { status: 404 });
  }
  const { data: derniers } = await supabase
    .from("messages")
    .select("auteur, texte")
    .eq("demande", conversation.id)
    .order("cree_le", { ascending: false })
    .limit(HISTORIQUE_MAX);
  // La demande de contact ouvre toujours la conversation : on la garde au début s'il y a encore de la place.
  const lignes: LigneHistorique[] = [
    { deMoi: conversation.je_demande, texte: conversation.demande_texte },
    ...((derniers ?? []) as { auteur: string; texte: string }[]).reverse().map((m) => ({ deMoi: m.auteur === moi, texte: m.texte })),
  ];
  const historique = preparerHistorique(lignes, conversation.prenom);
  const langue = langueDuCookie((await cookies()).get(COOKIE_LANGUE)?.value);

  if (mode === "reponses") {
    // Des idées de réponse n'ont de sens que si le dernier mot est à l'autre.
    if (lignes[lignes.length - 1].deMoi) {
      return Response.json({ erreur: "Attends sa réponse : les idées arrivent quand l'autre t'a écrit." }, { status: 400 });
    }
    const resultat = await proposerReponsesRapides(masquerCoordonnees(conversation.titre), historique, langue);
    if (!resultat.ok) return Response.json({ erreur: MESSAGES_PANNE[resultat.raison] }, { status: 503 });
    const reponses = lireReponsesRapides(resultat.texte);
    if (!reponses) return Response.json({ erreur: "La proposition de l'IA était inutilisable." + SUITE }, { status: 502 });
    return Response.json({ reponses });
  }

  const resultat = await retravaillerBrouillon(
    masquerCoordonnees((corps.brouillon as string).trim()),
    corps.action as Parameters<typeof retravaillerBrouillon>[1],
    historique,
    langue,
  );
  if (!resultat.ok) return Response.json({ erreur: MESSAGES_PANNE[resultat.raison] }, { status: 503 });
  const message = lireBrouillon(resultat.texte);
  if (!message) return Response.json({ erreur: "La proposition de l'IA était inutilisable." + SUITE }, { status: 502 });
  return Response.json({ message });
}
