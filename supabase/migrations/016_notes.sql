-- Notes en étoiles, commentaire court, badges et classements.
-- À coller une seule fois dans Supabase › SQL Editor, après 015_chiffres_vitrine.sql (ou après 014_evenements.sql si 015 n'est pas encore collée : elles sont indépendantes).
-- Ne supprime rien et ne change AUCUNE règle RLS existante : on ajoute une colonne, une table et des fonctions.
--
-- Une « mission » = une demande de contact acceptée, puis marquée « terminée » par l'un des deux.
-- Elle compte pour la personne qui a rendu le service : l'auteur d'une annonce « Je propose »,
-- ou la personne qui a répondu à une annonce « Je cherche ».
-- Une fois la mission terminée, chacun des deux peut noter l'autre (1 à 5 étoiles, commentaire facultatif
-- de 140 caractères), une seule fois. Personne ne voit qui a mis quelle note : les fonctions publiques
-- ne renvoient jamais l'auteur d'une note. Aucune coordonnée n'est lue ici.

-- 1. La date de fin de mission (écrite seulement par terminer_mission()).
alter table public.demandes add column terminee_le timestamptz;

-- 2. Les notes.
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  demande uuid not null references public.demandes (id) on delete cascade,
  -- La personne qui note : toujours la personne connectée.
  auteur uuid not null default auth.uid() references public.profils_publics (id) on delete cascade,
  -- La personne notée : remplie par la base (l'autre participant), jamais par le site.
  cible uuid not null references public.profils_publics (id) on delete cascade,
  etoiles smallint not null check (etoiles between 1 and 5),
  commentaire text check (commentaire is null or char_length(commentaire) between 1 and 140),
  cree_le timestamptz not null default now(),
  -- Une seule note par mission et par personne.
  unique (demande, auteur)
);

create index notes_cible_idx on public.notes (cible);

alter table public.notes enable row level security;

revoke all on public.notes from anon;
revoke all on public.notes from authenticated;
-- On écrit seulement la mission, les étoiles et le commentaire. Pas de modification ni de suppression.
grant insert (demande, etoiles, commentaire) on public.notes to authenticated;
grant select on public.notes to authenticated;

create policy "Je note en mon nom"
  on public.notes for insert to authenticated
  with check ((select auth.uid()) = auteur);

-- Lecture directe : seulement les notes que j'ai données. Les notes reçues passent par avis_profil(), sans auteur.
create policy "Je lis les notes que j'ai données"
  on public.notes for select to authenticated
  using ((select auth.uid()) = auteur);

