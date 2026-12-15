-- Alternance : à la place du titre, l'étudiant indique s'il est en alternance, et si oui l'entreprise et le poste.
-- À coller une seule fois dans Supabase › SQL Editor, après 010_personnages_couleurs.sql.
-- Ne supprime rien : la colonne « titre » reste en base (les titres déjà écrits sont gardés), elle n'est plus affichée.
-- Aucune règle RLS ne change : la règle « Je modifie seulement mon prénom » (001) vérifie toujours que c'est MA ligne.
-- Règle d'or n°1 : jamais d'e-mail, de lien ni de numéro de téléphone dans ces champs publics.

alter table public.profils_publics
  add column alternance boolean not null default false,
  add column alternance_entreprise text
    constraint profils_publics_alternance_entreprise_ok check (
      char_length(btrim(alternance_entreprise)) between 2 and 80
      and alternance_entreprise !~ '@' and alternance_entreprise !~* '(https?://|www\.)'
      and alternance_entreprise !~ '[0-9]([[:space:].-]?[0-9]){8,}'
    ),
  add column alternance_poste text
    constraint profils_publics_alternance_poste_ok check (
      char_length(btrim(alternance_poste)) between 2 and 80
      and alternance_poste !~ '@' and alternance_poste !~* '(https?://|www\.)'
      and alternance_poste !~ '[0-9]([[:space:].-]?[0-9]){8,}'
    ),
  -- Pas d'entreprise ni de poste si l'on n'est pas en alternance.
  add constraint profils_publics_alternance_coherente check (
    alternance or (alternance_entreprise is null and alternance_poste is null)
  );

grant update (alternance, alternance_entreprise, alternance_poste) on public.profils_publics to authenticated;
