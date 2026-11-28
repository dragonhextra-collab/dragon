import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import type { CSSProperties } from 'react';
import {
  DEFAULT_CARD_LOGO_SVG,
  DEFAULT_FAVICON_SVG,
  DEFAULT_STATE,
  STORAGE_KEY,
  getResultDurationText
} from '../data/defaultState';
import type { AppSettings, AppState, ExamResult, Student, Subject } from '../types';

export function cloneDefaultState(): AppState {
  return JSON.parse(JSON.stringify(DEFAULT_STATE)) as AppState;
}

export function loadState(): AppState {
  try {
    const rawStr = localStorage.getItem(STORAGE_KEY);
    if (!rawStr) return cloneDefaultState();
    const raw = JSON.parse(rawStr) as Partial<AppState>;
    if (raw && raw.settings && Array.isArray(raw.subjects)) {
      const base = cloneDefaultState();
      const merged: AppState = {
        ...base,
        ...raw,
        settings: { ...base.settings, ...raw.settings },
        certificateConfig: { ...base.certificateConfig, ...(raw.certificateConfig || {}) }
      };
      if (!Array.isArray(merged.adminAccounts) || !merged.adminAccounts.length) {
        merged.adminAccounts = base.adminAccounts;
      }
      if (!Array.isArray(merged.teacherAccounts) || !merged.teacherAccounts.length) {
        merged.teacherAccounts = base.teacherAccounts;
      }
      if (!Array.isArray(merged.shadowTeacherAccounts)) {
        merged.shadowTeacherAccounts = base.shadowTeacherAccounts;
      }
      if (!Array.isArray(merged.examPackages) || !merged.examPackages.length) {
        merged.examPackages = base.examPackages;
      }
      return merged;
    }
  } catch (err) {
    console.warn('Gagal memuat state:', err);
  }
  return cloneDefaultState();
}

export function persistState(nextState: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    return true;
  } catch (err) {
    console.warn('Penyimpanan penuh:', err);
    return false;
  }
}

