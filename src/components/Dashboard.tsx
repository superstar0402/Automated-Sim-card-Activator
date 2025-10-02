import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { LogOut, Zap } from 'lucide-react';
import { UploadSection } from './UploadSection';
import { ActivationMonitor } from './ActivationMonitor';
import { BatchHistory } from './BatchHistory';
import { StatisticsDashboard } from './StatisticsDashboard';
import { SpeedControl } from './SpeedControl';
import { CsvRow } from '../utils/csvParser';
import { simulateActivation } from '../utils/activationSimulator';

export const Dashboard = () => {
  const [currentBatchId, setCurrentBatchId] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processingDelay, setProcessingDelay] = useState(2500);
  const [isPaused, setIsPaused] = useState(false);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleUpload = async (rows: CsvRow[]) => {
    setProcessing(true);
    const batchId = crypto.randomUUID();
    setCurrentBatchId(batchId);

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;

    if (!userId) {
      alert('User not authenticated');
      setProcessing(false);
      return;
    }

    const batchName = `Batch ${new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`;

    await supabase.from('activation_batches').insert({
      id: batchId,
      user_id: userId,
      name: batchName,
      total_count: rows.length,
      pending_count: rows.length,
      status: 'processing'
    });

    const insertPromises = rows.map(row =>
      supabase.from('sim_activations').insert({
        sim_serial_number: row.sim_serial_number,
        soc_plan_code: row.soc_plan_code,
        batch_id: batchId,
        user_id: userId,
        status: 'pending'
      })
    );

    await Promise.all(insertPromises);

    processActivations(rows, batchId);
  };

  const processActivations = async (rows: CsvRow[], batchId: string) => {
    for (const row of rows) {
      while (isPaused) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      const { data: activationRecord } = await supabase
        .from('sim_activations')
        .select('id')
        .eq('batch_id', batchId)
        .eq('sim_serial_number', row.sim_serial_number)
        .maybeSingle();

      if (!activationRecord) continue;

      await supabase
        .from('sim_activations')
        .update({ status: 'processing', updated_at: new Date().toISOString() })
        .eq('id', activationRecord.id);

      const result = await simulateActivation(
        row.sim_serial_number,
        row.soc_plan_code
      );

      if (result.success) {
        await supabase
          .from('sim_activations')
          .update({
            status: 'success',
            generated_phone_number: result.phoneNumber,
            updated_at: new Date().toISOString()
          })
          .eq('id', activationRecord.id);

        const { data: batch } = await supabase
          .from('activation_batches')
          .select('success_count, pending_count')
          .eq('id', batchId)
          .maybeSingle();

        if (batch) {
          await supabase
            .from('activation_batches')
            .update({
              success_count: batch.success_count + 1,
              pending_count: Math.max(0, batch.pending_count - 1)
            })
            .eq('id', batchId);
        }
      } else {
        await supabase
          .from('sim_activations')
          .update({
            status: 'failed',
            error_message: result.error,
            updated_at: new Date().toISOString()
          })
          .eq('id', activationRecord.id);

        const { data: batch } = await supabase
          .from('activation_batches')
          .select('failed_count, pending_count')
          .eq('id', batchId)
          .maybeSingle();

        if (batch) {
          await supabase
            .from('activation_batches')
            .update({
              failed_count: batch.failed_count + 1,
              pending_count: Math.max(0, batch.pending_count - 1)
            })
            .eq('id', batchId);
        }
      }

      await new Promise(resolve => setTimeout(resolve, processingDelay));
    }

    await supabase
      .from('activation_batches')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', batchId);

    setProcessing(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">
                SIM Activator Pro
              </h1>
            </div>

            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Automated SIM Activation System
            </h2>
            <p className="text-gray-600">
              Upload your CSV file to begin bulk SIM card activation processing
            </p>
          </div>

          <StatisticsDashboard />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <UploadSection onUpload={handleUpload} />
            </div>
            <div>
              <SpeedControl
                onSpeedChange={setProcessingDelay}
                onPauseToggle={setIsPaused}
              />
            </div>
          </div>

          {currentBatchId && (
            <ActivationMonitor batchId={currentBatchId} />
          )}

          <BatchHistory
            onSelectBatch={setCurrentBatchId}
            currentBatchId={currentBatchId}
          />

          {processing && !currentBatchId && (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <p className="mt-4 text-gray-600">Initializing activation batch...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
