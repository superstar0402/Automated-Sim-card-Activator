import { useState } from 'react';
import { supabase, SimActivation } from '../lib/supabase';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { simulateActivation } from '../utils/activationSimulator';

interface RetryPanelProps {
  batchId: string;
  failedActivations: SimActivation[];
  onRetryComplete: () => void;
}

export const RetryPanel = ({ batchId, failedActivations, onRetryComplete }: RetryPanelProps) => {
  const [retrying, setRetrying] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSelection = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === failedActivations.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(failedActivations.map(a => a.id));
    }
  };

  const retryActivations = async () => {
    if (selectedIds.length === 0) return;

    setRetrying(true);

    for (const id of selectedIds) {
      const activation = failedActivations.find(a => a.id === id);
      if (!activation) continue;

      await supabase
        .from('sim_activations')
        .update({
          status: 'processing',
          retry_count: activation.retry_count + 1,
          last_retry_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      const result = await simulateActivation(
        activation.sim_serial_number,
        activation.soc_plan_code
      );

      if (result.success) {
        await supabase
          .from('sim_activations')
          .update({
            status: 'success',
            generated_phone_number: result.phoneNumber,
            error_message: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);
      } else {
        await supabase
          .from('sim_activations')
          .update({
            status: 'failed',
            error_message: result.error,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);
      }
    }

    setRetrying(false);
    setSelectedIds([]);
    onRetryComplete();
  };

  if (failedActivations.length === 0) {
    return null;
  }

  return (
    <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <AlertCircle className="w-6 h-6 text-red-600" />
        <h3 className="text-lg font-bold text-red-900">
          Failed Activations ({failedActivations.length})
        </h3>
      </div>

      <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
        <div className="flex items-center gap-2 mb-2 pb-2 border-b border-red-200">
          <input
            type="checkbox"
            checked={selectedIds.length === failedActivations.length}
            onChange={toggleSelectAll}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm font-medium text-gray-700">Select All</span>
        </div>

        {failedActivations.map((activation) => (
          <div
            key={activation.id}
            className="flex items-start gap-3 p-3 bg-white rounded-lg border border-red-100"
          >
            <input
              type="checkbox"
              checked={selectedIds.includes(activation.id)}
              onChange={() => toggleSelection(activation.id)}
              className="w-4 h-4 text-blue-600 rounded mt-1"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium text-gray-900">
                  {activation.sim_serial_number}
                </span>
                {activation.retry_count > 0 && (
                  <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">
                    Retry {activation.retry_count}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 mb-1">Plan: {activation.soc_plan_code}</p>
              <p className="text-xs text-red-600">{activation.error_message}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={retryActivations}
          disabled={selectedIds.length === 0 || retrying}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          {retrying ? 'Retrying...' : `Retry Selected (${selectedIds.length})`}
        </button>

        <span className="text-sm text-gray-600">
          {selectedIds.length} of {failedActivations.length} selected
        </span>
      </div>
    </div>
  );
};
