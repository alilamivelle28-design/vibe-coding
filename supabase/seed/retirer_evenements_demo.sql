-- Retire la démo de la page Événements : les tâches de démo (et, par cascade, leurs annonces et les demandes
-- reçues dessus), puis le compte administrateur fictif. Les événements relevés sur espub.org restent.
delete from public.taches_evenement where id::text like 'd5000000-0000-4000-8000-%';
delete from auth.users where id = 'ad000000-0000-4000-8000-000000000001' and email = 'administrateur.esp@mail-esd.com';
