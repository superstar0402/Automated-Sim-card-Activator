/*
  # Add Batch Metadata and Enhanced Features

  1. New Tables
    - `activation_batches`
      - `id` (uuid, primary key) - Unique batch identifier
      - `user_id` (uuid) - User who created the batch
      - `name` (text) - Custom batch name
      - `total_count` (int) - Total number of SIMs in batch
      - `success_count` (int) - Number of successful activations
      - `failed_count` (int) - Number of failed activations
      - `pending_count` (int) - Number of pending activations
      - `status` (text) - Batch status: 'processing', 'completed', 'paused'
      - `created_at` (timestamptz) - Batch creation time
      - `completed_at` (timestamptz, nullable) - Batch completion time

  2. Changes
    - Add index for faster batch lookups
    - Add notes field to sim_activations for user comments

  3. Security
    - Enable RLS on activation_batches table
    - Add policies for users to manage their batches
*/

CREATE TABLE IF NOT EXISTS activation_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  name text NOT NULL,
  total_count int DEFAULT 0,
  success_count int DEFAULT 0,
  failed_count int DEFAULT 0,
  pending_count int DEFAULT 0,
  status text NOT NULL DEFAULT 'processing',
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE activation_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own batches"
  ON activation_batches FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own batches"
  ON activation_batches FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own batches"
  ON activation_batches FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own batches"
  ON activation_batches FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Add notes field to sim_activations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sim_activations' AND column_name = 'notes'
  ) THEN
    ALTER TABLE sim_activations ADD COLUMN notes text;
  END IF;
END $$;

-- Add retry count field
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sim_activations' AND column_name = 'retry_count'
  ) THEN
    ALTER TABLE sim_activations ADD COLUMN retry_count int DEFAULT 0;
  END IF;
END $$;

-- Add last_retry_at field
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sim_activations' AND column_name = 'last_retry_at'
  ) THEN
    ALTER TABLE sim_activations ADD COLUMN last_retry_at timestamptz;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_activation_batches_user_id ON activation_batches(user_id);
CREATE INDEX IF NOT EXISTS idx_activation_batches_status ON activation_batches(status);
CREATE INDEX IF NOT EXISTS idx_sim_activations_retry_count ON sim_activations(retry_count);