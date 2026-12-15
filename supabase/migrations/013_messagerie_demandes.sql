-- Messagerie : la demande de contact apparaît dès son envoi, même avant la réponse.
-- À coller une seule fois dans Supabase › SQL Editor, après 012_messagerie.sql.
-- Ne change AUCUNE règle RLS : on ne peut toujours écrire qu'après acceptation (table messages, 012).
-- Seule la fonction mes_conversations() est remplacée : elle renvoie aussi les demandes en attente (et,
-- pour l'auteur de l'annonce, celles qu'il a refusées), avec leur statut et le message de la demande.
-- Comme dans mes_demandes_envoyees() (003), le demandeur ne voit jamais un refus : il reste « en attente ».
-- Toujours aucune coordonnée (ni e-mail, ni téléphone, ni nom, ni adresse).

drop function public.mes_conversations();

create function public.mes_conversations()
returns table (
  id uuid, annonce uuid, titre text,
  autre uuid, prenom text, personnage text, accessoire text, photo text,
  statut text, je_demande boolean, demande_texte text, demande_le timestamptz,
  dernier_texte text, dernier_auteur uuid, dernier_le timestamptz, non_lus integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.annonce, a.titre,
    pp.id, pp.prenom, pp.personnage, pp.accessoire, pp.photo,
    -- Le demandeur ne sait pas qu'une demande a été refusée.
    case when d.demandeur = (select auth.uid()) and d.statut = 'refusee' then 'en_attente' else d.statut end,
    d.demandeur = (select auth.uid()),
    d.message, d.cree_le,
    m.texte, m.auteur, coalesce(m.cree_le, d.repondu_le, d.cree_le),
    -- Non lus : les messages reçus pas encore lus, plus 1 pour une demande reçue qui attend ma réponse.
    (select count(*)::integer from public.messages n
      where n.demande = d.id and n.auteur <> (select auth.uid()) and n.lu_le is null)
      + case when d.destinataire = (select auth.uid()) and d.statut = 'en_attente' then 1 else 0 end
  from public.demandes d
  join public.annonces a on a.id = d.annonce
  join public.profils_publics pp
    on pp.id = case when d.demandeur = (select auth.uid()) then d.destinataire else d.demandeur end
  left join lateral (
    select x.texte, x.auteur, x.cree_le from public.messages x
    where x.demande = d.id order by x.cree_le desc limit 1
  ) m on true
  where (select auth.uid()) in (d.demandeur, d.destinataire)
  order by coalesce(m.cree_le, d.repondu_le, d.cree_le) desc;
$$;

revoke all on function public.mes_conversations() from public, anon;
grant execute on function public.mes_conversations() to authenticated;
