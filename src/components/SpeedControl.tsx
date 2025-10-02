import { useState } from 'react';
import { Gauge, Pause, Play, Settings } from 'lucide-react';

interface SpeedControlProps {
  onSpeedChange: (delay: number) => void;
  onPauseToggle: (paused: boolean) => void;
}

export const SpeedControl = ({ onSpeedChange, onPauseToggle }: SpeedControlProps) => {
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState('normal');

  const speedOptions = [
    { value: 'slow', label: 'Slow', delay: 5000, description: '5s per activation' },
    { value: 'normal', label: 'Normal', delay: 2500, description: '2.5s per activation' },
    { value: 'fast', label: 'Fast', delay: 1000, description: '1s per activation' },
    { value: 'turbo', label: 'Turbo', delay: 500, description: '0.5s per activation' }
  ];

  const handleSpeedChange = (value: string) => {
    setSpeed(value);
    const option = speedOptions.find(o => o.value === value);
    if (option) {
      onSpeedChange(option.delay);
    }
  };

  const handlePauseToggle = () => {
    const newPausedState = !isPaused;
    setIsPaused(newPausedState);
    onPauseToggle(newPausedState);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-3 mb-4">
        <Settings className="w-6 h-6 text-blue-600" />
        <h3 className="text-lg font-bold text-gray-900">Processing Controls</h3>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-gray-700">
              Processing Speed
            </label>
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-600 capitalize">{speed}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {speedOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => handleSpeedChange(option.value)}
                className={`p-3 rounded-lg border-2 transition ${
                  speed === option.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <p className={`font-medium text-sm mb-1 ${
                  speed === option.value ? 'text-blue-900' : 'text-gray-900'
                }`}>
                  {option.label}
                </p>
                <p className={`text-xs ${
                  speed === option.value ? 'text-blue-700' : 'text-gray-600'
                }`}>
                  {option.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200">
          <button
            onClick={handlePauseToggle}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${
              isPaused
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-yellow-600 hover:bg-yellow-700 text-white'
            }`}
          >
            {isPaused ? (
              <>
                <Play className="w-5 h-5" />
                Resume Processing
              </>
            ) : (
              <>
                <Pause className="w-5 h-5" />
                Pause Processing
              </>
            )}
          </button>

          {isPaused && (
            <p className="text-xs text-center text-gray-600 mt-2">
              Processing is paused. Click to resume.
            </p>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-xs text-blue-800">
            <strong>Note:</strong> Speed controls affect future activations in the queue.
            Already processing activations will complete at their current speed.
          </p>
        </div>
      </div>
    </div>
  );
};
