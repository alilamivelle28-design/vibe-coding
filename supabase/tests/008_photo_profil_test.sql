-- Tests de 008_photo_profil.sql (Postgres local), après mock, mock_storage, 001 à 007 et leurs tests (Alila = 1111…, Sam = 2222…).
\set ON_ERROR_STOP 0

\echo == visiteur non connecté (anon) : ne voit aucune photo (0 ligne ou ECHEC)
set role anon;
select name from storage.objects;
reset role;

\echo == Alila connectée
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo -- choisit un personnage (UPDATE 1), puis un personnage inconnu (doit ECHOUER)
update public.profils_publics set personnage = 'ciel' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set personnage = 'licorne' where id = '11111111-1111-1111-1111-111111111111';
\echo -- dépose sa photo dans son dossier (INSERT 0 1), puis dans le dossier de Sam (doit ECHOUER)
insert into storage.objects (bucket_id, name) values ('photos', '11111111-1111-1111-1111-111111111111/1734250000.jpg');
insert into storage.objects (bucket_id, name) values ('photos', '22222222-2222-2222-2222-222222222222/pirate.jpg');
\echo -- enregistre le chemin de sa photo (UPDATE 1)
update public.profils_publics set photo = '11111111-1111-1111-1111-111111111111/1734250000.jpg' where id = '11111111-1111-1111-1111-111111111111';
\echo -- un chemin qui pointe vers le dossier de Sam ou hors format (chacun doit ECHOUER)
update public.profils_publics set photo = '22222222-2222-2222-2222-222222222222/pirate.jpg' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set photo = '11111111-1111-1111-1111-111111111111/../x.jpg' where id = '11111111-1111-1111-1111-111111111111';
update public.profils_publics set photo = '11111111-1111-1111-1111-111111111111/photo.gif' where id = '11111111-1111-1111-1111-111111111111';
reset role;

\echo == Sam connecté
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo -- voit la photo et le personnage d Alila (1 ligne chacun)
select name from storage.objects where bucket_id = 'photos';
select personnage, photo from public.profils_publics where id = '11111111-1111-1111-1111-111111111111';
\echo -- tente de supprimer ou remplacer la photo d Alila (DELETE 0, UPDATE 0)
delete from storage.objects where name like '11111111%';
update storage.objects set name = '22222222-2222-2222-2222-222222222222/vol.jpg' where name like '11111111%';
\echo -- tente de changer le personnage d Alila (UPDATE 0)
update public.profils_publics set personnage = 'rouge' where id = '11111111-1111-1111-1111-111111111111';
reset role;

\echo == Alila garde sa photo et son personnage (ciel, 1 fichier)
select personnage, (select count(*) from storage.objects) as fichiers from public.profils_publics where id = '11111111-1111-1111-1111-111111111111';
