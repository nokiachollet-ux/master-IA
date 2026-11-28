# CLAUDE.md

Site vitrine MasterIA (formations IA + services aux entreprises), en français. Eleventy 3 + Nunjucks, GSAP pour les animations. Voir `README.md` pour la carte des fichiers.

## Commandes

- `npm run check` : construit `_site/` et vérifie liens, ancres et balises SEO. À lancer après toute modification.
- `npm start` : serveur local.

## Règles

- Modifier `src/`, jamais `_site/` (généré, non versionné).
- Coordonnées, mentions légales, liens de navigation : uniquement dans `src/_data/site.json`, jamais en dur dans les pages.
- Liens internes relatifs avec le filtre `u` (`{{ 'contact.html' | u }}`) : la page 404 a besoin de liens absolus.
- Aucune ressource tierce pendant la visite (polices, scripts, images servis avec le site). Les dépendances front viennent de `node_modules` via `eleventy.config.js`.
- Le contenu doit rester visible sans JavaScript : un état de départ caché ne s'applique que sous `.has-motion` (posée dans le `<head>`), avec le filet de sécurité CSS existant. Jamais d'écran de chargement.
- Respecter `prefers-reduced-motion`, garder les contrastes AA, ne pas casser le lien d'évitement, le menu `<dialog>` ni les `<details>` de la FAQ.
- Ne pas inventer de faits sur l'entreprise (prix, durées, clients, avis, certifications) : demander à l'utilisateur.
- Les coordonnées actuelles sont fictives ; ne pas les présenter comme réelles.
