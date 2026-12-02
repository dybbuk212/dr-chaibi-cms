# Dr Yassir Chaibi — site bilingue et CMS pilote

**Base fonctionnelle de préproduction, non activée et non déployée.** React + Vite, Cloudflare Pages Functions, D1, Cloudflare Access, Resend et WhatsApp Business Platform. Node **22.12+** requis. Les identifiants réels, validation juridique et tests de bout en bout ne sont pas fournis par le code.

## Circuit prévu et implémenté
- Médecin : crée un brouillon FR ou AR, l’enregistre et le soumet.
- Modérateur : lit l’article soumis, demande des corrections ou approuve et publie. Il peut retirer une publication pour corrections. Il ne modifie pas directement le texte du médecin.
- Secrétariat : ne voit pas les articles ni les données de modération.
- Demandes : patient → état `pending` → médecin/secrétariat contacte le patient, puis confirme avec un horaire convenu, refuse ou annule.
- Les demandes sont visibles par le médecin et le secrétariat, pas par le modérateur.
- Notifications : e-mails génériques au médecin ET au secrétariat ; WhatsApp générique au PATIENT uniquement sur accord facultatif. Pas d’envoi WhatsApp aux professionnels dans cette version.
- Tableau `/admin/` : demandes, articles, notifications et journal selon le rôle.
- Articles publiés : HTML rendu côté serveur sur `/articles/slug` et `/ar/articles/slug`, avec métadonnées et sitemap dynamique. Les versions FR et AR d’un article sont indépendantes, sans traduction automatique ni hreflang artificiel entre articles non liés.

## Limites à connaître
- Ceci n’est pas un agenda : aucune disponibilité réelle, détection de chevauchements, réservation automatique ni synchronisation Google Calendar. La date est un souhait ; le personnel convient d’un horaire par contact.
- Aucun dossier médical, motif médical, photo médicale ou message libre dans les demandes.
- Aucun traitement des urgences, prescription ni consultation en ligne.
- Jusqu’à 200 demandes et articles récents dans l’interface, 100 notifications et événements d’audit. Pas de pagination ni recherche avancée dans ce pilote.
- Notifications tentées automatiquement après création/changement d’état via `waitUntil`. Les reprises après erreur passent par le bouton administrateur, dans la limite de 3 essais. Pas de cron de relance, de webhook de livraison ni de garantie de réception. Une interruption en état `processing` nécessite un diagnostic manuel ; ne pas relancer aveuglément car WhatsApp peut produire des doublons.
- `sent` signifie accepté par le prestataire, pas livré ni lu. Le modèle WhatsApp générique n’annonce jamais une confirmation ; l’horaire est convenu par contact humain. Les e-mails ne sont pas adressés au patient dans cette version.
- Pas de purge automatique des demandes ni de sauvegardes configurées : politique et procédure d’exploitation obligatoires avant ouverture. `scripts/retention.sql` aide à une suppression contrôlée après validation des dates, sans aucune durée supposée approuvée.
- Pas d’édition ni remplacement silencieux d’un article publié : retrait par le modérateur, corrections du médecin, nouvelle soumission.
- Admin en français ; site patient et formulaire FR/AR. Articles saisis dans la langue choisie.

## Démarrer
```sh
npm ci
npm test
npm run build
```
`npm run build` génère les deux accueils pré-rendus, l’administration, les pages légales et les assets. React hydrate les interactions. Pour voir le site public seul : `npm run dev`. Les API exigent Wrangler + D1 + Access configurés : Vite seul ne les fournit pas.

```sh
# Après configuration du fichier wrangler.jsonc et des variables locales :
npm run db:local
npm run preview
```
Aucun faux compte ni raccourci d’authentification locale n’est intégré. Les pages d’administration restent fermées sans jeton Access vérifiable. Utiliser un environnement de staging Cloudflare protégé pour les tests de connexion réels.

## 1 — Dépôt GitHub
Créer un dépôt privé ou public selon vos choix ; ne jamais y placer de données de patients ni de clés. Copier tous les fichiers, y compris `.github`, `.gitignore` et les fichiers Functions. `.dev.vars.example` contient des exemples, pas des identifiants valides.

```sh
git init
git add .
git commit -m "Bilingual website and cabinet CMS pilot"
git branch -M main
git remote add origin URL_REELLE_DE_VOTRE_DEPOT
git push -u origin main
```

## 2 — D1
```sh
npx wrangler login
npx wrangler d1 create cabinet
```
Reporter le **vrai** `database_id` renvoyé dans `wrangler.jsonc`, à la place de `REPLACE_WITH_REAL_D1_DATABASE_ID`. Ce marqueur bloque un déploiement utilisable tant qu’il n’est pas remplacé ; aucun identifiant n’est inventé.

```sh
npm run db:remote
```
Configurer une base séparée en staging et en production. Vérifier le binding **DB** sur Pages et relancer le déploiement si la configuration change.

## 3 — Cloudflare Pages avec GitHub
Importer le dépôt dans un projet **Pages**, pas un simple upload de fichiers statiques.
- Build : `npm run build`
- Sortie : `dist`
- Node : `22` (minimum 22.12)
- Variable de build : `SITE_URL=https://dermatologue-tanger.com` sans slash final.

Les Functions doivent être présentes à la racine du dépôt dans `functions/`. Ne pas envoyer seulement `dist` par l’interface drag-and-drop : cela ne déploie pas cette application serveur. Pour un déploiement CLI avec les Functions : `npm run deploy` depuis la racine, après configuration du projet Pages.

## 4 — Cloudflare Access et rôles
Créer une application Access protégeant **uniquement** `/admin`, `/admin/*` et `/api/admin/*`, pas le site patient entier. Ces chemins doivent être couverts par la même audience attendue par le code. Si vous utilisez plusieurs applications Access/audiences, adapter explicitement la validation ; ne pas accepter une audience quelconque.

