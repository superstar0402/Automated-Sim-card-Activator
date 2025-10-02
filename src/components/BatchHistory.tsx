import { useEffect, useState } from 'react';
import { supabase, ActivationBatch } from '../lib/supabase';
import { History, Trash2, Eye, Download, Calendar, CheckCircle, XCircle, Clock } from 'lucide-react';
import { generateResultsCSV } from '../utils/csvParser';

interface BatchHistoryProps {
  onSelectBatch: (batchId: string) => void;
  currentBatchId: string | null;
}

export const BatchHistory = ({ onSelectBatch, currentBatchId }: BatchHistoryProps) => {
  const [batches, setBatches] = useState<ActivationBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBatches();

    const subscription = supabase
      .channel('batches-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'activation_batches'
        },
        () => {
          fetchBatches();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchBatches = async () => {
    const { data } = await supabase
      .from('activation_batches')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setBatches(data);
    }
    setLoading(false);
  };

  const handleDelete = async (batchId: string) => {
    if (!confirm('Delete this batch and all its activations?')) return;

    await supabase.from('sim_activations').delete().eq('batch_id', batchId);
    await supabase.from('activation_batches').delete().eq('id', batchId);

    fetchBatches();
  };

  const handleDownload = async (batchId: string) => {
    const { data } = await supabase
      .from('sim_activations')
      .select('*')
      .eq('batch_id', batchId)
      .order('created_at', { ascending: true });

    if (data) {
      const csv = generateResultsCSV(data);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `batch_${batchId}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="flex items-center gap-3 mb-6">
        <History className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">Batch History</h2>
        <span className="ml-auto text-sm text-gray-600">{batches.length} batches</span>
      </div>

      {batches.length === 0 ? (
        <div className="text-center py-12">
          <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No batches yet. Upload a CSV to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map((batch) => (
            <div
              key={batch.id}
              className={`border-2 rounded-lg p-4 transition ${
                currentBatchId === batch.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900">{batch.name}</h3>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      batch.status === 'completed' ? 'bg-green-100 text-green-700' :
                      batch.status === 'paused' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {batch.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-2">
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                        <span className="font-bold text-gray-700">{batch.total_count}</span>
                      </div>
                      <span className="text-gray-600">Total</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-700">{batch.success_count}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span className="font-medium text-red-700">{batch.failed_count}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-yellow-600" />
                      <span className="font-medium text-yellow-700">{batch.pending_count}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(batch.created_at)}</span>
                    {batch.completed_at && (
                      <span className="ml-2">• Completed {formatDate(batch.completed_at)}</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => onSelectBatch(batch.id)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="View details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDownload(batch.id)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                    title="Download results"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(batch.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Delete batch"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
