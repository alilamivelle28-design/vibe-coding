// Reçoit le CV en PDF, le fait lire par l'IA côté serveur, et renvoie des compétences et des expériences à relire.
// Rien n'est enregistré ici : l'étudiant relit puis valide sur son profil. Le CV n'est jamais conservé.
import { lireReponseIA, verifierFichierCV } from "@/lib/competences";
import { lireExperiencesIA } from "@/lib/experiences-cv";
import { extraireCompetencesDuCV } from "@/lib/ia/gemini";
import { COOKIE_LANGUE, langueDuCookie } from "@/lib/i18n/langues";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export const maxDuration = 60;

const MESSAGES_PANNE = {
  sans_cle: "L'assistant IA n'est pas encore branché.",
  lente: "L'IA met trop de temps à répondre.",
  panne: "L'IA ne répond pas pour le moment.",
} as const;

export async function POST(requete: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return Response.json({ erreur: "Connecte-toi pour déposer ton CV." }, { status: 401 });
  }

  let fichier: FormDataEntryValue | null = null;
  try {
    fichier = (await requete.formData()).get("cv");
  } catch {
    fichier = null;
  }
  if (!(fichier instanceof File)) {
    return Response.json({ erreur: "Aucun fichier reçu." }, { status: 400 });
  }

  const pdf = await fichier.arrayBuffer();
  const probleme = verifierFichierCV({ type: fichier.type, taille: pdf.byteLength, debut: new Uint8Array(pdf).subarray(0, 5) });
  if (probleme) return Response.json({ erreur: probleme }, { status: 400 });

  // Les réponses de l'IA suivent la langue choisie sur le site (le français par défaut).
  const langue = langueDuCookie((await cookies()).get(COOKIE_LANGUE)?.value);
  const resultat = await extraireCompetencesDuCV(pdf, langue);
  if (!resultat.ok) {
    return Response.json({ erreur: MESSAGES_PANNE[resultat.raison] }, { status: 503 });
  }

  const competences = lireReponseIA(resultat.texte);
  if (!competences) {
    return Response.json({ erreur: "La réponse de l'IA était illisible." }, { status: 502 });
  }
  // Les expériences déjà sur mon profil ne sont pas reproposées (seulement les miennes : filtre sur l'utilisateur connecté).
  const { data: existantes } = await supabase
    .from("experiences")
    .select("intitule, structure")
    .eq("utilisateur", data.claims.sub);
  const experiences = lireExperiencesIA(resultat.texte, existantes ?? []) ?? [];
  return Response.json({ competences, experiences, nombreExperiences: existantes?.length ?? 0 });
}
