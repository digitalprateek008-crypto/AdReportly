import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function exportA4PagesToPdf(
  pageElements: HTMLElement[],
  fileName: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (pageElements.length === 0) {
    throw new Error('No PDF pages found to export.');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;

  for (let i = 0; i < pageElements.length; i++) {
    onProgress?.(i + 1, pageElements.length);
    const el = pageElements[i];

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#FFFFFF',
      logging: false,
      windowWidth: el.scrollWidth,
      windowHeight: el.scrollHeight,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const imgWidthMm = pageWidthMm;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }

    // Center vertically or fit within A4 height cleanly without clipping
    if (imgHeightMm <= pageHeightMm) {
      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidthMm, imgHeightMm, undefined, 'FAST');
    } else {
      const scaledWidth = (pageHeightMm / imgHeightMm) * imgWidthMm;
      const offsetX = (pageWidthMm - scaledWidth) / 2;
      pdf.addImage(imgData, 'JPEG', offsetX, 0, scaledWidth, pageHeightMm, undefined, 'FAST');
    }
  }

  const sanitizedName = fileName.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
  pdf.save(sanitizedName.endsWith('.pdf') ? sanitizedName : `${sanitizedName}.pdf`);
}
