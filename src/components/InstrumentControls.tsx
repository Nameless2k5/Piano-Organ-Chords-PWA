import React from 'react';
import { Volume2, Waves } from 'lucide-react';
import { ORGAN_PRESETS, type AudioConfig } from '../audio/types';
import type { InstrumentMode, OrganPresetId } from '../theory/types';

interface InstrumentControlsProps {
  config: AudioConfig;
  onChange: (patch: Partial<AudioConfig>) => void;
}

export const InstrumentControls: React.FC<InstrumentControlsProps> = ({ config, onChange }) => {
  const setMode = (instrument: InstrumentMode) => {
    onChange({ instrument });
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xs">
      {/* Piano | Organ segmented toggle */}
      <div
        className="inline-flex rounded-lg bg-slate-100 p-0.5"
        role="group"
        aria-label="Chế độ nhạc cụ"
      >
        <button
          type="button"
          onClick={() => setMode('piano')}
          className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
            config.instrument === 'piano'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Piano
        </button>
        <button
          type="button"
          onClick={() => setMode('organ')}
          className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
            config.instrument === 'organ'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Organ
        </button>
      </div>

      {config.instrument === 'piano' ? (
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => onChange({ sustain: !config.sustain })}
            className={`rounded-lg border px-2.5 py-1 font-medium transition ${
              config.sustain
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
            title="Phím Space để giữ pedal Sustain"
          >
            Sustain: {config.sustain ? 'BẬT' : 'TẮT'}
          </button>

          <label className="flex items-center gap-1.5 text-slate-600">
            <Volume2 className="h-3.5 w-3.5 text-teal-700" />
            <span>Độ vang</span>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={config.reverbMix}
              onChange={(e) => onChange({ reverbMix: parseFloat(e.target.value) })}
              className="h-1.5 w-20 accent-teal-700"
            />
          </label>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={config.organPreset}
            onChange={(e) => onChange({ organPreset: e.target.value as OrganPresetId })}
            aria-label="Kiểu tiếng Organ"
            title={ORGAN_PRESETS[config.organPreset].description}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
          >
            {Object.values(ORGAN_PRESETS).map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>

          <label
            className="flex items-center gap-1.5 text-slate-600"
            title="Điều chỉnh độ lớn và độ sáng tiếng Organ (Swell)"
          >
            <span>Độ mở âm {Math.round(config.swell * 100)}%</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.02}
              value={config.swell}
              onChange={(e) => onChange({ swell: parseFloat(e.target.value) })}
              className="h-1.5 w-20 accent-amber-600"
            />
          </label>

          <button
            type="button"
            onClick={() => onChange({ rotary: !config.rotary })}
            title="Hiệu ứng rung loa xoay Organ"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium transition ${
              config.rotary
                ? 'border-amber-500 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <Waves className="h-3.5 w-3.5" />
            Độ rung: {config.rotary ? 'BẬT' : 'TẮT'}
          </button>
        </div>
      )}
    </div>
  );
};
