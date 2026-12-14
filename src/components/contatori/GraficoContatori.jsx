import React from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

const MESI_LABEL = ['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];

export default function GraficoContatori({ totaleMese, totaleAnnuo, label, accentColor, formatValue, seriePrecedente, anno, annoPrecedente }) {
  const color = accentColor || '#3b82f6';
  const prev = Array.isArray(seriePrecedente) ? seriePrecedente : [];
  const hasPrev = prev.some(v => v != null);
  const data = MESI_LABEL.map((m, i) => ({ mese: m, valore: totaleMese[i], precedente: prev[i] ?? null }));
  const fmt = formatValue || ((v) => v == null ? '—' : v.toLocaleString('it-IT'));

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-4">
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <h3 className="text-sm font-bold text-slate-700">Andamento mensile — {label}</h3>
        <div className="flex items-center gap-3">
          {hasPrev && (
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="inline-block w-4 h-0.5 rounded bg-slate-400" /> {annoPrecedente}
            </span>
          )}
          <span className="text-xs text-slate-500">
            Media annua: <span className="font-bold text-slate-700">{fmt(totaleAnnuo)}</span>
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="mese" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={60} tickFormatter={(v) => typeof v === 'number' ? v.toFixed(3) : v} />
          <Tooltip
            formatter={(v, name) => [fmt(v), name]}
            contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
            cursor={{ fill: '#f1f5f9' }}
          />
          <Bar dataKey="valore" name={anno ? String(anno) : 'Valore'} radius={[4, 4, 0, 0]}>
            {data.map((_, i) => <Cell key={i} fill={color} />)}
          </Bar>
          {hasPrev && (
            <Line type="monotone" dataKey="precedente" name={annoPrecedente ? String(annoPrecedente) : 'Anno prec.'} stroke="#94a3b8" strokeWidth={2} dot={{ r: 2 }} connectNulls />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}