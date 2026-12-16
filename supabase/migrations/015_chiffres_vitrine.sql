-- Page d'arrivée : les vrais chiffres du site, visibles aussi par les visiteurs non connectés.
-- À coller une seule fois dans Supabase › SQL Editor, après 014_evenements.sql.
-- Ne change AUCUNE règle RLS et n'efface rien : les visiteurs ne lisent toujours aucune table.
-- Seule une fonction est ajoutée. Elle ne renvoie que deux nombres (aucun prénom, aucune annonce,
-- aucune coordonnée) : le nombre d'annonces en ligne et le nombre d'étudiants inscrits.

create function public.chiffres_vitrine()
returns table (annonces integer, etudiants integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::integer from public.annonces where not cloturee),
    (select count(*)::integer from public.profils_publics);
$$;

revoke all on function public.chiffres_vitrine() from public;
grant execute on function public.chiffres_vitrine() to anon, authenticated;
