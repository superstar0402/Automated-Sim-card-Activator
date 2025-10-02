/*
  # SIM Card Activation System

  1. New Tables
    - `sim_activations`
      - `id` (uuid, primary key) - Unique identifier for each activation record
      - `sim_serial_number` (text) - SIM card serial number from input CSV
      - `soc_plan_code` (text) - Service plan code from input CSV
      - `generated_phone_number` (text, nullable) - Phone number generated upon successful activation
      - `status` (text) - Current status: 'pending', 'processing', 'success', 'failed'
      - `error_message` (text, nullable) - Error details if activation failed
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
      - `batch_id` (uuid) - Groups activations from the same CSV upload

  2. Security
    - Enable RLS on `sim_activations` table
    - Add policies for authenticated users to manage their activation records
*/

CREATE TABLE IF NOT EXISTS sim_activations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sim_serial_number text NOT NULL,
  soc_plan_code text NOT NULL,
  generated_phone_number text,
  status text NOT NULL DEFAULT 'pending',
  error_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  batch_id uuid NOT NULL,
  user_id uuid REFERENCES auth.users(id)
);

ALTER TABLE sim_activations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own activations"
  ON sim_activations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activations"
  ON sim_activations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own activations"
  ON sim_activations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own activations"
  ON sim_activations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for faster queries by batch_id and status
CREATE INDEX IF NOT EXISTS idx_sim_activations_batch_id ON sim_activations(batch_id);
CREATE INDEX IF NOT EXISTS idx_sim_activations_status ON sim_activations(status);
CREATE INDEX IF NOT EXISTS idx_sim_activations_user_id ON sim_activations(user_id);