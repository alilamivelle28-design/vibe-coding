-- Messagerie : une conversation par demande de contact ACCEPTÉE.
-- À coller une seule fois dans Supabase › SQL Editor, après 011_alternance.sql.
-- Ne supprime rien et ne change aucune règle RLS déjà validée (demandes, profils, annonces).
-- Règle d'or n°3 : une conversation n'est lisible que par ses deux participants.
--   - pas de demande acceptée = pas de conversation (en attente ou refusée : rien ne passe) ;
--   - la liste des conversations ne donne que des infos publiques (prénom, pdp, titre de l'annonce),
--     jamais l'e-mail, le téléphone, le nom ni l'adresse.

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  -- La conversation, c'est la demande acceptée.
  demande uuid not null references public.demandes (id) on delete cascade,
  -- L'auteur est toujours la personne connectée : la valeur par défaut le remplit, la règle d'insertion le vérifie.
  auteur uuid not null default auth.uid() references public.profils_publics (id) on delete cascade,
  texte text not null check (char_length(btrim(texte)) between 1 and 1000),
  cree_le timestamptz not null default now(),
  -- Rempli quand l'autre personne a ouvert la conversation (pour la pastille des non lus).
  lu_le timestamptz
);

create index messages_demande_idx on public.messages (demande, cree_le);
create index messages_non_lus_idx on public.messages (demande) where lu_le is null;

alter table public.messages enable row level security;

-- Suis-je l'un des deux participants d'une demande acceptée ?
-- (security definer : le demandeur ne lit pas la table demandes directement, voir 003.)
create function public.est_participant(id_demande uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.demandes d
    where d.id = id_demande
      and d.statut = 'acceptee'
      and (select auth.uid()) in (d.demandeur, d.destinataire)
  );
$$;

revoke all on function public.est_participant(uuid) from public, anon;
grant execute on function public.est_participant(uuid) to authenticated;

-- Les visiteurs n'ont accès à rien. Les connectés lisent, écrivent (demande + texte) et marquent comme lu.
-- Personne ne modifie ni ne supprime un message.
revoke all on public.messages from anon;
revoke all on public.messages from authenticated;
grant select on public.messages to authenticated;
grant insert (demande, texte) on public.messages to authenticated;
grant update (lu_le) on public.messages to authenticated;

create policy "Je lis mes conversations"
  on public.messages for select to authenticated
  using (public.est_participant(demande));

create policy "J'écris dans mes conversations, en mon nom"
  on public.messages for insert to authenticated
  with check ((select auth.uid()) = auteur and public.est_participant(demande));

-- Je marque comme lus seulement les messages que l'autre m'a envoyés.
create policy "Je marque comme lus les messages reçus"
  on public.messages for update to authenticated
  using (public.est_participant(demande) and auteur <> (select auth.uid()))
  with check (public.est_participant(demande) and auteur <> (select auth.uid()));

-- Avant chaque message : l'heure est celle de la base, et un message neuf n'est jamais déjà lu.
create function public.preparer_message()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.cree_le := now();
  new.lu_le := null;
  new.texte := btrim(new.texte);
  return new;
end;
$$;

create trigger preparer_message
  before insert on public.messages
  for each row execute function public.preparer_message();

revoke execute on function public.preparer_message() from public, anon, authenticated;

-- Mes conversations, la plus récente en premier : l'autre personne (champs PUBLICS seulement),
-- l'annonce liée, le dernier message et le nombre de messages non lus.
create function public.mes_conversations()
returns table (
  id uuid, annonce uuid, titre text,
  autre uuid, prenom text, personnage text, accessoire text, photo text,
  dernier_texte text, dernier_auteur uuid, dernier_le timestamptz, non_lus integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.annonce, a.titre,
    pp.id, pp.prenom, pp.personnage, pp.accessoire, pp.photo,
    m.texte, m.auteur, coalesce(m.cree_le, d.repondu_le, d.cree_le),
    (select count(*)::integer from public.messages n
      where n.demande = d.id and n.auteur <> (select auth.uid()) and n.lu_le is null)
  from public.demandes d
  join public.annonces a on a.id = d.annonce
  join public.profils_publics pp
    on pp.id = case when d.demandeur = (select auth.uid()) then d.destinataire else d.demandeur end
  left join lateral (
    select x.texte, x.auteur, x.cree_le from public.messages x
    where x.demande = d.id order by x.cree_le desc limit 1
  ) m on true
  where d.statut = 'acceptee'
    and (select auth.uid()) in (d.demandeur, d.destinataire)
  order by coalesce(m.cree_le, d.repondu_le, d.cree_le) desc;
$$;

revoke all on function public.mes_conversations() from public, anon;
grant execute on function public.mes_conversations() to authenticated;

-- Temps réel : les nouveaux messages arrivent sans recharger la page (la RLS ci-dessus s'applique aussi).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
