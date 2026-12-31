# MDS Software Development Services — Website Redesign

This is a redesign of the **original MDS website project**, not a replacement template. The original React application structure, page content, routing, assets, and interactive behavior have been retained while the visual system has been restyled into a restrained dark monochrome direction.

## What was redesigned

- A black / charcoal / graphite / silver palette replaces the original blue-cyan neon theme.
- Typography now uses Manrope with DM Mono for technical labels.
- Navigation, buttons, cards, forms, focus states, and surface treatments have been refined for a quieter, more premium presentation.
- Existing reveal animations, page transitions, animated counters, particles, and interactive effects remain in the original pages; their accent colors are now neutral.

## What was preserved

- Original pages and routes: Home, About, Services, Projects, Packages, Contact, and Not Found.
- Original project entries, including Romance Travel Group, ARM Solution Enterprises, and 3drPrototyping.
- Original Packages configurator, feature selection rules, estimate calculations, PDF quotation generation, and inquiry submission behavior.
- Original Contact form validation, EmailJS submission, and Firestore storage.
- Existing Firebase configuration, analytics, public assets, SEO metadata, and Firebase Hosting configuration.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm start
```

The development server normally opens at `http://localhost:3000`.

## Production build and Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

The project is configured to deploy the generated `build` folder through Firebase Hosting.

## Notes

- `node_modules` is intentionally not included in the ZIP; install dependencies with `npm install`.
- Google Fonts are loaded from Google Fonts at runtime.
- The existing Firebase and EmailJS integrations are preserved; confirm those services and their credentials are still active in your own accounts before production deployment.
