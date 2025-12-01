# Système de Sensibilisation aux Pyramides de Ponzi

## Vue d'ensemble

Ce système simule une plateforme d'investissement pyramidale utilisant des points fictifs. Il est conçu comme outil éducatif pour démontrer les mécanismes des systèmes de Ponzi et des pyramides de Ponzi.

**IMPORTANT : Aucun argent réel n'est utilisé. Tous les points sont fictifs.**

---

## Architecture du Système

### Base de données (Supabase)

Le système utilise 4 tables principales :

#### 1. `users`
Stocke les informations des utilisateurs
- `id` : Identifiant unique (UUID)
- `email` : Adresse email (unique)
- `password_hash` : Hash du mot de passe
- `referral_code` : Code de parrainage unique (8 caractères)
- `referred_by` : ID du parrain (nullable)
- `points_balance` : Solde de points (défaut: 1000)
- `last_daily_bonus` : Date du dernier bonus quotidien
- `created_at` / `updated_at` : Timestamps

#### 2. `machine_types`
Définit les types de machines disponibles
- `id` : Identifiant unique
- `price` : Prix en points (2000, 5000, 8000, 10000, 25000, 50000, 100000)
- `daily_return_rate` : Taux de retour journalier (15% = 0.15)
- `duration_days` : Durée de vie (90 jours)
- `is_active` : Machine disponible à l'achat

#### 3. `machines`
Machines achetées par les utilisateurs
- `id` : Identifiant unique
- `user_id` : Propriétaire
- `price` : Prix d'achat
- `daily_earnings` : Gains journaliers (15% du prix)
- `total_earned` : Total accumulé
- `purchase_date` : Date d'achat
- `expiry_date` : Date d'expiration (achat + 90 jours)
- `last_earnings_date` : Dernière date de calcul des gains
- `is_active` : Machine active/expirée

#### 4. `transactions`
Historique de toutes les opérations
- `id` : Identifiant unique
- `user_id` : Utilisateur concerné
- `type` : Type de transaction (voir ci-dessous)
- `amount` : Montant (positif/négatif)
- `balance_after` : Solde après transaction
- `related_user_id` : ID utilisateur lié (parrainages)
- `related_machine_id` : ID machine liée
- `metadata` : Données additionnelles (JSON)
- `created_at` : Date de la transaction

**Types de transactions :**
- `signup_bonus` : Bonus de création de compte (1000 points)
- `daily_bonus` : Bonus quotidien (+10 points)
- `recharge` : Recharge de points
- `withdrawal` : Retrait de points
- `machine_purchase` : Achat de machine
- `referral_bonus` : Commission de parrainage (25%)
- `machine_earnings` : Gains des machines

---

## Edge Functions (API)

### 1. `auth-register` (POST)
**URL:** `/functions/v1/auth-register`
**Auth:** Non requis
**Description:** Création d'un nouveau compte

**Requête:**
```json
{
  "email": "user@example.com",
  "password": "motdepasse123",
  "referralCode": "ABC12345" // Optionnel
}
```

**Réponse:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "referralCode": "XYZ78910",
    "pointsBalance": 1000
  }
}
```

**Logique:**
1. Validation email/password
2. Vérification du code de parrainage (si fourni)
3. Création utilisateur Supabase Auth
4. Génération code de parrainage unique
5. Attribution 1000 points bonus
6. Enregistrement transaction `signup_bonus`

---

### 2. `get-user-data` (GET)
**URL:** `/functions/v1/get-user-data`
**Auth:** Requis (JWT)
**Description:** Récupère toutes les données de l'utilisateur

**Réponse:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "referralCode": "XYZ78910",
    "pointsBalance": 5340,
    "lastDailyBonus": "2025-11-30",
    "canCollectDailyBonus": true,
    "referralsCount": 3,
    "createdAt": "2025-11-15T10:00:00Z"
  },
  "machines": [...],
  "recentTransactions": [...]
}
```

---

### 3. `get-machine-types` (GET)
**URL:** `/functions/v1/get-machine-types`
**Auth:** Requis (JWT)
**Description:** Liste tous les types de machines disponibles

