import { useState } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { parseCSV, CsvRow } from '../utils/csvParser';

interface UploadSectionProps {
  onUpload: (rows: CsvRow[]) => void;
}

export const UploadSection = ({ onUpload }: UploadSectionProps) => {
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFile = (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const rows = parseCSV(content);

        if (rows.length === 0) {
          setError('No valid rows found in CSV');
          return;
        }

        setError(null);
        onUpload(rows);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to parse CSV');
      }
    };

    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload SIM Data</h2>

      <div
        onDragEnter={() => setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-12 text-center transition ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <input
          type="file"
          id="file-upload"
          accept=".csv"
          onChange={handleChange}
          className="hidden"
        />

        <label
          htmlFor="file-upload"
          className="cursor-pointer flex flex-col items-center"
        >
          <div className="bg-blue-100 p-4 rounded-full mb-4">
            <Upload className="w-8 h-8 text-blue-600" />
          </div>

          <p className="text-lg font-semibold text-gray-700 mb-2">
            Drop your CSV file here
          </p>
          <p className="text-sm text-gray-500 mb-4">
            or click to browse
          </p>

          <div className="flex items-start gap-2 text-xs text-gray-600 bg-gray-50 p-3 rounded-lg max-w-md">
            <FileText className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div className="text-left">
              <p className="font-medium mb-1">CSV Format Required:</p>
              <p>SIM_SERIAL_NUMBER, SOC_PLAN_CODE</p>
            </div>
          </div>
        </label>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
    </div>
  );
};
