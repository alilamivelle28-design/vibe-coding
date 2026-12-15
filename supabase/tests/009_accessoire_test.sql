-- Tests de 009_accessoire.sql (Postgres local), après mock, mock_storage, 001 à 008 et leurs tests (Alila = 1111…, Sam = 2222…).
\set ON_ERROR_STOP 0

\echo == Alila connectée : met une couronne (UPDATE 1), un accessoire inconnu (doit ECHOUER), puis aucun (UPDATE 1)
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set accessoire = 'couronne' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set accessoire = 'sabre' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set accessoire = null where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set accessoire = 'baguette' where id = '11111111-1111-1111-1111-111111111111';
reset role;

\echo == Sam connecté : voit la baguette d Alila (1 ligne), ne peut pas la changer (UPDATE 0)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select personnage, accessoire from public.profils_publics where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set accessoire = 'chapeau' where id = '11111111-1111-1111-1111-111111111111';
reset role;

\echo == visiteur non connecté (anon) : lecture refusée (doit ECHOUER)
set role anon;
select accessoire from public.profils_publics;
reset role;
