-- Événements de l'école : un administrateur publie les événements à venir et leurs tâches.
-- À coller une seule fois dans Supabase › SQL Editor, après 013_messagerie_demandes.sql.
-- Ne supprime rien et ne change AUCUNE règle RLS existante (annonces, demandes, profils, messages).
-- La table annonces reçoit seulement 3 colonnes, que les étudiants ne peuvent pas écrire.
--
-- Qui fait quoi (vérifié par la base, RLS) :
--   - tous les étudiants connectés lisent les événements et leurs tâches ;
--   - seuls les administrateurs créent, modifient et suppriment événements et tâches ;
--   - personne ne se désigne administrateur depuis le site : seulement par le SQL Editor
--     (voir supabase/seed/designer_administrateur.sql).
-- Chaque tâche publie automatiquement une annonce « Je cherche » au nom de l'administrateur,
-- sur le campus de l'événement. Elle est fermée (retirée du flux) quand la tâche est pourvue,
-- et supprimée avec la tâche.

-- 1. Les administrateurs ----------------------------------------------------------------------
create table public.administrateurs (
  utilisateur uuid primary key references public.profils_publics (id) on delete cascade,
  ajoute_le timestamptz not null default now()
);

alter table public.administrateurs enable row level security;
-- Personne ne lit ni n'écrit cette table depuis le site : seule la fonction est_admin() la consulte.
revoke all on public.administrateurs from anon, authenticated;

create function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.administrateurs where utilisateur = (select auth.uid()));
$$;

revoke execute on function public.est_admin() from public, anon;
grant execute on function public.est_admin() to authenticated;

-- 2. Les événements ---------------------------------------------------------------------------
create table public.evenements (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(btrim(titre)) between 3 and 100),
  description text not null check (char_length(btrim(description)) between 10 and 1500),
  debut date not null,
  fin date,
  horaires text check (char_length(horaires) <= 60),
  lieu text check (char_length(lieu) <= 150),
  -- Vide : l'événement concerne plusieurs campus.
  campus text constraint evenements_campus_autorise check (campus in (
    'paris', 'lyon', 'bordeaux', 'toulouse', 'nantes', 'lille', 'strasbourg'
  )),
  -- Lien vers la page de l'événement (par exemple sur espub.org).
  lien text check (lien ~ '^https://[^[:space:]]+$' and char_length(lien) <= 300),
  -- 'espub' : relevé sur le site de l'école (retirable d'un coup), 'admin' : saisi sur le site.
  source text not null default 'admin' check (source in ('admin', 'espub')),
  cree_par uuid default auth.uid() references public.profils_publics (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint evenements_dates check (fin is null or fin >= debut)
);

create index evenements_debut_idx on public.evenements (debut);

alter table public.evenements enable row level security;
revoke all on public.evenements from anon, authenticated;
grant select, delete on public.evenements to authenticated;
grant insert (titre, description, debut, fin, horaires, lieu, campus, lien) on public.evenements to authenticated;
grant update (titre, description, debut, fin, horaires, lieu, campus, lien) on public.evenements to authenticated;

create policy "Les connectés lisent les événements"
  on public.evenements for select to authenticated
  using (true);

create policy "Les admins créent les événements"
  on public.evenements for insert to authenticated
  with check ((select public.est_admin()) and cree_par = (select auth.uid()));

create policy "Les admins modifient les événements"
  on public.evenements for update to authenticated
  using ((select public.est_admin()))
  with check ((select public.est_admin()));

create policy "Les admins suppriment les événements"
  on public.evenements for delete to authenticated
  using ((select public.est_admin()));

create trigger dater_modification_evenement
  before update on public.evenements
  for each row execute function public.dater_modification();

-- 3. Les tâches d'un événement ----------------------------------------------------------------
create table public.taches_evenement (
  id uuid primary key default gen_random_uuid(),
  evenement uuid not null references public.evenements (id) on delete cascade,
  -- Mêmes limites que le titre d'une annonce, puisque la tâche devient une annonce.
  titre text not null check (char_length(btrim(titre)) between 3 and 80),
  description text not null check (char_length(btrim(description)) between 10 and 600),
  categorie text not null check (categorie in (
    'photo', 'video', 'graphisme', 'web', 'reseaux', 'redaction', 'evenementiel', 'marketing', 'ia', 'langues',
    'logement', 'covoiturage', 'materiel', 'coup_de_main', 'autre'
  )),
  remunere boolean not null default false,
  -- Pourvue : quelqu'un a été trouvé, l'annonce liée sort du flux.
  pourvue boolean not null default false,
  cree_par uuid not null default auth.uid() references public.profils_publics (id) on delete cascade,
  cree_le timestamptz not null default now()
);

