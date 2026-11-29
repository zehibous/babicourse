# Vidéo BabiCourse : voix off + découpage

- Public : restaurants, boutiques, pharmacies et services de coursiers d'Abidjan qui ont des livreurs.
- Format : vertical téléphone (TikTok, Reels, Statut WhatsApp). Durée visée : **60 à 70 s**.
- Captures : `marketing/video-captures/` (12 images, 1170 x 2532, entreprise fictive « Saveurs d'Abidjan », supprimée après les captures).

## 1. Texte à coller dans ElevenLabs

Copier **uniquement** le bloc ci-dessous. L'adresse web est écrite en toutes lettres.
« Babi Course » est écrit en deux mots pour que la voix le prononce bien.
Un saut de ligne = une petite pause (et un repère pour caler le montage).

```text
Vos livreurs sont partis... et vous ne savez pas où ils sont ?

Fini les appels pour demander : « Tu es où ? »

Découvrez Babi Course : vous suivez vos livreurs en direct, sur une carte, jusqu'à la destination.

Enregistrez vos livreurs une seule fois : nom, téléphone et immatriculation.

Créez une livraison : choisissez le livreur et l'adresse, avec un repère si besoin.

Le lien part au livreur par WhatsApp, en un seul clic.

Il l'ouvre sur son téléphone, il appuie sur « Démarrer la course »... et c'est parti. Rien à installer.

Sur votre carte, vous voyez tous vos livreurs en même temps, avec leur trajet.

Pour chacun : la distance qui reste, le temps, et l'heure d'arrivée.

Vous êtes prévenu dès qu'un livreur arrive à destination.

Et si un livreur ne donne plus de nouvelles, Babi Course vous alerte tout de suite.

Chaque livraison est gardée dans l'historique.

Babi Course est gratuit pendant la phase de lancement.

Babi Course. Vos livreurs, en direct.
Essayez sur babicourse point digit tiret agence point com.
```

### Réglages conseillés dans ElevenLabs
- Modèle : **Multilingual v2** (le meilleur pour le français).
- Voix : française, chaleureuse et dynamique. Écouter 2 ou 3 voix sur la première phrase avant de choisir
  (la vidéo Factoo a utilisé « Nico – French Ads »).
- Stabilité ≈ **45-50 %** · Similarité ≈ **75 %** · Style **0 à 15 %**.
- Exporter en **MP3** et le déposer dans `babicourse/marketing/` (par exemple `voix-off.mp3`).
- Si « Babi Course » est mal prononcé, essayer « Babi Coursse » ou « Bâbi Course ».

## 2. Découpage : quelle image sur quelle phrase

Durées indicatives, recalées sur le vrai MP3 avec `timing.cjs`.

| # | Phrase | Capture(s) | Titre à l'écran | Animation |
|---|---|---|---|---|
| 1 | Vos livreurs sont partis… | aucune (fond orange) | « Vos livreurs… **où sont-ils ?** » | mots qui rebondissent, point d'interrogation |
| 2 | Fini les appels… | aucune | « Tu es où ? » barré | bulle d'appel barrée d'un trait rouge |
| 3 | Découvrez Babi Course… | logo puis 01-accueil | **BabiCourse** · suivi en direct | logo qui tourne, zoom sur le titre |
| 4 | Enregistrez vos livreurs… | 05-livreurs | 1. Vos livreurs | pastilles nom / téléphone / plaque |
| 5 | Créez une livraison… | 06-nouvelle-livraison | 2. Une livraison | cadre sur la destination et le repère |
| 6 | Le lien part par WhatsApp… | 07-livraison-creee | Envoyé en 1 clic | « doigt » sur le bouton WhatsApp |
| 7 | Il l'ouvre… Démarrer… | 08-livreur-demarrer → 09-livreur-en-route | 3. Le livreur démarre | doigt sur « Démarrer », pastille « Rien à installer » |
| 8 | Sur votre carte… | 03-carte-en-direct | Tous vos livreurs **en direct** | zoom lent sur la carte |
| 9 | Pour chacun… | 04-courses-en-cours | Reste · Temps · Arrivée | cartes compteurs 3,7 km / 5 min / ~12:57 |
| 10 | Vous êtes prévenu… | 04-courses-en-cours (bas) | Arrivé à destination | cadre vert sur le badge |
| 11 | Signal perdu… alerte | 10-signal-perdu | Alerte **signal perdu** | cadre rouge, pastille « Appeler » |
| 12 | Historique | 11-historique | Tout est gardé | zoom sur les fiches « Livrée » |
| 13 | Gratuit… | 12-menu ou 02-essai-etape1 | **Gratuit** pendant le lancement | carte « Gratuit » |
| 14 | Fin | carte de fin | babicourse.digit-agence.com | logo, slogan, adresse tapée, bouton qui pulse |

## 3. Règles
- Données fictives uniquement (entreprise « Saveurs d'Abidjan », livreurs inventés, numéros 07 00 00 00 0x).
- Vraies captures de l'appli et vrai logo, pas de version redessinée par une IA.
- Sous-titres obligatoires (beaucoup regardent sans le son).
- Musique de fond : à ajouter dans TikTok (pas de musique protégée dans le fichier).
