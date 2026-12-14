-- Campus des annonces : chaque annonce peut indiquer le campus de l'ESP où le service a lieu.
-- À coller une seule fois dans Supabase › SQL Editor, après 005_competences.sql.
-- Ne supprime rien et ne touche pas aux règles RLS : les annonces déjà publiées gardent « pas de campus » (vide).
-- Liste officielle des 7 campus : https://espub.org/ (« 7 campus en France »).

alter table public.annonces
  add column campus text
  constraint annonces_campus_autorise check (campus in (
    'paris', 'lyon', 'bordeaux', 'toulouse', 'nantes', 'lille', 'strasbourg'
  ));

create index annonces_campus_idx on public.annonces (campus);

-- Les connectés peuvent choisir le campus de leurs annonces (la RLS vérifie toujours que c'est leur annonce).
grant insert (campus), update (campus) on public.annonces to authenticated;
