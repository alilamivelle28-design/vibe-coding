-- Lot 18 : une inscription plus courte.
-- À coller une seule fois dans Supabase › SQL Editor, après 017_mes_missions.sql.
-- L'inscription ne demande plus que l'e-mail, le prénom, le nom d'utilisateur et le mot de passe.
-- Le nom, le téléphone et l'adresse deviennent facultatifs : on les remplit (ou pas) dans « Modifier le profil ».
-- Ne supprime aucune donnée et ne change aucune règle RLS déjà validée :
--   - les comptes existants gardent leur nom, téléphone et adresse ;
--   - les vérifications de format restent (un téléphone rempli doit toujours être valide) ;
--   - le nom d'utilisateur va dans profils_publics, déjà lisible par les seuls étudiants connectés.

-- 1. Nom, téléphone et adresse : facultatifs (vides = null). Les règles « check » de 001 restent.
alter table public.profils_prives
  alter column nom drop not null,
  alter column telephone drop not null,
  alter column adresse drop not null;

-- 2. Le nom d'utilisateur : 3 à 20 caractères, minuscules, chiffres, point ou tiret bas, unique.
--    Vide pour les comptes créés avant ce lot (ils peuvent le choisir dans « Modifier le profil »).
alter table public.profils_publics
  add column nom_utilisateur text
    constraint profils_publics_nom_utilisateur_ok check (nom_utilisateur ~ '^[a-z0-9._]{3,20}$')
    constraint profils_publics_nom_utilisateur_unique unique;

-- La personne connectée peut changer son nom d'utilisateur (la règle RLS de 001 vérifie que c'est sa ligne).
grant update (nom_utilisateur) on public.profils_publics to authenticated;

-- 3. À l'inscription, la base crée les deux profils. Seul le prénom reste obligatoire dans la base ;
--    un champ facultatif vide devient null. Un nom d'utilisateur déjà pris fait échouer l'inscription.
create or replace function public.creer_profils()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  infos jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profils_publics (id, prenom, nom_utilisateur)
  values (
    new.id,
    trim(infos ->> 'prenom'),
    nullif(lower(trim(infos ->> 'nom_utilisateur')), '')
  );

  insert into public.profils_prives (id, nom, email, telephone, adresse)
  values (
    new.id,
    nullif(trim(infos ->> 'nom'), ''),
    lower(new.email),
    nullif(trim(infos ->> 'telephone'), ''),
    nullif(trim(infos ->> 'adresse'), '')
  );
  return new;
end;
$$;

revoke execute on function public.creer_profils() from public, anon, authenticated;

-- 4. Avant de s'inscrire, le site vérifie qu'un nom d'utilisateur est libre (visiteur non connecté compris).
--    Ne renvoie que vrai ou faux : aucune autre information sur les comptes.
create function public.nom_utilisateur_libre(nom text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profils_publics where nom_utilisateur = lower(trim(nom))
  );
$$;

revoke all on function public.nom_utilisateur_libre(text) from public;
grant execute on function public.nom_utilisateur_libre(text) to anon, authenticated;
