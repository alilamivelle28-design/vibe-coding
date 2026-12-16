-- Tests de 018_inscription_simple.sql (Postgres local), après 001 à 017 et leurs tests.
\set ON_ERROR_STOP 0

\echo == inscription courte : e-mail, prénom, nom d utilisateur (doit REUSSIR)
insert into auth.users (id, email, raw_user_meta_data) values ('18181818-1818-1818-1818-181818181818', 'nina@mail-esd.com', '{"prenom":"Nina","nom_utilisateur":"Nina.Photo"}');
select p.prenom, p.nom_utilisateur, v.nom, v.telephone, v.adresse, v.email
from public.profils_publics p join public.profils_prives v using (id)
where id = '18181818-1818-1818-1818-181818181818';

\echo == champs facultatifs envoyés vides : enregistrés comme null (doit REUSSIR)
insert into auth.users (id, email, raw_user_meta_data) values ('18181818-0000-0000-0000-000000000002', 'tom@mail-esd.com', '{"prenom":"Tom","nom_utilisateur":"tom_b","nom":"","telephone":" ","adresse":""}');
select nom, telephone, adresse from public.profils_prives where id = '18181818-0000-0000-0000-000000000002';

\echo == doivent ECHOUER : nom d utilisateur pris (même en majuscules), trop court, caractères interdits, sans prénom, téléphone faux
insert into auth.users (email, raw_user_meta_data) values ('a@mail-esd.com', '{"prenom":"A","nom_utilisateur":"NINA.PHOTO"}');
insert into auth.users (email, raw_user_meta_data) values ('b@mail-esd.com', '{"prenom":"B","nom_utilisateur":"ab"}');
insert into auth.users (email, raw_user_meta_data) values ('c@mail-esd.com', '{"prenom":"C","nom_utilisateur":"c d!"}');
insert into auth.users (email, raw_user_meta_data) values ('d@mail-esd.com', '{"nom_utilisateur":"dddd"}');
insert into auth.users (email, raw_user_meta_data) values ('e@mail-esd.com', '{"prenom":"E","nom_utilisateur":"eeee","telephone":"123"}');
select count(*) as comptes_a_e from auth.users where email in ('a@mail-esd.com','b@mail-esd.com','c@mail-esd.com','d@mail-esd.com','e@mail-esd.com');

\echo == nom_utilisateur_libre (visiteur non connecté) : pris -> f, libre -> t
set role anon;
select public.nom_utilisateur_libre(' Nina.Photo ') as pris, public.nom_utilisateur_libre('personne') as libre;
\echo -- le visiteur ne lit toujours pas les profils (doit ECHOUER)
select nom_utilisateur from public.profils_publics;
reset role;

\echo == Nina connectée complète ses infos facultatives (1 ligne attendue chacune)
set role authenticated;
set request.jwt.claim.sub = '18181818-1818-1818-1818-181818181818';
update public.profils_prives set nom = 'Durand', telephone = '06 01 02 03 04', adresse = '3 rue C' where id = '18181818-1818-1818-1818-181818181818';
update public.profils_publics set nom_utilisateur = 'nina' where id = '18181818-1818-1818-1818-181818181818';
\echo -- téléphone faux (doit ECHOUER)
update public.profils_prives set telephone = '12' where id = '18181818-1818-1818-1818-181818181818';
\echo -- Nina efface son téléphone (1 ligne attendue)
update public.profils_prives set telephone = null where id = '18181818-1818-1818-1818-181818181818';
\echo -- Nina tente de changer le nom d utilisateur de Tom (0 ligne attendue)
update public.profils_publics set nom_utilisateur = 'pirate' where id = '18181818-0000-0000-0000-000000000002';
\echo -- Nina tente de prendre le nom d utilisateur de Tom (doit ECHOUER)
update public.profils_publics set nom_utilisateur = 'tom_b' where id = '18181818-1818-1818-1818-181818181818';
\echo -- Nina ne voit que ses propres infos privées (1 ligne : Nina)
select nom, telephone, adresse from public.profils_prives;
reset role;
