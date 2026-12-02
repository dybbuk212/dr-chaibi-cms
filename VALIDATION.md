# Vérifications et réserves

Vérifications exécutées le 2 décembre 2026 :
- `npm test` : 10 tests réussis (configuration fermée, origine, accès non signé, séparation de rôles, échappement, taille et JSON).
- `npm run build` : build Vite et pré-rendu FR/AR réussis.
- `wrangler pages functions build` : compilation réussie avec Wrangler 4.170.0 et Node 22.
- Migration D1 locale appliquée sans erreur.
- Test HTTP via Wrangler : / et /ar/ en 200 ; /api/config désactivé ; admin/API refusés sans configuration Access ; /sitemap.xml en 200 ; URL inexistante en 404 ; liste des articles vide avant validation.
- `npm audit` : zéro vulnérabilité signalée au moment du contrôle. Le paquet ws est surchargé en version corrigée ; refaire les tests lors des mises à jour.

Non exécutés : connexion réelle Cloudflare Access et politiques par comptes réels, parcours complet avec D1 distant, réception d’e-mail, WhatsApp Business Platform, validation Turnstile sur le domaine réel, audit de sécurité indépendant et contrôle juridique. Aucune donnée réelle de patient utilisée. Aucun compte externe créé, aucune clé obtenue, aucune notification envoyée.

Les 10 tests ne constituent pas une preuve de sécurité complète. Voir la checklist de préproduction dans README.md avant toute activation. Ce pilote ne doit pas être présenté comme un système médical certifié ou un produit prêt à collecter des données sans configuration et recette.
