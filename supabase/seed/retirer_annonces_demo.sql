-- Retire les 10 annonces de démo (et, par cascade, les demandes de contact faites sur elles).
-- Ne touche à aucun compte, aucune coordonnée, ni aux annonces écrites à la main.
delete from public.annonces where id::text like 'd3000000-0000-4000-8000-%';
