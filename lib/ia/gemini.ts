import "server-only";
// Appel à l'IA Gemini (Google). Ce fichier ne s'exécute que sur le serveur :
// la clé est lue dans les variables d'environnement de Vercel et n'est jamais envoyée au navigateur.
import { CATEGORIES } from "../annonces.ts";
import type { ActionBrouillon } from "../redaction-messagerie.ts";
import {
  CONSIGNES_BROUILLON,
  PROMPT_ANNONCE,
  PROMPT_BROUILLON,
  PROMPT_CV,
  PROMPT_DEMANDE,
  PROMPT_REPONSES_RAPIDES,
  consigneLangue,
} from "./prompts.ts";

// « gemini-3.5-flash-lite » : modèle stable, rapide, qui lit les PDF et réfléchit au minimum par défaut.
// (« gemini-flash-latest » ne répondait pas en 45 secondes, même pour un CV d'une page.)
// On peut en choisir un autre sans toucher au code avec la variable Vercel GEMINI_MODELE (ce n'est pas un secret).
const MODELE = process.env.GEMINI_MODELE || "gemini-3.5-flash-lite";
// Lire un PDF peut prendre du temps : on laisse 45 secondes à l'IA (la fonction Vercel a droit à 60 secondes).
const DELAI_MAX_MS = 45_000;

export type ResultatIA = { ok: true; texte: string } | { ok: false; raison: "sans_cle" | "lente" | "panne" };

type Partie = { text: string } | { inlineData: { mimeType: string; data: string } };

// Un appel à Gemini qui demande une réponse JSON. On ne journalise que le modèle, le statut et la durée : jamais le
// contenu envoyé (CV, phrase) ni la réponse.
async function demanderJSON(
  quoi: string,
  consignes: string,
  parties: Partie[],
  schema: object,
  temperature: number,
  langue: string,
  // Pour les petits textes de la messagerie : un délai plus court et une réponse plafonnée, pour qu'un modèle qui
  // s'emballe (texte qui tourne en boucle) ne fasse pas attendre l'étudiant 40 secondes.
  limites: { delaiMs?: number; jetonsMax?: number } = {},
): Promise<ResultatIA> {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) return { ok: false, raison: "sans_cle" };

  const debut = Date.now();
  try {
    const reponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELE}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": cle },
      signal: AbortSignal.timeout(limites.delaiMs ?? DELAI_MAX_MS),
      body: JSON.stringify({
        // Les consignes vont dans systemInstruction ; le contenu de l'étudiant va à part, comme une simple donnée.
        systemInstruction: { parts: [{ text: consignes + consigneLangue(langue) }] },
        contents: [{ role: "user", parts: parties }],
        generationConfig: {
          temperature,
          responseMimeType: "application/json",
          responseSchema: schema,
          ...(limites.jetonsMax ? { maxOutputTokens: limites.jetonsMax } : {}),
        },
      }),
    });
    if (!reponse.ok) {
      // Le statut seul suffit à comprendre la panne (clé refusée, modèle inconnu, quota).
      console.error(`Gemini a refusé la demande (${quoi})`, reponse.status, MODELE, `${Date.now() - debut} ms`);
      return { ok: false, raison: "panne" };
    }
    const donnees = (await reponse.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const texte = donnees.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    console.info(`Gemini a répondu (${quoi})`, MODELE, `${Date.now() - debut} ms`);
    return { ok: true, texte };
  } catch (erreur) {
    const lente = erreur instanceof Error && (erreur.name === "TimeoutError" || erreur.name === "AbortError");
    console.error(lente ? `Gemini trop lent (${quoi})` : `Gemini injoignable (${quoi})`, MODELE, `${Date.now() - debut} ms`);
    return { ok: false, raison: lente ? "lente" : "panne" };
  }
}

// Envoie le CV (PDF) à Gemini et renvoie la réponse brute (texte JSON), sans jamais lui faire confiance : elle est
// ensuite contrôlée par lireReponseIA (compétences) et lireExperiencesIA (expériences).
export function extraireCompetencesDuCV(pdf: ArrayBuffer, langue = "fr"): Promise<ResultatIA> {
  return demanderJSON(
    "CV",
    PROMPT_CV,
    [
      { inlineData: { mimeType: "application/pdf", data: Buffer.from(pdf).toString("base64") } },
      { text: "Voici le CV à analyser. Réponds avec le JSON demandé." },
    ],
    {
      type: "OBJECT",
      properties: {
        competences: { type: "ARRAY", items: { type: "STRING" } },
        experiences: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              intitule: { type: "STRING" },
              structure: { type: "STRING" },
              periode: { type: "STRING" },
              description: { type: "STRING" },
            },
            required: ["intitule", "structure", "periode", "description"],
          },
        },
      },
      required: ["competences", "experiences"],
    },
    0.2,
    langue,
  );
}

