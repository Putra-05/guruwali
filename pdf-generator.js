/*
 * =====================================================================
 * MODUL CETAK PDF LENGKAP - GURU WALI KU
 * Menggunakan jsPDF & jsPDF-AutoTable
 * Mendukung:
 * 1. PDF Profil Lengkap + Foto Profil (A4 Portrait)
 * 2. PDF Catatan Pembinaan + Foto Dokumentasi di Sel Tabel (A4 Landscape)
 * 3. PDF Dokumen Rapor & Lainnya + Grid Foto (A4 Portrait)
 * =====================================================================
 */

(function (global) {
// Helper: Ubah link Google Drive ke direct CDN lh3 jika belum diubah
function normalizeImageUrl(url) {
if (!url || typeof url !== "string") return null;
const trimmed = url.trim();
if (!trimmed) return null;
if (trimmed.startsWith("data:image/")) return trimmed;

// Cek pola link Google Drive
const matchId =
  trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
  trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
if (trimmed.includes("drive.google.com") && matchId && matchId[1]) {
  return `https://lh3.googleusercontent.com/d/${matchId[1]}`;
}
return trimmed;


}

// Helper: Konversi URL gambar -> Base64 DataURL via Canvas (aman untuk jsPDF)
async function loadImageAsDataURL(url, maxDim = 800, quality = 0.72) {
const fixedUrl = normalizeImageUrl(url);
if (!fixedUrl) return null;
if (fixedUrl.startsWith("data:image/")) {
return {
dataUrl: fixedUrl,
format: fixedUrl.includes("image/png") ? "PNG" : "JPEG",
};
}

return new Promise((resolve) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  const timer = setTimeout(() => resolve(null), 8000);

  img.onload = function () {
    clearTimeout(timer);
    try {
      let w = img.naturalWidth || img.width || 400;
      let h = img.naturalHeight || img.height || 400;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve({
        dataUrl: canvas.toDataURL("image/jpeg", quality),
        format: "JPEG",
        width: w,
        height: h,
      });
    } catch (e) {
      resolve(null);
    }
  };

  img.onerror = function () {
    clearTimeout(timer);
    resolve(null);
  };

  img.src = fixedUrl;
});


}

// Helper: Format array atau teks agar rapi di PDF
function fmtVal(val) {
if (val === null || val === undefined || val === "") return "-";
if (Array.isArray(val)) return val.length ? val.join(", ") : "-";
return String(val);
}

// Helper: Pastikan masih ada ruang di halaman, jika tidak tambah halaman baru
function ensureSpace(doc, y, needed, topMargin = 18) {
const pageHeight = doc.internal.pageSize.getHeight();
if (y + needed > pageHeight - 16) {
doc.addPage();
return topMargin;
}
return y;
}

// Helper: Gambar Kop Surat Resmi (Portrait / Landscape)
async function drawKopSurat(doc, settings, logoLeftData, logoRightData) {
const pageWidth = doc.internal.pageSize.getWidth();
const centerX = pageWidth / 2;

if (logoLeftData && logoLeftData.dataUrl) {
  doc.addImage(logoLeftData.dataUrl, logoLeftData.format, 14, 10, 20, 20);
}
if (logoRightData && logoRightData.dataUrl) {
  doc.addImage(
    logoRightData.dataUrl,
    logoRightData.format,
    pageWidth - 34,
    10,
    20,
    20
  );
}

doc.setFont("helvetica", "bold");
doc.setFontSize(12);
doc.text(
  settings.nama_instansi_baris1 || "PEMERINTAH PROVINSI JAMBI",
  centerX,
  15,
  { align: "center" }
);
doc.setFontSize(11);
doc.text(settings.nama_instansi_baris2 || "DINAS PENDIDIKAN", centerX, 20, {
  align: "center",
});
doc.setFontSize(14);
doc.text(settings.nama_sekolah || "SMA NEGERI 2 KERINCI", centerX, 26, {
  align: "center",
});

// Garis ganda kop surat
doc.setLineWidth(0.8);
doc.line(14, 32, pageWidth - 14, 32);
doc.setLineWidth(0.3);
doc.line(14, 33.2, pageWidth - 14, 33.2);

return 40;


}

// =====================================================================
// 1. CETAK PDF PROFIL LENGKAP + FOTO PROFIL (A4 PORTRAIT)
// =====================================================================
async function generateProfilPDF(siswaList, printSettings = {}, guruName = "Guru Wali") {
const { jsPDF } = window.jspdf;
const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
const pageWidth = doc.internal.pageSize.getWidth();

const logoLeftData = await loadImageAsDataURL(printSettings.logo_left, 300);
const logoRightData = await loadImageAsDataURL(printSettings.logo_right, 300);

for (let i = 0; i < siswaList.length; i++) {
  const s = siswaList[i];
  if (i > 0) doc.addPage();

  let y = await drawKopSurat(doc, printSettings, logoLeftData, logoRightData);

  // Judul
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("PROFIL INDIVIDU MURID", pageWidth / 2, y, { align: "center" });
  y += 6;

  // Kotak Foto Profil (Kanan Atas)
  const fotoX = pageWidth - 44;
  const fotoY = y;
  const fotoW = 28;
  const fotoH = 36;
  doc.setDrawColor(180);
  doc.rect(fotoX, fotoY, fotoW, fotoH);

  const fotoData = await loadImageAsDataURL(s.foto, 500);
  if (fotoData && fotoData.dataUrl) {
    doc.addImage(fotoData.dataUrl, fotoData.format, fotoX + 0.5, fotoY + 0.5, fotoW - 1, fotoH - 1);
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text("Foto", fotoX + fotoW / 2, fotoY + fotoH / 2 - 2, { align: "center" });
    doc.text("3 x 4", fotoX + fotoW / 2, fotoY + fotoH / 2 + 2, { align: "center" });
    doc.setTextColor(0);
  }

  // Blok Data Akademik (Kiri)
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 48 },
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 1.5 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 38 }, 1: { cellWidth: 4 } },
    body: [
      ["Nama Lengkap", ":", fmtVal(s.nama)],
      ["NISN", ":", fmtVal(s.nisn)],
      ["Kelas", ":", fmtVal(s.kelas)],
      ["Tahun Ajaran", ":", `${s.tahun_ajaran_awal || "-"}/${s.tahun_ajaran_akhir || "-"}`],
      ["Guru Wali", ":", guruName],
    ],
  });

  y = Math.max(doc.lastAutoTable.finalY + 6, fotoY + fotoH + 6);

  // A. Data Pribadi
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("A. DATA PRIBADI SISWA", 14, y);
  y += 2;
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8.5, cellPadding: 1.8 },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 38, fillColor: [242, 245, 255] },
      2: { fontStyle: "bold", cellWidth: 38, fillColor: [242, 245, 255] },
    },
    body: [
      ["Nama Panggilan", fmtVal(s.nama_panggilan), "Jenis Kelamin", fmtVal(s.jenis_kelamin)],
      ["Tempat Lahir", fmtVal(s.tempat_lahir), "Tanggal Lahir", fmtVal(s.tanggal_lahir)],
      ["Agama", fmtVal(s.agama), "Golongan Darah", fmtVal(s.golongan_darah)],
      ["No. HP / WA", fmtVal(s.no_hp), "Tinggal Bersama", fmtVal(s.tinggal_bersama)],
      ["Asal Sekolah", fmtVal(s.asal_sekolah), "Tahun / Kls Diterima", `${fmtVal(s.tahun_diterima)} / ${fmtVal(s.diterima_di_kelas)}`],
      ["Alamat Domisili", { content: fmtVal(s.alamat), colSpan: 3 }],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  // B. Identitas Orang Tua
  y = ensureSpace(doc, y, 48);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("B. IDENTITAS ORANG TUA (AYAH & IBU KANDUNG)", 14, y);
  y += 2;
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 1.6 },
    head: [["Keterangan", "Ayah Kandung", "Ibu Kandung"]],
    headStyles: { fillColor: [0, 86, 210], textColor: 255 },
    body: [
      ["Nama Lengkap", fmtVal(s.nama_ayah), fmtVal(s.nama_ibu)],
      ["Tempat / Tgl Lahir", `${fmtVal(s.tempat_lahir_ayah)}, ${fmtVal(s.tanggal_lahir_ayah)}`, `${fmtVal(s.tempat_lahir_ibu)}, ${fmtVal(s.tanggal_lahir_ibu)}`],
      ["Agama", fmtVal(s.agama_ayah), fmtVal(s.agama_ibu)],
      ["Pendidikan Terakhir", fmtVal(s.pendidikan_ayah), fmtVal(s.pendidikan_ibu)],
      ["Pekerjaan", fmtVal(s.pekerjaan_ayah), fmtVal(s.pekerjaan_ibu)],
      ["Penghasilan/Bulan", fmtVal(s.penghasilan_ayah), fmtVal(s.penghasilan_ibu)],
      ["No. HP / WA", fmtVal(s.no_hp_ayah), fmtVal(s.no_hp_ibu)],
      ["Status", fmtVal(s.status_ayah), fmtVal(s.status_ibu)],
      ["Alamat", fmtVal(s.alamat_ayah), fmtVal(s.alamat_ibu)],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  // C. Identitas Wali (jika tidak tinggal bersama Orang Tua)
  if (s.tinggal_bersama !== "Orang tua" && s.nama_wali) {
    y = ensureSpace(doc, y, 40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("C. IDENTITAS WALI MURID", 14, y);
    y += 2;
    doc.autoTable({
      startY: y,
      margin: { left: 14, right: 14 },
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 1.6 },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 38, fillColor: [242, 245, 255] },
        2: { fontStyle: "bold", cellWidth: 38, fillColor: [242, 245, 255] },
      },
      body: [
        ["Nama Wali", fmtVal(s.nama_wali), "Hubungan Keluarga", fmtVal(s.hubungan_keluarga_wali)],
        ["Tempat / Tgl Lahir", `${fmtVal(s.tempat_lahir_wali)}, ${fmtVal(s.tanggal_lahir_wali)}`, "Agama", fmtVal(s.agama_wali)],
        ["Pendidikan", fmtVal(s.pendidikan_wali), "Pekerjaan", fmtVal(s.pekerjaan_wali)],
        ["Penghasilan", fmtVal(s.penghasilan_wali), "No. HP / WA", fmtVal(s.no_hp_wali)],
        ["Alamat", { content: fmtVal(s.alamat_wali), colSpan: 3 }],
      ],
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // D. Data Saudara Kandung
  const saudara = Array.isArray(s.saudara_kandung) ? s.saudara_kandung : [];
  y = ensureSpace(doc, y, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("D. DATA SAUDARA KANDUNG", 14, y);
  y += 2;
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 1.6 },
    head: [["No", "Nama Lengkap", "Hubungan", "L/P", "Umur", "Pekerjaan"]],
    headStyles: { fillColor: [0, 86, 210], textColor: 255 },
    body: saudara.length
      ? saudara.map((x, idx) => [idx + 1, fmtVal(x.nama), fmtVal(x.hubungan), fmtVal(x.jenis_kelamin), fmtVal(x.umur), fmtVal(x.pekerjaan)])
      : [["-", "Tidak ada data saudara kandung", "-", "-", "-", "-"]],
  });
  y = doc.lastAutoTable.finalY + 6;

  // E. Tempat Tinggal & Fasilitas
  y = ensureSpace(doc, y, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("E. KEADAAN TEMPAT TINGGAL & FASILITAS BELAJAR", 14, y);
  y += 2;
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8.5, cellPadding: 1.6 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 48, fillColor: [242, 245, 255] } },
    body: [
      ["Jarak ke Sekolah", fmtVal(s.jarak_sekolah)],
      ["Kondisi Ruang Belajar", fmtVal(s.kondisi_ruang_belajar)],
      ["Berangkat Sekolah Dengan", fmtVal(s.berangkat_sekolah_dengan)],
      ["Waktu Belajar", fmtVal(s.waktu_belajar)],
      ["Fasilitas Belajar", fmtVal(s.fasilitas_belajar)],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  // F. Kesehatan & Cita-cita
  y = ensureSpace(doc, y, 34);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("F. KESEHATAN, MASALAH BELAJAR & CITA-CITA", 14, y);
  y += 2;
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8.5, cellPadding: 1.6 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 48, fillColor: [242, 245, 255] } },
    body: [
      ["Riwayat Penyakit", fmtVal(s.penyakit)],
      ["Masalah Belajar", fmtVal(s.masalah_belajar)],
      ["Cita-cita", fmtVal(s.cita_cita)],
      ["Kesukaran Mencapai Cita-cita", fmtVal(s.kesukaran_cita_cita)],
      ["Aktivitas Luar Sekolah", fmtVal(s.aktivitas_luar_sekolah)],
      ["Hobi", fmtVal(s.hobi)],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  // G. Prestasi Siswa
  const prestasi = Array.isArray(s.prestasi) ? s.prestasi : [];
  y = ensureSpace(doc, y, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("G. DATA PRESTASI SISWA", 14, y);
  y += 2;
  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 1.6 },
    head: [["No", "Nama Prestasi", "Juara / Peringkat", "Tahun"]],
    headStyles: { fillColor: [0, 86, 210], textColor: 255 },
    body: prestasi.length
      ? prestasi.map((p, idx) => [idx + 1, fmtVal(p.nama_prestasi), fmtVal(p.juara), fmtVal(p.tahun)])
      : [["-", "Belum ada data prestasi", "-", "-"]],
  });
  y = doc.lastAutoTable.finalY + 12;

  // Blok Tanda Tangan
  y = ensureSpace(doc, y, 48);
  const kota = printSettings.kota_ttd || "Kerinci";
  const tglStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Mengetahui,", 35, y, { align: "center" });
  doc.text("Orang Tua / Wali Murid", 35, y + 5, { align: "center" });
  doc.text("(_______________________)", 35, y + 24, { align: "center" });

  doc.text(`${kota}, ${tglStr}`, pageWidth - 45, y, { align: "center" });
  doc.text("Peserta Didik / Siswa", pageWidth - 45, y + 5, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.text(fmtVal(s.nama), pageWidth - 45, y + 24, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.text("Guru Wali,", pageWidth / 2, y + 32, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.text(guruName, pageWidth / 2, y + 48, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.text(`NIP. ${printSettings.nip_guru || "-"}`, pageWidth / 2, y + 52, { align: "center" });
}

const fileName = siswaList.length === 1 ? `Profil_${siswaList[0].nama.replace(/\s+/g, "_")}.pdf` : `Profil_Semua_Siswa.pdf`;
doc.save(fileName);


}

// =====================================================================
// 2. CETAK PDF CATATAN PEMBINAAN + FOTO DOKUMENTASI (A4 LANDSCAPE)
// =====================================================================
async function generateCatatanPDF(siswaList, allCatatan = [], printSettings = {}, guruName = "Guru Wali") {
const { jsPDF } = window.jspdf;
const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
const pageWidth = doc.internal.pageSize.getWidth();

const logoLeftData = await loadImageAsDataURL(printSettings.logo_left, 300);
const logoRightData = await loadImageAsDataURL(printSettings.logo_right, 300);

let y = await drawKopSurat(doc, printSettings, logoLeftData, logoRightData);

doc.setFont("helvetica", "bold");
doc.setFontSize(13);
doc.text("LAPORAN CATATAN PEMBINAAN SISWA", pageWidth / 2, y, { align: "center" });
y += 8;

for (const s of siswaList) {
  const catatanSiswa = allCatatan.filter((c) => c.siswa_id === s.id);
  if (!catatanSiswa.length && siswaList.length > 1) continue;

  // Preload semua foto catatan untuk siswa ini
  const rowImages = [];
  for (const c of catatanSiswa) {
    const f1 = c.foto1 ? await loadImageAsDataURL(c.foto1, 400) : null;
    const f2 = c.foto2 ? await loadImageAsDataURL(c.foto2, 400) : null;
    rowImages.push({ f1, f2 });
  }

  y = ensureSpace(doc, y, 36);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Nama: ${fmtVal(s.nama)}   |   Kelas: ${fmtVal(s.kelas)}   |   NISN: ${fmtVal(s.nisn)}`, 14, y);
  y += 2.5;

  const bodyRows = catatanSiswa.length
    ? catatanSiswa.map((c, idx) => [
        idx + 1,
        fmtVal(c.tanggal),
        fmtVal(c.kategori),
        fmtVal(c.topik),
        fmtVal(c.penyebab),
        fmtVal(c.tindak_lanjut),
        "", // Kolom dokumentasi diisi gambar di didDrawCell
      ])
    : [["-", "-", "-", "Belum ada catatan pembinaan", "-", "-", "-"]];

  doc.autoTable({
    startY: y,
    margin: { left: 14, right: 14 },
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 2, valign: "middle" },
    headStyles: { fillColor: [0, 86, 210], textColor: 255, halign: "center" },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 24, halign: "center" },
      2: { cellWidth: 32, halign: "center" },
      3: { cellWidth: 44 },
      4: { cellWidth: 52 },
      5: { cellWidth: 52 },
      6: { cellWidth: 54, minCellHeight: 26, halign: "center" },
    },
    head: [["No", "Tanggal", "Kategori", "Topik / Peristiwa", "Penyebab", "Tindak Lanjut", "Dokumentasi"]],
    body: bodyRows,
    didDrawCell: function (data) {
      if (data.section === "body" && data.column.index === 6 && catatanSiswa.length) {
        const imgs = rowImages[data.row.index];
        if (!imgs) return;
        const x = data.cell.x + 2;
        const cy = data.cell.y + 2;
        const maxH = Math.min(22, data.cell.height - 4);
        const maxW = 24;
        if (imgs.f1 && imgs.f1.dataUrl) {
          doc.addImage(imgs.f1.dataUrl, imgs.f1.format, x, cy, maxW, maxH);
        }
        if (imgs.f2 && imgs.f2.dataUrl) {
          doc.addImage(imgs.f2.dataUrl, imgs.f2.format, x + maxW + 2, cy, maxW, maxH);
        }
      }
    },
  });

  y = doc.lastAutoTable.finalY + 8;
}

// Tanda tangan akhir
y = ensureSpace(doc, y, 36);
const kota = printSettings.kota_ttd || "Kerinci";
const tglStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
doc.setFont("helvetica", "normal");
doc.setFontSize(9.5);
doc.text("Mengetahui,", 55, y, { align: "center" });
doc.text("Waka Kurikulum", 55, y + 5, { align: "center" });
doc.setFont("helvetica", "bold");
doc.text(printSettings.nama_waka || "(_______________________)", 55, y + 24, { align: "center" });
doc.setFont("helvetica", "normal");
doc.text(`NIP. ${printSettings.nip_waka || "-"}`, 55, y + 28, { align: "center" });

doc.text(`${kota}, ${tglStr}`, pageWidth - 60, y, { align: "center" });
doc.text("Guru Wali,", pageWidth - 60, y + 5, { align: "center" });
doc.setFont("helvetica", "bold");
doc.text(guruName, pageWidth - 60, y + 24, { align: "center" });
doc.setFont("helvetica", "normal");
doc.text(`NIP. ${printSettings.nip_guru || "-"}`, pageWidth - 60, y + 28, { align: "center" });

const fileName = siswaList.length === 1 ? `Catatan_${siswaList[0].nama.replace(/\s+/g, "_")}.pdf` : `Catatan_Pembinaan_Semua_Siswa.pdf`;
doc.save(fileName);


}

// =====================================================================
// 3. CETAK PDF DOKUMEN RAPOR & LAINNYA + GRID FOTO (A4 PORTRAIT)
// =====================================================================
async function generateDokumenPDF(siswaList, printSettings = {}) {
const { jsPDF } = window.jspdf;
const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
const pageWidth = doc.internal.pageSize.getWidth();

const logoLeftData = await loadImageAsDataURL(printSettings.logo_left, 300);
const logoRightData = await loadImageAsDataURL(printSettings.logo_right, 300);

const kategoriList = [
  { key: "rapor_smt1", label: "Rapor Semester 1" },
  { key: "rapor_smt2", label: "Rapor Semester 2" },
  { key: "rapor_smt3", label: "Rapor Semester 3" },
  { key: "rapor_smt4", label: "Rapor Semester 4" },
  { key: "rapor_smt5", label: "Rapor Semester 5" },
  { key: "rapor_smt6", label: "Rapor Semester 6" },
  { key: "dokumen_lain", label: "Dokumen Lainnya" },
];

for (let i = 0; i < siswaList.length; i++) {
  const s = siswaList[i];
  if (i > 0) doc.addPage();

  let y = await drawKopSurat(doc, printSettings, logoLeftData, logoRightData);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("LAMPIRAN DOKUMEN SISWA", pageWidth / 2, y, { align: "center" });
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Nama: ${fmtVal(s.nama)}  |  Kelas: ${fmtVal(s.kelas)}  |  NISN: ${fmtVal(s.nisn)}`, 14, y);
  y += 7;

  for (const kat of kategoriList) {
    const urls = Array.isArray(s[kat.key]) ? s[kat.key].filter(Boolean).slice(0, 3) : [];
    if (!urls.length) continue;

    y = ensureSpace(doc, y, 62);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(kat.label, 14, y);
    y += 3;

    const boxW = 58;
    const boxH = 54;
    const gap = 4;

    for (let j = 0; j < urls.length; j++) {
      const x = 14 + j * (boxW + gap);
      doc.setDrawColor(210);
      doc.rect(x, y, boxW, boxH);
      const imgData = await loadImageAsDataURL(urls[j], 800, 0.7);
      if (imgData && imgData.dataUrl) {
        doc.addImage(imgData.dataUrl, imgData.format, x + 1, y + 1, boxW - 2, boxH - 2);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text("Gambar tidak\ndapat dimuat", x + boxW / 2, y + boxH / 2, { align: "center" });
      }
    }
    y += boxH + 8;
  }
}

const fileName = siswaList.length === 1 ? `Dokumen_${siswaList[0].nama.replace(/\s+/g, "_")}.pdf` : `Dokumen_Semua_Siswa.pdf`;
doc.save(fileName);


}

global.GuruWaliPDF = {
generateProfilPDF,
generateCatatanPDF,
generateDokumenPDF,
};
})(window);