**Réponse:**
```json
{
  "machineTypes": [
    {
      "id": "uuid",
      "price": 2000,
      "dailyReturnRate": 0.15,
      "dailyEarnings": 300,
      "durationDays": 90,
      "totalReturn": 27000,
      "roi": 1250
    },
    ...
  ]
}
```

**Calculs:**
- `dailyEarnings` = `price × 0.15`
- `totalReturn` = `dailyEarnings × 90`
- `roi` = `((totalReturn - price) / price) × 100`

---

### 4. `purchase-machine` (POST)
**URL:** `/functions/v1/purchase-machine`
**Auth:** Requis (JWT)
**Description:** Acheter une machine

**Requête:**
```json
{
  "machineTypeId": "uuid-du-type"
}
```

**Réponse:**
```json
{
  "success": true,
  "machine": {
    "id": "uuid",
    "price": 5000,
    "dailyEarnings": 750,
    "expiryDate": "2026-03-01T10:00:00Z"
  },
  "newBalance": 3000
}
```

**Logique:**
1. Vérification solde suffisant
2. Déduction du prix
3. Création de la machine
4. Calcul date d'expiration (aujourd'hui + 90 jours)
5. Si parrain existe : attribution 25% du prix au parrain
6. Enregistrement transactions (`machine_purchase` + `referral_bonus` si applicable)

---

### 5. `collect-daily-bonus` (POST)
**URL:** `/functions/v1/collect-daily-bonus`
**Auth:** Requis (JWT)
**Description:** Collecter le bonus quotidien

**Réponse:**
```json
{
  "success": true,
  "bonusAmount": 10,
  "newBalance": 5350
}
```

**Logique:**
1. Vérification : bonus non déjà collecté aujourd'hui
2. Ajout de 10 points
3. Mise à jour `last_daily_bonus` à aujourd'hui
4. Enregistrement transaction `daily_bonus`

---

### 6. `recharge-points` (POST)
**URL:** `/functions/v1/recharge-points`
**Auth:** Requis (JWT)
**Description:** Recharger des points (simulation)

**Requête:**
```json
{
  "amount": 5000
}
```

**Réponse:**
```json
{
  "success": true,
  "amountAdded": 5000,
  "newBalance": 10350
}
```

---

### 7. `withdraw-points` (POST)
**URL:** `/functions/v1/withdraw-points`
**Auth:** Requis (JWT)
**Description:** Retirer des points

**Requête:**
```json
{
  "amount": 2000
}
```

**Réponse:**
```json
{
  "success": true,
  "grossAmount": 2000,
  "fee": 400,
  "netAmount": 1600,
  "newBalance": 8350
}
```

**Logique:**
1. Vérification montant ≥ 1000 points
2. Vérification solde suffisant
3. Calcul frais (20% du montant)
4. Déduction du montant brut
5. Enregistrement transaction `withdrawal` avec métadonnées des frais

**Règles:**
- Minimum : 1000 points
- Frais : 20% retenus par le système
- Montant net reçu : 80% du montant demandé

---

### 8. `process-daily-earnings` (POST)
**URL:** `/functions/v1/process-daily-earnings`
**Auth:** Non requis (appelé par CRON)
**Description:** Traite les gains quotidiens de toutes les machines

**Réponse:**
```json
{
  "success": true,
  "processed": 45,
  "expired": 3,
  "total": 48
}
```

**Logique:**
1. Récupération de toutes les machines actives non traitées aujourd'hui
2. Pour chaque machine :
   - Si expirée (≥ 90 jours) : marquer `is_active = false`
   - Sinon :
     - Calculer jours depuis dernier traitement
     - Ajouter gains (dailyEarnings × jours)
     - Mettre à jour `total_earned` et `last_earnings_date`
     - Créditer le solde de l'utilisateur
     - Enregistrer transaction `machine_earnings`

**Note:** Cette fonction doit être appelée quotidiennement via un CRON job.

---

## Règles Métier

### Création de compte
- ✅ Gratuit
- ✅ 1000 points offerts automatiquement
- ✅ Code de parrainage unique généré (8 caractères alphanumériques)
- ✅ Possibilité d'entrer un code de parrainage lors de l'inscription

### Parrainage
- ✅ Le parrain reçoit 25% du prix lors de chaque achat de machine par son filleul
- ✅ Commission versée instantanément
- ✅ Pas de limite au nombre de filleuls

