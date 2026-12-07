import React, { useEffect, useState } from 'react';

export default function NotePiano({ centroId, anno }) {
  const storageKey = `mkt_note_${centroId}_${anno}`;
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState('');
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey) || '';
    setNote(stored);
    setSaved(stored);
    setFlash(false);
  }, [storageKey]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(false), 2000);
    return () => clearTimeout(t);
  }, [flash]);

  const handleSave = () => {
    localStorage.setItem(storageKey, note);
    setSaved(note);
    setFlash(true);
  };

  const dirty = note !== saved;

  return (
    <div className="relative flex flex-col gap-3 overflow-hidden rounded-xl border border-[#eadfce] bg-[#fffaf0] p-4 pl-5 text-[#5b4636] shadow-[0_8px_24px_rgba(91,70,54,0.09)]">
      <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#d97706]" aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 font-serif text-base font-semibold tracking-[-0.3px] text-[#5b4636]">Note</h2>
        <span className={`text-[11px] text-[#d97706] transition-opacity duration-200 ${flash ? 'opacity-100' : 'opacity-0'}`}>
          Salvato
        </span>
      </div>
      <textarea
        aria-label="Note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Appunti, promemoria, valutazioni sul piano…"
        className="min-h-[72px] w-full flex-1 resize-none rounded-[7px] border border-[#eadfce] bg-white/60 px-3 py-2.5 text-sm leading-normal text-[#5b4636] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-[#5b4636]/40 focus-visible:border-[#d97706] focus-visible:shadow-[0_0_0_3px_rgba(217,119,6,0.13)]"
      />
      <button
        type="button"
        onClick={handleSave}
        disabled={!dirty}
        className="self-end rounded-[7px] bg-[#d97706] px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#b45309] disabled:cursor-default disabled:opacity-40"
      >
        Salva
      </button>
    </div>
  );
}