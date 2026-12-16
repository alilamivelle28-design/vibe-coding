-- Lot 19 : les annonces favorites (le cœur).
-- À coller une seule fois dans Supabase › SQL Editor, après 018_inscription_simple.sql.
-- Ne supprime rien et ne change AUCUNE règle RLS existante : on ajoute seulement une table.
--
-- Chaque étudiant peut mettre un cœur sur une annonce pour la retrouver plus tard (page « Mes favoris »).
-- Mes favoris sont à moi seul : personne d'autre (pas même l'auteur de l'annonce) ne voit qui a mis un cœur.
-- Aucune coordonnée n'est lue ici.

create table public.favoris (
  -- Un identifiant simple. Attention : PAS de clé primaire (etudiant, annonce) ; sinon l'API de Supabase voit
  -- favoris comme un pont entre annonces et profils_publics, et la liste des annonces (annonces + profils_publics)
  -- ne charge plus (« more than one relationship »). Constaté le 16/12, corrigé tout de suite.
  id uuid primary key default gen_random_uuid(),
  -- La personne qui enregistre : toujours la personne connectée.
  etudiant uuid not null default auth.uid() references public.profils_publics (id) on delete cascade,
  annonce uuid not null references public.annonces (id) on delete cascade,
  cree_le timestamptz not null default now(),
  -- Un seul cœur par annonce et par personne.
  unique (etudiant, annonce)
);

create index favoris_annonce_idx on public.favoris (annonce);

alter table public.favoris enable row level security;

-- Les visiteurs non connectés n'ont accès à rien.
revoke all on public.favoris from anon;
-- Les connectés écrivent seulement l'annonce (l'étudiant et la date sont remplis par la base). Pas de modification.
revoke all on public.favoris from authenticated;
grant select, delete on public.favoris to authenticated;
grant insert (annonce) on public.favoris to authenticated;

create policy "Je lis mes favoris"
  on public.favoris for select to authenticated
  using ((select auth.uid()) = etudiant);

create policy "J'ajoute mes favoris"
  on public.favoris for insert to authenticated
  with check ((select auth.uid()) = etudiant);

create policy "Je retire mes favoris"
  on public.favoris for delete to authenticated
  using ((select auth.uid()) = etudiant);
