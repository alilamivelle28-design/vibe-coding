import type { Annonce } from "./CarteAnnonce";
import { liensPhotos } from "./liensPhotos";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Les photos de profil sont dans un espace privé : pour les afficher sur les annonces, on crée des liens
// temporaires (1 h), tous d'un coup, côté serveur et pour un étudiant connecté. Sans photo, ou si le lien
// échoue, l'annonce garde le personnage de l'auteur.
export async function ajouterPhotos(supabase: Supabase, annonces: Annonce[]): Promise<Annonce[]> {
  const liens = await liensPhotos(supabase, annonces.map((a) => a.profils_publics?.photo));
  return annonces.map((a) => ({ ...a, lienPhoto: liens.get(a.profils_publics?.photo ?? "") ?? null }));
}
