-- Démo de la page Événements : le compte administrateur fictif et des tâches sur quelques événements.
-- À coller dans Supabase › SQL Editor, après 014_evenements.sql et evenements_espub.sql. Peut être relancé sans doublon.
-- Chaque tâche publie automatiquement son annonce « Je cherche » (déclencheur de 014), au nom de l'administrateur.
-- Le compte administrateur.esp@mail-esd.com est fictif et créé SANS mot de passe : personne ne peut s'y connecter
-- tant qu'on ne lui en donne pas un (voir le message de la pull request).
-- Pour tout retirer plus tard : supabase/seed/retirer_evenements_demo.sql

-- 1. Le compte administrateur fictif (ses profils sont créés par le déclencheur de 001).
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
)
values (
  'ad000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'administrateur.esp@mail-esd.com', '', now(), '{"provider":"email","providers":["email"]}',
  '{"prenom":"Équipe ESP","nom":"Administration","telephone":"06 00 00 00 00","adresse":"Adresse fictive"}',
  now(), now(), '', '', '', ''
)
on conflict (id) do nothing;

-- 2. Il devient administrateur des événements.
insert into public.administrateurs (utilisateur) values ('ad000000-0000-4000-8000-000000000001')
on conflict do nothing;

-- 3. Des tâches sur 7 des événements relevés (les autres n'en ont pas).
insert into public.taches_evenement (id, evenement, titre, description, categorie, remunere, pourvue, cree_par)
select t.id::uuid, t.evenement::uuid, t.titre, t.description, t.categorie, t.remunere, t.pourvue,
  'ad000000-0000-4000-8000-000000000001'
from (values
  -- Portes ouvertes · Toulouse (16 décembre)
  ('d5000000-0000-4000-8000-000000000001', 'e5000000-0000-4000-8000-000000000002', 'Photographe portes ouvertes',
   'Photographier la visite, les ateliers et les échanges avec les familles, pour les réseaux de l''école. Ton appareil ou celui du campus.', 'photo', false, false),
  ('d5000000-0000-4000-8000-000000000002', 'e5000000-0000-4000-8000-000000000002', 'Aide à l''accueil des visiteurs',
   'Accueillir les visiteurs à l''entrée, les orienter vers les salles et répondre aux premières questions sur ta formation.', 'coup_de_main', false, false),
  -- Portes ouvertes · Lille (16 décembre) : déjà pourvue, pour montrer l'état « Pourvue »
  ('d5000000-0000-4000-8000-000000000003', 'e5000000-0000-4000-8000-000000000003', 'Stories Instagram en direct',
   'Raconter la journée en stories : coulisses, témoignages d''étudiants, projets exposés. Validation des contenus avec l''équipe com.', 'reseaux', false, true),
  -- Stage d'orientation · Bordeaux (21-22 décembre)
  ('d5000000-0000-4000-8000-000000000004', 'e5000000-0000-4000-8000-000000000004', 'Coanimer l''atelier pub avec les lycéens',
   'Aider les lycéens à imaginer leur première campagne : brief, idées, maquette. Tu partages ton expérience d''étudiant.', 'evenementiel', false, false),
  -- Portes ouvertes · Lyon (16 janvier)
  ('d5000000-0000-4000-8000-000000000005', 'e5000000-0000-4000-8000-000000000008', 'Aftermovie de la journée',
   'Filmer et monter une vidéo de 60 secondes sur la journée, livrée la semaine suivante pour les réseaux.', 'video', true, false),
  ('d5000000-0000-4000-8000-000000000006', 'e5000000-0000-4000-8000-000000000008', 'Étudiant ambassadeur',
   'Présenter ta formation aux futurs étudiants et à leurs parents, faire visiter les salles de projets.', 'coup_de_main', false, false),
  -- Portes ouvertes · Paris (30 janvier)
  ('d5000000-0000-4000-8000-000000000007', 'e5000000-0000-4000-8000-000000000011', 'Photographe portes ouvertes',
   'Couvrir la journée en photo (visites, conférences, stands des formations) pour le site et les réseaux de l''école.', 'photo', true, false),
  ('d5000000-0000-4000-8000-000000000008', 'e5000000-0000-4000-8000-000000000011', 'Signalétique du campus',
   'Créer les affiches et panneaux d''orientation de la journée (salles, conférences, stands), dans la charte de l''école.', 'graphisme', false, false),
  ('d5000000-0000-4000-8000-000000000009', 'e5000000-0000-4000-8000-000000000011', 'Aide logistique',
   'Installer les stands le matin, gérer le flux des visiteurs entre les conférences et ranger en fin de journée.', 'coup_de_main', false, false),
  -- Portes ouvertes · Strasbourg (30 janvier)
  ('d5000000-0000-4000-8000-000000000010', 'e5000000-0000-4000-8000-000000000017', 'Community manager du jour',
   'Publier en direct sur les réseaux du campus : posts, stories et réponses aux commentaires, avec l''équipe com.', 'reseaux', false, false),
  -- Stage d'orientation · Paris (10-12 février)
  ('d5000000-0000-4000-8000-000000000011', 'e5000000-0000-4000-8000-000000000019', 'Tuteur étudiant pour les lycéens',
   'Accompagner un petit groupe de lycéens pendant trois jours : conseils, retours sur leurs idées, échanges sur la vie à l''ESP.', 'coup_de_main', false, false),
  ('d5000000-0000-4000-8000-000000000012', 'e5000000-0000-4000-8000-000000000019', 'Jury de la présentation finale',
   'Écouter les présentations des lycéens le dernier jour et leur faire un retour bienveillant avec un intervenant.', 'evenementiel', false, false)
) as t (id, evenement, titre, description, categorie, remunere, pourvue)
where exists (select 1 from public.evenements e where e.id = t.evenement::uuid)
on conflict (id) do nothing;