### Bonus quotidien
- ✅ +10 points par jour
- ✅ Doit être collecté manuellement
- ✅ Un seul bonus par jour (vérification via `last_daily_bonus`)

### Machines
**Prix disponibles:** 2000, 5000, 8000, 10000, 25000, 50000, 100000 points

**Fonctionnement:**
- ✅ Gains : 15% du prix d'achat par jour
- ✅ Durée : 90 jours
- ✅ Gains automatiques (via CRON quotidien)
- ✅ Après 90 jours : machine désactivée, plus de gains

**Exemple (machine 10 000 points):**
- Prix : 10 000 points
- Gains/jour : 1 500 points
- Total sur 90 jours : 135 000 points
- ROI : 1 250%

### Recharges
- ✅ Montant libre (positif)
- ✅ Instantané
- ✅ Aucun frais

### Retraits
- ✅ Minimum : 1 000 points
- ✅ Frais : 20% retenus
- ✅ Montant net = 80% du montant demandé
- ✅ Exemple : retrait de 2000 → 400 frais → 1600 net

---

## Sécurité (Row Level Security)

Toutes les tables sont protégées par RLS :

### `users`
- SELECT : Utilisateur peut voir son propre profil uniquement
- UPDATE : Utilisateur peut modifier son propre profil uniquement

### `machines`
- SELECT : Utilisateur voit uniquement ses machines
- INSERT : Utilisateur peut créer des machines pour lui-même
- UPDATE : Utilisateur peut modifier uniquement ses machines

### `transactions`
- SELECT : Utilisateur voit uniquement ses transactions
- INSERT : Utilisateur peut créer des transactions pour lui-même

### `machine_types`
- SELECT : Tous les utilisateurs authentifiés peuvent voir les types actifs

---

## Workflow Principal

### 1. Inscription d'un nouvel utilisateur
```
User → auth-register
  ↓
  Vérification code parrainage (optionnel)
  ↓
  Création compte Supabase Auth
  ↓
  Génération code parrainage unique
  ↓
  Attribution 1000 points
  ↓
  Transaction: signup_bonus
  ↓
  Retour: user + referralCode
```

### 2. Achat d'une machine
```
User → purchase-machine
  ↓
  Vérification solde ≥ prix
  ↓
  Déduction prix du solde
  ↓
  Création machine (expiry = +90 jours)
  ↓
  Transaction: machine_purchase
  ↓
  Si parrain existe:
    ↓
    Crédit 25% au parrain
    ↓
    Transaction: referral_bonus
  ↓
  Retour: machine + newBalance
```

### 3. Gains quotidiens (automatique)
```
CRON (quotidien) → process-daily-earnings
  ↓
  Pour chaque machine active:
    ↓
    Si expirée → is_active = false
    ↓
    Sinon:
      ↓
      Calcul jours × dailyEarnings
      ↓
      Ajout au total_earned
      ↓
      Crédit solde utilisateur
      ↓
      Transaction: machine_earnings
```

### 4. Collecte bonus quotidien
```
User → collect-daily-bonus
  ↓
  Vérification: last_daily_bonus ≠ aujourd'hui
  ↓
  Ajout 10 points
  ↓
  last_daily_bonus = aujourd'hui
  ↓
  Transaction: daily_bonus
  ↓
  Retour: newBalance
```

### 5. Retrait de points
```
User → withdraw-points
  ↓
  Vérification: amount ≥ 1000
  ↓
  Vérification: solde ≥ amount
  ↓
  Calcul fee = amount × 20%
  ↓
  Déduction amount du solde
  ↓
  Transaction: withdrawal (metadata avec fee)
  ↓
  Retour: grossAmount, fee, netAmount
```

---

## Configuration CRON

Pour que les gains des machines soient distribués automatiquement, configurez un CRON job quotidien :

**Recommandation:** Exécuter tous les jours à 00:05 (UTC)

**Endpoint à appeler:**
```
POST https://votre-projet.supabase.co/functions/v1/process-daily-earnings
```

**Exemple avec crontab:**
```bash
5 0 * * * curl -X POST https://votre-projet.supabase.co/functions/v1/process-daily-earnings
```

