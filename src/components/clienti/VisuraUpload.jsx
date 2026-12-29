import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { FileUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const SCHEMA = {
  type: 'object',
  properties: {
    ragione_sociale: { type: 'string', description: 'Denominazione / ragione sociale della società' },
    partita_iva: { type: 'string', description: 'Partita IVA (solo cifre)' },
    codice_fiscale: { type: 'string', description: 'Codice fiscale della società' },
    codice_sdi: { type: 'string', description: 'Codice destinatario / SDI se presente' },
    pec: { type: 'string', description: 'Indirizzo PEC' },
    email: { type: 'string', description: 'Email della società se presente' },
    telefono: { type: 'string', description: 'Telefono se presente' },
    indirizzo: { type: 'string', description: 'Via e numero civico della sede legale' },
    cap: { type: 'string', description: 'CAP della sede legale (5 cifre)' },
    citta: { type: 'string', description: 'Comune della sede legale' },
    provincia: { type: 'string', description: 'Provincia della sede legale' },
    legale_rappresentante: { type: 'string', description: 'Nome e cognome del legale rappresentante / amministratore, se indicato' },
    legale_rappresentante_cf: { type: 'string', description: 'Codice fiscale del legale rappresentante, se indicato' },
  },
};

export default function VisuraUpload({ onExtracted }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Carica la visura in formato PDF');
      return;
    }
    setLoading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await base44.integrations.Core.ExtractDataFromUploadedFile({ file_url: file_uri, json_schema: SCHEMA });
      const output = Array.isArray(res?.output) ? res.output[0] : res?.output;
      if (res?.status !== 'success' || !output) {
        toast.error('Non riesco a leggere la visura: compila i campi a mano');
        return;
      }
      onExtracted(output);
      toast.success('Dati della visura caricati: controlla e completa i campi mancanti');
    } catch (error) {
      console.error('Errore lettura visura:', error);
      toast.error('Errore nella lettura della visura');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed border-blue-300 bg-blue-50/50 p-3">
      <FileUp className="w-5 h-5 text-blue-600 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-700">Visura camerale (PDF)</p>
        <p className="text-xs text-slate-500">Caricala per compilare automaticamente ragione sociale, P.IVA, sede e PEC.</p>
      </div>
      <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={handleFile} />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={() => inputRef.current?.click()}
        className="flex-shrink-0"
      >
        {loading ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Lettura...</> : 'Carica PDF'}
      </Button>
    </div>
  );
}