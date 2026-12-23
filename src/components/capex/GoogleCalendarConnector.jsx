import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { CalendarCheck, Loader2 } from 'lucide-react';

export default function GoogleCalendarConnector({ connectorId }) {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const check = async () => {
    try {
      await base44.functions.invoke('googleCalendarCapex', { azione: 'stato' });
      setConnected(true);
    } catch (e) {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    check();
  }, []);

  const handleConnect = async () => {
    setBusy(true);
    const url = await base44.connectors.connectAppUser(connectorId);
    const popup = window.open(url, '_blank');
    const timer = setInterval(() => {
      if (!popup || popup.closed) {
        clearInterval(timer);
        setBusy(false);
        check();
      }
    }, 500);
  };

  const handleDisconnect = async () => {
    setBusy(true);
    await base44.connectors.disconnectAppUser(connectorId);
    setConnected(false);
    setBusy(false);
  };

  if (loading) return null;

  return (
    <div className={`flex items-center justify-between gap-2 p-2 rounded border text-xs ${connected ? 'bg-green-50 border-green-200 text-green-700' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
      {connected ? (
        <>
          <span className="flex items-center gap-1.5">
            <CalendarCheck className="w-3.5 h-3.5" /> Google Calendar collegato
          </span>
          <button type="button" onClick={handleDisconnect} disabled={busy} className="underline disabled:opacity-50">
            Scollega
          </button>
        </>
      ) : (
        <>
          <span>Collega Google Calendar per creare gli eventi delle attività</span>
          <Button type="button" size="sm" onClick={handleConnect} disabled={busy}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Collega'}
          </Button>
        </>
      )}
    </div>
  );
}