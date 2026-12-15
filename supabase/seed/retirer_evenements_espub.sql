-- Retire les événements relevés sur espub.org (source = 'espub') et, par cascade, leurs tâches
-- et les annonces publiées pour ces tâches. Ne touche pas aux événements saisis sur le site.
delete from public.evenements where source = 'espub';
