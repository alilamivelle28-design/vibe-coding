-- Désigner un administrateur des événements (par exemple le compte de démo).
-- À coller dans Supabase › SQL Editor, après 014_evenements.sql. Peut être relancé sans doublon.
-- 1. Remplace l'adresse ci-dessous par celle d'un compte déjà inscrit sur le site (@mail-esd.com).
-- 2. Run. « INSERT 0 1 » : c'est fait ; « INSERT 0 0 » : adresse introuvable ou déjà administrateur.
-- Le compte reste un compte étudiant normal : il gagne seulement le droit de gérer les événements et leurs tâches.

insert into public.administrateurs (utilisateur)
select id from auth.users where lower(email) = lower('REMPLACER-PAR-L-ADRESSE@mail-esd.com')
on conflict do nothing;

-- Voir les administrateurs actuels (prénom seulement) :
-- select p.prenom, a.ajoute_le from public.administrateurs a join public.profils_publics p on p.id = a.utilisateur;

-- Retirer un administrateur (ses événements restent) :
-- delete from public.administrateurs where utilisateur = (select id from auth.users where lower(email) = lower('ADRESSE@mail-esd.com'));
