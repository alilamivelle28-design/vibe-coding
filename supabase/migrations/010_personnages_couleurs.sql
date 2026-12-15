-- Trois couleurs de personnage en plus, relevées dans le CSS d'espub.org : jaune, caramel et rose.
-- À coller une seule fois dans Supabase › SQL Editor, après 009_accessoire.sql.
-- Ne supprime aucune donnée et ne change aucune règle RLS : on élargit seulement la liste autorisée
-- (les personnages déjà choisis restent valables).

alter table public.profils_publics drop constraint profils_publics_personnage_ok;
alter table public.profils_publics
  add constraint profils_publics_personnage_ok check (personnage in (
    'violet', 'prune', 'ciel', 'rouge', 'lavande', 'nuage', 'jaune', 'caramel', 'rose'
  ));
