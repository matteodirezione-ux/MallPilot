import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, X, CalendarPlus, Loader2 } from 'lucide-react';

export default function TodoCapex({ items = [], canEdit, onToggle, onAdd, onRemove, nuovo = '', onNuovoChange, onCalendar, calendarLoading }) {
  const done = items.filter(t => t.completato).length;

  const aggiungi = () => {
    if (!nuovo.trim()) return;
    onAdd(nuovo.trim());
    onNuovoChange('');
  };

  return (
    <div>
      <p className="text-xs text-slate-400 font-medium mb-2">
        Attività completate {done}/{items.length}
      </p>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 italic mb-2">Nessuna attività inserita</p>
      ) : (
        <div className="space-y-1 mb-2">
          {items.map((t, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-2 p-2 rounded border text-sm ${
                t.completato ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <input
                type="checkbox"
                checked={!!t.completato}
                disabled={!canEdit}
                onChange={() => onToggle(idx)}
                className="w-4 h-4 accent-green-600 cursor-pointer disabled:cursor-default"
              />
              <span className={`flex-1 ${t.completato ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                {t.testo}
              </span>
              {onCalendar && (
                <button
                  type="button"
                  title="Aggiungi a Google Calendar"
                  onClick={() => onCalendar(idx)}
                  disabled={calendarLoading === idx}
                  className="text-slate-400 hover:text-blue-600 disabled:opacity-50"
                >
                  {calendarLoading === idx ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
                </button>
              )}
              {canEdit && (
                <button type="button" onClick={() => onRemove(idx)} className="text-slate-400 hover:text-red-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {canEdit && (
        <div className="flex gap-2">
          <Input
            type="text"
            autoComplete="off"
            value={nuovo}
            onChange={e => onNuovoChange(e.target.value)}
            placeholder="Aggiungi attività..."
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } }}
          />
          <Button type="button" onClick={aggiungi} variant="outline" size="sm">
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}