-- Lot 17 : la jauge « ce que tu y gagnes » des annonces.
-- À coller une seule fois dans Supabase › SQL Editor, après 016_notes.sql.
-- Une seule fonction, en lecture : MES missions remplies, par catégorie (même celles sous 3,
-- que badges_profil ne montre pas). Elle ne parle que de la personne connectée : rien sur les autres.
-- Aucune table ni règle RLS modifiée.

create function public.mes_missions_par_categorie()
returns table (categorie text, missions integer)
language sql
stable
security definer
set search_path = ''
as $$
  select r.categorie, count(*)::integer
  from public.missions_remplies() r
  where r.personne = (select auth.uid())
  group by r.categorie
  order by r.categorie;
$$;

revoke all on function public.mes_missions_par_categorie() from public, anon;
grant execute on function public.mes_missions_par_categorie() to authenticated;
