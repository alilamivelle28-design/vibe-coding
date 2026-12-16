-- Tests de 015_notes.sql (Postgres local), après 001 à 014 et leurs tests.
-- Personnes : Alila (1111…, campus Lyon), Sam (2222…), Léa (3333…), Nina (4444…).
-- Demandes déjà là : Sam → Alila (photo, « Je propose », acceptée), Léa → Alila (photo, acceptée),
-- Nina → Sam (web, « Je propose », acceptée), Alila → Sam (web, refusée).
\set ON_ERROR_STOP 0

\echo == visiteur non connecté (anon) : tout doit ECHOUER
set role anon;
select * from public.notes;
select * from public.classement('notes');
select * from public.stats_profil('11111111-1111-1111-1111-111111111111');
reset role;

\echo == Sam note Alila AVANT la fin de la mission : doit ECHOUER (mission pas terminée)
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into public.notes (demande, etoiles)
  select id, 5 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- etat_mission : pas terminée (terminee_le vide), Sam ne rend pas le service (f), pas de note
select terminee_le is null as pas_terminee, categorie, je_rends_service, mes_etoiles
  from public.etat_mission((select id from public.mes_demandes_envoyees() where titre = 'Shooting portrait'));
\echo -- Sam écrit lui-même terminee_le : doit ECHOUER (pas de droit sur la colonne)
update public.demandes set terminee_le = now() where demandeur = '22222222-2222-2222-2222-222222222222';
\echo -- Sam termine la mission (void, sans erreur)
select public.terminer_mission((select id from public.mes_demandes_envoyees() where titre = 'Shooting portrait'));
\echo -- une 2e fois : sans erreur, la date ne change pas
select public.terminer_mission((select id from public.mes_demandes_envoyees() where titre = 'Shooting portrait'));
\echo -- 0 étoile : doit ECHOUER ; 6 étoiles : doit ECHOUER ; commentaire de 141 caractères : doit ECHOUER
insert into public.notes (demande, etoiles) select id, 0 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
insert into public.notes (demande, etoiles) select id, 6 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
insert into public.notes (demande, etoiles, commentaire) select id, 5, repeat('a', 141) from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- se faire passer pour Léa : doit ECHOUER (règle RLS)
insert into public.notes (demande, auteur, etoiles) select id, '33333333-3333-3333-3333-333333333333', 5 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- choisir la personne notée : doit ECHOUER (pas de droit sur la colonne cible)
insert into public.notes (demande, cible, etoiles) select id, '22222222-2222-2222-2222-222222222222', 5 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- note 5 étoiles avec un commentaire entouré d espaces (INSERT 0 1)
insert into public.notes (demande, etoiles, commentaire)
  select id, 5, '  Ponctuelle, photos superbes  ' from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- une 2e note sur la même mission : doit ECHOUER (une seule note)
insert into public.notes (demande, etoiles) select id, 1 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- modifier ou supprimer sa note : 0 ligne ou ECHEC
update public.notes set etoiles = 1;
delete from public.notes;
\echo -- Sam relit sa note : cible = Alila, commentaire sans espaces
select cible = '11111111-1111-1111-1111-111111111111' as cible_alila, etoiles, commentaire from public.notes;
\echo -- etat_mission : terminée, ma note 5
select terminee_le is not null as terminee, mes_etoiles, mon_commentaire
  from public.etat_mission((select id from public.mes_demandes_envoyees() where titre = 'Shooting portrait'));
reset role;

\echo == Nina essaie de noter la mission de Sam et Alila : doit ECHOUER (Mission introuvable)
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
insert into public.notes (demande, etoiles)
  values ((select id from public.demandes where demandeur = '22222222-2222-2222-2222-222222222222' and statut = 'acceptee'), 1);
\echo -- et la terminer : doit ECHOUER
select public.terminer_mission('07bc9a35-9a16-48ff-a7e7-f0b0ab90b5ea');
\echo -- etat_mission d une mission qui n est pas la sienne : 0 ligne
select * from public.etat_mission((select d.id from public.demandes d limit 1));
\echo -- elle ne lit pas la note de Sam (0 ligne)
select count(*) from public.notes;
reset role;

\echo == Alila note Sam en retour (la note va à Sam, pas à elle)
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into public.notes (demande, etoiles)
  select id, 4 from public.mes_demandes_recues() where prenom = 'Samuel';
select count(*) as mes_notes_donnees from public.notes;
\echo -- etat_mission côté Alila : elle rend le service (t)
select je_rends_service, mes_etoiles from public.etat_mission((select id from public.mes_demandes_recues() where prenom = 'Samuel'));
\echo -- Alila termine la mission de Léa, Léa lui met 4
select public.terminer_mission((select id from public.mes_demandes_recues() where prenom = 'Léa'));
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
insert into public.notes (demande, etoiles, commentaire) select id, 4, 'Sympa' from public.mes_demandes_envoyees();
reset role;

\echo == Nina demande aussi un shooting à Alila, Alila accepte, Nina termine et met 5
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
insert into public.demandes (annonce, message) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Bonjour, un shooting pour mon book ?');
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.demandes set statut = 'acceptee' where demandeur = '44444444-4444-4444-4444-444444444444' and annonce = 'aaaaaaaa-0000-0000-0000-000000000001';
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select public.terminer_mission((select id from public.mes_demandes_envoyees() where titre = 'Shooting portrait'));
insert into public.notes (demande, etoiles) select id, 5 from public.mes_demandes_envoyees() where titre = 'Shooting portrait';
\echo -- Nina termine aussi sa mission web avec Sam, sans noter
select public.terminer_mission((select id from public.mes_demandes_envoyees() where titre = 'Site vitrine'));
reset role;

\echo == Ce que voit un connecté (Léa)
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
\echo -- stats d Alila : moyenne 4.7, 3 notes, 3 missions
select * from public.stats_profil('11111111-1111-1111-1111-111111111111');
\echo -- stats de Sam : moyenne 4.0, 1 note, 1 mission
select * from public.stats_profil('22222222-2222-2222-2222-222222222222');
\echo -- stats de Léa : pas de moyenne, 0 note, 0 mission
select * from public.stats_profil('33333333-3333-3333-3333-333333333333');
\echo -- avis d Alila : 3 avis, sans aucune colonne auteur
select etoiles, commentaire, categorie from public.avis_profil('11111111-1111-1111-1111-111111111111') order by etoiles, commentaire;
\echo -- badges d Alila : photo, 3 missions, moyenne 4.7, or
select * from public.badges_profil('11111111-1111-1111-1111-111111111111');
\echo -- badges de Sam : aucun (1 seule mission)
select count(*) from public.badges_profil('22222222-2222-2222-2222-222222222222');
\echo -- classement des mieux notés (3 notes minimum) : Alila seule
select rang, prenom, moyenne, nb_notes, nb_missions from public.classement('notes');
\echo -- classement des missions : 1 Alila (3), 2 Sam (1)
select rang, prenom, nb_missions from public.classement('missions');
\echo -- classement des missions à Lyon : Alila seule ; à Paris : personne
select rang, prenom from public.classement('missions', 'lyon');
select count(*) from public.classement('missions', 'paris');
\echo -- critère inconnu : doit ECHOUER
select * from public.classement('argent');
\echo -- fonction interne missions_remplies : doit ECHOUER
select * from public.missions_remplies();
reset role;
