# TAKATAK Backend — checkpoint de finalisation A–G
Date : 2026-12-10 (02:18 EST)
Dépôt : takatakca/takatakbackend
Branche : main
HEAD GitHub : 9fcfa12efb7ddda3b43424558fb70eaf70e996b8
CI exact HEAD : run 48494234902 — completed / success (job test et toutes ses étapes : npm ci, syntax checks, npm test, intégration PostgreSQL, smoke Compose et trois routes health).
CI source applicative : SHA 1b42611a030d19ece1a69fcf5ab78d4cd876d9a9, run 48320846964 — completed / success.
État global : BLOQUÉ — NON FINALISÉ. Le CI vert ne prouve pas que le SHA courant est déployé dans Coolify.

## Instructions propriétaires à respecter
- PostgreSQL 16 sur Coolify exclusivement; les anciens passages MongoDB/Render dans les documents sont historiques et supersédés.
- SMTP/Nodemailer exclusivement pour les emails OTP. Ne pas remplacer le transport SMTP par l'API Gmail, SendGrid ou un autre fournisseur.
- TAKATAK V1 est l'unique autorité d'identité canonique; ce backend est une API legacy. Ne pas activer TAKATAK_LEGACY_AUTH_RETIRED avant migration/réconciliation des consommateurs et accord explicite.
- Téléphone/Twilio/SMS en pause selon l'ordre propriétaire; ne pas activer ni tester SMS sans nouvelle autorisation explicite.
- Aucun secret, valeur de clé, mot de passe, URI privée ou donnée personnelle dans les notes.
- Google Drive reste DISABLED_BY_ADMIN / indisponible sur le compte Free selon l'information du propriétaire. Ce checkpoint est enregistré dans GitHub seulement; Drive n'a pas été lu ni modifié.
- Issue #7 demeure ouverte. Les règles antérieures de l'issue exigent une approbation explicite pour toute modification de données LIVE, action fournisseur ou communication externe. Le présent utilisateur demande le courriel de clôture une fois le travail terminé; il ne l'est pas encore.

## A–G : preuves et résultat actuel

| Point | Résultat | Éléments examinés | Blocage / prochaine preuve |
|---|---|---|---|
| A — refresh/logout | SOURCE + CI réussis; LIVE non vérifié | controller/refreshController.js : validation session et refresh hash, rotation compare-and-swap, cookies HttpOnly; integration/postgres-session.js couvre le parcours inscription, OTP simulé, dashboard, refresh et logout sur PostgreSQL jetable. Run 48494234902 : étape intégration PostgreSQL et smoke Compose réussies. | Pas de compte de test client contrôlé, pas d'OTP réel ni de reçu de parcours sur le Coolify LIVE. |
| B — TK-BE-007 téléphone | Normalisation source couverte; règle d'archive non décidée | utils/phoneUtils.js : 10 chiffres NANP → +1, E.164 explicite préservé, rejet du national 0-préfixé ambigu; tests de normalisation. scripts/check-archive.js simule 0→+234 sans appliquer la conversion. | Fournir les archives NDJSON par canal privé ou les compteurs produits par check-archive; propriétaire doit confirmer l'origine des numéros 0-préfixés et approuver la règle/migration. SMS/Twilio reste en pause. |
| C — stockage non réversible des mots de passe | NON CONFORME à l'exigence stricte | utils/crypto.js utilise AES-256-GCM et expose encrypt/decrypt; test/legacyCredential.test.js prouve que le secret temporaire Upmind peut être déchiffré. models/User.js masque encryptedPassword par défaut; ensureUpmindClient efface ce champ pour les comptes déjà liés. | Les comptes non liés peuvent encore porter un mot de passe temporaire réversible. Décision propriétaire et migration vers Auth canonique nécessaires; ne pas effacer/transformer les comptes sans plan et autorisation. |
| D — connexion d'audit PostgreSQL read-only | Scripts SELECT seuls présents; connexion dédiée absente; aucun audit LIVE exécuté | audit-session-ttl.js, audit-legacy-phone-identities.js et audit-cutover-readiness.js utilisent db.query; audit-cutover indique productionApproved=false. config/connectDb.js et config/postgres.js utilisent la configuration applicative DATABASE_URL ou PGHOST/PGDATABASE/PGUSER/PGPASSWORD; aucun rôle/variable PG_AUDIT distinct n'est implémenté. | Il faut un rôle PG dédié limité SELECT, un canal d'accès privé et une connexion d'audit séparée. Aucun accès Coolify/PostgreSQL LIVE dans cette session. |
| E — vérification réelle SMTP | Code + tests simulés réussis; livraison réelle non vérifiée | utils/sendOtpToEmail.js utilise Nodemailer SMTP, STARTTLS/TLS 1.2+, validation certificat et échoue fermé sans configuration; test/smtpOtp.test.js utilise un transport mocké. | Aucun email OTP réel envoyé/reçu; configuration Coolify historique = rapport opérateur, pas reçu indépendant. Il faut une identité destinataire de test autorisée et un reçu de livraison depuis le runtime SMTP. |
| F — consommateurs JWKS externes | Inventaire partiel | docs/KEY-ROTATION.md documente le scan des dépôts takatak, takatak-v1 et TAKATAK-APP; aucun consommateur du JWKS backend trouvé dans ces trois. Recherche GitHub du endpoint a retourné la documentation DEPLOYMENT du backend, pas un consommateur externe. Rotation opérateur documentée avec kid takatak-2026-12, mais non re-vérifiée en direct ici. | Confirmer Auth canonique, partenaires, KnowledgeAI, LIVEID-TAKATAK, TAKATAK-Intelligence-OS et tous consommateurs non-code (configurations frontend/partenaires). Ne pas retirer le fallback public ni couper legacy avant preuve complète. |
| G — archivage des logs | NON CONFIGURÉ / NON DOCUMENTÉ | index.js et config/connectDb.js écrivent des messages assainis sur console/stdout; aucun utils/logger.js trouvé. compose.yaml ne définit ni driver d'archive, ni volume/rétention/destination de stockage de logs. | Propriétaire doit choisir destination, rétention, chiffrement, permissions, rotation, sauvegarde et restauration. Ne pas archiver secrets ni données personnelles. |