export function applyWebFavicon(settings?: AppSettings): void {
  try {
    const customIcon = (settings?.webIconUrl || settings?.logoUrl || '').trim();
    const href = customIcon || DEFAULT_FAVICON_SVG;
    let link = document.getElementById('appFavicon') as HTMLLinkElement | null;
    if (!link) {
      link = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
    }
    if (!link) {
      link = document.createElement('link');
      link.id = 'appFavicon';
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  } catch (err) {
    console.warn('Gagal memperbarui favicon:', err);
  }
}

export function setupPwaManifest(settings?: AppSettings): void {
  try {
    const customIcon = (settings?.webIconUrl || settings?.logoUrl || '').trim();
    const iconSvg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'><rect width='192' height='192' rx='40' fill='%231e3a8a'/><path d='M96 42L28 74l68 32 56-26v40h12V74L96 42z' fill='%23ffffff'/><path d='M56 102v28c0 14 18 24 40 24s40-10 40-24v-28l-40 19-40-19z' fill='%2338bdf8'/></svg>";
    const iconUrl = customIcon || `data:image/svg+xml;utf8,${iconSvg}`;
    const manifest = {
      name: settings?.title || 'TRY OUT TKA SD — CBT Mandiri',
      short_name: 'CBT TKA SD',
      start_url: '.',
      display: 'standalone',
      background_color: '#0f172a',
      theme_color: '#1e3a8a',
      icons: [{ src: iconUrl, sizes: '192x192', type: 'image/png', purpose: 'any maskable' }]
    };
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const manifestUrl = URL.createObjectURL(blob);
    let link = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = manifestUrl;
  } catch (err) {
    console.warn('Gagal inisialisasi manifest PWA:', err);
  }
}

export function buildBackgroundStyle(settings: AppSettings, viewType: 'student' | 'teacher'): CSSProperties {
  const bg = (settings.bgUrl || '').trim();
  const target = settings.bgTarget || 'all';
  const enabled = Boolean(bg) && (target === 'all' || target === viewType);
  if (!enabled) return {};
  return {
    backgroundImage: `linear-gradient(rgba(15,23,42,.58),rgba(30,58,138,.65)),url("${bg.replace(/"/g, '\\"')}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed'
  };
}

export function getCardLogoDataUrl(settings: AppSettings): string {
  const custom = (settings.loginIconUrl || settings.logoUrl || settings.webIconUrl || '').trim();
  return custom || DEFAULT_CARD_LOGO_SVG;
}

export function downloadLockedPackagePdf(settings: AppSettings): boolean {
  const dataUrl = settings.lockedPkgPdfData;
  if (!dataUrl) return false;
  const fileName = settings.lockedPkgPdfName || 'Dokumen_Paket_Terkunci.pdf';
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

export function exportAllJson(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `Backup_CBT_TKA_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRekapExcel(rows: ExamResult[], subjects: Subject[]): void {
  const data = rows.map((r, i) => ({
    No: i + 1,
    Nama: r.studentName,
    NISN: r.nisn || '-',
    Sekolah: r.school || '-',
    Mapel: subjects.find((s) => s.code === r.subject)?.name || r.subject,
    Benar: `${r.correctCount}/${r.totalQuestions}`,
    Durasi: getResultDurationText(r),
    Pelanggaran: `${r.violations || 0}x${r.autoSubmittedByViolation ? ' (Auto-Selesai)' : ''}`,
    Nilai: Number(r.score || 0).toFixed(1)
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap_TKA');
  XLSX.writeFile(wb, `Rekap_Hasil_Ujian_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function downloadRekapPdf(rows: ExamResult[], subjects: Subject[]): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REKAP HASIL UJIAN TRY OUT TKA SD', 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 21);

  let y = 29;
  const headers = ['No', 'Nama Peserta', 'Sekolah', 'Mapel', 'Benar', 'Durasi', 'Pelanggaran', 'Nilai'];
  const colX = [14, 25, 80, 135, 175, 198, 232, 268];

  doc.setFillColor(30, 58, 138);
  doc.rect(14, y - 5, 268, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  headers.forEach((h, i) => doc.text(h, colX[i], y));
  y += 7;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  rows.forEach((r, idx) => {
    if (y > 190) {
      doc.addPage();
      y = 20;
    }
    const subName = subjects.find((s) => s.code === r.subject)?.name || r.subject;
    const vText = `${r.violations || 0}x${r.autoSubmittedByViolation ? ' (Auto)' : ''}`;
    doc.text(String(idx + 1), colX[0], y);
    doc.text(String(r.studentName || '').slice(0, 26), colX[1], y);
    doc.text(String(r.school || '-').slice(0, 26), colX[2], y);
    doc.text(String(subName).slice(0, 20), colX[3], y);
    doc.text(`${r.correctCount}/${r.totalQuestions}`, colX[4], y);
    doc.text(getResultDurationText(r).slice(0, 16), colX[5], y);
    doc.text(vText, colX[6], y);
    doc.setFont('helvetica', 'bold');
    doc.text(Number(r.score || 0).toFixed(1), colX[7], y);
    doc.setFont('helvetica', 'normal');
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + 2, 282, y + 2);
    y += 7;
  });

  doc.save(`Rekap_Hasil_Ujian_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadLoginCardsPdf(students: Student[], durationMinutes: number): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const dur = durationMinutes || 75;
  const cardW = 92;
  const cardH = 58;
  const marginX = 10;
  const marginY = 12;
  const gapX = 6;
  const gapY = 6;

  students.forEach((s, idx) => {
    const posOnPage = idx % 8;
    if (idx > 0 && posOnPage === 0) doc.addPage();
    const col = posOnPage % 2;
    const row = Math.floor(posOnPage / 2);
    const x = marginX + col * (cardW + gapX);
    const y = marginY + row * (cardH + gapY);
    const schoolName = s.school || 'SD Negeri Bendungan';
    const noPes = s.participantNo || `${String(idx + 1).padStart(3, '0')} / ${s.nisn || '-'}`;

    doc.setDrawColor(148, 163, 184);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, cardW, cardH, 3, 3, 'FD');

    doc.setFillColor(30, 58, 138);
    doc.circle(x + 9, y + 9, 5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.text('TKA', x + 9, y + 10, { align: 'center' });

    doc.setTextColor(30, 58, 138);
    doc.setFontSize(6.5);
    doc.text('KARTU PESERTA UJIAN ONLINE', x + 17, y + 6.5);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text('TRY OUT TKA', x + 17, y + 11);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.text(schoolName, x + 17, y + 14.5);

    doc.setDrawColor(15, 41, 74);
    doc.setLineWidth(0.5);
    doc.line(x + 4, y + 16.5, x + cardW - 4, y + 16.5);

    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.roundedRect(x + 4, y + 19, 14, 17, 1.5, 1.5, 'FD');
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.text('FOTO', x + 11, y + 28.5, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(7.2);
    const infoX = x + 21;
    doc.setFont('helvetica', 'normal');
    doc.text('No. Peserta', infoX, y + 22);
    doc.text('Nama Siswa', infoX, y + 26.2);
    doc.text('NISN', infoX, y + 30.4);
    doc.text('Asal Sekolah', infoX, y + 34.6);

    doc.setFont('helvetica', 'bold');
    doc.text(`: ${noPes}`, infoX + 18, y + 22);
    doc.text(`: ${s.name}`, infoX + 18, y + 26.2);
    doc.text(`: ${s.nisn || '-'}`, infoX + 18, y + 30.4);
    doc.text(`: ${schoolName}`, infoX + 18, y + 34.6);

    doc.setFillColor(224, 242, 254);
    doc.setDrawColor(186, 230, 253);
    doc.roundedRect(x + 4, y + 38.5, cardW - 8, 12.5, 2, 2, 'FD');
    doc.line(x + cardW / 2, y + 40, x + cardW / 2, y + 49.5);

    doc.setTextColor(51, 65, 85);
    doc.setFontSize(6);
    doc.text('USERNAME LOGIN', x + cardW * 0.25, y + 42.5, { align: 'center' });
    doc.text('PASSWORD LOGIN', x + cardW * 0.75, y + 42.5, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.text(String(s.username || ''), x + cardW * 0.25, y + 48.2, { align: 'center' });
    doc.text(String(s.password || ''), x + cardW * 0.75, y + 48.2, { align: 'center' });

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text('* Gunakan akun di atas untuk masuk Portal Ujian.', x + 4, y + 55.2);
    doc.setFont('helvetica', 'bold');
    doc.text(`Durasi: ${dur} Menit`, x + cardW - 4, y + 55.2, { align: 'right' });
  });

  doc.save(`Kartu_Login_Peserta_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function triggerPrint(): void {
  document.body.classList.add('is-printing');
  try {
    window.print();
  } catch (err) {
    console.warn('Cetak langsung diblokir lingkungan:', err);
  }
  setTimeout(() => {
    document.body.classList.remove('is-printing');
  }, 500);
}
