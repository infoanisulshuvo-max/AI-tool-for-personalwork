import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0980-\u09FF\u0600-\u06FF\-_\s]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 64) || 'rajshahi-ai-document'
  );
}

export function exportAsTxt(title: string, content: string): void {
  const text = `${title}\n${'='.repeat(Math.min(title.length, 60))}\n\n${content}`;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(title)}.txt`);
}

export function exportAsMarkdown(title: string, content: string): void {
  const md = `# ${title}\n\n${content}`;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(title)}.md`);
}

export function exportAsPdf(title: string, content: string): void {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  const titleLines = pdf.splitTextToSize(title, maxWidth) as string[];
  let y = margin;
  for (const line of titleLines) {
    pdf.text(line, margin, y);
    y += 22;
  }

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(100, 116, 139);
  pdf.text('Generated with Rajshahi AI 3rd Batch Content Writer', margin, y);
  y += 24;

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(11);
  const cleanText = content.replace(/^#{1,6}\s+/gm, '').replace(/\*\*/g, '');
  const paragraphs = cleanText.split('\n');

  for (const para of paragraphs) {
    if (!para.trim()) {
      y += 10;
      continue;
    }
    const wrapped = pdf.splitTextToSize(para, maxWidth) as string[];
    for (const line of wrapped) {
      if (y > pageHeight - margin) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(line, margin, y);
      y += 16;
    }
  }

  pdf.save(`${sanitizeFilename(title)}.pdf`);
}

export async function exportAsDocx(title: string, content: string): Promise<void> {
  const lines = content.split('\n');
  const children: Paragraph[] = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Rajshahi AI 3rd Batch Content Writer',
          italics: true,
          color: '64748B',
          size: 20,
        }),
      ],
      spacing: { after: 300 },
    }),
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      children.push(new Paragraph({ text: '' }));
      continue;
    }
    if (trimmed.startsWith('### ')) {
      children.push(new Paragraph({ text: trimmed.slice(4), heading: HeadingLevel.HEADING_3 }));
    } else if (trimmed.startsWith('## ')) {
      children.push(new Paragraph({ text: trimmed.slice(3), heading: HeadingLevel.HEADING_2 }));
    } else if (trimmed.startsWith('# ')) {
      children.push(new Paragraph({ text: trimmed.slice(2), heading: HeadingLevel.HEADING_1 }));
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: trimmed.replace(/\*\*/g, '') })],
          spacing: { after: 120 },
        }),
      );
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${sanitizeFilename(title)}.docx`);
}
