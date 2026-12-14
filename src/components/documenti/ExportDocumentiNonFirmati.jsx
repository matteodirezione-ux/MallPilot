import React, { useState } from 'react';
import { format } from 'date-fns';
import * as XLSX from 'xlsx-js-style';
import jsPDF from 'jspdf';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

// rows: [{ cliente, periodo, prezzo, data_creazione, centro }]
export default function ExportDocumentiNonFirmati({ rows, nomeCentro, logoUrl, showCentro }) {
  const [busy, setBusy] = useState(false);
  const nomeFile = `Contratti_non_firmati_${(nomeCentro || 'Centro').replace(/\s+/g, '_')}`;
  const headers = showCentro
    ? ['Cliente', 'Periodo', 'Prezzo Totale', 'Data Creazione', 'Centro']
    : ['Cliente', 'Periodo', 'Prezzo Totale', 'Data Creazione'];
  const totale = rows.reduce((s, r) => s + (r.prezzo || 0), 0);

  const handleExcel = () => {
    const border = {
      top: { style: 'thin', color: { rgb: '94A3B8' } }, bottom: { style: 'thin', color: { rgb: '94A3B8' } },
      left: { style: 'thin', color: { rgb: '94A3B8' } }, right: { style: 'thin', color: { rgb: '94A3B8' } }
    };
    const ws = {
      '!ref': '',
      '!cols': showCentro
        ? [{ wch: 38 }, { wch: 26 }, { wch: 16 }, { wch: 16 }, { wch: 26 }]
        : [{ wch: 38 }, { wch: 26 }, { wch: 16 }, { wch: 16 }],
    };
    const lastCol = showCentro ? 'E' : 'D';

    ws['A1'] = { v: `${(nomeCentro || 'Centro').toUpperCase()} — CONTRATTI NON FIRMATI`, t: 's', s: { font: { bold: true, sz: 13 } } };
    ws['A2'] = { v: `Generato il ${format(new Date(), 'dd/MM/yyyy')} · ${rows.length} documenti`, t: 's', s: { font: { sz: 8, color: { rgb: '94A3B8' } } } };

    const headerRow = 4;
    headers.forEach((h, i) => {
      const col = String.fromCharCode(65 + i);
      ws[`${col}${headerRow}`] = {
        v: h, t: 's',
        s: { font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1D4ED8' } }, alignment: { horizontal: i === 0 ? 'left' : 'center' }, border },
      };
    });

    let row = headerRow + 1;
    rows.forEach(r => {
      const cells = showCentro
        ? [r.cliente, r.periodo, r.prezzo, r.data_creazione, r.centro]
        : [r.cliente, r.periodo, r.prezzo, r.data_creazione];
      cells.forEach((v, i) => {
        const col = String.fromCharCode(65 + i);
        ws[`${col}${row}`] = {
          v: v ?? '', t: typeof v === 'number' ? 'n' : 's',
          s: {
            border, fill: { fgColor: { rgb: 'F8FAFC' } }, font: { sz: 10 },
            alignment: { horizontal: i === 0 ? 'left' : i === 1 ? 'center' : i === 2 ? 'right' : 'center' },
            ...(i === 2 ? { numFmt: '€ #,##0.00' } : {}),
          },
        };
      });
      row++;
    });

    ws[`A${row}`] = { v: 'TOTALE', t: 's', s: { font: { bold: true, sz: 10 }, fill: { fgColor: { rgb: 'E2E8F0' } }, border } };
    ws[`B${row}`] = { v: '', t: 's', s: { fill: { fgColor: { rgb: 'E2E8F0' } }, border } };
    ws[`C${row}`] = { v: totale, t: 'n', s: { font: { bold: true, sz: 10 }, fill: { fgColor: { rgb: 'E2E8F0' } }, border, alignment: { horizontal: 'right' }, numFmt: '€ #,##0.00' } };
    ws[`D${row}`] = { v: '', t: 's', s: { fill: { fgColor: { rgb: 'E2E8F0' } }, border } };
    if (showCentro) ws[`E${row}`] = { v: '', t: 's', s: { fill: { fgColor: { rgb: 'E2E8F0' } }, border } };

    ws['!ref'] = `A1:${lastCol}${row}`;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Non firmati');
    XLSX.writeFile(wb, `${nomeFile}.xlsx`);
  };

  const handlePDF = async () => {
    setBusy(true);
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      if (logoUrl) {
        await new Promise((resolve) => {
          const img = new Image(); img.crossOrigin = 'anonymous';
          img.onload = () => {
            const maxH = 14, ratio = img.width / img.height;
            const imgW = Math.min(maxH * ratio, 48);
            doc.addImage(img, 'PNG', pageW - imgW - 10, 7, imgW, maxH); resolve();
          };
          img.onerror = resolve; img.src = logoUrl;
        });
      }

      doc.setFontSize(13); doc.setFont('helvetica', 'bold');
      doc.text(`${(nomeCentro || 'Centro').toUpperCase()} — CONTRATTI NON FIRMATI`, 14, 15);
      doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(130, 130, 130);
      doc.text(`Generato il ${format(new Date(), 'dd/MM/yyyy')} · ${rows.length} documenti`, 14, 21);
      doc.setTextColor(0, 0, 0);

      const colWidths = showCentro ? [85, 55, 38, 35, 45] : [110, 60, 40, 40];
      const startX = 14, rowH = 7;

      const checkPage = (y) => { if (y + rowH > pageH - 12) { doc.addPage(); return 20; } return y; };

      const drawCell = (text, cx, y, w, bg, textColor, align = 'center', bold = false) => {
        doc.setFillColor(bg[0], bg[1], bg[2]);
        doc.rect(cx, y, w, rowH, 'F');
        doc.setDrawColor(180, 180, 180); doc.setLineWidth(0.2);
        doc.rect(cx, y, w, rowH, 'S');
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFontSize(8); doc.setFont('helvetica', bold ? 'bold' : 'normal');
        const pad = 1.5;
        const tx = align === 'right' ? cx + w - pad : align === 'center' ? cx + w / 2 : cx + pad;
        const truncated = doc.splitTextToSize(String(text ?? ''), w - pad * 2)[0] || '';
        doc.text(truncated, tx, y + rowH * 0.65, { align });
      };

      let y = 27;
      let cx = startX;
      headers.forEach((h, i) => {
        drawCell(h, cx, y, colWidths[i], [29, 78, 216], [255, 255, 255], i === 0 ? 'left' : 'center', true);
        cx += colWidths[i];
      });
      y += rowH;

      rows.forEach(r => {
        y = checkPage(y);
        const cells = showCentro
          ? [r.cliente, r.periodo, r.prezzo, r.data_creazione, r.centro]
          : [r.cliente, r.periodo, r.prezzo, r.data_creazione];
        cx = startX;
        cells.forEach((v, ci) => {
          const align = ci === 0 ? 'left' : ci === 1 ? 'center' : ci === 2 ? 'right' : 'center';
          drawCell(v, cx, y, colWidths[ci], [248, 250, 252], [40, 40, 40], align);
          cx += colWidths[ci];
        });
        y += rowH;
      });

      y = checkPage(y);
      const totCells = showCentro ? ['TOTALE', '', totale, '', ''] : ['TOTALE', '', totale, ''];
      cx = startX;
      totCells.forEach((v, ci) => {
        const align = ci === 0 ? 'left' : ci === 2 ? 'right' : 'center';
        drawCell(v, cx, y, colWidths[ci], [226, 232, 240], [30, 58, 95], align, true);
        cx += colWidths[ci];
      });

      doc.save(`${nomeFile}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={handleExcel} className="border-slate-300 h-8 text-xs">
        <Download className="w-3.5 h-3.5 mr-1" /> Excel
      </Button>
      <Button size="sm" variant="outline" onClick={handlePDF} disabled={busy} className="border-slate-300 h-8 text-xs">
        <Download className="w-3.5 h-3.5 mr-1" /> PDF
      </Button>
    </div>
  );
}