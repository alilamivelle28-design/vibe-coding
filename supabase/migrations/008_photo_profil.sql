-- Photo de profil et personnage au choix.
-- À coller une seule fois dans Supabase › SQL Editor, après 007_profil_public.sql.
-- Ne supprime rien et ne change aucune règle RLS déjà validée.
--   - personnage : un des 6 personnages dessinés du site (une couleur), affiché quand il n'y a pas de photo ;
--   - photo : le chemin de la photo dans l'espace de stockage « photos », toujours dans MON dossier.
-- Les photos sont dans un espace PRIVÉ : seuls les étudiants connectés peuvent les voir (lien temporaire),
-- et chacun ne peut déposer, remplacer ou retirer que les fichiers de son propre dossier.

alter table public.profils_publics
  add column personnage text
    constraint profils_publics_personnage_ok check (personnage in (
      'violet', 'prune', 'ciel', 'rouge', 'lavande', 'nuage'
    )),
  add column photo text
    -- Le chemin commence forcément par mon identifiant : « <mon id>/<nom>.jpg ».
    constraint profils_publics_photo_ok check (
      photo ~ ('^' || id::text || '/[0-9A-Za-z_-]{1,60}\.(jpg|png|webp)$')
    );

grant update (personnage, photo) on public.profils_publics to authenticated;

-- L'espace de stockage des photos : privé, 2 Mo au plus, images seulement.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

-- Voulu : les photos de profil sont visibles par les étudiants connectés (comme le prénom). Jamais par les visiteurs.
create policy "Les connectés voient les photos de profil"
  on storage.objects for select to authenticated
  using (bucket_id = 'photos');

create policy "Je dépose ma photo dans mon dossier"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Je remplace ma photo dans mon dossier"
  on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Je retire ma photo de mon dossier"
  on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
