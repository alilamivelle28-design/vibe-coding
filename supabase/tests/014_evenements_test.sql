-- Tests de 014_evenements.sql (Postgres local), après 001 à 013 et leurs tests (Alila = 1111…, Sam = 2222…).
-- Alila devient administratrice (comme avec supabase/seed/designer_administrateur.sql) ; Sam reste étudiant.
\set ON_ERROR_STOP 0

\echo == personne n est administrateur au départ (0 attendu)
select count(*) as admins from public.administrateurs;

\echo == désigner Alila par son e-mail, comme le script de seed (INSERT 0 1 attendu)
insert into public.administrateurs (utilisateur)
  select id from auth.users where lower(email) = lower('alila.mivelle@mail-esd.com')
  on conflict do nothing;

\echo == visiteur non connecté (anon) : tout doit ECHOUER
set role anon;
select titre from public.evenements;
select titre from public.taches_evenement;
select public.est_admin();
reset role;

\echo == Sam (étudiant)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo -- est_admin() : f attendu
select public.est_admin();
\echo -- lit la table des administrateurs : doit ECHOUER
select * from public.administrateurs;
\echo -- se désigne administrateur : doit ECHOUER
insert into public.administrateurs (utilisateur) values ('22222222-2222-2222-2222-222222222222');
\echo -- crée un événement : doit ECHOUER (règle RLS)
insert into public.evenements (titre, description, debut, campus) values ('Faux événement', 'Créé par un étudiant', '2027-01-30', 'paris');
reset role;

\echo == Alila (administratrice)
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo -- est_admin() : t attendu
select public.est_admin();
\echo -- crée un événement à Lyon (INSERT 0 1 attendu)
insert into public.evenements (titre, description, debut, fin, horaires, lieu, campus, lien)
  values ('Portes ouvertes Lyon', 'Visite du campus et rencontre avec les étudiants.', '2027-01-30', null, 'De 10h à 17h', 'Campus ESP Lyon', 'lyon', 'https://espub.org/evenements/');
\echo -- lien non https, dates à l envers, campus inconnu (chacun doit ECHOUER)
insert into public.evenements (titre, description, debut, lien) values ('Lien bizarre', 'Description correcte', '2027-01-30', 'javascript:alert(1)');
insert into public.evenements (titre, description, debut, fin) values ('Dates inversées', 'Description correcte', '2027-02-10', '2027-02-08');
insert into public.evenements (titre, description, debut, campus) values ('Campus inconnu', 'Description correcte', '2027-02-10', 'marseille');
\echo -- ne peut pas se faire passer pour la source espub (doit ECHOUER : colonne non autorisée)
insert into public.evenements (titre, description, debut, source) values ('Fausse source', 'Description correcte', '2027-02-10', 'espub');
\echo -- ajoute une tâche « Photographe » (INSERT 0 1 attendu)
insert into public.taches_evenement (evenement, titre, description, categorie, remunere)
  select id, 'Photographe', 'Prendre des photos de la journée pour les réseaux de l école.', 'photo', false
  from public.evenements where titre = 'Portes ouvertes Lyon';
\echo -- l annonce liée existe : cherche | photo | Photographe | lyon | auteur Alila | f
select a.type, a.categorie, a.titre, a.campus, a.auteur = '11111111-1111-1111-1111-111111111111' as auteur_alila, a.cloturee
  from public.annonces a join public.taches_evenement t on t.id = a.tache where t.titre = 'Photographe';
\echo -- sa description mentionne l événement (t attendu)
select a.description like '%Pour l''événement « Portes ouvertes Lyon » : le 30/01/2027, De 10h à 17h, Campus ESP Lyon.%' as mentionne
  from public.annonces a where a.titre = 'Photographe';
\echo -- ne peut pas écrire les colonnes de lien d une annonce (chacun doit ECHOUER)
update public.annonces set cloturee = true where titre = 'Photographe';
insert into public.annonces (type, categorie, titre, description, tache) values ('cherche', 'photo', 'Pirate', 'Fausse tâche liée', null);
reset role;

