import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import SectionInfoButton from '@/components/onboarding/SectionInfoButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Upload, Download, Trash2, FileCheck, Plus, CheckCircle2, XCircle, ChevronLeft, ChevronRight, FileType } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import ExportDocumentiNonFirmati from '@/components/documenti/ExportDocumentiNonFirmati';

export default function Documenti({ centroSelezionato }) {
  const [documenti, setDocumenti] = useState([]);
  const [prenotazioni, setPrenotazioni] = useState([]);
  const [clienti, setClienti] = useState([]);
  const [spazi, setSpazi] = useState([]);
  const [centri, setCentri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [generatingContract, setGeneratingContract] = useState(false);
  const [genFormat, setGenFormat] = useState('pdf');
  const [downloadingWord, setDownloadingWord] = useState(null);
  const [selectedPrenotazione, setSelectedPrenotazione] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [uploadingFirmato, setUploadingFirmato] = useState(null);
  const [annoSelezionato, setAnnoSelezionato] = useState(new Date().getFullYear());

  const [formData, setFormData] = useState({
    tipo_documento: 'contratto',
    nome_file: '',
    file_url: '',
    prenotazione_id: '',
    cliente_id: '',
    note: ''
  });

  useEffect(() => {
    if (centroSelezionato && centroSelezionato.id) {
      loadData();
    }
  }, [centroSelezionato]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      if (!centroSelezionato || !centroSelezionato.id || !centroSelezionato.nome) {
        setLoading(false);
        return;
      }
      
      const isTutti = centroSelezionato?.id === 'tutti';
      const [documentiData, prenotazioniData, clientiData, spaziData, centriData] = await Promise.all([
        isTutti
          ? base44.entities.Documento.list()
          : base44.entities.Documento.filter({ centro_id: centroSelezionato.id }),
        isTutti
          ? base44.entities.Prenotazione.list()
          : base44.entities.Prenotazione.filter({ centro_id: centroSelezionato.id }),
        base44.entities.Cliente.list(),
        isTutti
          ? base44.entities.SpazioExpo.list()
          : base44.entities.SpazioExpo.filter({ centro_id: centroSelezionato.id }),
        base44.entities.CentroCommerciale.list()
      ]);
      setDocumenti(documentiData || []);
      setPrenotazioni(prenotazioniData || []);
      setClienti(clientiData || []);
      setSpazi(spaziData || []);
      setCentri(centriData || []);
    } catch (error) {
      console.error('Errore caricamento documenti:', error);
      toast.error('Errore nel caricamento dei documenti');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploadingFile(true);
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({
        ...prev,
        file_url,
        nome_file: prev.nome_file || file.name
      }));
      toast.success('File caricato con successo');
    } catch (error) {
      console.error('Errore upload file:', error);
      toast.error('Errore nel caricamento del file');
    } finally {
      setUploadingFile(false);
    }
  };

  const getFunctionName = (prenotazione) => {
    const dataInizio = new Date(prenotazione.data_inizio);
    const dataFine = new Date(prenotazione.data_fine);
    const durataGiorni = Math.round((dataFine - dataInizio) / (1000 * 60 * 60 * 24));
    return durataGiorni > 30 ? 'generaContrattoOltre30gg' : 'generaContratto30gg';
  };

  const handleGeneraContratto = async (prenotazione, fmt = genFormat) => {
    try {
      setGeneratingContract(true);
      const cliente = clienti.find(c => c.id === prenotazione.cliente_id);
      const functionName = getFunctionName(prenotazione);

      const response = await base44.functions.invoke(functionName, {
        prenotazione_id: prenotazione.id,
        format: fmt
      });

      const isWord = fmt === 'word';
      const mimeType = isWord ? 'application/msword' : 'application/pdf';
      const ext = isWord ? 'doc' : 'pdf';
      const blob = new Blob([response.data], { type: mimeType });
      const fileName = `Contratto_${cliente?.ragione_sociale?.replace(/\s+/g, '_')}_${prenotazione.data_inizio}.${ext}`;

      // Carica il file su storage (salva sempre come PDF per l'archiviazione)
      let fileUrl = blob;
      let storedFileName = fileName;
      if (isWord) {
        // Per Word, salva comunque una versione PDF per l'archivio
        const pdfResponse = await base44.functions.invoke(functionName, {
          prenotazione_id: prenotazione.id,
          format: 'pdf'
        });
        const pdfBlob = new Blob([pdfResponse.data], { type: 'application/pdf' });
        storedFileName = `Contratto_${cliente?.ragione_sociale?.replace(/\s+/g, '_')}_${prenotazione.data_inizio}.pdf`;
        const file = new File([pdfBlob], storedFileName, { type: 'application/pdf' });
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        fileUrl = file_url;
      } else {
        const file = new File([blob], fileName, { type: 'application/pdf' });
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        fileUrl = file_url;
      }

      // Crea il documento nel database
      await base44.entities.Documento.create({
        centro_id: prenotazione.centro_id,
        prenotazione_id: prenotazione.id,
        cliente_id: prenotazione.cliente_id,
        tipo_documento: 'contratto',
        nome_file: storedFileName,
        file_url: fileUrl
      });

      // Aggiorna la prenotazione
      await base44.entities.Prenotazione.update(prenotazione.id, {
        ...prenotazione,
        contratto_generato: true
      });

      // Scarica il file nel formato scelto
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast.success(`Contratto ${isWord ? 'Word' : 'PDF'} generato e archiviato`);
      loadData();
    } catch (error) {
      console.error('Errore generazione contratto:', error);
      toast.error('Errore nella generazione del contratto');
    } finally {
      setGeneratingContract(false);
    }
  };

  const handleDownloadWord = async (doc) => {
    const prenotazione = prenotazioni.find(p => p.id === doc.prenotazione_id);
    if (!prenotazione) {
      toast.error('Prenotazione non trovata');
      return;
    }
    try {
      setDownloadingWord(doc.id);
      const functionName = getFunctionName(prenotazione);
      const cliente = clienti.find(c => c.id === prenotazione.cliente_id);
      const response = await base44.functions.invoke(functionName, {
        prenotazione_id: prenotazione.id,
        format: 'word'
      });
      const blob = new Blob([response.data], { type: 'application/msword' });
      const fileName = `Contratto_${cliente?.ragione_sociale?.replace(/\s+/g, '_')}_${prenotazione.data_inizio}.doc`;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast.success('Contratto Word scaricato');
    } catch (error) {
      console.error('Errore download Word:', error);
      toast.error('Errore nel download del contratto Word');
    } finally {
      setDownloadingWord(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const documentoData = {
        ...formData,
        centro_id: centroSelezionato?.id === 'tutti' ? formData.centro_id : centroSelezionato.id
      };

      await base44.entities.Documento.create(documentoData);
      toast.success('Documento archiviato con successo');

      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Errore salvataggio documento:', error);
      toast.error('Errore nel salvataggio del documento');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Sei sicuro di voler eliminare questo documento?')) return;
    try {
      await base44.entities.Documento.delete(id);
      toast.success('Documento eliminato');
      loadData();
    } catch (error) {
      console.error('Errore eliminazione documento:', error);
      toast.error('Errore nell\'eliminazione del documento');
    }
  };

  const handleUploadContratto = async (e, doc) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploadingFirmato(doc.id);
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await base44.entities.Documento.update(doc.id, { contratto_firmato_url: file_url });
      toast.success('Contratto firmato caricato');
      loadData();
    } catch (error) {
      toast.error('Errore nel caricamento del contratto firmato');
    } finally {
      setUploadingFirmato(null);
    }
  };

  const handleUpdateDoc = async (e) => {
    e.preventDefault();
    try {
      await base44.entities.Documento.update(editingDoc.id, {
        ...formData,
        centro_id: editingDoc.centro_id
      });
      toast.success('Documento aggiornato con successo');
      setEditDialogOpen(false);
      setEditingDoc(null);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Errore aggiornamento documento:', error);
      toast.error('Errore nell\'aggiornamento del documento');
    }
  };

  const resetForm = () => {
    setFormData({
      tipo_documento: 'contratto',
      nome_file: '',
      file_url: '',
      prenotazione_id: '',
      cliente_id: '',
      note: ''
    });
  };

  const prenotazioniSenzaContratto = prenotazioni.filter(p => 
    !p.contratto_generato && p.stato !== 'cancellata' && !p.is_event
  );

  // Riepilogo contratti archiviati ma non ancora firmati
  const documentiNonFirmati = documenti
    .filter(d => d.tipo_documento === 'contratto' && !d.contratto_firmato_url)
    .map(d => {
      const pren = prenotazioni.find(p => p.id === d.prenotazione_id);
      const cliente = clienti.find(c => c.id === (d.cliente_id || pren?.cliente_id));
      return {
        id: d.id,
        cliente: cliente?.ragione_sociale || '-',
        periodo: pren
          ? `${format(new Date(pren.data_inizio), 'dd/MM/yyyy', { locale: it })} - ${format(new Date(pren.data_fine), 'dd/MM/yyyy', { locale: it })}`
          : '-',
        prezzo: pren?.prezzo_totale ?? 0,
        data_creazione: format(new Date(d.created_date), 'dd/MM/yyyy', { locale: it }),
        centro: centri.find(c => c.id === d.centro_id)?.nome || '-'
      };
    });
  const totaleNonFirmati = documentiNonFirmati.reduce((s, r) => s + (r.prezzo || 0), 0);

  const getTipoIcon = (tipo) => {
    const icons = {
      contratto: FileText,
      fattura: FileCheck,
      ricevuta: FileCheck,
      altro: FileText
    };
    return icons[tipo] || FileText;
  };

  if (!centroSelezionato || !centroSelezionato.id) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">Nessun centro commerciale assegnato</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
         <div>
           <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2 flex items-center gap-2">Documenti <SectionInfoButton section="Documenti" /></h1>
           <p className="text-slate-600 text-sm">Contratti di affitto spazi</p>
         </div>
         <div className="flex items-center gap-2 w-full md:w-auto flex-col md:flex-row">
           <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
             <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAnnoSelezionato(a => a - 1)}>
               <ChevronLeft className="w-4 h-4" />
             </Button>
             <span className="text-xs md:text-sm font-bold text-slate-800 min-w-[35px] md:min-w-[44px] text-center">{annoSelezionato}</span>
             <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAnnoSelezionato(a => a + 1)}>
               <ChevronRight className="w-4 h-4" />
             </Button>
           </div>
           <Dialog open={dialogOpen} onOpenChange={(open) => {
           setDialogOpen(open);
           if (!open) resetForm();
           }}>
           <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Archivia Documento</span>
              <span className="sm:hidden">Archivia</span>
            </Button>
           </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Archivia Nuovo Documento</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="tipo_documento">Tipo Documento *</Label>
                <Select value={formData.tipo_documento} onValueChange={(value) => setFormData({ ...formData, tipo_documento: value })} required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contratto">Contratto</SelectItem>
                    <SelectItem value="fattura">Fattura</SelectItem>
                    <SelectItem value="ricevuta">Ricevuta</SelectItem>
                    <SelectItem value="altro">Altro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="nome_file">Nome File *</Label>
                <Input
                  id="nome_file"
                  value={formData.nome_file}
                  onChange={(e) => setFormData({ ...formData, nome_file: e.target.value })}
                  placeholder="es. Contratto_Cliente_2026.pdf"
                  required
                />
              </div>

              <div>
                <Label htmlFor="file">Carica File *</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploadingFile}
                  required={!formData.file_url}
                />
                {formData.file_url && (
                  <p className="text-sm text-green-600 mt-2">✓ File caricato</p>
                )}
              </div>

              <div>
                <Label htmlFor="prenotazione_id">Prenotazione Collegata</Label>
                <Select value={formData.prenotazione_id} onValueChange={(value) => setFormData({ ...formData, prenotazione_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona prenotazione (opzionale)" />
                  </SelectTrigger>
                  <SelectContent>
                    {prenotazioni.map(p => {
                      const cliente = clienti.find(c => c.id === p.cliente_id);
                      return (
                        <SelectItem key={p.id} value={p.id}>
                          {cliente?.ragione_sociale} - {format(new Date(p.data_inizio), 'dd/MM/yyyy', { locale: it })}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="note">Note</Label>
                <Textarea
                  id="note"
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={uploadingFile}>
                  Archivia
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog Modifica Documento */}
        <Dialog open={editDialogOpen} onOpenChange={(open) => {
          setEditDialogOpen(open);
          if (!open) {
            setEditingDoc(null);
            resetForm();
          }
        }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Modifica Documento</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateDoc} className="space-y-4">
              <div>
                <Label htmlFor="tipo_documento_edit">Tipo Documento *</Label>
                <Select value={formData.tipo_documento} onValueChange={(value) => setFormData({ ...formData, tipo_documento: value })} required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contratto">Contratto</SelectItem>
                    <SelectItem value="fattura">Fattura</SelectItem>
                    <SelectItem value="ricevuta">Ricevuta</SelectItem>
                    <SelectItem value="altro">Altro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="nome_file_edit">Nome File *</Label>
                <Input
                  id="nome_file_edit"
                  value={formData.nome_file}
                  onChange={(e) => setFormData({ ...formData, nome_file: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="file_edit">Sostituisci File (opzionale)</Label>
                <Input
                  id="file_edit"
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploadingFile}
                />
                {formData.file_url && (
                  <p className="text-sm text-green-600 mt-2">✓ File presente</p>
                )}
              </div>

              <div>
                <Label htmlFor="prenotazione_id_edit">Prenotazione Collegata</Label>
                <Select value={formData.prenotazione_id} onValueChange={(value) => setFormData({ ...formData, prenotazione_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona prenotazione (opzionale)" />
                  </SelectTrigger>
                  <SelectContent>
                    {prenotazioni.map(p => {
                      const cliente = clienti.find(c => c.id === p.cliente_id);
                      return (
                        <SelectItem key={p.id} value={p.id}>
                          {cliente?.ragione_sociale} - {format(new Date(p.data_inizio), 'dd/MM/yyyy', { locale: it })}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="note_edit">Note</Label>
                <Textarea
                  id="note_edit"
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={uploadingFile}>
                  Salva Modifiche
                </Button>
              </div>
            </form>
          </DialogContent>
          </Dialog>
          </div>
          </div>

      {/* Genera Contratti */}
      {prenotazioniSenzaContratto.length > 0 && (
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-blue-900 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Genera Contratti
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-blue-800 mb-4">
              Prenotazioni senza contratto generato:
            </p>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm font-medium text-blue-900">Formato:</span>
              <div className="flex bg-white rounded-lg border border-blue-200 p-0.5">
                <button
                  onClick={() => setGenFormat('pdf')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${genFormat === 'pdf' ? 'bg-blue-600 text-white' : 'text-blue-700 hover:bg-blue-50'}`}
                >
                  PDF
                </button>
                <button
                  onClick={() => setGenFormat('word')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${genFormat === 'word' ? 'bg-blue-600 text-white' : 'text-blue-700 hover:bg-blue-50'}`}
                >
                  Word
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {prenotazioniSenzaContratto.map(p => {
                const cliente = clienti.find(c => c.id === p.cliente_id);
                return (
                  <div key={p.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 bg-white rounded-lg gap-3">
                    <div>
                      <p className="font-medium text-slate-800 text-sm">{cliente?.ragione_sociale}</p>
                      <p className="text-xs text-slate-600">
                        {format(new Date(p.data_inizio), 'dd MMM', { locale: it })} - {format(new Date(p.data_fine), 'dd MMM yyyy', { locale: it })}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleGeneraContratto(p)}
                      disabled={generatingContract}
                      className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      <span className="hidden sm:inline">Genera Contratto</span>
                      <span className="sm:hidden">Genera</span>
                    </Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Riepilogo contratti non firmati */}
      {documentiNonFirmati.length > 0 && (
        <Card className="bg-white border-red-200 mb-6">
          <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap space-y-0">
            <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              Contratti non firmati
              <span className="text-sm font-normal text-slate-500">({documentiNonFirmati.length})</span>
            </CardTitle>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs text-slate-500">
                Totale: <span className="font-bold text-slate-700">€ {totaleNonFirmati.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </span>
              <ExportDocumentiNonFirmati
                rows={documentiNonFirmati}
                nomeCentro={centroSelezionato?.nome}
                logoUrl={centroSelezionato?.logo_url}
                showCentro={centroSelezionato?.id === 'tutti'}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600">Cliente</th>
                    <th className="px-3 py-2 text-center text-xs font-semibold text-slate-600">Periodo</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-slate-600">Prezzo Totale</th>
                    <th className="px-3 py-2 text-center text-xs font-semibold text-slate-600">Data Creazione</th>
                  </tr>
                </thead>
                <tbody>
                  {documentiNonFirmati.map(r => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2 font-medium text-slate-800">{r.cliente}</td>
                      <td className="px-3 py-2 text-center text-slate-600">{r.periodo}</td>
                      <td className="px-3 py-2 text-right text-slate-700">€ {r.prezzo.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="px-3 py-2 text-center text-slate-600">{r.data_creazione}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documenti Archiviati */}
      <Card className="bg-white border-slate-200 mb-6">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Documenti Archiviati
          </CardTitle>
        </CardHeader>
        <CardContent>
          {documenti.length === 0 ? (
            <p className="text-slate-500 text-center py-4">
              Nessun documento archiviato
            </p>
          ) : (
            <div className="space-y-3">
              {documenti.map(doc => {
                const cliente = clienti.find(c => c.id === doc.cliente_id);
                const prenotazione = prenotazioni.find(p => p.id === doc.prenotazione_id);
                const spazio = prenotazione ? spazi.find(s => s.id === prenotazione.spazio_id) : null;
                const centro = centri.find(c => c.id === doc.centro_id);
                const Icon = getTipoIcon(doc.tipo_documento);
                const isFirmato = !!doc.contratto_firmato_url;
                const isContratto = doc.tipo_documento === 'contratto';
                return (
                  <div key={doc.id} className={`p-3 md:p-4 rounded-lg transition-colors ${isContratto ? (isFirmato ? 'bg-green-50 border border-green-200 hover:bg-green-100' : 'bg-red-50 border border-red-200 hover:bg-red-100') : 'bg-slate-50 hover:bg-slate-100'}`}>
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2 md:gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2 mb-1">
                          <div className={`w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center ${isContratto ? (isFirmato ? 'bg-green-100' : 'bg-red-100') : 'bg-blue-50'}`}>
                            <Icon className={`w-4 h-4 ${isContratto ? (isFirmato ? 'text-green-600' : 'text-red-600') : 'text-blue-600'}`} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-800 text-sm truncate">{doc.nome_file}</p>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs text-slate-500 capitalize">
                                {doc.tipo_documento.replace('_', ' ')}
                              </p>
                              {isContratto && (
                                isFirmato ? (
                                  <span className="flex items-center gap-1 text-xs font-semibold text-green-700">
                                    <CheckCircle2 className="w-3 h-3" /> Firmato
                                  </span>
                                ) : (
                                  <span className="flex items-center gap-1 text-xs font-semibold text-red-600">
                                    <XCircle className="w-3 h-3" /> Non firmato
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        </div>
                        {cliente && (
                          <p className="text-xs md:text-sm text-slate-600">Cliente: <span className="font-medium">{cliente.ragione_sociale}</span></p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 md:gap-2 flex-wrap">
                        {isContratto && (
                           <label className={`cursor-pointer inline-flex items-center justify-center h-8 w-8 md:h-9 md:w-9 rounded-md hover:bg-blue-50 text-blue-600 transition-colors ${uploadingFirmato === doc.id ? 'opacity-50 pointer-events-none' : ''}`} title="Carica contratto firmato">
                             <Upload className="w-4 h-4" />
                             <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={(e) => handleUploadContratto(e, doc)} disabled={uploadingFirmato === doc.id} />
                           </label>
                         )}
                         {isFirmato && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => window.open(doc.contratto_firmato_url, '_blank')}
                              className="h-8 w-8 md:h-9 md:w-9 text-green-600 hover:bg-green-50"
                              title="Scarica contratto firmato"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          )}
                          {isContratto && doc.prenotazione_id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDownloadWord(doc)}
                              disabled={downloadingWord === doc.id}
                              className="h-8 w-8 md:h-9 md:w-9 text-blue-600 hover:bg-blue-50"
                              title="Scarica come Word"
                            >
                              <FileType className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => window.open(doc.file_url, '_blank')}
                            className="h-8 w-8 md:h-9 md:w-9 text-slate-600 hover:bg-slate-200"
                            title="Scarica documento originale"
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                         <Button
                           variant="ghost"
                           size="icon"
                           onClick={() => handleDelete(doc.id)}
                           className="h-8 w-8 md:h-9 md:w-9 text-red-600 hover:bg-red-50"
                         >
                           <Trash2 className="w-4 h-4" />
                         </Button>
                      </div>
                    </div>
                    {prenotazione && (
                       <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-3 text-xs md:text-sm">
                         <div>
                           <p className="text-xs text-slate-500">Postazione</p>
                           <p className="font-medium text-slate-700 truncate">
                             {spazio ? `${spazio.numero_spazio}${spazio.nome ? ' - ' + spazio.nome : ''}` : '-'}
                           </p>
                         </div>
                         <div>
                           <p className="text-xs text-slate-500">Periodo</p>
                           <p className="font-medium text-slate-700">
                             {format(new Date(prenotazione.data_inizio), 'dd/MM/yy', { locale: it })} - {format(new Date(prenotazione.data_fine), 'dd/MM/yy', { locale: it })}
                           </p>
                         </div>
                         <div>
                           <p className="text-xs text-slate-500">Prezzo Totale</p>
                           <p className="font-medium text-slate-700">
                             € {prenotazione.prezzo_totale?.toFixed(2) || '0.00'}
                           </p>
                         </div>
                         <div>
                           <p className="text-xs text-slate-500">Centro</p>
                           <p className="font-medium text-slate-700 truncate">{centro?.nome || '-'}</p>
                         </div>
                         <div>
                           <p className="text-xs text-slate-500">Data Creazione</p>
                           <p className="font-medium text-slate-700">
                             {format(new Date(doc.created_date), 'dd MMM yyyy', { locale: it })}
                           </p>
                         </div>
                       </div>
                     )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}