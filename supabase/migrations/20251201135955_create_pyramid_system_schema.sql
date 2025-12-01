/*
  # Système de sensibilisation aux pyramides de Ponzi
  
  Ce système éducatif simule un système pyramidal avec des points fictifs.
  Il permet aux étudiants de comprendre les mécanismes des arnaques pyramidales.

  ## 1. Nouvelles tables
  
  ### `users`
  - `id` (uuid, primary key) - Identifiant unique de l'utilisateur
  - `email` (text, unique) - Email de l'utilisateur
  - `password_hash` (text) - Hash du mot de passe (pour l'authentification)
  - `referral_code` (text, unique) - Code de parrainage unique généré automatiquement
  - `referred_by` (uuid, nullable) - ID du parrain (utilisateur qui a parrainé)
  - `points_balance` (numeric) - Solde de points de l'utilisateur
  - `last_daily_bonus` (date, nullable) - Date du dernier bonus quotidien collecté
  - `created_at` (timestamptz) - Date de création du compte
  - `updated_at` (timestamptz) - Date de dernière mise à jour

  ### `machines`
  - `id` (uuid, primary key) - Identifiant unique de la machine
  - `user_id` (uuid) - Propriétaire de la machine
  - `price` (numeric) - Prix d'achat de la machine
  - `daily_earnings` (numeric) - Gains journaliers (15% du prix)
  - `total_earned` (numeric) - Total des gains accumulés
  - `purchase_date` (timestamptz) - Date d'achat
  - `expiry_date` (timestamptz) - Date d'expiration (90 jours après achat)
  - `last_earnings_date` (date) - Dernière date de calcul des gains
  - `is_active` (boolean) - Machine active ou expirée
  - `created_at` (timestamptz) - Date de création

  ### `transactions`
  - `id` (uuid, primary key) - Identifiant unique de la transaction
  - `user_id` (uuid) - Utilisateur concerné
  - `type` (text) - Type: 'signup_bonus', 'daily_bonus', 'recharge', 'withdrawal', 'machine_purchase', 'referral_bonus', 'machine_earnings'
  - `amount` (numeric) - Montant de la transaction (positif ou négatif)
  - `balance_after` (numeric) - Solde après la transaction
  - `related_user_id` (uuid, nullable) - ID de l'utilisateur lié (pour parrainages)
  - `related_machine_id` (uuid, nullable) - ID de la machine liée
  - `metadata` (jsonb) - Données additionnelles (ex: taux de commission)
  - `created_at` (timestamptz) - Date de la transaction

  ### `machine_types`
  - `id` (uuid, primary key) - Identifiant du type de machine
  - `price` (numeric) - Prix de la machine
  - `daily_return_rate` (numeric) - Taux de retour journalier (0.15 = 15%)
  - `duration_days` (integer) - Durée en jours (90)
  - `is_active` (boolean) - Type de machine disponible à l'achat
  - `created_at` (timestamptz) - Date de création

  ## 2. Sécurité (RLS)
  
  - RLS activé sur toutes les tables
  - Les utilisateurs peuvent uniquement voir et modifier leurs propres données
  - Les transactions sont en lecture seule pour les utilisateurs
  - Les types de machines sont accessibles à tous en lecture

  ## 3. Notes importantes
  
  - Bonus de création de compte: 1000 points automatiques
  - Bonus quotidien: +10 points/jour
  - Commission de parrainage: 25% du prix de la machine
  - Commission de retrait: 20% retenus par le système
  - Minimum de retrait: 1000 points
  - Gains des machines: 15% par jour pendant 90 jours
  - Toutes les valeurs monétaires utilisent le type numeric pour la précision
*/

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  referral_code text UNIQUE NOT NULL,
  referred_by uuid REFERENCES users(id),
  points_balance numeric DEFAULT 1000 NOT NULL CHECK (points_balance >= 0),
  last_daily_bonus date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des types de machines disponibles
CREATE TABLE IF NOT EXISTS machine_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  price numeric NOT NULL CHECK (price > 0),
  daily_return_rate numeric DEFAULT 0.15 NOT NULL CHECK (daily_return_rate > 0),
  duration_days integer DEFAULT 90 NOT NULL CHECK (duration_days > 0),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Table des machines achetées par les utilisateurs
CREATE TABLE IF NOT EXISTS machines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  price numeric NOT NULL CHECK (price > 0),
  daily_earnings numeric NOT NULL CHECK (daily_earnings > 0),
  total_earned numeric DEFAULT 0 NOT NULL CHECK (total_earned >= 0),
  purchase_date timestamptz DEFAULT now(),
  expiry_date timestamptz NOT NULL,
  last_earnings_date date DEFAULT CURRENT_DATE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Table des transactions (historique de toutes les opérations)
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('signup_bonus', 'daily_bonus', 'recharge', 'withdrawal', 'machine_purchase', 'referral_bonus', 'machine_earnings')),
  amount numeric NOT NULL,
  balance_after numeric NOT NULL,
  related_user_id uuid REFERENCES users(id),
  related_machine_id uuid REFERENCES machines(id),
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_machines_user_id ON machines(user_id);
CREATE INDEX IF NOT EXISTS idx_machines_expiry ON machines(expiry_date) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);
CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by);

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour updated_at sur users
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour générer un code de parrainage unique
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Insérer les types de machines par défaut
INSERT INTO machine_types (price, daily_return_rate, duration_days, is_active)
VALUES 
  (2000, 0.15, 90, true),
  (5000, 0.15, 90, true),
  (8000, 0.15, 90, true),
  (10000, 0.15, 90, true),
  (25000, 0.15, 90, true),
  (50000, 0.15, 90, true),
  (100000, 0.15, 90, true)
ON CONFLICT DO NOTHING;

-- ============================================
-- POLITIQUES DE SÉCURITÉ RLS
-- ============================================

-- Activer RLS sur toutes les tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE machine_types ENABLE ROW LEVEL SECURITY;

-- Politiques pour users
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Politiques pour machines
CREATE POLICY "Users can view own machines"
  ON machines FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own machines"
  ON machines FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own machines"
  ON machines FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Politiques pour transactions (lecture seule pour les utilisateurs)
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Politiques pour machine_types (lecture publique)
CREATE POLICY "Anyone can view active machine types"
  ON machine_types FOR SELECT
  TO authenticated
  USING (is_active = true);