\echo == Sam voit l événement, la tâche et l annonce (1, 1, 1 attendus)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select (select count(*) from public.evenements where titre = 'Portes ouvertes Lyon') as evenements,
       (select count(*) from public.taches_evenement where titre = 'Photographe') as taches,
       (select count(*) from public.annonces where titre = 'Photographe' and not cloturee) as annonces;
\echo -- Sam tente de modifier ou supprimer l événement et la tâche (UPDATE 0, DELETE 0 attendus)
update public.evenements set titre = 'Piraté' where titre = 'Portes ouvertes Lyon';
update public.taches_evenement set pourvue = true where titre = 'Photographe';
delete from public.taches_evenement where titre = 'Photographe';
delete from public.evenements where titre = 'Portes ouvertes Lyon';
\echo -- Sam demande le contact sur l annonce de la tâche (INSERT 0 1 attendu)
insert into public.demandes (annonce, message)
  select id, 'Bonjour, je peux faire les photos de la journée !' from public.annonces where titre = 'Photographe';
reset role;

\echo == Alila modifie l événement et la tâche
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo -- l événement passe à Bordeaux le 31/01 (UPDATE 1 attendu)
update public.evenements set campus = 'bordeaux', debut = '2027-01-31', lieu = 'Campus ESP Bordeaux' where titre = 'Portes ouvertes Lyon';
\echo -- l annonce suit : bordeaux | t
select a.campus, a.description like '%le 31/01/2027%Campus ESP Bordeaux.%' as suit from public.annonces a where a.titre = 'Photographe';
\echo -- la tâche devient « Photographe (rémunéré) » et rémunérée (UPDATE 1 attendu)
update public.taches_evenement set titre = 'Photographe (rémunéré)', remunere = true where titre = 'Photographe';
select titre, remunere from public.annonces where tache is not null;
\echo -- la tâche est pourvue : l annonce est fermée, la demande de Sam reste (t | 1)
update public.taches_evenement set pourvue = true where titre = 'Photographe (rémunéré)';
select a.cloturee, (select count(*) from public.demandes d where d.annonce = a.id) as demandes
  from public.annonces a where a.tache is not null;
\echo -- rouverte : l annonce revient (f attendu)
update public.taches_evenement set pourvue = false where titre = 'Photographe (rémunéré)';
select cloturee from public.annonces where tache is not null;
\echo -- deuxième tâche puis suppression de la première : 1 annonce liée reste
insert into public.taches_evenement (evenement, titre, description, categorie)
  select id, 'Aide à l''accueil', 'Accueillir les visiteurs et les guider sur le campus.', 'coup_de_main'
  from public.evenements where titre = 'Portes ouvertes Lyon';
delete from public.taches_evenement where titre = 'Photographe (rémunéré)';
select count(*) as annonces_liees from public.annonces where tache is not null;
\echo -- suppression de l événement : tâches et annonces liées partent avec (0 | 0)
delete from public.evenements where titre = 'Portes ouvertes Lyon';
select (select count(*) from public.taches_evenement) as taches, (select count(*) from public.annonces where evenement is not null) as annonces;
reset role;

\echo == les règles RLS des annonces n ont pas changé (4 règles attendues)
select policyname from pg_policies where tablename = 'annonces' order by policyname;
\echo == droits : les étudiants n écrivent ni tache, ni evenement, ni cloturee (f, f, f, f attendus)
select has_column_privilege('authenticated', 'public.annonces', 'tache', 'INSERT') as tache_ins,
       has_column_privilege('authenticated', 'public.annonces', 'cloturee', 'UPDATE') as cloturee_upd,
       has_column_privilege('authenticated', 'public.evenements', 'source', 'INSERT') as source_ins,
       has_table_privilege('authenticated', 'public.administrateurs', 'SELECT') as admins_select;

\echo == nettoyage : Alila n est plus administratrice
delete from public.administrateurs;
