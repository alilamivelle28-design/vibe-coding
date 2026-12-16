// Les GIF de GIPHY : pdp en mème animé et GIF envoyés dans la messagerie.
// Les GIF restent chez GIPHY (on garde seulement leur identifiant) : on ne copie aucune image protégée.
// La clé GIPHY_API_KEY est lue côté serveur seulement (app/api/gif/route.ts), jamais dans le navigateur.
// Pas de changement de la base :
//   - pdp : la colonne photo garde « <mon id>/giphy-<identifiant>.webp », accepté par la règle de 008_photo_profil.sql
//     (le chemin commence toujours par MON id). Aucun fichier n'est déposé : le lien pointe vers GIPHY ;
//   - messagerie : un GIF est un message dont le texte vaut exactement « [gif:<identifiant>] ».

// Les mèmes tendance du moment sur TikTok et Insta (choisis avec Alila le 16/12/2026), proposés en pdp.
// On cherche chacun sur GIPHY et on garde le premier résultat, affiché en image fixe (lienGifFixe).
export const MEMES_GIF = [
  { cle: "sixseven", recherche: "6 7 meme kid" },
  { cle: "chillguy", recherche: "chill guy meme" },
  { cle: "moodeng", recherche: "moo deng" },
  { cle: "tungtung", recherche: "tung tung tung sahur" },
  { cle: "tralalero", recherche: "tralalero tralala" },
  { cle: "bananacat", recherche: "banana cat crying" },
  { cle: "hamster", recherche: "sad hamster meme" },
  { cle: "huhcat", recherche: "huh cat" },
  { cle: "capybara", recherche: "capybara meme" },
] as const;

// Les mèmes fournis par Alila, rangés dans public/memes/ (pas chez GIPHY). Ils viennent en dernier dans la galerie.
// En pdp, la colonne photo garde « <mon id>/meme-<clé>.png » (même règle de la base, aucun fichier déposé).
export const MEMES_LOCAUX = [{ cle: "singe", image: "/memes/singe-ecouteurs.png" }] as const;

export function cheminPdpMemeLocal(moi: string, cle: string): string {
  return `${moi}/meme-${cle}.png`;
}

// L'image d'un mème local à partir du chemin de la pdp, ou null.
export function memeLocalDuChemin(chemin: string | null | undefined): string | null {
  const cle = chemin?.match(/\/meme-([a-z]{1,30})\.png$/)?.[1];
  return MEMES_LOCAUX.find((m) => m.cle === cle)?.image ?? null;
}

export type MemeGif = (typeof MEMES_GIF)[number]["cle"];

// Un GIF tel que le site l'utilise.
export type Gif = { id: string; titre: string; apercu: string };

// Les identifiants GIPHY : lettres et chiffres seulement.
const ID_GIF = /^[A-Za-z0-9]{1,40}$/;

export function estIdGif(valeur: unknown): valeur is string {
  return typeof valeur === "string" && ID_GIF.test(valeur);
}

// Lien de l'animation chez GIPHY (200 px de large, format léger).
export function lienGif(id: string): string {
  return `https://media.giphy.com/media/${id}/200w.webp`;
}

// La même image, fixe (première image du GIF) : utilisée pour les pdp, qui ne bougent pas.
export function lienGifFixe(id: string): string {
  return `https://media.giphy.com/media/${id}/200w_s.gif`;
}

// --- pdp ---
export function cheminPdpGif(moi: string, id: string): string {
  return `${moi}/giphy-${id}.webp`;
}

export function gifDuChemin(chemin: string | null | undefined): string | null {
  const trouve = chemin?.match(/\/giphy-([A-Za-z0-9]{1,40})\.webp$/);
  return trouve ? trouve[1] : null;
}

// --- messagerie ---
export function texteGif(id: string): string {
  return `[gif:${id}]`;
}

export function gifDuMessage(texte: string | null | undefined): string | null {
  const trouve = texte?.trim().match(/^\[gif:([A-Za-z0-9]{1,40})\]$/);
  return trouve ? trouve[1] : null;
}

// Relit la réponse de GIPHY (gifs/search, gifs/trending) sans lui faire confiance : on ne garde que des
// identifiants propres et des liens https vers GIPHY.
export function lireGifs(reponse: unknown): Gif[] {
  const data = (reponse as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  const gifs: Gif[] = [];
  for (const g of data) {
    const id = (g as { id?: unknown })?.id;
    if (!estIdGif(id)) continue;
    const titre = (g as { title?: unknown }).title;
    const images = (g as { images?: Record<string, { url?: unknown; webp?: unknown }> }).images;
    const choix = images?.fixed_width?.webp ?? images?.fixed_width?.url;
    const apercu = typeof choix === "string" && /^https:\/\/([a-z0-9]+\.)*giphy\.com\//.test(choix) ? choix : lienGif(id);
    gifs.push({ id, titre: typeof titre === "string" ? titre.slice(0, 100) : "", apercu });
  }
  return gifs;
}