## Vérification LIVE en ligne — 2026-12-10
- Tentatives GET via le navigateur connecté aux URLs documentées https://backend.takatak.ca/health/live, /health/ready, /health/version et /auth/well-known/jwks.json : toutes inaccessibles par cet outil; aucun statut HTTP ni corps d'origine reçu. Cela ne prouve pas à lui seul une panne DNS ou une panne de l'origine.
- Aucun outil Coolify, aucun journal d'exécution Coolify, aucune session serveur authentifiée et aucun accès PostgreSQL privé n'est disponible dans cette session.
- Les reçus du 2026-12-07 (SHA 26f4e85…, santé et rotation) restent des preuves historiques rapportées dans DEPLOYMENT/PR #21; ils ne certifient pas le SHA actuellement servi.
- Aucun audit LIVE, aucune migration/import, aucune modification de variable, aucun déploiement, aucune mutation fournisseur, aucun SMS et aucun email de vérification n'ont été exécutés pendant cette reprise.
- Le CI du SHA courant 9fcfa12 est réussi et son job test comprend tests unitaires, intégration PostgreSQL jetable et smoke Compose; cela ne remplace aucune preuve de production.

## Prérequis concrets pour atteindre 100 % LIVE
1. Accès authentifié à la ressource Coolify existante et à ses journaux; confirmer repo/branche/service/domaine/SHA réellement déployé et état du service PostgreSQL.
2. Accès à un compte client de test contrôlé et autorisé pour OTP email réel → dashboard → refresh → logout.
3. Archives NDJSON originales (ou compteurs agrégés de check-archive) et décisions écrites sur la conversion 0→+234 et la suppression du stockage réversible.
4. Rôle PostgreSQL distinct strictement SELECT, connexion d'audit séparée, backup confirmé; exécuter audit:cutover, audit:phones et audit:sessions sans mutation.
5. Identité de test SMTP autorisée et reçu de livraison SMTP réel.
6. Inventaire JWKS complet, incluant consommateurs non-code, issuer/audience, kid et statut de migration.
7. Choix propriétaire du système d'archivage des logs et preuve de restauration/accès.

## Limites de cette reprise
- Le fichier est un rapport d'inspection de code, de notes et de CI; ce n'est pas un certificat de mise en production.
- Aucun code applicatif n'a été modifié. Aucun test local n'a été exécuté depuis cette session; les tests cités sont les étapes CI GitHub correspondant au SHA indiqué.
- Aucun courriel de clôture n'est envoyé tant que les critères 100 % LIVE ne sont pas vérifiés. Gmail API ne sera pas utilisée comme substitut à SMTP pour la vérification OTP.
