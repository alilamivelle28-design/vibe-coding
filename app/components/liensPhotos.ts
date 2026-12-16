import { gifDuChemin, lienGifFixe, memeLocalDuChemin } from "@/lib/giphy";

import type { SupabaseClient } from "@supabase/supabase-js";

// Les liens des pdp, tous d'un coup : une pdp GIF pointe vers son image fixe chez GIPHY (lib/giphy.ts), une vraie photo est dans un
// espace privé et reçoit un lien temporaire (1 h), seulement pour un étudiant connecté.
export async function liensPhotos(supabase: Pick<SupabaseClient, "storage">, tous: (string | null | undefined)[]): Promise<Map<string, string>> {
  const liens = new Map<string, string>();
  const chemins: string[] = [];
  for (const chemin of new Set(tous)) {
    if (!chemin) continue;
    const gif = gifDuChemin(chemin);
    const local = memeLocalDuChemin(chemin);
    if (gif) liens.set(chemin, lienGifFixe(gif));
    else if (local) liens.set(chemin, local);
    else chemins.push(chemin);
  }
  if (chemins.length) {
    const { data } = await supabase.storage.from("photos").createSignedUrls(chemins, 3600);
    for (const l of data ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }
  return liens;
}
