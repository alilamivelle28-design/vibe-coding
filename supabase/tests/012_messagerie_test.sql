-- Tests de 012_messagerie.sql (Postgres local), après 001 à 011 et leurs tests (Alila = 1111…, Sam = 2222…).
-- Après 003_demandes_test.sql : Sam a demandé « Shooting portrait » à Alila (ACCEPTÉE),
-- Alila a demandé « Site vitrine » à Sam (REFUSÉE).
\set ON_ERROR_STOP 0

-- Une 3e étudiante, Léa (3333…), qui demande le shooting d'Alila : demande EN ATTENTE.
insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'lea@mail-esd.com', '{"prenom":"Léa","nom":"Durand","telephone":"0699887766","adresse":"3 rue C"}');
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
insert into public.demandes (annonce, message) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Bonjour, je voudrais un portrait aussi !');
reset role;
-- Les identifiants des 3 demandes, lus en administrateur (Sam, demandeur, ne lit pas la table demandes).
select
  (select id from public.demandes where annonce = 'aaaaaaaa-0000-0000-0000-000000000001' and demandeur = '22222222-2222-2222-2222-222222222222') as id_acceptee,
  (select id from public.demandes where annonce = 'aaaaaaaa-0000-0000-0000-000000000002') as id_refusee,
  (select id from public.demandes where demandeur = '33333333-3333-3333-3333-333333333333') as id_attente
\gset
\set acceptee '''':id_acceptee''''
\set refusee '''':id_refusee''''
\set attente '''':id_attente''''

\echo == visiteur non connecté : tout doit ECHOUER
set role anon;
select * from public.messages;
select * from public.mes_conversations();
reset role;

\echo == Sam (demandeur, demande acceptée) écrit à Alila : INSERT 1
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into public.messages (demande, texte) values (:acceptee, '  Salut Alila, on se cale quand pour le shooting ?  ');
\echo -- doivent ECHOUER : message vide, trop long, au nom d Alila, déjà lu, dans la demande refusée
insert into public.messages (demande, texte) values (:acceptee, '   ');
insert into public.messages (demande, texte) values (:acceptee, repeat('a', 1001));
insert into public.messages (demande, auteur, texte) values (:acceptee, '11111111-1111-1111-1111-111111111111', 'Je parle à la place d Alila');
insert into public.messages (demande, texte, lu_le) values (:acceptee, 'Déjà lu ?', now());
insert into public.messages (demande, texte) values (:refusee, 'Je force la demande refusée');
\echo -- Sam voit 1 conversation (Alila, Shooting portrait), 0 non lu, sans e-mail ni téléphone
select titre, prenom, dernier_texte, non_lus from public.mes_conversations();
\echo -- Sam ne peut pas marquer son propre message comme lu (UPDATE 0), ni changer le texte (ECHEC), ni supprimer (ECHEC)
update public.messages set lu_le = now();
update public.messages set texte = 'Texte modifié';
delete from public.messages;
reset role;

\echo == Alila (destinataire) : 1 non lu, elle le lit, le marque comme lu (UPDATE 1) et répond
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select prenom, dernier_texte, non_lus from public.mes_conversations();
select texte from public.messages;
update public.messages set lu_le = now() where demande = :acceptee and lu_le is null;
insert into public.messages (demande, texte) values (:acceptee, 'Jeudi 18 h devant la bibliothèque ?');
select prenom, dernier_texte, non_lus from public.mes_conversations();
\echo -- Alila ne peut pas écrire dans la demande en attente de Léa, ni dans celle refusée (ECHEC x2)
insert into public.messages (demande, texte) values (:attente, 'Coucou Léa');
insert into public.messages (demande, texte) values (:refusee, 'Coucou Sam');
reset role;

\echo == Léa (demande en attente) : aucune conversation, ne lit rien, n écrit nulle part
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select count(*) as conversations_lea from public.mes_conversations();
select count(*) as messages_lus_par_lea from public.messages;
insert into public.messages (demande, texte) values (:acceptee, 'Je m incruste');
insert into public.messages (demande, texte) values (:attente, 'Je n attends pas la réponse');
update public.messages set lu_le = now();
reset role;

\echo == Sam : 1 non lu (la réponse d Alila)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select prenom, dernier_texte, non_lus from public.mes_conversations();
\echo -- les fonctions de préparation ne sont pas appelables (ECHEC)
select public.preparer_message();
reset role;

\echo == Alila accepte Léa : la conversation apparaît (vide) pour les deux
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.demandes set statut = 'acceptee' where demandeur = '33333333-3333-3333-3333-333333333333';
select prenom, titre, dernier_texte, non_lus from public.mes_conversations();
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select prenom, titre, dernier_texte, non_lus from public.mes_conversations();
\echo -- Léa ne lit toujours pas la conversation Sam–Alila (0 ligne)
select count(*) as messages_lus_par_lea from public.messages;
reset role;
