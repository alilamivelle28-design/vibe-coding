-- Tests de 017_mes_missions.sql (Postgres local), après 001 à 016 et leurs tests.
-- À la fin de 016 : Alila (1111…) a rempli 3 missions photo (badge or).
\set ON_ERROR_STOP 0

\echo == visiteur non connecté (anon) : doit ECHOUER
set role anon;
select * from public.mes_missions_par_categorie();
reset role;

\echo == Alila : ses missions par catégorie (photo, 3)
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select * from public.mes_missions_par_categorie();

\echo == Léa (3333…) : aucune mission remplie, 0 ligne
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select count(*) as lignes from public.mes_missions_par_categorie();
reset role;