Configurer une politique autorisant seulement les trois adresses réelles et demander une authentification renforcée adaptée. Récupérer l’issuer `https://VOTRE-EQUIPE.cloudflareaccess.com` et l’Application Audience (AUD). Le backend vérifie signature RS256, issuer et audience du JWT, et ne fait jamais confiance au seul en-tête d’e-mail.

Secret `CMS_ROLES_JSON` : objet JSON sans tableau, clés e-mails en minuscules, **un rôle par adresse** :
```json
{"adresse-medecin":"doctor","adresse-secretariat":"secretary","adresse-moderateur":"moderator"}
```
Remplacer ces clés d’exemple par de vrais e-mails. `CMS_EDITOR_EMAILS` de votre capture n’est pas utilisé : il est remplacé par ce mapping de rôles explicite. Les trois rôles doivent correspondre à des personnes habilitées. Aucun compte par défaut.

Les previews Pages doivent aussi être protégées. Le backend reste fermé sans JWT valide, même si la protection de l’interface est mal configurée. Tester impérativement ce point avec une personne non autorisée.

## 5 — Variables et secrets
Voir `CONFIGURATION.md`. Ne jamais préfixer une clé privée par `VITE_`. Ne jamais fournir de secrets dans une conversation ou les mettre dans Git.

## 6 — WhatsApp automatique
Il faut un compte WhatsApp Business Platform réel, un numéro autorisé, un jeton serveur, les permissions nécessaires et des modèles approuvés. Le code utilise directement l’API Meta ; il ne se connecte pas à WhatsApp personnel.

Créer un modèle générique FR et un AR, chacun avec **un seul paramètre de corps** = la référence courte. Exemple à faire approuver et adapter : « Une mise à jour de votre demande auprès du cabinet est disponible. Référence : {{1}}. Contactez le cabinet pour connaître les détails. Ce message ne confirme pas un rendez-vous. » Traduction arabe équivalente à faire valider. Ne pas utiliser de modèle prétendant confirmer un horaire. Les exigences et tarifs dépendent du fournisseur et de ses règles en vigueur.

Configurer les vrais noms approuvés et codes de langue exacts. Renseigner une version Graph API effectivement supportée par le compte (`WHATSAPP_GRAPH_VERSION`) ; aucune version non vérifiée n’est imposée. Le numéro d’un patient ne reçoit rien sans case WhatsApp cochée. Le retrait est gérable depuis la demande par médecin/secrétariat, sans supprimer la demande. Un envoi déjà commencé peut toutefois ne pas être annulable.

## 7 — E-mails
Vérifier un domaine d’expédition dans Resend. `RDV_FROM` doit être une identité autorisée. `RDV_TO` et `DOCTOR_EMAIL` sont les deux destinataires professionnels. Les e-mails ne contiennent ni nom, ni téléphone, ni détail médical : ils renvoient vers le tableau protégé.

## 8 — Autoriser l’ouverture
Trois interrupteurs distincts, tous à contrôler :
- `LEGAL_READY=true` seulement après validation éditoriale/juridique, configuration des traitements et des accès. Autorise également la publication d’articles.
- `BOOKING_ENABLED=true` seulement après D1, Turnstile, confidentialité et tests validés.
- `NOTIFICATIONS_ENABLED=true` seulement après vérification des expéditeurs et modèles, consentement et tests réels avec numéros autorisés.

Tant qu’ils sont désactivés, les demandes restent fermées et les prestataires ne sont pas appelés. Ne pas prendre un interrupteur logiciel pour une certification de conformité.

## 9 — Validation de préproduction indispensable
1. Trois comptes réels : chaque rôle voit uniquement ses écrans ; un utilisateur non autorisé obtient un refus.
2. Brouillon → soumission → corrections → nouvelle soumission → publication ; vérifier le HTML public et le retrait.
3. Demande de test sans WhatsApp : visible aux deux professionnels, inaccessible au modérateur, aucun envoi WhatsApp.
4. Demande de test avec accord : modèle accepté, puis vérifier la réception réelle sur un numéro de test autorisé.
5. Statut confirmé après contact et heure Casablanca ; le message générique ne doit pas annoncer un rendez-vous certain.
6. Double clic/requête répétée et modification concurrente : vérifier qu’une seule demande est créée et qu’un conflit d’édition exige une actualisation.
7. Contrôles Turnstile, origine, limite de débit et refus des appels non authentifiés.
8. Tester panne de prestataire, boutons de reprise et retrait de l’accord WhatsApp.
9. Revoir politique de conservation, sauvegardes/restauration, suppression, accès et journaux ; pas de données de patients réels avant approbation.
10. Vérifier les obligations marocaines applicables et formalités CNDP, les prestataires et lieux de traitement, les transferts et les textes FR/AR. Les pages légales restent des brouillons noindex.

## SEO et migration
Les deux accueils sont pré-rendus, canonical et hreflang réciproques ; les articles ont du HTML serveur et un sitemap dynamique. Aucun score 100 ni classement n’est promis. Le PDF concerne l’ancien site et mentionne 19 URL de sitemap : inventorier ces URL et préparer des redirections individuelles avant bascule. Ne pas supprimer l’ancien site sans plan. Confirmer la graphie arabe du nom.

## Vérifications réalisées dans cette livraison
- Build React et pré-rendu FR/AR.
- Compilation des Pages Functions.
- Application de la migration D1 en local.
- Tests automatisés ciblant les refus d’accès, origine, rôles, taille de requête et échappement HTML.
- Aucun envoi réel, aucun test de connexion Access réel ni déploiement effectué ; ils nécessitent vos comptes.
