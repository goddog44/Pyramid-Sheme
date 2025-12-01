# API Reference - Système Pyramide de Ponzi

## Base URL
```
https://votre-projet.supabase.co/functions/v1
```

## Authentication

La plupart des endpoints nécessitent un JWT token Supabase dans l'en-tête Authorization :
```
Authorization: Bearer <jwt_token>
```

---

## Endpoints

### 1. POST /auth-register
Créer un nouveau compte utilisateur.

**Auth:** Non requis

**Request Body:**
```json
{
  "email": "string (required)",
  "password": "string (required)",
  "referralCode": "string (optional)"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "string",
    "referralCode": "string",
    "pointsBalance": 1000
  }
}
```

**Error Responses:**
- 400: Email ou mot de passe manquant
- 400: Code de parrainage invalide
- 400: Email déjà utilisé
- 500: Erreur serveur

---

### 2. GET /get-user-data
Récupérer toutes les données de l'utilisateur connecté.

**Auth:** Requis

**Success Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "email": "string",
    "referralCode": "string",
    "pointsBalance": number,
    "lastDailyBonus": "date|null",
    "canCollectDailyBonus": boolean,
    "referralsCount": number,
    "createdAt": "timestamp"
  },
  "machines": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "price": number,
      "daily_earnings": number,
      "total_earned": number,
      "purchase_date": "timestamp",
      "expiry_date": "timestamp",
      "last_earnings_date": "date",
      "is_active": boolean,
      "created_at": "timestamp"
    }
  ],
  "recentTransactions": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "type": "string",
      "amount": number,
      "balance_after": number,
      "related_user_id": "uuid|null",
      "related_machine_id": "uuid|null",
      "metadata": object,
      "created_at": "timestamp"
    }
  ]
}
```

**Error Responses:**
- 401: Non authentifié
- 404: Utilisateur non trouvé
- 500: Erreur serveur

---

### 3. GET /get-machine-types
Lister tous les types de machines disponibles à l'achat.

**Auth:** Requis

**Success Response (200):**
```json
{
  "machineTypes": [
    {
      "id": "uuid",
      "price": number,
      "dailyReturnRate": 0.15,
      "dailyEarnings": number,
      "durationDays": 90,
      "totalReturn": number,
      "roi": number,
      "createdAt": "timestamp"
    }
  ]
}
```

**Calculs inclus:**
- `dailyEarnings` = price × 0.15
- `totalReturn` = dailyEarnings × 90
- `roi` = ((totalReturn - price) / price) × 100

**Error Responses:**
- 401: Non authentifié
- 500: Erreur serveur

---

### 4. POST /purchase-machine
Acheter une machine avec des points.

**Auth:** Requis

**Request Body:**
```json
{
  "machineTypeId": "uuid (required)"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "machine": {
    "id": "uuid",
    "price": number,
    "dailyEarnings": number,
    "expiryDate": "timestamp"
  },
  "newBalance": number
}
```

**Effets secondaires:**
- Déduit le prix du solde de l'utilisateur
- Crée une nouvelle machine
- Crée une transaction `machine_purchase`
- Si l'utilisateur a un parrain : crédite 25% du prix au parrain + transaction `referral_bonus`

**Error Responses:**
- 400: ID du type de machine manquant
- 400: Type de machine invalide
- 400: Solde insuffisant
- 401: Non authentifié
- 404: Utilisateur non trouvé
- 500: Erreur serveur

---

### 5. POST /collect-daily-bonus
Collecter le bonus quotidien de 10 points.

**Auth:** Requis

**Request Body:** Aucun

**Success Response (200):**
```json
{
  "success": true,
  "bonusAmount": 10,
  "newBalance": number
}
```

**Effets secondaires:**
- Ajoute 10 points au solde
- Met à jour `last_daily_bonus` à aujourd'hui
- Crée une transaction `daily_bonus`

**Error Responses:**
- 400: Bonus déjà collecté aujourd'hui
- 401: Non authentifié
- 404: Utilisateur non trouvé
- 500: Erreur serveur

---

### 6. POST /recharge-points
Recharger des points sur le compte (simulation).

**Auth:** Requis

**Request Body:**
```json
{
  "amount": number (required, > 0)
}
```

**Success Response (200):**
```json
{
  "success": true,
  "amountAdded": number,
  "newBalance": number
}
```

**Effets secondaires:**
- Ajoute le montant au solde
- Crée une transaction `recharge`

**Error Responses:**
- 400: Montant invalide
- 401: Non authentifié
- 404: Utilisateur non trouvé
- 500: Erreur serveur

---

### 7. POST /withdraw-points
Retirer des points du compte.

**Auth:** Requis

**Request Body:**
```json
{
  "amount": number (required, >= 1000)
}
```

**Success Response (200):**
```json
{
  "success": true,
  "grossAmount": number,
  "fee": number,
  "netAmount": number,
  "newBalance": number
}
```

**Calculs:**
- `fee` = amount × 0.20 (20%)
- `netAmount` = amount - fee (80%)
- `newBalance` = solde_actuel - amount

**Effets secondaires:**
- Déduit le montant brut du solde
- Crée une transaction `withdrawal` avec metadata des frais

**Error Responses:**
- 400: Montant invalide
- 400: Montant minimum 1000 points
- 400: Solde insuffisant
- 401: Non authentifié
- 404: Utilisateur non trouvé
- 500: Erreur serveur

---

### 8. POST /process-daily-earnings
Traiter les gains quotidiens de toutes les machines actives. (CRON)

**Auth:** Non requis (usage interne)

**Request Body:** Aucun

**Success Response (200):**
```json
{
  "success": true,
  "processed": number,
  "expired": number,
  "total": number
}
```

**Logique:**
- Récupère toutes les machines actives non traitées aujourd'hui
- Pour chaque machine :
  - Si expirée (>= 90 jours) : désactive la machine
  - Sinon : calcule et distribue les gains quotidiens
  - Met à jour `total_earned` et `last_earnings_date`
  - Crédite le solde de l'utilisateur
  - Crée une transaction `machine_earnings`

**Note:** Cette fonction doit être appelée par un CRON job quotidien.

**Error Responses:**
- 500: Erreur serveur

---

## Types de Transactions

| Type              | Description                          | Montant     |
|-------------------|--------------------------------------|-------------|
| `signup_bonus`    | Bonus de création de compte          | +1000       |
| `daily_bonus`     | Bonus quotidien                      | +10         |
| `recharge`        | Recharge de points                   | +variable   |
| `withdrawal`      | Retrait de points                    | -variable   |
| `machine_purchase`| Achat de machine                     | -prix       |
| `referral_bonus`  | Commission de parrainage             | +25% prix   |
| `machine_earnings`| Gains quotidiens d'une machine       | +variable   |

---

## Codes d'Erreur

| Code | Signification              |
|------|----------------------------|
| 200  | Succès                     |
| 201  | Création réussie           |
| 400  | Requête invalide           |
| 401  | Non authentifié            |
| 404  | Ressource non trouvée      |
| 500  | Erreur serveur interne     |

---

## Exemples avec curl

### Créer un compte
```bash
curl -X POST https://votre-projet.supabase.co/functions/v1/auth-register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "SecurePass123",
    "referralCode": "BOB12345"
  }'
