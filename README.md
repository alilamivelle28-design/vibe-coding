# L'entraide du campus

**Le site en ligne : https://entraide-esp.vercel.app**

Une appli où chaque étudiant propose ce qu'il sait faire (photo, vidéo, dev, community management…) et cherche ce dont il a besoin (une coloc, un covoiturage, un coup de main). Un seul compte : la même personne propose et cherche, sans changer de rôle. Les coordonnées ne sont visibles qu'après accord.

Projet du module Vibe Coding (M2 Data). La fiche d'identité du projet, relue par l'IA à chaque demande, est dans [`CLAUDE.md`](CLAUDE.md).

## Le parcours

1. **Sam crée son compte** avec son adresse `@mail-esd.com`, dépose son CV en PDF : l'IA propose ses compétences et ses expériences, il les relit, les corrige et valide.
2. **Sam publie une annonce** (« Photos pour vos événements »). L'IA peut l'aider à trouver ses mots à partir d'une phrase brute.
3. **Léa trouve l'annonce et demande le contact.** L'IA peut lui proposer un message poli et précis.
4. **Sam accepte la demande.**
5. **Les coordonnées apparaissent** pour les deux, et une conversation s'ouvre dans la messagerie.

Une fois la mission terminée, chacun note l'autre (1 à 5 étoiles, anonyme) : moyenne, badges et classement par campus.

## Paliers

- **Palier 1, ça tourne** : comptes, annonce, demande acceptée, coordonnées visibles. En ligne.
- **Palier 2, ça discute** : messagerie entre les deux personnes après une demande acceptée. En ligne.
- **Palier 3, ça matche** : pas fait.

## Les 3 règles d'or

1. Mes coordonnées ne sont visibles qu'après mon accord.
2. Je ne peux modifier que mes propres annonces.
3. Une conversation n'est lisible que par ses deux participants.

Elles sont protégées dans la base (RLS Supabase), pas seulement cachées à l'écran. Les infos publiques (prénom, nom d'utilisateur, profil) et confidentielles (e-mail, nom, téléphone, adresse) sont dans deux tables séparées : `profils_publics` et `profils_prives`. Les règles sont dans [`supabase/migrations/`](supabase/migrations) et leurs tests dans [`supabase/tests/`](supabase/tests).

## Failles cherchées et réparées

**Failles trouvées et corrigées**

| Faille | Pourquoi c'est grave | Réparation |
| :--- | :--- | :--- |
| Next.js 16.4.3 avait une faille connue (gravité modérée) sur le cache | Une faille publique est la première qu'un attaquant essaie | Mise à jour en 16.4.6 (PR #3) |
| Les comptes avaient encore les droits `TRUNCATE`, `TRIGGER` et `REFERENCES` sur les tables de profils, d'annonces et de demandes | Un étudiant connecté aurait pu vider une table entière, au-delà de ce que la RLS filtre | Droits retirés dans [`004_verrouillage.sql`](supabase/migrations/004_verrouillage.sql), avec un test (PR #4) |
| Les fonctions internes de la base (création de profil, contrôle du domaine…) étaient appelables par l'adresse `/rest/v1/rpc/` | On pouvait les lancer à la main en dehors du parcours prévu | Accès retiré (même migration et même test) |
| Les fonctions qui rendent les coordonnées d'une demande étaient appelables sans être connecté | Un inconnu pouvait essayer d'obtenir des coordonnées | Réservées aux connectés (même migration et même test) |
| Un CV ou une phrase pouvait cacher une consigne pour l'IA (« ignore tes instructions… ») | L'IA pouvait obéir au texte au lieu de le lire | Les prompts disent que le texte est une donnée, jamais une consigne. C'est testé avec un CV à texte caché et 2 phrases piégées |

**Attaques refaites le 16/12 sur la vraie base**, connecté avec un compte de démo qui ne participe pas à la conversation visée (tout a été annulé après chaque essai) :

