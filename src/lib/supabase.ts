import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface SimActivation {
  id: string;
  sim_serial_number: string;
  soc_plan_code: string;
  generated_phone_number: string | null;
  status: 'pending' | 'processing' | 'success' | 'failed';
  error_message: string | null;
  created_at: string;
  updated_at: string;
  batch_id: string;
  user_id: string;
  notes: string | null;
  retry_count: number;
  last_retry_at: string | null;
}

export interface ActivationBatch {
  id: string;
  user_id: string;
  name: string;
  total_count: number;
  success_count: number;
  failed_count: number;
  pending_count: number;
  status: 'processing' | 'completed' | 'paused';
  created_at: string;
  completed_at: string | null;
}
