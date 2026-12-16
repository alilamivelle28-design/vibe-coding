import { CAMPUS, type Campus } from "@/lib/annonces";
import { classerCampus, type LigneClassement, type TopCampus } from "@/lib/notes";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Le classement des campus (accueil : podium ; page Classement : onglet « Campus »).
// Calculé à partir du classement « missions » de chaque campus (016_notes.sql) : seulement des données publiques.
// Renvoie aussi, pour chaque campus, ses étudiants classés (top 10) et des liens temporaires vers les photos.
export async function chargerTopCampus(supabase: Supabase) {
  const campus = Object.keys(CAMPUS) as Campus[];
  const reponses = await Promise.all(campus.map((c) => supabase.rpc("classement", { critere: "missions", campus_choisi: c })));
  const parCampus = campus.map((c, i) => [c, (reponses[i].data ?? []) as LigneClassement[]] as [Campus, LigneClassement[]]);
  const top: TopCampus<Campus>[] = classerCampus(parCampus);
  const etudiants = new Map(parCampus);

  const chemins = [...new Set([...etudiants.values()].flat().map((l) => l.photo).filter((c): c is string => !!c))];
  const liens = new Map<string, string>();
  if (chemins.length) {
    const { data: signes } = await supabase.storage.from("photos").createSignedUrls(chemins, 3600);
    for (const l of signes ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }
  return {
    top,
    etudiants,
    erreur: reponses.some((r) => r.error),
    lienPhoto: (chemin: string | null) => (chemin ? (liens.get(chemin) ?? null) : null),
  };
}
