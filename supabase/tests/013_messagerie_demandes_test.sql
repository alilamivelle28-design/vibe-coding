-- Tests de 013_messagerie_demandes.sql (Postgres local), après 001 à 012 et leurs tests
-- (Alila = 1111…, Sam = 2222…, Léa = 3333…). État après 012 : Sam → Alila acceptée (avec messages),
-- Alila → Sam refusée, Léa → Alila acceptée (vide).
\set ON_ERROR_STOP 0

-- Une 4e étudiante, Nina (4444…), demande le site de Sam : demande EN ATTENTE.
insert into auth.users (id, email, raw_user_meta_data) values ('44444444-4444-4444-4444-444444444444', 'nina@mail-esd.com', '{"prenom":"Nina","nom":"Petit","telephone":"0655443322","adresse":"4 rue D"}');
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
insert into public.demandes (annonce, message) values ('aaaaaaaa-0000-0000-0000-000000000002', 'Bonjour Sam, ton offre de site m intéresse !');
reset role;

\echo == visiteur : ECHEC
set role anon;
select * from public.mes_conversations();
reset role;

\echo == Nina (demandeuse) : 1 conversation EN ATTENTE avec Sam, son message, 0 non lu, sans coordonnées
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select prenom, titre, statut, je_demande, demande_texte, non_lus from public.mes_conversations();
\echo -- elle ne peut toujours pas écrire (ECHEC)
insert into public.messages (demande, texte) select id, 'Tu as vu ma demande ?' from public.mes_conversations();
reset role;

\echo == Sam : la demande de Nina (en attente, 1 non lu), la conversation avec Alila (acceptée), le refus d Alila (refusee, côté destinataire)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select prenom, titre, statut, je_demande, non_lus from public.mes_conversations() order by prenom, titre;
\echo -- Sam ne peut pas écrire à Nina avant d accepter (ECHEC)
insert into public.messages (demande, texte) select id, 'Salut Nina' from public.mes_conversations() where prenom = 'Nina';
reset role;

\echo == Alila (demandeuse refusée par Sam) : voit « en_attente », jamais « refusee »
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select prenom, titre, statut, je_demande from public.mes_conversations() order by prenom;
reset role;

\echo == Sam accepte Nina : elle passe acceptée, plus de non lu, et Nina peut écrire (INSERT 1)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
update public.demandes set statut = 'acceptee' where demandeur = '44444444-4444-4444-4444-444444444444';
select prenom, statut, non_lus from public.mes_conversations() where prenom = 'Nina';
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
insert into public.messages (demande, texte) select id, 'Merci Sam !' from public.mes_conversations();
select prenom, statut, dernier_texte from public.mes_conversations();
reset role;
