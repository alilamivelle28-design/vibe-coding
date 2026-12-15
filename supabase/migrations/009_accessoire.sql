-- Un accessoire pour le personnage (couronne, baguette magique…), combinable avec sa couleur.
-- À coller une seule fois dans Supabase › SQL Editor, après 008_photo_profil.sql.
-- Ne supprime rien et ne change aucune règle RLS : la règle « Je modifie seulement mon prénom » (001)
-- vérifie toujours que c'est MA ligne. Vide = pas d'accessoire.

alter table public.profils_publics
  add column accessoire text
    constraint profils_publics_accessoire_ok check (accessoire in (
      'couronne', 'baguette', 'chapeau', 'lunettes', 'noeud', 'fleur'
    ));

grant update (accessoire) on public.profils_publics to authenticated;
