import { useState } from 'react';
import { Search, Filter, X } from 'lucide-react';

interface FilterBarProps {
  onSearch: (query: string) => void;
  onStatusFilter: (status: string | null) => void;
}

export const FilterBar = ({ onSearch, onStatusFilter }: FilterBarProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatus, setActiveStatus] = useState<string | null>(null);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const handleStatusChange = (status: string | null) => {
    setActiveStatus(status);
    onStatusFilter(status);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setActiveStatus(null);
    onSearch('');
    onStatusFilter(null);
  };

  const hasActiveFilters = searchQuery || activeStatus;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-3 mb-4">
        <Filter className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-bold text-gray-900">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="ml-auto text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by SIM number, phone, or plan code..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { value: null, label: 'All', color: 'gray' },
              { value: 'pending', label: 'Pending', color: 'yellow' },
              { value: 'processing', label: 'Processing', color: 'blue' },
              { value: 'success', label: 'Success', color: 'green' },
              { value: 'failed', label: 'Failed', color: 'red' }
            ].map(({ value, label, color }) => (
              <button
                key={label}
                onClick={() => handleStatusChange(value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  activeStatus === value
                    ? `bg-${color}-600 text-white`
                    : `bg-${color}-50 text-${color}-700 hover:bg-${color}-100`
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
