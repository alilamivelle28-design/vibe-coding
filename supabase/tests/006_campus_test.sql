-- Tests de 006_campus.sql (Postgres local), après mock, 001 à 005 et leurs tests (Alila = 1111…, Sam = 2222…).
\set ON_ERROR_STOP 0

\echo == les annonces déjà publiées n ont pas de campus (0 ligne avec un campus attendu)
select count(*) as avec_campus from public.annonces where campus is not null;

\echo == visiteur non connecté (anon) : lecture et publication doivent ECHOUER
set role anon;
select campus from public.annonces;
insert into public.annonces (type, categorie, titre, description, campus) values ('propose', 'photo', 'Pirate', 'Une annonce anonyme', 'paris');
reset role;

\echo == Alila connectée
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo -- publie à Lyon (INSERT 0 1 attendu)
insert into public.annonces (type, categorie, titre, description, campus) values ('propose', 'video', 'Montage de vidéos', 'Je monte vos vidéos de projet en une semaine.', 'lyon');
\echo -- publie sans campus (toujours permis pour la base, INSERT 0 1 attendu)
insert into public.annonces (type, categorie, titre, description) values ('cherche', 'logement', 'Coloc à partager', 'Je cherche une coloc pour le second semestre.');
\echo -- campus inconnu, majuscules ou vide (chacun doit ECHOUER)
insert into public.annonces (type, categorie, titre, description, campus) values ('propose', 'photo', 'Titre ok', 'Description ok ok', 'marseille');
insert into public.annonces (type, categorie, titre, description, campus) values ('propose', 'photo', 'Titre ok', 'Description ok ok', 'Paris');
insert into public.annonces (type, categorie, titre, description, campus) values ('propose', 'photo', 'Titre ok', 'Description ok ok', '');
\echo -- change le campus de sa propre annonce (UPDATE 1 attendu)
update public.annonces set campus = 'bordeaux' where titre = 'Montage de vidéos';
reset role;

\echo == Sam connecté
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo -- Sam voit le campus de l annonce d Alila (Montage de vidéos | bordeaux)
select titre, campus from public.annonces where campus is not null order by titre;
\echo -- Sam filtre par campus (1 ligne pour bordeaux, 0 pour paris)
select count(*) as bordeaux from public.annonces where campus = 'bordeaux';
select count(*) as paris from public.annonces where campus = 'paris';
\echo -- Sam tente de changer le campus de l annonce d Alila (UPDATE 0 attendu)
update public.annonces set campus = 'lille' where auteur = '11111111-1111-1111-1111-111111111111';
select campus from public.annonces where titre = 'Montage de vidéos';
reset role;

\echo == les règles RLS de la table annonces n ont pas changé (4 règles attendues)
select policyname from pg_policies where tablename = 'annonces' order by policyname;
\echo == droits : authenticated peut écrire campus, anon non (t, t, f, f attendus)
select has_column_privilege('authenticated', 'public.annonces', 'campus', 'INSERT') as auth_insert,
       has_column_privilege('authenticated', 'public.annonces', 'campus', 'UPDATE') as auth_update,
       has_column_privilege('anon', 'public.annonces', 'campus', 'INSERT') as anon_insert,
       has_column_privilege('anon', 'public.annonces', 'campus', 'SELECT') as anon_select;
