-- Tests de 010_personnages_couleurs.sql (Postgres local), après 001 à 009 et leurs tests (Alila = 1111…).
\set ON_ERROR_STOP 0

\echo == le personnage déjà choisi par Alila reste valable (ciel attendu)
select personnage from public.profils_publics where id = '11111111-1111-1111-1111-111111111111';

\echo == Alila choisit le jaune (UPDATE 1), puis une couleur inconnue (doit ECHOUER)
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set personnage = 'jaune' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set personnage = 'turquoise' where id = '11111111-1111-1111-1111-111111111111';
reset role;
