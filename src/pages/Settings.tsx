import React from 'react';

export default function Settings() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Settings</h1>

      <div className="text-center text-xs text-slate-500 p-4">
        MedFusion is a research prototype intended for demonstration and academic research.
        Results come from real trained models on public datasets and are not intended for
        clinical diagnosis or treatment.
      </div>
    </div>
  );
}