```

### Récupérer les données utilisateur
```bash
curl -X GET https://votre-projet.supabase.co/functions/v1/get-user-data \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Acheter une machine
```bash
curl -X POST https://votre-projet.supabase.co/functions/v1/purchase-machine \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "machineTypeId": "uuid-du-type"
  }'
```

### Collecter le bonus quotidien
```bash
curl -X POST https://votre-projet.supabase.co/functions/v1/collect-daily-bonus \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Retirer des points
```bash
curl -X POST https://votre-projet.supabase.co/functions/v1/withdraw-points \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "amount": 5000
  }'
```

---

## Exemples avec JavaScript

### Configuration de base
```javascript
const SUPABASE_URL = 'https://votre-projet.supabase.co';
const SUPABASE_ANON_KEY = 'votre_anon_key';

// Avec @supabase/supabase-js
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

### S'inscrire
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
console.log(data.user.referralCode); // Code d'Alice pour ses filleuls
```

### Se connecter (Supabase Auth)
```javascript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'alice@example.com',
  password: 'SecurePass123'
});

const token = data.session.access_token;
```

### Appeler un endpoint protégé
```javascript
const { data: { session } } = await supabase.auth.getSession();
const token = session.access_token;

const response = await fetch(`${SUPABASE_URL}/functions/v1/get-user-data`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const userData = await response.json();
console.log(userData.user.pointsBalance);
```

### Acheter une machine
```javascript
const { data: machineTypes } = await fetch(`${SUPABASE_URL}/functions/v1/get-machine-types`, {
  headers: { 'Authorization': `Bearer ${token}` }
}).then(r => r.json());

const machine5k = machineTypes.machineTypes.find(m => m.price === 5000);

const response = await fetch(`${SUPABASE_URL}/functions/v1/purchase-machine`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    machineTypeId: machine5k.id
  })
});

const result = await response.json();
console.log(`Machine achetée! Nouveau solde: ${result.newBalance}`);
```

---

## Metadata dans les Transactions

### `signup_bonus`
```json
{
  "description": "Bonus de création de compte"
}
```

### `daily_bonus`
```json
{
  "description": "Bonus quotidien"
}
```

### `recharge`
```json
{
  "description": "Recharge de points"
}
```

### `withdrawal`
```json
{
  "gross_amount": 5000,
  "fee": 1000,
  "net_amount": 4000,
  "fee_rate": 0.20
}
```

### `machine_purchase`
```json
{
  "machine_price": 10000
}
```

### `referral_bonus`
```json
{
  "commission_rate": 0.25,
  "machine_price": 10000
}
```

### `machine_earnings`
```json
{
  "days_processed": 1,
  "daily_earnings": 1500
}
```

---

## Rate Limiting

Actuellement aucune limite de taux n'est implémentée. Pour un usage en production, il est recommandé d'ajouter :
- Limitation des recharges par jour
- Limitation des retraits par jour
- Protection contre les appels répétés au bonus quotidien

---

## CORS

Tous les endpoints sont configurés avec :
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization, X-Client-Info, Apikey
```

---

## Notes Importantes

1. **Pas d'argent réel** : Tous les montants sont en points fictifs
2. **CRON obligatoire** : `process-daily-earnings` doit être appelé quotidiennement
3. **Tokens JWT** : Expiration par défaut de 1 heure (configurable dans Supabase Auth)
4. **Timezone** : Tous les timestamps sont en UTC
5. **Précision décimale** : Type `numeric` en base de données pour éviter les erreurs d'arrondi