create index taches_evenement_evenement_idx on public.taches_evenement (evenement);

alter table public.taches_evenement enable row level security;
revoke all on public.taches_evenement from anon, authenticated;
grant select, delete on public.taches_evenement to authenticated;
grant insert (evenement, titre, description, categorie, remunere) on public.taches_evenement to authenticated;
grant update (titre, description, categorie, remunere, pourvue) on public.taches_evenement to authenticated;

create policy "Les connectés lisent les tâches"
  on public.taches_evenement for select to authenticated
  using (true);

create policy "Les admins créent les tâches"
  on public.taches_evenement for insert to authenticated
  with check ((select public.est_admin()) and cree_par = (select auth.uid()));

create policy "Les admins modifient les tâches"
  on public.taches_evenement for update to authenticated
  using ((select public.est_admin()))
  with check ((select public.est_admin()));

create policy "Les admins suppriment les tâches"
  on public.taches_evenement for delete to authenticated
  using ((select public.est_admin()));

-- 4. Le lien entre une tâche et son annonce ---------------------------------------------------
-- Ces colonnes ne sont écrites que par la base (aucun droit d'écriture pour les étudiants).
alter table public.annonces
  add column tache uuid unique references public.taches_evenement (id) on delete cascade,
  add column evenement uuid references public.evenements (id) on delete cascade,
  add column cloturee boolean not null default false;

create index annonces_evenement_idx on public.annonces (evenement);

-- Texte de l'annonce : la description de la tâche, puis l'événement (titre, date, horaires, lieu).
create function public.texte_annonce_tache(t public.taches_evenement, e public.evenements)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(
    btrim(t.description) || E'\n\n' || 'Pour l''événement « ' || btrim(e.titre) || ' » : '
      || case when e.fin is null or e.fin = e.debut then 'le ' || to_char(e.debut, 'DD/MM/YYYY')
              else 'du ' || to_char(e.debut, 'DD/MM/YYYY') || ' au ' || to_char(e.fin, 'DD/MM/YYYY') end
      || coalesce(', ' || nullif(btrim(e.horaires), ''), '')
      || coalesce(', ' || nullif(btrim(e.lieu), ''), '')
      || '.',
    1000);
$$;

-- Crée ou met à jour l'annonce d'une tâche. Security definer : l'annonce est écrite par la base,
-- au nom de l'administrateur qui a créé la tâche.
create function public.publier_tache()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.evenements;
begin
  select * into e from public.evenements where id = new.evenement;
  if tg_op = 'UPDATE' and exists (select 1 from public.annonces where tache = new.id) then
    update public.annonces
      set categorie = new.categorie, titre = btrim(new.titre), description = public.texte_annonce_tache(new, e),
          remunere = new.remunere, campus = e.campus, cloturee = new.pourvue
      where tache = new.id;
  else
    insert into public.annonces (auteur, type, categorie, titre, description, remunere, campus, tache, evenement, cloturee)
      values (new.cree_par, 'cherche', new.categorie, btrim(new.titre), public.texte_annonce_tache(new, e),
              new.remunere, e.campus, new.id, new.evenement, new.pourvue);
  end if;
  return null;
end;
$$;

create trigger publier_tache
  after insert or update on public.taches_evenement
  for each row execute function public.publier_tache();

-- Quand l'événement change (date, lieu, campus…), ses annonces suivent.
create function public.mettre_a_jour_annonces_evenement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.annonces a
    set description = public.texte_annonce_tache(t, new), campus = new.campus
    from public.taches_evenement t
    where a.tache = t.id and t.evenement = new.id;
  return null;
end;
$$;

create trigger mettre_a_jour_annonces_evenement
  after update on public.evenements
  for each row execute function public.mettre_a_jour_annonces_evenement();

-- 5. Verrouillage, comme 004 -------------------------------------------------------------------
revoke truncate, trigger, references on public.evenements, public.taches_evenement from anon, authenticated;
revoke execute on function public.publier_tache() from public, anon, authenticated;
revoke execute on function public.mettre_a_jour_annonces_evenement() from public, anon, authenticated;
revoke execute on function public.texte_annonce_tache(public.taches_evenement, public.evenements) from public, anon, authenticated;
