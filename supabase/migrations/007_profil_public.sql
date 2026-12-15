-- Profil public, façon LinkedIn : un titre, la formation, le campus, un « à propos » et des expériences.
-- À coller une seule fois dans Supabase › SQL Editor, après 006_campus.sql.
-- Ne supprime rien et ne change aucune règle RLS déjà validée :
--   - les nouvelles colonnes vont dans profils_publics, déjà lisible par les seuls étudiants connectés
--     (et modifiable seulement par la personne elle-même, règle « Je modifie seulement mon prénom » de 001) ;
--   - les expériences ont leur propre table, avec les mêmes règles que les compétences (005).
-- Règle d'or n°1 : jamais de coordonnées dans ces champs publics. La base refuse un e-mail (@),
-- un lien (http://, www.) ou un numéro de 9 chiffres ou plus (téléphone), même si on contourne le site.

-- 1. Les champs publics du profil (tous facultatifs : vides tant que l'étudiant ne les remplit pas).
alter table public.profils_publics
  add column titre text
    constraint profils_publics_titre_ok check (
      char_length(btrim(titre)) between 2 and 100
      and titre !~ '@' and titre !~* '(https?://|www\.)' and titre !~ '[0-9]([[:space:].-]?[0-9]){8,}'
    ),
  add column formation text
    constraint profils_publics_formation_ok check (
      char_length(btrim(formation)) between 2 and 100
      and formation !~ '@' and formation !~* '(https?://|www\.)' and formation !~ '[0-9]([[:space:].-]?[0-9]){8,}'
    ),
  add column campus text
    constraint profils_publics_campus_ok check (campus in (
      'paris', 'lyon', 'bordeaux', 'toulouse', 'nantes', 'lille', 'strasbourg'
    )),
  add column a_propos text
    constraint profils_publics_a_propos_ok check (
      char_length(btrim(a_propos)) between 10 and 800
      and a_propos !~ '@' and a_propos !~* '(https?://|www\.)' and a_propos !~ '[0-9]([[:space:].-]?[0-9]){8,}'
    );

-- La personne connectée peut modifier ces colonnes de SA ligne (la règle RLS de 001 vérifie que c'est la sienne).
grant update (titre, formation, campus, a_propos) on public.profils_publics to authenticated;

-- 2. Les expériences (stage, alternance, job, projet, association…).
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  -- Le propriétaire est toujours la personne connectée : la valeur par défaut le remplit, la règle d'insertion le vérifie.
  utilisateur uuid not null default auth.uid() references public.profils_publics (id) on delete cascade,
  intitule text not null check (
    char_length(btrim(intitule)) between 2 and 80
    and intitule !~ '@' and intitule !~* '(https?://|www\.)' and intitule !~ '[0-9]([[:space:].-]?[0-9]){8,}'
  ),
  structure text check (
    char_length(btrim(structure)) between 2 and 80
    and structure !~ '@' and structure !~* '(https?://|www\.)' and structure !~ '[0-9]([[:space:].-]?[0-9]){8,}'
  ),
  periode text check (
    char_length(btrim(periode)) between 2 and 40
    and periode !~ '@' and periode !~* '(https?://|www\.)'
  ),
  description text check (
    char_length(btrim(description)) between 2 and 400
    and description !~ '@' and description !~* '(https?://|www\.)' and description !~ '[0-9]([[:space:].-]?[0-9]){8,}'
  ),
  cree_le timestamptz not null default now()
);

create index experiences_utilisateur_idx on public.experiences (utilisateur);

alter table public.experiences enable row level security;

-- Les visiteurs non connectés n'ont accès à rien.
revoke all on public.experiences from anon;
-- Les connectés lisent, ajoutent, modifient (seulement le texte) et suppriment.
revoke all on public.experiences from authenticated;
grant select, delete on public.experiences to authenticated;
grant insert (intitule, structure, periode, description) on public.experiences to authenticated;
grant update (intitule, structure, periode, description) on public.experiences to authenticated;

-- Voulu : les expériences sont publiques pour les étudiants connectés, comme les compétences (pas de coordonnées dedans).
create policy "Les connectés lisent les expériences"
  on public.experiences for select to authenticated
  using (true);

create policy "J'ajoute mes expériences"
  on public.experiences for insert to authenticated
  with check ((select auth.uid()) = utilisateur);

create policy "Je modifie mes expériences"
  on public.experiences for update to authenticated
  using ((select auth.uid()) = utilisateur)
  with check ((select auth.uid()) = utilisateur);

create policy "Je supprime mes expériences"
  on public.experiences for delete to authenticated
  using ((select auth.uid()) = utilisateur);

-- 10 expériences au plus par personne, même en contournant le site.
create function public.limiter_experiences()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.experiences where utilisateur = new.utilisateur) >= 10 then
    raise exception 'Pas plus de 10 expériences.';
  end if;
  return new;
end;
$$;

create trigger limiter_experiences
  before insert on public.experiences
  for each row execute function public.limiter_experiences();

revoke execute on function public.limiter_experiences() from public, anon, authenticated;
