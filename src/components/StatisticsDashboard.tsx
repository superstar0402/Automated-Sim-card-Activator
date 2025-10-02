import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { BarChart3, TrendingUp, Activity, Zap, Download } from 'lucide-react';

interface Stats {
  totalActivations: number;
  successRate: number;
  totalBatches: number;
  avgProcessingTime: string;
  recentSuccess: number;
  recentFailed: number;
  mostUsedPlan: string;
}

export const StatisticsDashboard = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    const { data: activations } = await supabase
      .from('sim_activations')
      .select('*');

    const { data: batches } = await supabase
      .from('activation_batches')
      .select('*');

    if (activations && batches) {
      const totalActivations = activations.length;
      const successCount = activations.filter(a => a.status === 'success').length;
      const successRate = totalActivations > 0 ? (successCount / totalActivations) * 100 : 0;

      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentActivations = activations.filter(
        a => new Date(a.created_at) > last24Hours
      );
      const recentSuccess = recentActivations.filter(a => a.status === 'success').length;
      const recentFailed = recentActivations.filter(a => a.status === 'failed').length;

      const planCounts: Record<string, number> = {};
      activations.forEach(a => {
        planCounts[a.soc_plan_code] = (planCounts[a.soc_plan_code] || 0) + 1;
      });
      const mostUsedPlan = Object.keys(planCounts).length > 0
        ? Object.entries(planCounts).sort((a, b) => b[1] - a[1])[0][0]
        : 'N/A';

      const completedBatches = batches.filter(b => b.status === 'completed');
      const avgTime = completedBatches.length > 0
        ? completedBatches.reduce((acc, b) => {
            if (b.completed_at) {
              const start = new Date(b.created_at).getTime();
              const end = new Date(b.completed_at).getTime();
              return acc + (end - start);
            }
            return acc;
          }, 0) / completedBatches.length
        : 0;

      const avgProcessingTime = avgTime > 0
        ? `${Math.round(avgTime / 60000)} min`
        : 'N/A';

      setStats({
        totalActivations,
        successRate,
        totalBatches: batches.length,
        avgProcessingTime,
        recentSuccess,
        recentFailed,
        mostUsedPlan
      });
    }

    setLoading(false);
  };

  const exportAllData = async () => {
    const { data } = await supabase
      .from('sim_activations')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      const headers = 'Batch ID,SIM Serial,Plan Code,Phone Number,Status,Error,Retry Count,Created At';
      const rows = data.map(d =>
        `${d.batch_id},${d.sim_serial_number},${d.soc_plan_code},${d.generated_phone_number || 'N/A'},${d.status},${d.error_message || ''},${d.retry_count},${d.created_at}`
      );

      const csv = [headers, ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `all_activations_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-3 gap-4">
            <div className="h-24 bg-gray-200 rounded"></div>
            <div className="h-24 bg-gray-200 rounded"></div>
            <div className="h-24 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Statistics Overview</h2>
        </div>

        <button
          onClick={exportAllData}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Download className="w-4 h-4" />
          Export All
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <Activity className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-sm text-blue-700 font-medium mb-1">Total Activations</p>
          <p className="text-3xl font-bold text-blue-900">{stats.totalActivations}</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-sm text-green-700 font-medium mb-1">Success Rate</p>
          <p className="text-3xl font-bold text-green-900">{stats.successRate.toFixed(1)}%</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="w-8 h-8 text-purple-600" />
          </div>
          <p className="text-sm text-purple-700 font-medium mb-1">Total Batches</p>
          <p className="text-3xl font-bold text-purple-900">{stats.totalBatches}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <Zap className="w-8 h-8 text-orange-600" />
          </div>
          <p className="text-sm text-orange-700 font-medium mb-1">Avg Processing Time</p>
          <p className="text-3xl font-bold text-orange-900">{stats.avgProcessingTime}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600 mb-2">Last 24 Hours</p>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-green-600 mb-1">Success</p>
              <p className="text-2xl font-bold text-green-700">{stats.recentSuccess}</p>
            </div>
            <div>
              <p className="text-xs text-red-600 mb-1">Failed</p>
              <p className="text-2xl font-bold text-red-700">{stats.recentFailed}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600 mb-2">Most Used Plan</p>
          <p className="text-2xl font-bold text-gray-900">{stats.mostUsedPlan}</p>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-600 mb-2">Retry Rate</p>
          <p className="text-2xl font-bold text-gray-900">
            {stats.totalActivations > 0
              ? ((stats.totalActivations - stats.recentSuccess) / stats.totalActivations * 100).toFixed(1)
              : 0}%
          </p>
        </div>
      </div>
    </div>
  );
};
