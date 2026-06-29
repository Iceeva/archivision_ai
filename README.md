# 🏗️ ArchiVision AI

Plateforme SaaS de génération de plans architecturaux par intelligence artificielle.

## 🚀 Stack

- **Frontend** : React 18 + TypeScript + Vite + TailwindCSS + Framer Motion
- **Backend** : Node.js + Express + TypeScript
- **Base de données** : PostgreSQL (Prisma ORM)
- **IA** : Multi-provider (OpenRouter, OpenAI, Anthropic, Google Gemini)
- **3D** : Three.js + React Three Fiber

---

## ⚡ Démarrage rapide

### 1. Installation

```bash
# Cloner et installer
npm install            # installe les dépendances racine
cd client && npm install
cd ../server && npm install
```

### 2. Configuration

```bash
cp .env.example .env
# Remplir DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET
# Ajouter au minimum OPENROUTER_API_KEY (gratuit sur openrouter.ai)
```

### 3. Base de données

```bash
cd server

# PostgreSQL
npx prisma migrate dev --name init
npm run db:seed

# OU SQLite (dev rapide)
# DATABASE_URL=file:./dev.db dans .env
# npx prisma db push && npm run db:seed
```

### 4. Lancer

```bash
# Depuis la racine
npm run dev
# → Frontend: http://localhost:5173
# → Backend:  http://localhost:3001
```
 
---

## 👤 Comptes de démonstration (après seed)

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | admin@archivision.ai | Admin@2024! |
| Architecte | jean.kouassi@archivision.ai | Archi@2024! |
| Demo | demo@archivision.ai | Demo@2024! |

---

## 🤖 Configuration IA (Admin Panel)

L'admin peut configurer les providers IA **sans redémarrer** le serveur :

1. Connectez-vous en tant qu'admin
2. Aller dans **Administration → API & Config**
3. Sélectionner le provider et coller la clé API
4. Cliquer **Tester** puis **Sauvegarder**

### Providers supportés

| Provider | Modèles | Gratuit |
|----------|---------|---------|
| **OpenRouter** | 200+ modèles dont modèles gratuits | ✅ Oui |
| **OpenAI** | GPT-4o, GPT-4o-mini | ❌ |
| **Anthropic** | Claude 3.5 Haiku/Sonnet/Opus | ❌ |
| **Google** | Gemini 1.5 Flash/Pro | ❌ |

> **Recommandation gratuite** : OpenRouter avec `cognitivecomputations/dolphin-mistral-24b-venice-edition:free`

---

## 💳 Configuration Paiement (Admin Panel)

**Administration → API & Config → Paiement**

- **Stripe** : International, cartes bancaires
- **PayDunya** : Mobile Money Afrique de l'Ouest (Orange Money, MTN, Moov, Wave)
- **CinetPay** : Côte d'Ivoire, Sénégal, Bénin, Togo, Cameroun

---

## 🌱 Données de démonstration

Le seed inclut :
- **Villa Luxia - Triplex Prestige Cotonou** : Triplex 6 chambres, 875m², 3 étages, piscine, rooftop lounge, jardin paysager, garage double. Budget estimé 875 000 €.
- 4 plans architecturaux générés (Plan A à D)
- Historique de conversation IA
- Estimations matériaux et budget détaillés

---

## 📁 Structure

```
archivision/
├── client/                    # React + Vite
│   └── src/
│       ├── components/
│       │   ├── admin/         # Dashboard admin + APISettings
│       │   ├── editor/        # FloorPlanView, AIChatPanel
│       │   └── ...
│       ├── services/
│       └── store/
└── server/                    # Express + Prisma
    ├── prisma/
    │   ├── schema.prisma      # Schéma DB (incl. AppSettings)
    │   └── seed.ts            # Données initiales
    └── src/
        ├── routes/
        │   ├── admin.ts       # Config IA + Paiement
        │   └── ai.ts          # Génération plans
        └── services/
            ├── aiService.ts   # Multi-provider IA
            └── planGenerator.ts # Génération + parsing robuste
```

---

## 🐛 Corrections apportées

1. **Génération de plans** : Parsing JSON robuste (5 stratégies de parsing), meilleure gestion d'erreurs, fallback procédural amélioré
2. **Admin API** : Gestion dynamique des clés IA (OpenRouter/OpenAI/Anthropic/Google) sans redémarrage
3. **Admin Paiement** : Configuration Stripe / PayDunya / CinetPay depuis l'interface
4. **Cache config** : TTL 60s pour éviter les requêtes DB excessives
5. **Test de connexion** : Bouton "Tester" pour vérifier chaque clé API
6. **Seed** : Triplex luxueux complet avec plans, estimations et historique IA
