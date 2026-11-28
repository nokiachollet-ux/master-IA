# MasterIA — site vitrine

Site statique généré avec [Eleventy](https://www.11ty.dev/), animé avec GSAP.
Aucune requête vers un service tiers pendant la visite : la police (Inter), les scripts et les images sont servis avec le site.

## Démarrer

```bash
npm install
npm start        # serveur local avec rechargement : http://localhost:8080
npm run check    # construit le site dans _site/ et vérifie liens, ancres et balises SEO
```

## Où modifier quoi

| Je veux changer…                                   | Fichier                              |
| -------------------------------------------------- | ------------------------------------ |
| Email, téléphone, adresse, liens de navigation     | `src/_data/site.json`                |
| Mentions légales (forme juridique, SIREN, etc.)    | `src/_data/site.json` → `legal`      |
| Le texte d'une page                                 | `src/<page>.njk` (en-tête YAML + HTML) |
| Les 5 modules de formation                          | `src/_data/courses.json`             |
| Les 6 services                                      | `src/_data/services.json`            |
| En-tête, menu, pied de page                         | `src/_includes/partials/`            |
| Composants réutilisables (tuiles, FAQ, étapes…)     | `src/_includes/macros.njk`           |
| Styles                                              | `src/assets/css/main.css`            |
| Animations et interactions                          | `src/assets/js/main.js`              |

Le dossier `_site/` est généré : ne jamais le modifier à la main.

## Avant la mise en ligne publique

Les coordonnées actuelles sont **fictives** (le 01 99 00… est une plage réservée à la fiction). À faire :

- [ ] **Coordonnées réelles** dans `site.json` → `contact`. Vérifier que le domaine de l'email vous appartient.
- [ ] **Mentions légales** dans `site.json` → `legal` : forme juridique, capital, immatriculation (RCS ou RNE + SIREN), directeur ou directrice de la publication, et si besoin numéro de TVA et numéro de déclaration d'activité de formation. Tant qu'un champ est vide, la page affiche « à compléter ».
- [ ] **Formulaire** : créer un formulaire sur un service comme [Formspree](https://formspree.io) ou [Web3Forms](https://web3forms.com), puis renseigner `site.json` → `form.endpoint` (l'URL d'envoi), `form.provider` (nom du service) et `form.providerLocation` (pays). Sans endpoint, le formulaire ouvre la messagerie du visiteur et le lui dit clairement.
- [ ] **Prise de rendez-vous** (facultatif) : un lien Calendly ou Cal.com dans `site.json` → `booking.url` transforme tous les boutons « Demander un appel découverte » en « Réserver un appel ».
- [ ] **Preuves** (recommandé) : prix ou fourchettes, durée des formations, formateurs (`site.json` → `trainers`, affichés sur la page À propos dès qu'il y en a un), avis clients, Qualiopi si applicable.
- [ ] **Adresse du site** dans `site.json` → `url` si vous passez sur un nom de domaine (sert aux liens canoniques, au sitemap et à l'image de partage).

## Publication (GitHub Pages)

Le workflow `.github/workflows/site.yml` construit et vérifie le site à chaque pull request, puis le publie à chaque fusion sur `main`.

Réglage à faire une seule fois : **Settings → Pages → Build and deployment → Source : GitHub Actions**.

Note : `robots.txt` n'est lu par les moteurs de recherche qu'à la racine d'un domaine. Il deviendra effectif avec un nom de domaine personnalisé ; d'ici là, le sitemap peut être déclaré dans la Google Search Console.

## Images

`src/assets/img/og-image.jpg` (aperçu lors d'un partage) et les icônes PNG sont générées depuis le site :

```bash
npm run build && node scripts/generate-images.mjs   # nécessite Playwright
```

## Principes techniques

- Tout le contenu est dans le HTML : lisible sans JavaScript, indexable, imprimable.
- Les animations respectent la préférence système « réduire les animations ».
- Accessibilité : lien d'évitement, menu mobile en `<dialog>` natif, FAQ en `<details>`, contrastes AA, focus visible, formulaire avec erreurs reliées aux champs.
- Performance : pas d'écran de chargement, police préchargée, particules en pause hors écran.