// Envoie la phrase brute (déjà vidée de toute coordonnée) et le type d'annonce, rien d'autre : ni nom, ni profil.
// La réponse est ensuite contrôlée par lireReponseRedaction.
export function proposerAnnonce(phrase: string, type: "propose" | "cherche", langue = "fr"): Promise<ResultatIA> {
  const sens = type === "cherche" ? "L'étudiant CHERCHE quelque chose." : "L'étudiant PROPOSE quelque chose.";
  return demanderJSON(
    "annonce",
    PROMPT_ANNONCE,
    [{ text: `${sens}\n<phrase>\n${phrase.replaceAll("<", "‹").replaceAll(">", "›")}\n</phrase>\nRéponds avec le JSON demandé.` }],
    {
      type: "OBJECT",
      properties: {
        titre: { type: "STRING" },
        description: { type: "STRING" },
        categorie: { type: "STRING", enum: Object.keys(CATEGORIES) },
      },
      required: ["titre", "description", "categorie"],
    },
    0.4,
    langue,
  );
}

// Ce que l'IA voit d'une annonce pour aider à écrire une demande de contact : son contenu public, jamais de coordonnées.
export type AnnoncePourDemande = { type: string; categorie: string; titre: string; description: string; prenom: string };

// Les balises < et > du texte de l'étudiant sont neutralisées : il ne peut pas fermer <annonce> ou <idee> pour glisser des ordres.
const neutraliser = (texte: string) => texte.replaceAll("<", "‹").replaceAll(">", "›");

// Envoie l'annonce (déjà vidée de toute coordonnée) et, si l'étudiant en a écrit une, son idée brute : rien d'autre,
// ni le nom ni le profil de celui qui demande. La réponse est ensuite contrôlée par lireReponseDemande.
export function proposerDemande(annonce: AnnoncePourDemande, idee: string, langue = "fr"): Promise<ResultatIA> {
  const blocAnnonce = [
    `Type : ${annonce.type}`,
    `Catégorie : ${annonce.categorie}`,
    `Titre : ${annonce.titre}`,
    `Description : ${annonce.description}`,
    `Prénom de l'auteur : ${annonce.prenom}`,
  ].join("\n");
  const blocIdee = idee ? `\n<idee>\n${neutraliser(idee)}\n</idee>` : "\n(L'étudiant n'a pas écrit d'idée : pars de l'annonce.)";
  return demanderJSON(
    "demande",
    PROMPT_DEMANDE,
    [{ text: `<annonce>\n${neutraliser(blocAnnonce)}\n</annonce>${blocIdee}\nRéponds avec le JSON demandé.` }],
    {
      type: "OBJECT",
      properties: { message: { type: "STRING" } },
      required: ["message"],
    },
    0.5,
    langue,
  );
}

// Idées de réponse rapides dans la messagerie. L'IA reçoit seulement le titre de l'annonce et les derniers messages,
// déjà mis en forme et vidés de toute coordonnée par preparerHistorique : ni nom de famille, ni profil.
// La réponse est ensuite contrôlée par lireReponsesRapides.
export function proposerReponsesRapides(titreAnnonce: string, historique: string, langue = "fr"): Promise<ResultatIA> {
  return demanderJSON(
    "réponses rapides",
    PROMPT_REPONSES_RAPIDES,
    [
      {
        text: `<annonce>\n${neutraliser(titreAnnonce)}\n</annonce>\n<conversation>\n${historique}\n</conversation>\nRéponds avec le JSON demandé.`,
      },
    ],
    {
      type: "OBJECT",
      properties: { reponses: { type: "ARRAY", items: { type: "STRING" } } },
      required: ["reponses"],
    },
    0.8,
    langue,
    { delaiMs: 15_000, jetonsMax: 300 },
  );
}

// Aide au brouillon dans la messagerie : le brouillon (déjà vidé de toute coordonnée), la consigne choisie et, pour le
// contexte, les derniers messages mis en forme par preparerHistorique. La réponse est contrôlée par lireBrouillon.
export function retravaillerBrouillon(
  brouillon: string,
  action: ActionBrouillon,
  historique: string,
  langue = "fr",
): Promise<ResultatIA> {
  const blocConversation = historique ? `<conversation>\n${historique}\n</conversation>\n` : "";
  return demanderJSON(
    "brouillon",
    PROMPT_BROUILLON,
    [
      {
        text: `${blocConversation}<brouillon>\n${neutraliser(brouillon)}\n</brouillon>\n<consigne>\n${CONSIGNES_BROUILLON[action]}\n</consigne>\nRéponds avec le JSON demandé.`,
      },
    ],
    {
      type: "OBJECT",
      properties: { message: { type: "STRING" } },
      required: ["message"],
    },
    action === "fun" ? 0.7 : 0.3,
    langue,
    // Le message fait au plus 1000 caractères, soit environ 300 jetons : 700 laissent de la marge sans laisser filer.
    { delaiMs: 20_000, jetonsMax: 700 },
  );
}
