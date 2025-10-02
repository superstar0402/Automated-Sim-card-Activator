import { useEffect, useState } from 'react';
import { supabase, SimActivation } from '../lib/supabase';
import { CheckCircle, XCircle, Loader, Download, Phone } from 'lucide-react';
import { generateResultsCSV } from '../utils/csvParser';
import { RetryPanel } from './RetryPanel';
import { FilterBar } from './FilterBar';

interface ActivationMonitorProps {
  batchId: string;
}

export const ActivationMonitor = ({ batchId }: ActivationMonitorProps) => {
  const [activations, setActivations] = useState<SimActivation[]>([]);
  const [filteredActivations, setFilteredActivations] = useState<SimActivation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    processing: 0,
    success: 0,
    failed: 0
  });

  useEffect(() => {
    fetchActivations();

    const subscription = supabase
      .channel(`batch-${batchId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sim_activations',
          filter: `batch_id=eq.${batchId}`
        },
        () => {
          fetchActivations();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [batchId]);

  const fetchActivations = async () => {
    const { data } = await supabase
      .from('sim_activations')
      .select('*')
      .eq('batch_id', batchId)
      .order('created_at', { ascending: true });

    if (data) {
      setActivations(data);
      applyFilters(data, searchQuery, statusFilter);

      const newStats = {
        total: data.length,
        pending: data.filter(a => a.status === 'pending').length,
        processing: data.filter(a => a.status === 'processing').length,
        success: data.filter(a => a.status === 'success').length,
        failed: data.filter(a => a.status === 'failed').length
      };
      setStats(newStats);
    }
  };

  const applyFilters = (data: SimActivation[], query: string, status: string | null) => {
    let filtered = [...data];

    if (query) {
      const lowerQuery = query.toLowerCase();
      filtered = filtered.filter(a =>
        a.sim_serial_number.toLowerCase().includes(lowerQuery) ||
        a.soc_plan_code.toLowerCase().includes(lowerQuery) ||
        a.generated_phone_number?.toLowerCase().includes(lowerQuery)
      );
    }

    if (status) {
      filtered = filtered.filter(a => a.status === status);
    }

    setFilteredActivations(filtered);
  };

  useEffect(() => {
    applyFilters(activations, searchQuery, statusFilter);
  }, [searchQuery, statusFilter, activations]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleStatusFilter = (status: string | null) => {
    setStatusFilter(status);
  };

  const handleDownload = () => {
    const csv = generateResultsCSV(activations);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activation_results_${batchId}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'processing':
        return <Loader className="w-5 h-5 text-blue-600 animate-spin" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-gray-300" />;
    }
  };

  const progressPercentage = stats.total > 0
    ? ((stats.success + stats.failed) / stats.total) * 100
    : 0;

  const failedActivations = activations.filter(a => a.status === 'failed');

  return (
    <div className="space-y-6">
      <FilterBar onSearch={handleSearch} onStatusFilter={handleStatusFilter} />

      <RetryPanel
        batchId={batchId}
        failedActivations={failedActivations}
        onRetryComplete={fetchActivations}
      />

      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Activation Progress</h2>
          <button
            onClick={handleDownload}
            disabled={stats.total === 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Download Results
          </button>
        </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-gray-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">Total</p>
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg">
          <p className="text-sm text-yellow-700 mb-1">Pending</p>
          <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-sm text-blue-700 mb-1">Processing</p>
          <p className="text-2xl font-bold text-blue-900">{stats.processing}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <p className="text-sm text-green-700 mb-1">Success</p>
          <p className="text-2xl font-bold text-green-900">{stats.success}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <p className="text-sm text-red-700 mb-1">Failed</p>
          <p className="text-2xl font-bold text-red-900">{stats.failed}</p>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Overall Progress</span>
          <span>{progressPercentage.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredActivations.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No activations match your filters
          </div>
        ) : (
          filteredActivations.map((activation) => (
          <div
            key={activation.id}
            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  {getStatusIcon(activation.status)}
                  <span className="text-sm font-medium text-gray-900">
                    {activation.sim_serial_number}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Plan: </span>
                    <span className="font-medium text-gray-900">
                      {activation.soc_plan_code}
                    </span>
                  </div>

                  {activation.generated_phone_number && (
                    <div className="flex items-center gap-1">
                      <Phone className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-700">
                        {activation.generated_phone_number}
                      </span>
                    </div>
                  )}

                  <div>
                    <span className="text-gray-600">Status: </span>
                    <span className={`font-medium ${
                      activation.status === 'success' ? 'text-green-700' :
                      activation.status === 'failed' ? 'text-red-700' :
                      activation.status === 'processing' ? 'text-blue-700' :
                      'text-gray-700'
                    }`}>
                      {activation.status}
                    </span>
                  </div>
                </div>

                {activation.error_message && (
                  <p className="text-sm text-red-600 mt-2">
                    Error: {activation.error_message}
                  </p>
                )}
              </div>
            </div>
          </div>
          ))
        )}
      </div>
      </div>
    </div>
  );
};
