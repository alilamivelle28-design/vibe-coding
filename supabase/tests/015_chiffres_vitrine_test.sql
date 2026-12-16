-- Tests de 015_chiffres_vitrine.sql (Postgres local), après 001 à 014 et leurs tests.
\set ON_ERROR_STOP 0

\echo == visiteur non connecté (anon) : les deux nombres, rien d autre
set role anon;
\echo -- chiffres_vitrine() : une ligne (annonces, etudiants) attendue
select * from public.chiffres_vitrine();
\echo -- les tables restent fermées : doit ECHOUER
select titre from public.annonces;
select prenom from public.profils_publics;
reset role;

\echo == les nombres correspondent à la base (t attendu deux fois)
select (select annonces from public.chiffres_vitrine()) = (select count(*) from public.annonces where not cloturee);
select (select etudiants from public.chiffres_vitrine()) = (select count(*) from public.profils_publics);

