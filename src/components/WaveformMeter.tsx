import React from 'react';

interface WaveformMeterProps {
  level: number;
  active: boolean;
}

const WEIGHTS = [0.45, 0.72, 0.95, 0.65, 1.0, 0.8, 0.55, 0.88, 0.7, 0.42];

export const WaveformMeter: React.FC<WaveformMeterProps> = ({ level, active }) => {
  return (
    <div className="flex items-center gap-1 h-7 px-2" aria-hidden="true">
      {WEIGHTS.map((w, idx) => {
        const scale = active ? Math.max(0.2, Math.min(1, level * w * 1.4 + 0.15)) : 0.18;
        return (
          <span
            key={idx}
            className={`w-1 rounded-sm transition-transform duration-100 ${
              active ? 'bg-sky-500 dark:bg-sky-400' : 'bg-slate-300 dark:bg-slate-600'
            }`}
            style={{
              height: '24px',
              transform: `scaleY(${scale})`,
            }}
          />
        );
      })}
    </div>
  );
};