**Ou avec Supabase Edge Functions + pg_cron:**
```sql
SELECT cron.schedule(
  'process-daily-earnings',
  '5 0 * * *',
  $$
  SELECT net.http_post(
    url := 'https://votre-projet.supabase.co/functions/v1/process-daily-earnings',
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  $$
);
```

---

## Exemples d'Utilisation

### Créer un compte avec parrainage
```javascript
const response = await fetch(`${SUPABASE_URL}/functions/v1/auth-register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'alice@example.com',
    password: 'SecurePass123',
    referralCode: 'BOB12345'
  })
});

const data = await response.json();
// data.user.referralCode → Code d'Alice pour ses futurs filleuls
```

### Acheter une machine
```javascript
const response = await fetch(`${SUPABASE_URL}/functions/v1/purchase-machine`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${userToken}`
  },
  body: JSON.stringify({
    machineTypeId: 'uuid-type-5000'
  })
});

const data = await response.json();
// Alice achète une machine de 5000 points
// Bob (parrain) reçoit 1250 points (25%)
```

### Collecter le bonus quotidien
```javascript
const response = await fetch(`${SUPABASE_URL}/functions/v1/collect-daily-bonus`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${userToken}`
  }
});

const data = await response.json();
// +10 points ajoutés
```

### Retirer des points
```javascript
const response = await fetch(`${SUPABASE_URL}/functions/v1/withdraw-points`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${userToken}`
  },
  body: JSON.stringify({
    amount: 5000
  })
});

const data = await response.json();
// grossAmount: 5000
// fee: 1000 (20%)
// netAmount: 4000 (reçu)
```

---

## Calculs Financiers

### Machine de 10 000 points

| Jour | Gains quotidiens | Total accumulé |
|------|------------------|----------------|
| 1    | 1 500            | 1 500          |
| 30   | 1 500            | 45 000         |
| 60   | 1 500            | 90 000         |
| 90   | 1 500            | 135 000        |

**Résultat:**
- Investissement : 10 000 points
- Retour total : 135 000 points
- Profit : 125 000 points
- ROI : 1 250%

**Avec parrainage:**
- Filleul achète machine 10 000
- Parrain reçoit : 2 500 points (25%)

---

## Points Pédagogiques

Ce système illustre plusieurs caractéristiques des arnaques pyramidales :

1. **Rendements irréalistes** : 15%/jour = 1250% ROI en 90 jours
2. **Système de parrainage** : Incitation à recruter de nouveaux membres
3. **Frais de retrait** : Difficile de sortir son argent (20% de frais)
4. **Bonus attractifs** : Bonus de bienvenue pour attirer les victimes
5. **Complexité apparente** : Terminologie technique pour masquer l'arnaque
6. **Durée limitée** : Les machines expirent pour forcer le réinvestissement

**Message éducatif:**
Dans la réalité, ces systèmes s'effondrent lorsque les nouveaux entrants se tarissent. Les premiers investisseurs sont payés avec l'argent des nouveaux, créant une illusion de profits. Finalement, la majorité des participants perdent leur argent.

---

## Support Technique

### Vérifier l'état de la base de données
```sql
-- Nombre total d'utilisateurs
SELECT COUNT(*) FROM users;

-- Machines actives
SELECT COUNT(*) FROM machines WHERE is_active = true;

-- Total des points en circulation
SELECT SUM(points_balance) FROM users;

-- Transactions par type
SELECT type, COUNT(*), SUM(amount)
FROM transactions
GROUP BY type;
```

### Réinitialiser un utilisateur (admin)
```sql
-- Réinitialiser solde et bonus
UPDATE users
SET points_balance = 1000, last_daily_bonus = NULL
WHERE email = 'user@example.com';

-- Désactiver toutes ses machines
UPDATE machines
SET is_active = false
WHERE user_id = 'user-uuid';
```

---

## Variables d'Environnement

Les Edge Functions utilisent automatiquement :
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Ces variables sont pré-configurées par Supabase.

---

## Conclusion

Ce système fournit une simulation complète d'une plateforme pyramidale pour sensibiliser aux dangers de ces arnaques. Tous les mécanismes classiques sont reproduits fidèlement avec des points fictifs, permettant aux étudiants de comprendre ces systèmes sans risque financier.
