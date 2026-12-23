import React from 'react';

export default function TodoCapex({ items, canEdit, onToggle }) {
  if (!items?.length) return null;
  const done = items.filter(t => t.completato).length;

  return (
    <div>
      <p className="text-xs text-slate-400 font-medium mb-2">
        Attività completate {done}/{items.length}
      </p>
      <div className="space-y-1">
        {items.map((t, idx) => (
          <label
            key={idx}
            className={`flex items-center gap-2 p-2 rounded border text-sm ${
              t.completato ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'
            } ${canEdit ? 'cursor-pointer' : ''}`}
          >
            <input
              type="checkbox"
              checked={!!t.completato}
              disabled={!canEdit}
              onChange={() => onToggle(idx)}
              className="w-4 h-4 accent-green-600 cursor-pointer disabled:cursor-default"
            />
            <span className={t.completato ? 'line-through text-slate-400' : 'text-slate-700'}>{t.testo}</span>
          </label>
        ))}
      </div>
    </div>
  );
}