-- Avant chaque note : vérifier que je suis l'un des deux participants d'une mission terminée,
-- remplir la personne notée (l'autre), et nettoyer le commentaire.
create function public.preparer_note()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
begin
  select x.demandeur, x.destinataire, x.statut, x.terminee_le into d
  from public.demandes x where x.id = new.demande;
  if d is null or new.auteur not in (d.demandeur, d.destinataire) then
    raise exception 'Mission introuvable';
  end if;
  if d.statut <> 'acceptee' or d.terminee_le is null then
    raise exception 'La mission doit être terminée avant de noter';
  end if;
  new.cible := case when new.auteur = d.demandeur then d.destinataire else d.demandeur end;
  new.commentaire := nullif(btrim(new.commentaire), '');
  new.cree_le := now();
  return new;
end;
$$;

create trigger preparer_note
  before insert on public.notes
  for each row execute function public.preparer_note();

revoke all on function public.preparer_note() from public, anon, authenticated;

-- 3. Terminer une mission : l'un des deux participants, une fois la demande acceptée.
create function public.terminer_mission(mission uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.demandes d
    where d.id = mission and d.statut = 'acceptee'
      and (select auth.uid()) in (d.demandeur, d.destinataire)
  ) then
    raise exception 'Mission introuvable';
  end if;
  update public.demandes set terminee_le = now() where id = mission and terminee_le is null;
end;
$$;

-- 4. Où en est la mission d'une conversation (pour moi seulement) : terminée ou non, ma note si je l'ai donnée.
create function public.etat_mission(mission uuid)
returns table (terminee_le timestamptz, categorie text, je_rends_service boolean, mes_etoiles smallint, mon_commentaire text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.terminee_le, a.categorie,
    (select auth.uid()) = case when a.type = 'propose' then d.destinataire else d.demandeur end,
    n.etoiles, n.commentaire
  from public.demandes d
  join public.annonces a on a.id = d.annonce
  left join public.notes n on n.demande = d.id and n.auteur = (select auth.uid())
  where d.id = mission and d.statut = 'acceptee'
    and (select auth.uid()) in (d.demandeur, d.destinataire);
$$;

-- 5. Les missions remplies (une ligne par mission terminée, avec la personne qui a rendu le service).
--    Fonction interne : jamais appelée directement par le site.
create function public.missions_remplies()
returns table (demande uuid, personne uuid, categorie text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, case when a.type = 'propose' then d.destinataire else d.demandeur end, a.categorie
  from public.demandes d
  join public.annonces a on a.id = d.annonce
  where d.statut = 'acceptee' and d.terminee_le is not null;
$$;

revoke all on function public.missions_remplies() from public, anon, authenticated;

-- 6. Le résumé d'un profil : moyenne, nombre de notes, missions remplies.
create function public.stats_profil(profil_id uuid)
returns table (moyenne numeric, nb_notes integer, nb_missions integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select round(avg(n.etoiles), 1) from public.notes n where n.cible = profil_id),
    (select count(*)::integer from public.notes n where n.cible = profil_id),
    (select count(*)::integer from public.missions_remplies() m where m.personne = profil_id);
$$;

-- 7. Les avis reçus par une personne : étoiles, commentaire, catégorie, date. JAMAIS l'auteur.
create function public.avis_profil(profil_id uuid)
returns table (etoiles smallint, commentaire text, categorie text, cree_le timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select n.etoiles, n.commentaire, a.categorie, n.cree_le
  from public.notes n
  join public.demandes d on d.id = n.demande
  join public.annonces a on a.id = d.annonce
  where n.cible = profil_id
  order by n.cree_le desc
  limit 20;
$$;

-- 8. Les badges : un par catégorie où la personne a rempli au moins 3 missions.
--    Le niveau dépend de la moyenne des notes reçues dans cette catégorie :
--    or (4,5 et plus), argent (3,5 et plus), bronze (en dessous, ou pas encore de note).
create function public.badges_profil(profil_id uuid)
returns table (categorie text, missions integer, moyenne numeric, niveau text)
language sql
stable
security definer
set search_path = ''
as $$
  with m as (
    select r.categorie, count(*)::integer as missions
    from public.missions_remplies() r
    where r.personne = profil_id
    group by r.categorie
    having count(*) >= 3
  ), n as (
    select a.categorie, avg(x.etoiles) as moyenne
    from public.notes x
    join public.demandes d on d.id = x.demande
    join public.annonces a on a.id = d.annonce
    where x.cible = profil_id
    group by a.categorie
  )
  select m.categorie, m.missions, round(n.moyenne, 1),
    case when n.moyenne >= 4.5 then 'or' when n.moyenne >= 3.5 then 'argent' else 'bronze' end
  from m left join n on n.categorie = m.categorie
  order by m.missions desc, n.moyenne desc nulls last, m.categorie;
$$;

-- 9. Les classements (top 10), pour tous les campus (campus vide) ou un seul (campus du profil).
--    critere = 'notes' : les mieux notés, avec au moins 3 notes.
--    critere = 'missions' : le plus de missions remplies.
create function public.classement(critere text, campus_choisi text default null)
returns table (
  rang integer, id uuid, prenom text, personnage text, accessoire text, photo text, campus text,
  moyenne numeric, nb_notes integer, nb_missions integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if critere not in ('notes', 'missions') then
    raise exception 'Classement inconnu';
  end if;
  return query
  with m as (
    select r.personne, count(*)::integer as n from public.missions_remplies() r group by r.personne
  ), n as (
    select x.cible as personne, avg(x.etoiles) as moy, count(*)::integer as n from public.notes x group by x.cible
  ), base as (
    select p.id, p.prenom, p.personnage, p.accessoire, p.photo, p.campus,
      n.moy, coalesce(n.n, 0) as nb_notes, coalesce(m.n, 0) as nb_missions
    from public.profils_publics p
    left join m on m.personne = p.id
    left join n on n.personne = p.id
    where (campus_choisi is null or p.campus = campus_choisi)
      and case when critere = 'notes' then coalesce(n.n, 0) >= 3 else coalesce(m.n, 0) > 0 end
  )
  select
    (row_number() over (order by
      case when critere = 'notes' then b.moy end desc nulls last,
      case when critere = 'notes' then b.nb_notes end desc nulls last,
      b.nb_missions desc, b.moy desc nulls last, b.prenom))::integer,
    b.id, b.prenom, b.personnage, b.accessoire, b.photo, b.campus,
    round(b.moy, 1), b.nb_notes, b.nb_missions
  from base b
  order by 1
  limit 10;
end;
$$;

revoke all on function public.terminer_mission(uuid) from public, anon;
revoke all on function public.etat_mission(uuid) from public, anon;
revoke all on function public.stats_profil(uuid) from public, anon;
revoke all on function public.avis_profil(uuid) from public, anon;
revoke all on function public.badges_profil(uuid) from public, anon;
revoke all on function public.classement(text, text) from public, anon;
grant execute on function public.terminer_mission(uuid) to authenticated;
grant execute on function public.etat_mission(uuid) to authenticated;
grant execute on function public.stats_profil(uuid) to authenticated;
grant execute on function public.avis_profil(uuid) to authenticated;
grant execute on function public.badges_profil(uuid) to authenticated;
grant execute on function public.classement(text, text) to authenticated;
