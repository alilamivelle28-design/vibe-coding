-- Tests de 011_alternance.sql (Postgres local), après 001 à 010 et leurs tests (Alila = 1111…, Sam = 2222…).
\set ON_ERROR_STOP 0

\echo == par défaut personne n est en alternance, et les titres déjà écrits sont gardés
select count(*) filter (where alternance) as en_alternance, count(titre) as titres_gardes from public.profils_publics;

\echo == Alila connectée
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo -- se met en alternance avec entreprise et poste (UPDATE 1)
update public.profils_publics set alternance = true, alternance_entreprise = 'Agence Lumière', alternance_poste = 'Assistante vidéo' where id = '11111111-1111-1111-1111-111111111111';
\echo -- coordonnées dans l entreprise ou le poste (chacun doit ECHOUER)
update public.profils_publics set alternance_entreprise = 'rh@lumiere.fr' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set alternance_poste = 'voir www.lumiere.fr' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set alternance_poste = 'Tél 06 12 34 56 78' where id = '11111111-1111-1111-1111-111111111111';
\echo -- plus en alternance mais garde l entreprise (doit ECHOUER), puis efface tout (UPDATE 1)
update public.profils_publics set alternance = false where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set alternance = false, alternance_entreprise = null, alternance_poste = null where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set alternance = true, alternance_entreprise = 'Agence Lumière' where id = '11111111-1111-1111-1111-111111111111';
reset role;

\echo == Sam connecté : voit l alternance d Alila (1 ligne), ne peut pas la changer (UPDATE 0)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select alternance, alternance_entreprise from public.profils_publics where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set alternance_entreprise = 'Piraté' where id = '11111111-1111-1111-1111-111111111111';
reset role;
