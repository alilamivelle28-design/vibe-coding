// Les GIF de GIPHY, servis par le site pour que la clé reste côté serveur (variable Vercel GIPHY_API_KEY).
//   GET /api/gif?mode=memes            → les 10 mèmes GIF proposés en pdp
//   GET /api/gif?mode=tendances        → les GIF du moment (messagerie, case de recherche vide)
//   GET /api/gif?mode=recherche&q=...  → recherche libre (messagerie)
// Réservé aux étudiants connectés. Aucune donnée personnelle n'est envoyée à GIPHY : seulement les mots cherchés.
import { cacheLife } from "next/cache";
import { cookies } from "next/headers";
import { lireGifs, MEMES_GIF, type Gif } from "@/lib/giphy";
import { COOKIE_LANGUE, langueDuCookie } from "@/lib/i18n/langues";
import { createClient } from "@/lib/supabase/server";

const API = "https://api.giphy.com/v1/gifs";
// Contenu tous publics ou presque : pas de GIF pour adultes sur un site d'école.
const CLASSEMENT = "pg-13";
const DELAI_MS = 8000;
const RECHERCHE_MAX = 50;

async function appelerGiphy(chemin: "search" | "trending", parametres: Record<string, string>): Promise<Gif[]> {
  const cle = process.env.GIPHY_API_KEY;
  if (!cle) throw new Error("sans_cle");
  const adresse = new URL(`${API}/${chemin}`);
  adresse.search = new URLSearchParams({ api_key: cle, rating: CLASSEMENT, ...parametres }).toString();
  const reponse = await fetch(adresse, { signal: AbortSignal.timeout(DELAI_MS) });
  if (!reponse.ok) throw new Error("panne");
  return lireGifs(await reponse.json());
}

// Le premier GIF d'un mème, gardé une journée : la galerie ne coûte presque aucun appel à GIPHY.
// Une erreur n'est pas gardée en cache : on réessaie à la visite suivante.
async function premierGif(recherche: string): Promise<Gif> {
  "use cache";
  cacheLife("days");
  const [gif] = await appelerGiphy("search", { q: recherche, limit: "1", lang: "en" });
  if (!gif) throw new Error("vide");
  return gif;
}

export async function GET(requete: Request) {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims?.sub) return Response.json({ erreur: "connexion" }, { status: 401 });
  if (!process.env.GIPHY_API_KEY) return Response.json({ erreur: "sans_cle" }, { status: 503 });

  const parametres = new URL(requete.url).searchParams;
  const mode = parametres.get("mode");
  try {
    if (mode === "memes") {
      const resultats = await Promise.allSettled(MEMES_GIF.map((m) => premierGif(m.recherche)));
      const gifs = resultats.flatMap((r, i) =>
        r.status === "fulfilled" ? [{ ...r.value, cle: MEMES_GIF[i].cle }] : [],
      );
      if (!gifs.length) throw new Error("panne");
      return Response.json({ gifs });
    }
    const langue = langueDuCookie((await cookies()).get(COOKIE_LANGUE)?.value);
    const q = (parametres.get("q") ?? "").trim().slice(0, RECHERCHE_MAX);
    const gifs =
      mode === "recherche" && q
        ? await appelerGiphy("search", { q, limit: "24", lang: langue })
        : await appelerGiphy("trending", { limit: "24" });
    return Response.json({ gifs });
  } catch {
    return Response.json({ erreur: "panne" }, { status: 502 });
  }
}
