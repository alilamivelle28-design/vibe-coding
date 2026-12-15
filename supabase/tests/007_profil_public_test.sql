-- Tests de 007_profil_public.sql (Postgres local), après mock, 001 à 006 et leurs tests (Alila = 1111…, Sam = 2222…).
\set ON_ERROR_STOP 0

\echo == les profils existants n ont rien de rempli (0 attendu)
select count(*) as remplis from public.profils_publics where titre is not null or a_propos is not null;

\echo == visiteur non connecté (anon) : lecture et ajout doivent ECHOUER
set role anon;
select titre from public.profils_publics;
select * from public.experiences;
insert into public.experiences (intitule) values ('Pirate');
reset role;

\echo == Alila connectée
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo -- remplit son profil public (UPDATE 1 attendu)
update public.profils_publics
  set titre = 'Photographe et monteuse vidéo', formation = 'M2 Data', campus = 'lyon',
      a_propos = 'Je fais des photos de soirées et je monte des vidéos pour les assos. Promo 2023 - 2025.'
  where id = '11111111-1111-1111-1111-111111111111';
\echo -- coordonnées dans les champs publics (chacun doit ECHOUER)
update public.profils_publics set titre = 'alila@mail-esd.com' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set a_propos = 'Mon portfolio : www.alila.fr, viens voir' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set a_propos = 'Appelle-moi au 06 12 34 56 78 quand tu veux' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set a_propos = 'Écris-moi : +33 6 12 34 56 78 quand tu veux' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set campus = 'marseille' where id = '11111111-1111-1111-1111-111111111111';
\echo -- titre trop court ou trop long (chacun doit ECHOUER)
update public.profils_publics set titre = ' ' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set titre = repeat('a', 101) where id = '11111111-1111-1111-1111-111111111111';
\echo -- vider un champ reste permis (UPDATE 1 attendu)
update public.profils_publics set formation = null where id = '11111111-1111-1111-1111-111111111111';
\echo -- ajoute deux expériences (INSERT 0 1 deux fois)
insert into public.experiences (intitule, structure, periode, description)
  values ('Photographe', 'BDE de l ESP', '2024 – 2025', 'Photos des soirées et des événements de l école.');
insert into public.experiences (intitule) values ('Stage montage vidéo');
\echo -- au nom de Sam (doit ECHOUER)
insert into public.experiences (utilisateur, intitule) values ('22222222-2222-2222-2222-222222222222', 'Faux');
\echo -- coordonnées dans une expérience (chacune doit ECHOUER)
insert into public.experiences (intitule, description) values ('Freelance', 'Contact : alila@mail-esd.com');
insert into public.experiences (intitule, structure) values ('Freelance', 'https://alila.fr');
insert into public.experiences (intitule, description) values ('Freelance', 'Tél 0612345678');
\echo -- plus de 10 expériences (doit ECHOUER à la 11e : 8 INSERT puis 1 ECHEC)
insert into public.experiences (intitule) select 'Projet ' || i from generate_series(1, 8) i;
insert into public.experiences (intitule) values ('Projet de trop');
delete from public.experiences where intitule like 'Projet %';
reset role;

\echo == Sam connecté
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo -- Sam voit le profil public d Alila (1 ligne : titre, campus, à propos)
select prenom, titre, campus, a_propos from public.profils_publics where id = '11111111-1111-1111-1111-111111111111';
\echo -- Sam voit les expériences d Alila (2 lignes)
select intitule, structure from public.experiences order by intitule;
\echo -- Sam ne voit toujours pas les coordonnées d Alila (0 ligne)
select * from public.profils_prives where id = '11111111-1111-1111-1111-111111111111';
\echo -- Sam tente de modifier le profil ou les expériences d Alila (UPDATE 0, UPDATE 0, DELETE 0)
update public.profils_publics set titre = 'Piraté' where id = '11111111-1111-1111-1111-111111111111';
update public.experiences set intitule = 'Piraté';
delete from public.experiences;
\echo -- Sam tente de changer le propriétaire d une expérience (doit ECHOUER : colonne non autorisée)
update public.experiences set utilisateur = '22222222-2222-2222-2222-222222222222';
reset role;

\echo == Alila garde son profil et ses 2 expériences
select p.titre, count(e.id) as experiences
from public.profils_publics p left join public.experiences e on e.utilisateur = p.id
where p.id = '11111111-1111-1111-1111-111111111111' group by p.titre;

\echo == droits : aucun TRUNCATE/TRIGGER/REFERENCES, fonction de limite non appelable (t attendu partout)
select not has_table_privilege(r, 'public.experiences', 'TRUNCATE')
   and not has_table_privilege(r, 'public.experiences', 'TRIGGER')
   and not has_table_privilege(r, 'public.experiences', 'REFERENCES')
   and not has_function_privilege(r, 'public.limiter_experiences()', 'EXECUTE') as ok, r
from unnest(array['anon','authenticated']) r;
