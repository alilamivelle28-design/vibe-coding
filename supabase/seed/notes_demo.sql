-- Missions et notes fictives pour la démo : le classement et les badges ne sont pas vides.
-- À coller dans Supabase › SQL Editor, après 016_notes.sql et supabase/seed/annonces_fictives.sql.
-- Peut être relancé sans doublon. Ne touche qu'aux comptes fictifs (f0000000-…), jamais à un vrai compte.
-- Pour tout retirer : supabase/seed/retirer_annonces_fictives.sql (les missions et notes partent avec les comptes).

-- 1. Un campus pour chaque compte fictif qui n'en a pas (pour le classement par campus).
update public.profils_publics p set campus = c.campus
from (values
  ('f0000000-0000-4000-8000-000000000001'::uuid, 'paris'),
  ('f0000000-0000-4000-8000-000000000002'::uuid, 'lyon'),
  ('f0000000-0000-4000-8000-000000000003'::uuid, 'lyon'),
  ('f0000000-0000-4000-8000-000000000004'::uuid, 'lille'),
  ('f0000000-0000-4000-8000-000000000005'::uuid, 'bordeaux'),
  ('f0000000-0000-4000-8000-000000000006'::uuid, 'paris'),
  ('f0000000-0000-4000-8000-000000000007'::uuid, 'nantes'),
  ('f0000000-0000-4000-8000-000000000008'::uuid, 'toulouse')
) as c (id, campus)
where p.id = c.id and p.campus is null;

-- 2. Les missions : (annonce « Je propose », personne qui a demandé, étoiles données à l'auteur, commentaire).
-- (la liste est reprise dans chaque requête : le script marche aussi en plusieurs envois)

-- 3. La demande de contact, acceptée puis terminée.
with missions_demo (annonce, demandeur, etoiles, commentaire) as (values
  -- Inès, photo : 4 missions → badge or
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'f0000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'Très pro, Travail soigné'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000003', 5, 'À l''heure, Je recommande'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000004', 4, null),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000005', 5, 'Super sympa'),
  -- Yasmine, graphisme : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 5, 'Travail soigné'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000005', 4, 'Bonne communication'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000007', 4, null),
  -- Théo, web : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000002', 4, 'Très pro'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000006', 3, 'Un peu de retard'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000008', 4, null),
  -- Malik, relecture : 2 missions (pas encore de badge)
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000007', 5, 'Super sympa'),
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000008', 5, null),
  -- Noah, IA : 1 mission
  ('a0000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000001', 4, 'Bonne communication')
)
insert into public.demandes (annonce, demandeur, message)
select m.annonce, m.demandeur, 'Bonjour, ton annonce m''intéresse, tu es disponible cette semaine ?'
from missions_demo m
on conflict (annonce, demandeur) do nothing;

with missions_demo (annonce, demandeur, etoiles, commentaire) as (values
  -- Inès, photo : 4 missions → badge or
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'f0000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'Très pro, Travail soigné'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000003', 5, 'À l''heure, Je recommande'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000004', 4, null),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000005', 5, 'Super sympa'),
  -- Yasmine, graphisme : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 5, 'Travail soigné'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000005', 4, 'Bonne communication'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000007', 4, null),
  -- Théo, web : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000002', 4, 'Très pro'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000006', 3, 'Un peu de retard'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000008', 4, null),
  -- Malik, relecture : 2 missions (pas encore de badge)
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000007', 5, 'Super sympa'),
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000008', 5, null),
  -- Noah, IA : 1 mission
  ('a0000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000001', 4, 'Bonne communication')
)
update public.demandes d set statut = 'acceptee'
from missions_demo m
where d.annonce = m.annonce and d.demandeur = m.demandeur and d.statut = 'en_attente';

with missions_demo (annonce, demandeur, etoiles, commentaire) as (values
  -- Inès, photo : 4 missions → badge or
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'f0000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'Très pro, Travail soigné'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000003', 5, 'À l''heure, Je recommande'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000004', 4, null),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000005', 5, 'Super sympa'),
  -- Yasmine, graphisme : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 5, 'Travail soigné'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000005', 4, 'Bonne communication'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000007', 4, null),
  -- Théo, web : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000002', 4, 'Très pro'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000006', 3, 'Un peu de retard'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000008', 4, null),
  -- Malik, relecture : 2 missions (pas encore de badge)
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000007', 5, 'Super sympa'),
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000008', 5, null),
  -- Noah, IA : 1 mission
  ('a0000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000001', 4, 'Bonne communication')
)
update public.demandes d set terminee_le = now()
from missions_demo m
where d.annonce = m.annonce and d.demandeur = m.demandeur and d.terminee_le is null;

-- 4. La note de la personne qui a demandé (la base remplit la personne notée : l'auteur de l'annonce).
with missions_demo (annonce, demandeur, etoiles, commentaire) as (values
  -- Inès, photo : 4 missions → badge or
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'f0000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'Très pro, Travail soigné'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000003', 5, 'À l''heure, Je recommande'),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000004', 4, null),
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000005', 5, 'Super sympa'),
  -- Yasmine, graphisme : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 5, 'Travail soigné'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000005', 4, 'Bonne communication'),
  ('a0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000007', 4, null),
  -- Théo, web : 3 missions → badge argent
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000002', 4, 'Très pro'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000006', 3, 'Un peu de retard'),
  ('a0000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000008', 4, null),
  -- Malik, relecture : 2 missions (pas encore de badge)
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000007', 5, 'Super sympa'),
  ('a0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000008', 5, null),
  -- Noah, IA : 1 mission
  ('a0000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000001', 4, 'Bonne communication')
)
insert into public.notes (demande, auteur, etoiles, commentaire)
select d.id, m.demandeur, m.etoiles, m.commentaire
from missions_demo m
join public.demandes d on d.annonce = m.annonce and d.demandeur = m.demandeur
on conflict (demande, auteur) do nothing;