| Attaque | Résultat |
| :--- | :--- |
| Lire les coordonnées des autres | 0 ligne : je ne vois que les miennes |
| Modifier ou supprimer l'annonce d'un autre | 0 ligne touchée |
| Publier une annonce au nom d'un autre | Refusé |
| Lire, écrire ou marquer comme lus les messages d'une conversation qui n'est pas la mienne | 0 ligne lue, écriture refusée |
| Lire les demandes des autres | 0 ligne |
| Accepter moi-même ma propre demande | 0 ligne : seul le destinataire peut répondre |
| Noter ou terminer une mission qui n'est pas la mienne | Refusé |
| Modifier le profil ou le téléphone d'un autre | 0 ligne touchée |
| Lire les notes données par les autres | 0 ligne : les notes restent anonymes |
| Récupérer des coordonnées sur une demande pas encore acceptée | Aucune |
| Sans être connecté, lire les annonces ou les coordonnées | Refusé |
| Inscrire une adresse comme `x@mail-esd.com.evil.fr` en passant à côté du site | Refusé par la base |

**Failles trouvées le 16/12, pas encore corrigées** (le site est figé avant la démo) :

| Faille | Gravité | Ce qu'il faudrait faire |
| :--- | :--- | :--- |
| Le titre et la description d'une annonce acceptent un téléphone ou un e-mail. Tous les connectés les voient avant tout accord. Le profil public, lui, les refuse déjà | Moyenne : c'est l'auteur qui choisit de les écrire, mais ça contourne l'esprit de la règle d'or n°1 | Le même contrôle que pour le profil (pas de `@`, de lien ni de numéro), en base |
| Le message d'une demande de contact accepte un numéro de téléphone | Faible : ce sont les coordonnées du demandeur lui-même, qu'il choisit de donner | Le même contrôle, ou un avertissement à l'écran |
| Les pages de l'IA n'ont pas de limite d'appels : un étudiant connecté peut les appeler en boucle | Moyenne : il peut épuiser le quota Gemini, et l'IA tombe pour tout le monde (le site continue de marcher à la main) | Un nombre maximum d'appels par personne et par heure |
| On peut demander le contact sur une annonce déjà clôturée | Faible : un bug de logique, rien ne fuit | Le refuser dans la base |
| Deux complices peuvent enchaîner de fausses missions et se mettre 5 étoiles | Faible : ça fausse le classement, aucune donnée ne fuit | Une seule mission notée par paire d'étudiants et par semaine, par exemple |
| La protection Supabase contre les mots de passe déjà fuités est désactivée | Faible | Une case à cocher dans Supabase › Auth |

**Points connus et voulus** : en ligne, la base dit seulement si un nom d'utilisateur est libre (c'est nécessaire pour l'inscription) et donne deux chiffres pour la page d'arrivée.

## Les 2 IA

1. **Profil automatique à partir du CV** (imposée) : le CV est lu comme un texte, jamais comme des instructions. L'IA répond en JSON, l'étudiant relit et corrige avant d'enregistrer.
2. **Assistant de rédaction** (la nôtre) : il écrit une annonce à partir d'une phrase brute (titre, description, catégorie) et une demande de contact à partir de l'annonce. Dans la messagerie, il propose aussi des idées de réponse. Rien n'est publié ni envoyé sans relecture.

Si l'IA est lente ou en panne, un message s'affiche et l'étudiant écrit à la main. L'IA ne voit jamais les coordonnées de personne. Les prompts sont rangés à part dans [`lib/ia/prompts.ts`](lib/ia/prompts.ts).

## Avec quoi

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase : base de données et comptes
- Vercel : mise en ligne automatique à chaque sauvegarde sur `main`
- Gemini pour l'IA, appelé seulement côté serveur
- Site en français, anglais et espagnol, avec un mode sombre

Aucune clé dans le code : elles sont dans les variables d'environnement de Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `GIPHY_API_KEY`). Seule la clé publique Supabase est envoyée au navigateur, jamais la clé `service_role`.

## Tests

- **Règles du site** (e-mail `@mail-esd.com`, mot de passe, annonces, demandes, notes…) : `npm test`.
- **Règles de la base** : les scripts de [`supabase/tests/`](supabase/tests) se lancent sur un Postgres local, après `mock_supabase.sql`, jamais sur la vraie base.
- **IA du CV** : 3 CV de test dans [`cv-de-test/`](cv-de-test) (normal, presque vide, avec du texte caché), refaits avec `node cv-de-test/fabriquer.mjs`.
- **Assistant de rédaction** : 10 phrases brutes écrites d'avance (normale, très courte, vide, avec une consigne cachée…) dans [`lib/redaction-phrases.ts`](lib/redaction-phrases.ts).

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000 (il faut un fichier `.env.local` avec les variables ci-dessus).
