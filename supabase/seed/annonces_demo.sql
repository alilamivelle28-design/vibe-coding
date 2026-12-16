-- Annonces de démo du 17 décembre : 10 annonces réalistes, rattachées aux 3 comptes qui existent déjà.
-- Aucun compte créé, aucune coordonnée lue ni modifiée : seule la table public.annonces reçoit des lignes.
-- Repère pour les retirer : leur identifiant commence par d3000000-0000-4000-8000- (voir retirer_annonces_demo.sql).
-- Peut être relancé sans créer de doublon. À coller dans Supabase › SQL Editor.

insert into public.annonces (id, auteur, type, categorie, titre, description, remunere, cree_le, modifie_le)
select a.id, a.auteur, a.type, a.categorie, a.titre, a.description, a.remunere, now() - a.age, now() - a.age
from (values
  -- Compte « Mat »
  ('d3000000-0000-4000-8000-000000000001'::uuid, '6971da41-9d58-4ed7-bead-fd032996b8d5'::uuid, 'propose', 'photo',
   'Portraits pro pour ton CV et LinkedIn',
   'Je fais des portraits sobres pour ton CV, ton profil LinkedIn ou ton book. Une demi-heure en extérieur près du campus, 5 photos retouchées envoyées sous 48 h.',
   true, interval '3 hours'),
  ('d3000000-0000-4000-8000-000000000002'::uuid, '6971da41-9d58-4ed7-bead-fd032996b8d5'::uuid, 'cherche', 'covoiturage',
   'Covoiturage Lille → Paris pour les vacances',
   'Je cherche une place dans une voiture vers Paris le vendredi 19 décembre en fin d''après-midi. Je participe à l''essence et je peux conduire une partie du trajet.',
   false, interval '20 hours'),
  ('d3000000-0000-4000-8000-000000000003'::uuid, '6971da41-9d58-4ed7-bead-fd032996b8d5'::uuid, 'propose', 'web',
   'Je code le site de ton asso ou de ton projet',
   'Étudiant en dev, je monte un site simple (Next.js ou WordPress) pour une asso, un BDE ou un projet perso, et je te montre comment le modifier toi-même.',
   true, interval '2 days 4 hours'),
  ('d3000000-0000-4000-8000-000000000004'::uuid, '6971da41-9d58-4ed7-bead-fd032996b8d5'::uuid, 'cherche', 'langues',
   'Partenaire pour pratiquer l''anglais à l''oral',
   'Je prépare un oral en anglais pour janvier. Je cherche quelqu''un pour discuter une heure par semaine autour d''un café. En échange, je t''aide en maths ou en Excel.',
   false, interval '4 days 2 hours'),
  -- Compte « lola »
  ('d3000000-0000-4000-8000-000000000005'::uuid, '426de1dd-53d6-471d-adba-9e021c856c31'::uuid, 'propose', 'video',
   'Montage vidéo pour tes projets de cours',
   'Je monte tes vidéos de projet, tes interviews ou tes reels sur Premiere Pro : découpe, sous-titres et musique libre de droits. Compte 2 à 3 jours.',
   true, interval '6 hours'),
  ('d3000000-0000-4000-8000-000000000006'::uuid, '426de1dd-53d6-471d-adba-9e021c856c31'::uuid, 'cherche', 'reseaux',
   'Community manager pour le compte Instagram du BDE',
   'Le BDE cherche quelqu''un pour poster 2 à 3 fois par semaine : stories des soirées, annonces des événements. Environ 2 heures par semaine, idéal pour ton portfolio.',
   true, interval '1 day 2 hours'),
  ('d3000000-0000-4000-8000-000000000007'::uuid, '426de1dd-53d6-471d-adba-9e021c856c31'::uuid, 'propose', 'logement',
   'Chambre libre en coloc à 10 minutes du campus',
   'Une chambre se libère en janvier dans notre coloc de 3. Appartement calme, cuisine équipée, à 10 minutes à pied de l''école. On cherche quelqu''un de sympa et organisé.',
   false, interval '3 days 5 hours'),
  ('d3000000-0000-4000-8000-000000000008'::uuid, '426de1dd-53d6-471d-adba-9e021c856c31'::uuid, 'cherche', 'graphisme',
   'Logo pour mon projet de fin d''études',
   'Je lance un petit projet de friperie étudiante et j''ai besoin d''un logo simple et d''une palette de couleurs. Je peux te présenter le projet en 15 minutes.',
   false, interval '5 days 3 hours'),
  -- Compte « Alila »
  ('d3000000-0000-4000-8000-000000000009'::uuid, '4d26a6fc-c384-4e24-a47b-28daed5bc9ec'::uuid, 'propose', 'ia',
   'Je t''aide à mieux utiliser l''IA pour tes cours',
   'Une heure pour apprendre à écrire de bons prompts, résumer un article ou préparer un oral avec l''IA, sans lui faire faire ton travail à ta place.',
   false, interval '1 day 8 hours'),
  ('d3000000-0000-4000-8000-000000000010'::uuid, '4d26a6fc-c384-4e24-a47b-28daed5bc9ec'::uuid, 'cherche', 'photo',
   'Photographe pour la soirée de Noël de la promo',
   'On organise la soirée de Noël de la promo le 18 décembre. On cherche quelqu''un pour faire des photos pendant 2 heures, avec ton propre appareil.',
   true, interval '2 days 9 hours')
) as a (id, auteur, type, categorie, titre, description, remunere, age)
-- Sécurité : n'insère que si le compte existe bien (aucun compte n'est créé).
where exists (select 1 from public.profils_publics p where p.id = a.auteur)
on conflict (id) do nothing;
