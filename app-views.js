/* ==========================================================================
   1. ROUTER TAMPILAN 8 MODUL ADMIN/READ-ONLY + PORTAL ORANG TUA (app-views.js)
   ========================================================================== */
window.renderModuleView = function (tabName) {
  switch (tabName) {
    case 'barang':
      return renderBarangPage();
    case 'vendor':
      return renderVendorPage();
    case 'treatment':
      return renderTreatmentPage();
    case 'checklist':
      return renderChecklistPage();
    case 'tamu':
      return renderTamuPage();
    case 'tabungan':
      return renderTabunganPage();
    case 'arsip':
      return renderArsipPage();
    case 'dashboard':
    default:
      return renderDashboardPage();
  }
};

window.renderParentPortalView = function () {
  return renderParentPortalPage();
};

function escapeJsAttr(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function matchesPhaseFilter(itemFase, filterFase) {
  const normalizedItem = itemFase === 'Lamaran' ? 'Lamaran' : 'Pernikahan';
  if (!filterFase || filterFase === 'ALL') return true;
  if (filterFase === 'ACTIVE') {
    return isLamaranCompleted() ? (normalizedItem !== 'Lamaran') : true;
  }
  return normalizedItem === filterFase;
}

function matchesTamuPhaseFilter(itemFase, filterFase) {
  if (!filterFase || filterFase === 'ALL') return true;
  if (filterFase === 'ACTIVE') {
    return isLamaranCompleted() ? tamuIncludesPhase(itemFase, 'Pernikahan') : true;
  }
  if (filterFase === 'Lamaran & Pernikahan') {
    return itemFase === 'Lamaran & Pernikahan';
  }
  if (filterFase === 'Lamaran') {
    return tamuIncludesPhase(itemFase, 'Lamaran');
  }
  if (filterFase === 'Pernikahan') {
    return tamuIncludesPhase(itemFase, 'Pernikahan');
  }
  return true;
}

function buildPhaseFilterOptions(currentFilter) {
  const lamDone = isLamaranCompleted();
  if (lamDone) {
    return (
      '<option value="ACTIVE"' + (currentFilter === 'ACTIVE' ? ' selected' : '') + '>Fokus Pernikahan (Aktif)</option>' +
      '<option value="Lamaran"' + (currentFilter === 'Lamaran' ? ' selected' : '') + '>Arsip Lamaran (Selesai)</option>' +
      '<option value="ALL"' + (currentFilter === 'ALL' ? ' selected' : '') + '>Semua Fase (Gabungan)</option>'
    );
  }
  return (
    '<option value="ACTIVE"' + (currentFilter === 'ACTIVE' || currentFilter === 'ALL' ? ' selected' : '') + '>Semua Fase (Lamaran + Nikah)</option>' +
    '<option value="Lamaran"' + (currentFilter === 'Lamaran' ? ' selected' : '') + '>Khusus Lamaran</option>' +
    '<option value="Pernikahan"' + (currentFilter === 'Pernikahan' ? ' selected' : '') + '>Khusus Pernikahan</option>'
  );
}

function buildTamuPhaseFilterOptions(currentFilter) {
  const lamDone = isLamaranCompleted();
  if (lamDone) {
    return (
      '<option value="ACTIVE"' + (currentFilter === 'ACTIVE' ? ' selected' : '') + '>Fokus Pernikahan (Aktif)</option>' +
      '<option value="Lamaran &amp; Pernikahan"' + (currentFilter === 'Lamaran & Pernikahan' ? ' selected' : '') + '>Keduanya (Lamaran &amp; Nikah)</option>' +
      '<option value="Lamaran"' + (currentFilter === 'Lamaran' ? ' selected' : '') + '>Termasuk Lamaran (Arsip)</option>' +
      '<option value="ALL"' + (currentFilter === 'ALL' ? ' selected' : '') + '>Semua Fase (Gabungan)</option>'
    );
  }
  return (
    '<option value="ACTIVE"' + (currentFilter === 'ACTIVE' || currentFilter === 'ALL' ? ' selected' : '') + '>Semua Acara</option>' +
    '<option value="Lamaran"' + (currentFilter === 'Lamaran' ? ' selected' : '') + '>Diundang ke Lamaran</option>' +
    '<option value="Pernikahan"' + (currentFilter === 'Pernikahan' ? ' selected' : '') + '>Diundang ke Pernikahan</option>' +
    '<option value="Lamaran &amp; Pernikahan"' + (currentFilter === 'Lamaran & Pernikahan' ? ' selected' : '') + '>Keduanya (Lamaran &amp; Nikah)</option>'
  );
}

function renderPhaseInfoStrip(tabKey, currentFilter, lamaranCount) {
  if (!isLamaranCompleted()) return '';
  if (currentFilter === 'ACTIVE') {
    const noteText = tabKey === 'tamu'
      ? ('✅ <strong>Lamaran sudah selesai.</strong> Daftar ini menampilkan tamu <strong>Pernikahan</strong> (termasuk yang diundang di Lamaran &amp; Nikah; ' + formatNumber(lamaranCount) + ' data khusus Lamaran tersimpan di arsip acara).')
      : ('✅ <strong>Lamaran sudah selesai.</strong> Halaman ini sedang menampilkan <strong>fase Pernikahan saja</strong> agar nominal tidak tercampur (' + formatNumber(lamaranCount) + ' data Lamaran tersimpan aman).');
    return (
      '<div class="phase-info-strip">' +
        '<span>' + noteText + '</span>' +
        '<div class="action-group">' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="quickSetModulePhase(\'' + tabKey + '\', \'Lamaran\')">Lihat Data Lamaran</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="quickSetModulePhase(\'' + tabKey + '\', \'ALL\')">Lihat Gabungan</button>' +
        '</div>' +
      '</div>'
    );
  }
  if (currentFilter === 'Lamaran') {
    return (
      '<div class="phase-info-strip">' +
        '<span>💐 Sedang melihat <strong>Fase Lamaran (Sudah Selesai)</strong>.</span>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="quickSetModulePhase(\'' + tabKey + '\', \'ACTIVE\')">↩️ Kembali ke Fokus Pernikahan</button>' +
      '</div>'
    );
  }
  if (currentFilter === 'Lamaran & Pernikahan') {
    return (
      '<div class="phase-info-strip">' +
        '<span>💐💍 Sedang menampilkan tamu yang diundang ke <strong>Lamaran &amp; Pernikahan sekaligus</strong>.</span>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="quickSetModulePhase(\'' + tabKey + '\', \'ACTIVE\')">↩️ Kembali ke Fokus Pernikahan</button>' +
      '</div>'
    );
  }
  return (
    '<div class="phase-info-strip">' +
      '<span>📊 Sedang melihat <strong>Gabungan Seluruh Fase (Lamaran + Pernikahan)</strong>.</span>' +
      '<button type="button" class="btn btn-primary btn-sm" onclick="quickSetModulePhase(\'' + tabKey + '\', \'ACTIVE\')">↩️ Kembali ke Fokus Pernikahan</button>' +
    '</div>'
  );
}

function quickSetModulePhase(tabKey, phaseVal) {
  if (!APP_STATE.filters[tabKey]) return;
  APP_STATE.filters[tabKey].fase = phaseVal;
  if (tabKey === 'tamu') APP_STATE.filters.tamu.page = 1;
  renderActiveView();
}

function renderFaseBadge(fase) {
  if (fase === 'Lamaran & Pernikahan') {
    return '<span class="badge badge-both">💐💍 Lamaran &amp; Nikah</span>';
  }
  const isLam = fase === 'Lamaran';
  return '<span class="badge ' + (isLam ? 'badge-sage' : 'badge-gold') + '">' + (isLam ? '💐 Lamaran' : '💍 Pernikahan') + '</span>';
}

function renderPaketBadge(isPaket, isiPaket, unitLabel) {
  if (!isPaket) return '';
  const count = parsePaketItemsList(isiPaket).length;
  const label = count > 0
    ? ('📦 Paket (' + formatNumber(count) + ' ' + (unitLabel || 'item') + ')')
    : '📦 Paketan';
  return '<span class="badge badge-paket">' + label + '</span>';
}

function renderPaketChips(isPaket, isiPaket, prefixLabel) {
  if (!isPaket) return '';
  const items = parsePaketItemsList(isiPaket);
  if (!items.length) return '';
  const chips = items.map(function (txt) {
    return '<span class="paket-chip">' + escapeHtml(txt) + '</span>';
  }).join('');
  return (
    '<div class="paket-chips-wrap">' +
      '<span class="paket-chip-label">' + escapeHtml(prefixLabel || 'Isi Paket:') + '</span>' +
      chips +
    '</div>'
  );
}

function describeEntityById(entityType, id) {
  const d = APP_STATE.data || {};
  if (entityType === 'barang') {
    const it = (d.barang || []).find(function (x) { return x.id === id; });
    if (it) return it.namaBarang + ' — ' + formatRupiah(it.harga) + ' (' + it.kategori + ' • ' + it.fase + ')';
  } else if (entityType === 'vendor') {
    const it = (d.vendor || []).find(function (x) { return x.id === id; });
    if (it) return it.namaVendor + ' — ' + formatRupiah(it.totalBiaya) + ' (' + it.kategoriVendor + ' • ' + it.fase + ')';
  } else if (entityType === 'treatment') {
    const it = (d.treatment || []).find(function (x) { return x.id === id; });
    if (it) return it.namaTreatment + ' — ' + formatRupiah(it.biaya) + ' (' + it.kategoriTreatment + ' • ' + it.fase + ')';
  } else if (entityType === 'checklist') {
    const it = (d.checklist || []).find(function (x) { return x.id === id; });
    if (it) return it.namaTugas + ' (' + it.tahap + ')';
  } else if (entityType === 'tamu') {
    const it = (d.tamu || []).find(function (x) { return x.id === id; });
    if (it) return it.namaKelompok + ' — ' + formatNumber(it.jumlahUndangan) + ' undangan (' + it.fase + ')';
  } else if (entityType === 'pengajuan') {
    const it = (d.pengajuanTamu || []).find(function (x) { return x.id === id; });
    if (it) return 'Pengajuan: ' + it.namaKelompok + ' (oleh ' + it.pengaju + ' • ' + it.status + ')';
  } else if (entityType === 'tabungan') {
    const it = (d.tabungan || []).find(function (x) { return x.id === id; });
    if (it) return it.keterangan + ' — ' + formatRupiah(it.nominal) + ' (' + it.fase + ')';
  }
  return id;
}

function requestDeleteById(entityType, id) {
  if (isReadOnlyMode()) return;
  openDeleteConfirm(entityType, id, describeEntityById(entityType, id));
}

function requestArchiveById(entityType, id) {
  if (isReadOnlyMode()) return;
  openArchiveConfirm(entityType, id, describeEntityById(entityType, id));
}

function requestRestoreById(entityType, id) {
  if (isReadOnlyMode()) return;
  restoreArchivedItem(entityType, id, describeEntityById(entityType, id));
}

function jumpToBarangCategory(catName) {
  APP_STATE.filters.barang.fase = 'ACTIVE';
  APP_STATE.filters.barang.kategori = catName || 'ALL';
  APP_STATE.filters.barang.status = 'ALL';
  APP_STATE.filters.barang.search = '';
  switchTab('barang');
}

function renderDurationBadge(dmy, isDone) {
  const info = getDurationInfo(dmy, isDone);
  const toneClass =
    info.tone === 'green' ? 'badge-green' :
    info.tone === 'red' ? 'badge-red' :
    info.tone === 'amber' ? 'badge-amber' :
    info.tone === 'sage' ? 'badge-sage' : 'badge-gold';
  return '<span class="badge ' + toneClass + '">' + escapeHtml(info.text) + '</span>';
}

function computeBarangCategoryStats(sourceItems) {
  const d = APP_STATE.data || {};
  const cats = d.kategori || [];
  const items = Array.isArray(sourceItems) ? sourceItems : getActiveRecords(d.barang);
  const map = {};
  const orderedNames = [];

  cats.forEach(function (c) {
    map[c.nama] = {
      nama: c.nama,
      keterangan: c.keterangan || '',
      totalItem: 0,
      boughtItem: 0,
      unboughtItem: 0,
      totalNominal: 0,
      boughtNominal: 0,
      unboughtNominal: 0
    };
    orderedNames.push(c.nama);
  });

  items.forEach(function (b) {
    const k = b.kategori || 'Lainnya';
    if (!map[k]) {
      map[k] = {
        nama: k,
        keterangan: '',
        totalItem: 0,
        boughtItem: 0,
        unboughtItem: 0,
        totalNominal: 0,
        boughtNominal: 0,
        unboughtNominal: 0
      };
      orderedNames.push(k);
    }
    const stat = map[k];
    const harga = Number(b.harga) || 0;
    stat.totalItem += 1;
    stat.totalNominal += harga;
    if (b.statusBeli === 'Sudah Dibeli') {
      stat.boughtItem += 1;
      stat.boughtNominal += harga;
    } else {
      stat.unboughtItem += 1;
      stat.unboughtNominal += harga;
    }
  });

  return orderedNames.map(function (name) { return map[name]; });
}

function computeFinancialStatsForPhase(faseFilter) {
  const d = APP_STATE.data || {};
  const barang = getActiveRecords(d.barang).filter(function (b) { return matchesPhaseFilter(b.fase, faseFilter); });
  const vendor = getActiveRecords(d.vendor).filter(function (v) { return matchesPhaseFilter(v.fase, faseFilter); });
  const treatment = getActiveRecords(d.treatment).filter(function (t) { return matchesPhaseFilter(t.fase, faseFilter); });
  const tabungan = getActiveRecords(d.tabungan).filter(function (t) { return matchesPhaseFilter(t.fase, faseFilter); });

  const brgBoughtList = barang.filter(function (b) { return b.statusBeli === 'Sudah Dibeli'; });
  const brgTotalNom = barang.reduce(function (s, b) { return s + (Number(b.harga) || 0); }, 0);
  const brgBoughtNom = brgBoughtList.reduce(function (s, b) { return s + (Number(b.harga) || 0); }, 0);
  const brgUnboughtNom = brgTotalNom - brgBoughtNom;

  const vndTotal = vendor.reduce(function (s, v) { return s + (Number(v.totalBiaya) || 0); }, 0);
  const vndDp = vendor.reduce(function (s, v) { return s + (Number(v.sudahBayar) || 0); }, 0);
  const vndSisa = vendor.reduce(function (s, v) { return s + (Number(v.sisaBayar) || 0); }, 0);

  const trtDoneList = treatment.filter(function (t) { return t.status === 'Selesai'; });
  const trtTotalNom = treatment.reduce(function (s, t) { return s + (Number(t.biaya) || 0); }, 0);
  const trtDoneNom = trtDoneList.reduce(function (s, t) { return s + (Number(t.biaya) || 0); }, 0);
  const trtUnpaidNom = trtTotalNom - trtDoneNom;

  const totalKebutuhan = brgTotalNom + vndTotal + trtTotalNom;
  const totalTerbayar = brgBoughtNom + vndDp + trtDoneNom;
  const totalSisa = brgUnboughtNom + vndSisa + trtUnpaidNom;
  const totalTabungan = tabungan.reduce(function (s, t) { return s + (Number(t.nominal) || 0); }, 0);
  const selisihDana = totalTabungan - totalKebutuhan;
  const danaPct = totalKebutuhan > 0 ? Math.min(100, Math.round((totalTabungan / totalKebutuhan) * 100)) : 0;

  return {
    barangList: barang,
    brgTotalItem: barang.length,
    brgBoughtItem: brgBoughtList.length,
    brgUnboughtItem: barang.length - brgBoughtList.length,
    brgPct: barang.length > 0 ? Math.round((brgBoughtList.length / barang.length) * 100) : 0,
    brgTotalNom: brgTotalNom,
    brgBoughtNom: brgBoughtNom,
    brgUnboughtNom: brgUnboughtNom,
    vndCount: vendor.length,
    vndTotal: vndTotal,
    vndDp: vndDp,
    vndSisa: vndSisa,
    trtCount: treatment.length,
    trtDoneCount: trtDoneList.length,
    trtPct: treatment.length > 0 ? Math.round((trtDoneList.length / treatment.length) * 100) : 0,
    trtTotalNom: trtTotalNom,
    trtDoneNom: trtDoneNom,
    trtUnpaidNom: trtUnpaidNom,
    totalKebutuhan: totalKebutuhan,
    totalTerbayar: totalTerbayar,
    totalSisa: totalSisa,
    tabunganCount: tabungan.length,
    totalTabungan: totalTabungan,
    selisihDana: selisihDana,
    danaPct: danaPct
  };
}

function computeArchivedStats() {
  const d = APP_STATE.data || {};
  const brg = getArchivedRecords(d.barang);
  const vnd = getArchivedRecords(d.vendor);
  const trt = getArchivedRecords(d.treatment);
  const chk = getArchivedRecords(d.checklist);
  const tmu = getArchivedRecords(d.tamu);
  const tbg = getArchivedRecords(d.tabungan);

  const brgNom = brg.reduce(function (s, x) { return s + (Number(x.harga) || 0); }, 0);
  const vndNom = vnd.reduce(function (s, x) { return s + (Number(x.totalBiaya) || 0); }, 0);
  const trtNom = trt.reduce(function (s, x) { return s + (Number(x.biaya) || 0); }, 0);
  const tbgNom = tbg.reduce(function (s, x) { return s + (Number(x.nominal) || 0); }, 0);
  const tmuUnd = tmu.reduce(function (s, x) { return s + (Number(x.jumlahUndangan) || 0); }, 0);
  const tmuHadir = tmu.reduce(function (s, x) { return s + (Number(x.estimasiHadir) || 0); }, 0);

  return {
    totalCount: brg.length + vnd.length + trt.length + chk.length + tmu.length + tbg.length,
    totalKebutuhanDiarsipkan: brgNom + vndNom + trtNom,
    barang: { list: brg, count: brg.length, nominal: brgNom },
    vendor: { list: vnd, count: vnd.length, nominal: vndNom },
    treatment: { list: trt, count: trt.length, nominal: trtNom },
    checklist: { list: chk, count: chk.length },
    tamu: { list: tmu, count: tmu.length, undangan: tmuUnd, hadir: tmuHadir },
    tabungan: { list: tbg, count: tbg.length, nominal: tbgNom }
  };
}

function computeCateringSummary(fase) {
  const d = APP_STATE.data || {};
  const p = d.pengaturan || {};
  const list = getActiveRecords(d.tamu).filter(function (t) { return tamuIncludesPhase(t.fase, fase); });
  const bothCount = list.filter(function (t) { return t.fase === 'Lamaran & Pernikahan'; }).length;

  const totalUndangan = list.reduce(function (acc, t) { return acc + (Number(t.jumlahUndangan) || 0); }, 0);
  const totalHadir = list.reduce(function (acc, t) { return acc + (Number(t.estimasiHadir) || 0); }, 0);

  const isLam = fase === 'Lamaran';
  const mode = (isLam ? p.mode_catering_lamaran : p.mode_catering_pernikahan) === 'paket' ? 'paket' : 'satuan';
  const rasio = isLam
    ? (Number(p.rasio_catering_lamaran) || 1.5)
    : (Number(p.rasio_catering_pernikahan) || 2);
  const hargaPorsi = isLam
    ? (Number(p.harga_porsi_lamaran) || 0)
    : (Number(p.harga_porsi_pernikahan) || 0);

  const namaPaket = isLam
    ? String(p.nama_paket_catering_lamaran || '').trim()
    : String(p.nama_paket_catering_pernikahan || '').trim();
  const biayaPaket = isLam
    ? (Number(p.biaya_paket_catering_lamaran) || 0)
    : (Number(p.biaya_paket_catering_pernikahan) || 0);
  const paxPaket = isLam
    ? (Number(p.pax_paket_catering_lamaran) || 0)
    : (Number(p.pax_paket_catering_pernikahan) || 0);
  const hargaTambahan = isLam
    ? (Number(p.harga_tambahan_pax_lamaran) || 0)
    : (Number(p.harga_tambahan_pax_pernikahan) || 0);

  const rekomPorsi = Math.ceil(totalHadir * rasio);
  const selisihPax = paxPaket - rekomPorsi;
  const kurangPax = Math.max(0, rekomPorsi - paxPaket);
  const biayaTambahan = mode === 'paket' ? (kurangPax * hargaTambahan) : 0;
  const estimasiBiaya = mode === 'paket'
    ? (biayaPaket + biayaTambahan)
    : (rekomPorsi * hargaPorsi);
  const hargaEfektifPerPax = (mode === 'paket' && paxPaket > 0)
    ? Math.round(biayaPaket / paxPaket)
    : hargaPorsi;

  return {
    fase: fase,
    mode: mode,
    jumlahKelompok: list.length,
    bothCount: bothCount,
    totalUndangan: totalUndangan,
    totalHadir: totalHadir,
    rasio: rasio,
    hargaPorsi: hargaPorsi,
    rekomPorsi: rekomPorsi,
    namaPaket: namaPaket,
    biayaPaket: biayaPaket,
    paxPaket: paxPaket,
    hargaTambahan: hargaTambahan,
    selisihPax: selisihPax,
    kurangPax: kurangPax,
    biayaTambahan: biayaTambahan,
    hargaEfektifPerPax: hargaEfektifPerPax,
    estimasiBiaya: estimasiBiaya
  };
}

function renderProposalStatusBadge(status) {
  if (status === 'Disetujui') return '<span class="badge badge-green">✓ Disetujui (ACC)</span>';
  if (status === 'Ditolak') return '<span class="badge badge-red">✕ Ditolak</span>';
  return '<span class="badge badge-amber">⏳ Menunggu ACC</span>';
}

/* ==========================================================================
   2. MODUL 1: DASHBOARD RINGKASAN (DATA AKTIF + NOTIFIKASI ACC + ARSIP)
   ========================================================================== */
function renderDashboardPage() {
  const ro = isReadOnlyMode();
  const lamDone = isLamaranCompleted();
  const d = APP_STATE.data || {};
  const p = d.pengaturan || {};
  const checklist = getActiveRecords(d.checklist);

  const active = computeFinancialStatsForPhase('ACTIVE');
  const lamaranStats = computeFinancialStatsForPhase('Lamaran');
  const nikahStats = computeFinancialStatsForPhase('Pernikahan');
  const grandStats = computeFinancialStatsForPhase('ALL');
  const archStats = computeArchivedStats();
  const pendingAccCount = countPendingProposals(d);
  const activeScopeLabel = lamDone ? 'Fase Pernikahan' : 'Lamaran & Pernikahan';

  const chkTotal = checklist.length;
  const chkDone = checklist.filter(function (c) { return c.status === 'Selesai'; }).length;
  const chkProses = checklist.filter(function (c) { return c.status === 'Proses'; }).length;
  const chkBelum = chkTotal - chkDone - chkProses;
  const chkPct = chkTotal > 0 ? Math.round((chkDone / chkTotal) * 100) : 0;

  const catLamaran = computeCateringSummary('Lamaran');
  const catNikah = computeCateringSummary('Pernikahan');

  const cdLamaran = getDurationInfo(p.tanggal_lamaran, lamDone);
  const cdNikah = getDurationInfo(p.tanggal_pernikahan, false);

  const catStats = computeBarangCategoryStats(active.barangList);
  const catCardsHtml = catStats.length > 0
    ? catStats.map(function (c) {
        const isComplete = c.totalItem > 0 && c.boughtItem === c.totalItem;
        const pct = c.totalItem > 0 ? Math.round((c.boughtItem / c.totalItem) * 100) : 0;
        return (
          '<div class="cat-card' + (isComplete ? ' complete' : '') + '" style="cursor:pointer;" onclick="jumpToBarangCategory(\'' + escapeJsAttr(c.nama) + '\')" title="Klik untuk lihat barang kategori ini">' +
            '<div class="cat-card-top">' +
              '<span class="cat-name">' + escapeHtml(c.nama) + '</span>' +
              (isComplete
                ? '<span class="badge badge-green">✓ Lengkap</span>'
                : '<span class="badge ' + (c.totalItem === 0 ? 'badge-gold' : 'badge-sage') + '">' + formatNumber(c.totalItem) + ' item</span>') +
            '</div>' +
            '<div class="cat-nominal">' + formatRupiah(c.totalNominal) + '</div>' +
            '<div class="cat-stats">' +
              '<span>Terbeli: <strong class="text-green">' + formatNumber(c.boughtItem) + '/' + formatNumber(c.totalItem) + '</strong></span>' +
              '<span>' + pct + '%</span>' +
            '</div>' +
            '<div class="progress-track" style="height:7px;">' +
              '<div class="progress-fill" style="width:' + pct + '%;"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('')
    : '<div class="empty-state" style="padding:20px;">Belum ada kategori barang.</div>';

  const upcomingBarang = active.barangList
    .filter(function (b) { return b.statusBeli !== 'Sudah Dibeli' && b.targetBeli; })
    .map(function (b) {
      return { item: b, dur: getDurationInfo(b.targetBeli, false) };
    })
    .sort(function (a, b) { return a.dur.diffDays - b.dur.diffDays; })
    .slice(0, 5);

  const upcomingHtml = upcomingBarang.length > 0
    ? upcomingBarang.map(function (entry) {
        const b = entry.item;
        return (
          '<div class="cat-manager-row" style="margin-bottom:8px;">' +
            '<div style="min-width:0;">' +
              '<div class="fw-bold" style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;">' +
                '<span>' + escapeHtml(b.namaBarang) + '</span>' +
                '<span class="badge badge-sage">' + escapeHtml(b.kategori) + '</span>' +
                renderFaseBadge(b.fase) +
                renderPaketBadge(b.isPaket, b.isiPaket, 'item') +
              '</div>' +
              '<div class="item-sub-meta">Target: <strong>' + escapeHtml(b.targetBeli) + '</strong> &bull; ' + formatRupiah(b.harga) + '</div>' +
            '</div>' +
            '<div>' + renderDurationBadge(b.targetBeli, false) + '</div>' +
          '</div>'
        );
      }).join('')
    : '<div class="empty-state" style="padding:18px 10px;">Tidak ada barang dengan target tanggal mendesak.</div>';

  const headerActionsHtml = ro
    ? ''
    : '<div class="header-btns">' +
        '<button type="button" class="btn btn-outline btn-sm" onclick="openSettingsModal()">📅 Atur Tanggal Acara</button>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="openBarangModal()">➕ Tambah Barang</button>' +
      '</div>';

  const pendingAccBannerHtml = pendingAccCount > 0
    ? '<div class="acc-pending-banner">' +
        '<div style="min-width:0;flex:1 1 260px;">' +
          '<div class="fw-bold" style="font-size:13.5px;">👨‍👩‍👧 Ada ' + formatNumber(pendingAccCount) + ' Pengajuan Tamu dari Orang Tua Menunggu Persetujuan (ACC)</div>' +
          '<div style="font-size:12.5px;margin-top:2px;">Tinjau daftar pengajuan di menu <strong>Tamu &amp; Catering</strong> untuk menyetujui agar otomatis masuk ke data tamu resmi.</div>' +
        '</div>' +
        '<button type="button" class="btn btn-gold btn-sm" onclick="switchTab(\'tamu\')">👀 Tinjau &amp; ACC Sekarang →</button>' +
      '</div>'
    : '';

  const phaseStatusCardHtml =
    '<div class="phase-status-card' + (lamDone ? ' is-completed' : '') + '">' +
      '<label class="phase-check-label' + (ro ? ' is-readonly' : '') + '">' +
        '<input type="checkbox" id="chkDashboardLamaranSelesai"' + (lamDone ? ' checked' : '') + (ro ? ' disabled' : ' onchange="handleToggleLamaranSelesai(this)"') + '>' +
        '<span>' +
          '<span class="phase-check-title">' +
            (lamDone ? '✅ Acara Lamaran Sudah Selesai Dilaksanakan' : '💐 Tandai Jika Acara Lamaran Sudah Selesai') +
          '</span>' +
          '<span class="phase-check-desc">' +
            (lamDone
              ? ('Nominal Lamaran (' + formatRupiah(lamaranStats.totalKebutuhan) + ') kini dipisahkan dari perencanaan aktif agar fokus ke <strong>Pernikahan</strong>.' + (p.tanggal_lamaran_selesai ? ' Ditandai selesai pada ' + escapeHtml(p.tanggal_lamaran_selesai) + '.' : ''))
              : 'Ceklis kotak ini setelah acara Lamaran terlaksana agar nominal Lamaran tidak tercampur ke perencanaan Pernikahan (riwayat & total keseluruhan tetap tercatat).') +
          '</span>' +
        '</span>' +
      '</label>' +
      '<div>' +
        (lamDone
          ? '<span class="badge badge-green" style="padding:6px 12px;font-size:12px;">🎯 Fokus Aktif: Pernikahan</span>'
          : '<span class="badge badge-gold" style="padding:6px 12px;font-size:12px;">📌 Fase Aktif: Lamaran &amp; Pernikahan</span>') +
      '</div>' +
    '</div>';

  const archiveHighlightHtml = archStats.totalCount > 0
    ? '<div class="archive-banner-card">' +
        '<div style="min-width:0;flex:1 1 260px;">' +
          '<div class="fw-bold" style="color:var(--archive-text);font-size:13.5px;">📦 Ringkasan Item Diarsipkan (Dipangkas / Tidak Jadi — Tidak Masuk Hitungan Utama)</div>' +
          '<div class="item-sub-meta" style="margin-top:3px;">' +
            'Tersimpan <strong>' + formatNumber(archStats.totalCount) + ' data arsip</strong> lintas modul &bull; ' +
            'Total anggaran dipangkas: <strong style="color:var(--archive-text);">' + formatRupiah(archStats.totalKebutuhanDiarsipkan) + '</strong>' +
            (archStats.tamu.count > 0 ? (' &bull; Tamu diarsipkan: <strong>' + formatNumber(archStats.tamu.undangan) + ' undangan</strong>') : '') +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-archive btn-sm" onclick="switchTab(\'arsip\')">📦 Buka Pusat Arsip →</button>' +
      '</div>'
    : '';

  const renderDashCateringMini = function (c, titleText, boxClass) {
    const modeInfo = c.mode === 'paket'
      ? ('📦 Paket ' + formatNumber(c.paxPaket) + ' pax' + (c.kurangPax > 0 ? ' (Kurang ' + formatNumber(c.kurangPax) + ' pax)' : ' (Cukup ✓)'))
      : ('Rekom. ' + formatNumber(c.rekomPorsi) + ' porsi (' + formatDecimalID(c.rasio) + 'x)');
    return (
      '<div class="calc-box ' + boxClass + '">' +
        '<div class="calc-box-label">' + titleText + '</div>' +
        '<div class="calc-box-val">' + formatNumber(c.totalHadir) + ' org</div>' +
        '<div class="kpi-sub">' + formatNumber(c.totalUndangan) + ' undangan &bull; ' + modeInfo + '</div>' +
        '<div class="kpi-sub fw-bold text-gold">' + formatRupiah(c.estimasiBiaya) + '</div>' +
      '</div>'
    );
  };

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">Dashboard Perencanaan</h2>' +
        '<p class="page-desc">' +
          (ro
            ? 'Tampilan ringkas (Mode Hanya Lihat) — fokus perhitungan saat ini: ' + activeScopeLabel + '.'
            : 'Pantau progres belanja, vendor, treatment, administrasi KUA, tamu, dan tabungan — fokus saat ini: ' + activeScopeLabel + '.') +
        '</p>' +
      '</div>' +
      headerActionsHtml +
    '</div>' +

    pendingAccBannerHtml +
    phaseStatusCardHtml +
    archiveHighlightHtml +

    '<div class="countdown-grid">' +
      '<div class="countdown-card ' + (lamDone ? 'completed-tint' : 'sage-tint') + '">' +
        '<div>' +
          '<div class="countdown-label">💐 Acara Lamaran</div>' +
          '<div class="countdown-date">' +
            (lamDone
              ? ('Terlaksana' + (p.tanggal_lamaran ? ' (' + escapeHtml(p.tanggal_lamaran) + ')' : (p.tanggal_lamaran_selesai ? ' (' + escapeHtml(p.tanggal_lamaran_selesai) + ')' : '')))
              : (p.tanggal_lamaran ? escapeHtml(p.tanggal_lamaran) : 'Belum diatur')) +
          '</div>' +
        '</div>' +
        '<div class="countdown-badge ' + (lamDone ? 'done' : '') + '">' +
          (lamDone ? '✓ Sudah Selesai' : escapeHtml(p.tanggal_lamaran ? cdLamaran.text : (ro ? 'Belum diatur' : 'Atur Tanggal'))) +
        '</div>' +
      '</div>' +
      '<div class="countdown-card">' +
        '<div>' +
          '<div class="countdown-label">💍 Target Hari Pernikahan</div>' +
          '<div class="countdown-date">' + (p.tanggal_pernikahan ? escapeHtml(p.tanggal_pernikahan) : 'Belum diatur') + '</div>' +
        '</div>' +
        '<div class="countdown-badge gold">' + escapeHtml(p.tanggal_pernikahan ? cdNikah.text : (ro ? 'Belum diatur' : 'Atur Tanggal')) + '</div>' +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid">' +
      '<div class="kpi-card accent-sage">' +
        '<span class="kpi-label">Belanja Barang (' + activeScopeLabel + ')</span>' +
        '<div class="kpi-value">' + formatRupiah(active.brgTotalNom) + '</div>' +
        '<div class="kpi-sub">Terbeli: <strong class="text-green">' + formatNumber(active.brgBoughtItem) + '/' + formatNumber(active.brgTotalItem) + ' item</strong> (' + active.brgPct + '%)</div>' +
        '<div class="kpi-sub">Sisa belum dibeli: <strong class="text-red">' + formatRupiah(active.brgUnboughtNom) + '</strong></div>' +
      '</div>' +

      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Biaya Vendor (' + activeScopeLabel + ')</span>' +
        '<div class="kpi-value">' + formatRupiah(active.vndTotal) + '</div>' +
        '<div class="kpi-sub">Sudah DP/Bayar: <strong class="text-green">' + formatRupiah(active.vndDp) + '</strong></div>' +
        '<div class="kpi-sub">Sisa tagihan: <strong class="text-red">' + formatRupiah(active.vndSisa) + '</strong></div>' +
      '</div>' +

      '<div class="kpi-card accent-paket">' +
        '<span class="kpi-label">Treatment &amp; Perawatan (' + activeScopeLabel + ')</span>' +
        '<div class="kpi-value">' + formatRupiah(active.trtTotalNom) + '</div>' +
        '<div class="kpi-sub">Selesai: <strong class="text-green">' + formatNumber(active.trtDoneCount) + '/' + formatNumber(active.trtCount) + ' jadwal</strong> (' + active.trtPct + '%)</div>' +
        '<div class="kpi-sub">Sisa anggaran: <strong class="text-red">' + formatRupiah(active.trtUnpaidNom) + '</strong></div>' +
      '</div>' +

      '<div class="kpi-card ' + (active.selisihDana >= 0 ? 'accent-green' : 'accent-red') + '">' +
        '<span class="kpi-label">Tabungan vs Kebutuhan (' + activeScopeLabel + ')</span>' +
        '<div class="kpi-value">' + formatRupiah(active.totalTabungan) + '</div>' +
        '<div class="kpi-sub">Kebutuhan Aktif: <strong>' + formatRupiah(active.totalKebutuhan) + '</strong> (' + active.danaPct + '%)</div>' +
        '<div class="kpi-sub">' +
          (active.selisihDana >= 0
            ? '<strong class="text-green">Surplus +' + formatRupiah(active.selisihDana) + '</strong>'
            : '<strong class="text-red">Kurang ' + formatRupiah(Math.abs(active.selisihDana)) + '</strong>') +
        '</div>' +
      '</div>' +
    '</div>' +

    '<section class="card mb-3">' +
      '<div class="card-title-row">' +
        '<h3 class="card-title">💼 Rekap Keuangan Aktif Terpisah (Lamaran, Pernikahan &amp; Total Menyeluruh)</h3>' +
        '<span class="badge badge-sage">Barang + Vendor + Treatment</span>' +
      '</div>' +
      '<div class="phase-breakdown-grid">' +
        '<div class="phase-breakdown-card' + (lamDone ? ' lamaran-done' : '') + '">' +
          '<div class="phase-bd-head">' +
            '<span class="phase-bd-title">💐 Fase Lamaran</span>' +
            (lamDone ? '<span class="badge badge-green">✓ Selesai / Terlaksana</span>' : '<span class="badge badge-sage">Aktif</span>') +
          '</div>' +
          '<div class="phase-bd-val">' + formatRupiah(lamaranStats.totalKebutuhan) + '</div>' +
          '<div class="phase-bd-line"><span>Barang (' + formatNumber(lamaranStats.brgTotalItem) + ' item)</span><strong>' + formatRupiah(lamaranStats.brgTotalNom) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Vendor (' + formatNumber(lamaranStats.vndCount) + ' pos)</span><strong>' + formatRupiah(lamaranStats.vndTotal) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Treatment (' + formatNumber(lamaranStats.trtCount) + ' jadwal)</span><strong>' + formatRupiah(lamaranStats.trtTotalNom) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Sudah Keluar / Terbayar</span><strong class="text-green">' + formatRupiah(lamaranStats.totalTerbayar) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Tabungan Khusus Lamaran</span><strong>' + formatRupiah(lamaranStats.totalTabungan) + '</strong></div>' +
        '</div>' +

        '<div class="phase-breakdown-card nikah-active">' +
          '<div class="phase-bd-head">' +
            '<span class="phase-bd-title">💍 Fase Pernikahan</span>' +
            '<span class="badge badge-gold">🎯 Perencanaan Aktif</span>' +
          '</div>' +
          '<div class="phase-bd-val">' + formatRupiah(nikahStats.totalKebutuhan) + '</div>' +
          '<div class="phase-bd-line"><span>Barang (' + formatNumber(nikahStats.brgTotalItem) + ' item)</span><strong>' + formatRupiah(nikahStats.brgTotalNom) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Vendor (' + formatNumber(nikahStats.vndCount) + ' pos)</span><strong>' + formatRupiah(nikahStats.vndTotal) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Treatment (' + formatNumber(nikahStats.trtCount) + ' jadwal)</span><strong>' + formatRupiah(nikahStats.trtTotalNom) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Sudah Keluar / Terbayar</span><strong class="text-green">' + formatRupiah(nikahStats.totalTerbayar) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Sisa Kebutuhan Pernikahan</span><strong class="text-red">' + formatRupiah(nikahStats.totalSisa) + '</strong></div>' +
        '</div>' +

        '<div class="phase-breakdown-card grand-total">' +
          '<div class="phase-bd-head">' +
            '<span class="phase-bd-title">📊 Total Aktif Menyeluruh</span>' +
            '<span class="badge badge-sage">Lamaran + Pernikahan</span>' +
          '</div>' +
          '<div class="phase-bd-val">' + formatRupiah(grandStats.totalKebutuhan) + '</div>' +
          '<div class="phase-bd-line"><span>Total Uang Sudah Keluar</span><strong class="text-green">' + formatRupiah(grandStats.totalTerbayar) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Total Sisa Belum Dibayar</span><strong class="text-red">' + formatRupiah(grandStats.totalSisa) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Total Semua Tabungan</span><strong>' + formatRupiah(grandStats.totalTabungan) + '</strong></div>' +
          '<div class="phase-bd-line"><span>Selisih Menyeluruh</span><strong class="' + (grandStats.selisihDana >= 0 ? 'text-green' : 'text-red') + '">' + (grandStats.selisihDana >= 0 ? '+' : '-') + formatRupiah(Math.abs(grandStats.selisihDana)) + '</strong></div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="card">' +
      '<div class="card-title-row">' +
        '<h3 class="card-title">🛍️ Rangkuman Barang per Kategori — ' + activeScopeLabel + ' (' + formatNumber(active.brgTotalItem) + ' Item)</h3>' +
        '<div class="header-btns">' +
          (ro ? '' : '<button type="button" class="btn btn-secondary btn-sm" onclick="openKategoriManager()">🏷️ Kelola Kategori</button>') +
          '<button type="button" class="btn btn-outline btn-sm" onclick="switchTab(\'barang\')">Lihat Semua Barang →</button>' +
        '</div>' +
      '</div>' +
      '<div class="cat-summary-grid">' + catCardsHtml + '</div>' +
    '</section>' +

    '<div class="dashboard-two-col">' +
      '<section class="card">' +
        '<div class="card-title-row">' +
          '<h3 class="card-title">⏰ Target Pembelian Terdekat (' + activeScopeLabel + ')</h3>' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="switchTab(\'barang\')">' + (ro ? 'Lihat Semua' : 'Kelola') + '</button>' +
        '</div>' +
        upcomingHtml +
        '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border);">' +
          '<div class="card-title-row" style="margin-bottom:8px;">' +
            '<h4 class="card-title" style="font-size:14.5px;">📋 Progres Checklist Administrasi &amp; KUA</h4>' +
            '<button type="button" class="btn btn-outline btn-sm" onclick="switchTab(\'checklist\')">Buka Checklist</button>' +
          '</div>' +
          '<div class="progress-meta">' +
            '<span>Selesai: ' + formatNumber(chkDone) + ' &bull; Proses: ' + formatNumber(chkProses) + ' &bull; Belum: ' + formatNumber(chkBelum) + '</span>' +
            '<span>' + chkPct + '%</span>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill gold" style="width:' + chkPct + '%;"></div></div>' +
        '</div>' +
      '</section>' +

      '<section class="card">' +
        '<div class="card-title-row">' +
          '<h3 class="card-title">👥 Ringkasan Estimasi Tamu &amp; Catering</h3>' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="switchTab(\'tamu\')">Detail Kalkulator</button>' +
        '</div>' +
        '<div class="calc-metrics">' +
          renderDashCateringMini(catLamaran, 'Lamaran ' + (lamDone ? '(Selesai ✓)' : '— Perkiraan Hadir'), 'highlight') +
          renderDashCateringMini(catNikah, 'Pernikahan — Perkiraan Hadir', 'gold-highlight') +
        '</div>' +
        '<div class="calc-formula-note mt-2" style="margin-bottom:0;">' +
          '<strong>Total Pengeluaran Terealisasi (' + activeScopeLabel + '):</strong> ' + formatRupiah(active.totalTerbayar) +
          ' &bull; <strong>Keseluruhan (Lamaran + Nikah):</strong> ' + formatRupiah(grandStats.totalTerbayar) + '.' +
        '</div>' +
      '</section>' +
    '</div>'
  );
}

/* ==========================================================================
   3. MODUL 2: BELANJA BARANG (FASE + PAKETAN + BUKTI FOTO + ARSIPKAN)
   ========================================================================== */
function renderBarangPage() {
  const ro = isReadOnlyMode();
  const f = APP_STATE.filters.barang;
  const allActiveBarang = getActiveRecords(APP_STATE.data.barang);
  const lamaranCount = allActiveBarang.filter(function (b) { return b.fase === 'Lamaran'; }).length;

  const phaseMatched = allActiveBarang.filter(function (b) { return matchesPhaseFilter(b.fase, f.fase); });
  const catStats = computeBarangCategoryStats(phaseMatched);

  let catOptions = '<option value="ALL">Semua Kategori</option>';
  catStats.forEach(function (c) {
    const sel = f.kategori === c.nama ? ' selected' : '';
    catOptions += '<option value="' + escapeHtml(c.nama) + '"' + sel + '>' + escapeHtml(c.nama) + ' (' + formatNumber(c.totalItem) + ')</option>';
  });

  const headerActions = ro
    ? ''
    : '<div class="header-btns">' +
        '<button type="button" class="btn btn-outline" onclick="openKategoriManager()">🏷️ Kelola Kategori</button>' +
        '<button type="button" class="btn btn-primary" onclick="openBarangModal()">➕ Tambah Barang</button>' +
      '</div>';

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">🛍️ Belanja Barang (Seserahan &amp; Mahar)</h2>' +
        '<p class="page-desc">' +
          (ro
            ? 'Daftar barang aktif satuan maupun paketan 1 harga beserta target pembelian, status, dan bukti foto.'
            : 'Catat barang satuan maupun 📦 paketan 1 harga, unggah 📷 bukti foto saat sudah dibeli, atau 📦 arsipkan jika tidak jadi.') +
        '</p>' +
      '</div>' +
      headerActions +
    '</div>' +

    renderPhaseInfoStrip('barang', f.fase, lamaranCount) +

    '<div id="barangSummaryArea">' + buildBarangSummaryHtml() + '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari nama barang, isi paket, merk, kategori, atau catatan..." value="' + escapeHtml(f.search) + '" oninput="onBarangFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onBarangFilterChange(\'fase\', this.value)">' + buildPhaseFilterOptions(f.fase) + '</select>' +
      '<select class="form-control filter-select" onchange="onBarangFilterChange(\'kategori\', this.value)">' + catOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onBarangFilterChange(\'status\', this.value)">' +
        '<option value="ALL"' + (f.status === 'ALL' ? ' selected' : '') + '>Semua Status</option>' +
        '<option value="Belum Dibeli"' + (f.status === 'Belum Dibeli' ? ' selected' : '') + '>Belum Dibeli (Merah)</option>' +
        '<option value="Sudah Dibeli"' + (f.status === 'Sudah Dibeli' ? ' selected' : '') + '>Sudah Dibeli (Hijau)</option>' +
      '</select>' +
      '<select class="form-control filter-select" onchange="onBarangFilterChange(\'sort\', this.value)">' +
        '<option value="kategori"' + (f.sort === 'kategori' ? ' selected' : '') + '>Grup per Kategori</option>' +
        '<option value="target_asc"' + (f.sort === 'target_asc' ? ' selected' : '') + '>Target Beli Terdekat</option>' +
        '<option value="harga_desc"' + (f.sort === 'harga_desc' ? ' selected' : '') + '>Harga Tertinggi</option>' +
        '<option value="harga_asc"' + (f.sort === 'harga_asc' ? ' selected' : '') + '>Harga Terendah</option>' +
        '<option value="nama_asc"' + (f.sort === 'nama_asc' ? ' selected' : '') + '>Nama Barang (A–Z)</option>' +
      '</select>' +
    '</div>' +

    '<div id="barangListArea">' + buildBarangListHtml() + '</div>'
  );
}

function onBarangFilterChange(key, value) {
  APP_STATE.filters.barang[key] = value;
  if (key === 'fase') {
    renderActiveView();
    return;
  }
  const sumEl = document.getElementById('barangSummaryArea');
  const listEl = document.getElementById('barangListArea');
  if (sumEl) sumEl.innerHTML = buildBarangSummaryHtml();
  if (listEl) listEl.innerHTML = buildBarangListHtml();
}

function getFilteredBarang() {
  const f = APP_STATE.filters.barang;
  const q = (f.search || '').trim().toLowerCase();
  const list = getActiveRecords(APP_STATE.data.barang).filter(function (b) {
    if (!matchesPhaseFilter(b.fase, f.fase)) return false;
    if (f.kategori !== 'ALL' && b.kategori !== f.kategori) return false;
    if (f.status !== 'ALL' && b.statusBeli !== f.status) return false;
    if (q) {
      const hay = (b.namaBarang + ' ' + b.kategori + ' ' + b.merk + ' ' + b.catatan + ' ' + b.fase + ' ' + (b.isiPaket || '') + (b.isPaket ? ' paketan paket' : '')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  if (f.sort === 'target_asc') {
    list.sort(function (a, b) {
      return getDurationInfo(a.targetBeli, false).diffDays - getDurationInfo(b.targetBeli, false).diffDays;
    });
  } else if (f.sort === 'harga_desc') {
    list.sort(function (a, b) { return (Number(b.harga) || 0) - (Number(a.harga) || 0); });
  } else if (f.sort === 'harga_asc') {
    list.sort(function (a, b) { return (Number(a.harga) || 0) - (Number(b.harga) || 0); });
  } else if (f.sort === 'nama_asc') {
    list.sort(function (a, b) { return a.namaBarang.localeCompare(b.namaBarang); });
  }
  return list;
}

function buildBarangSummaryHtml() {
  const f = APP_STATE.filters.barang;
  const filtered = getFilteredBarang();

  const totalNom = filtered.reduce(function (s, b) { return s + (Number(b.harga) || 0); }, 0);
  const bought = filtered.filter(function (b) { return b.statusBeli === 'Sudah Dibeli'; });
  const boughtNom = bought.reduce(function (s, b) { return s + (Number(b.harga) || 0); }, 0);
  const unboughtNom = totalNom - boughtNom;
  const paketCount = filtered.filter(function (b) { return b.isPaket; }).length;
  const fotoCount = bought.filter(function (b) { return b.hasFoto; }).length;
  const pct = filtered.length > 0 ? Math.round((bought.length / filtered.length) * 100) : 0;

  const scopeText = f.fase === 'Lamaran'
    ? '(Fase Lamaran)'
    : (f.fase === 'Pernikahan' || (f.fase === 'ACTIVE' && isLamaranCompleted()))
      ? '(Fase Pernikahan)'
      : '(Keseluruhan)';

  return (
    '<div class="kpi-grid">' +
      '<div class="kpi-card accent-sage">' +
        '<span class="kpi-label">Total Nominal Aktif ' + scopeText + '</span>' +
        '<div class="kpi-value">' + formatRupiah(totalNom) + '</div>' +
        '<div class="kpi-sub">Jumlah: <strong>' + formatNumber(filtered.length) + ' item</strong>' + (paketCount > 0 ? ' &bull; 📦 ' + formatNumber(paketCount) + ' paketan' : '') + '</div>' +
      '</div>' +
      '<div class="kpi-card accent-green">' +
        '<span class="kpi-label">Sudah Dibeli (Hijau)</span>' +
        '<div class="kpi-value text-green">' + formatRupiah(boughtNom) + '</div>' +
        '<div class="kpi-sub"><strong>' + formatNumber(bought.length) + ' item</strong> terbeli' + (fotoCount > 0 ? ' &bull; 📷 ' + formatNumber(fotoCount) + ' bukti foto' : '') + '</div>' +
      '</div>' +
      '<div class="kpi-card accent-red">' +
        '<span class="kpi-label">Belum Dibeli (Merah)</span>' +
        '<div class="kpi-value text-red">' + formatRupiah(unboughtNom) + '</div>' +
        '<div class="kpi-sub"><strong>' + formatNumber(filtered.length - bought.length) + ' item</strong> tersisa</div>' +
      '</div>' +
      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Progres Terbeli</span>' +
        '<div class="kpi-value">' + pct + '%</div>' +
        '<div class="progress-track mt-1"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '</div>' +
    '</div>'
  );
}

function buildBarangListHtml() {
  const ro = isReadOnlyMode();
  const filtered = getFilteredBarang();
  const f = APP_STATE.filters.barang;

  if (!filtered.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">🛍️</div>' +
        '<div class="fw-bold">Belum ada data barang aktif yang sesuai filter ini</div>' +
        (ro ? '' : '<p class="text-muted mt-1">Klik tombol <strong>Tambah Barang</strong> untuk mulai mencatat daftar seserahan, mahar, atau barang paketan Anda.</p>') +
      '</div>'
    );
  }

  if (f.sort === 'kategori') {
    const grouped = {};
    const groupOrder = [];
    filtered.forEach(function (item) {
      const k = item.kategori || 'Lainnya';
      if (!grouped[k]) {
        grouped[k] = [];
        groupOrder.push(k);
      }
      grouped[k].push(item);
    });

    const phaseAllItems = getActiveRecords(APP_STATE.data.barang).filter(function (b) { return matchesPhaseFilter(b.fase, f.fase); });
    const phaseCatMap = {};
    computeBarangCategoryStats(phaseAllItems).forEach(function (c) { phaseCatMap[c.nama] = c; });

    return groupOrder.map(function (catName) {
      const items = grouped[catName];
      const subNom = items.reduce(function (s, b) { return s + (Number(b.harga) || 0); }, 0);
      const boughtCount = items.filter(function (b) { return b.statusBeli === 'Sudah Dibeli'; }).length;
      const gStat = phaseCatMap[catName];
      const isComplete = gStat ? (gStat.totalItem > 0 && gStat.boughtItem === gStat.totalItem) : (boughtCount === items.length);

      return (
        '<section class="group-section">' +
          '<div class="group-header' + (isComplete ? ' complete' : '') + '">' +
            '<div class="group-title-left">' +
              '<span class="group-title">' + escapeHtml(catName) + '</span>' +
              '<span class="badge badge-sage">' + formatNumber(boughtCount) + '/' + formatNumber(items.length) + ' terbeli</span>' +
              (isComplete ? '<span class="badge badge-green">✓ Kategori Sudah Lengkap</span>' : '') +
            '</div>' +
            '<div class="group-subtotal">Subtotal: ' + formatRupiah(subNom) + '</div>' +
          '</div>' +
          renderBarangTableAndCards(items, false) +
        '</section>'
      );
    }).join('');
  }

  return '<section class="group-section">' + renderBarangTableAndCards(filtered, true) + '</section>';
}

function renderBarangPhotoBtn(b, ro) {
  const isBought = b.statusBeli === 'Sudah Dibeli';
  if (b.hasFoto) {
    return '<button type="button" class="btn btn-photo btn-sm" onclick="openPhotoViewer(\'' + escapeHtml(b.id) + '\')" title="Lihat bukti foto barang">🖼️ Lihat Bukti</button>';
  }
  if (isBought && !ro) {
    return '<button type="button" class="btn btn-outline btn-sm" onclick="openPhotoViewer(\'' + escapeHtml(b.id) + '\')" title="Tambahkan bukti foto barang (kamera / galeri)">📷 + Foto</button>';
  }
  return '';
}

function renderBarangTableAndCards(items, showCategoryCol) {
  const ro = isReadOnlyMode();

  const rowsHtml = items.map(function (b) {
    const isBought = b.statusBeli === 'Sudah Dibeli';
    const linkUrl = sanitizeUrl(b.tautan);
    const photoBtn = renderBarangPhotoBtn(b, ro);
    const statusHtml = ro
      ? '<span class="badge ' + (isBought ? 'badge-green' : 'badge-red') + '">' +
          (isBought ? '✓ Sudah Dibeli' : '✕ Belum Dibeli') +
        '</span>'
      : '<button type="button" class="badge status-toggle-btn ' + (isBought ? 'badge-green' : 'badge-red') + '" ' +
          'onclick="quickToggleBarangStatus(\'' + escapeHtml(b.id) + '\', \'' + (isBought ? 'Sudah Dibeli' : 'Belum Dibeli') + '\')" ' +
          'title="Klik untuk mengganti status pembelian">' +
          (isBought ? '✓ Sudah Dibeli' : '✕ Belum Dibeli') +
        '</button>';

    return (
      '<tr class="' + (isBought ? 'row-bought' : '') + '">' +
        '<td>' +
          '<div class="item-main-title">' +
            '<span>' + escapeHtml(b.namaBarang) + '</span>' +
            renderFaseBadge(b.fase) +
            renderPaketBadge(b.isPaket, b.isiPaket, 'item') +
          '</div>' +
          '<div class="item-sub-meta">' +
            (b.merk ? 'Merk: <strong>' + escapeHtml(b.merk) + '</strong>' : 'Tanpa merk') +
            (b.catatan ? ' &bull; ' + escapeHtml(b.catatan) : '') +
          '</div>' +
          renderPaketChips(b.isPaket, b.isiPaket, 'Isi Paket:') +
        '</td>' +
        (showCategoryCol ? '<td><span class="badge badge-sage">' + escapeHtml(b.kategori) + '</span></td>' : '') +
        '<td class="text-right fw-bold" style="white-space:nowrap;">' +
          formatRupiah(b.harga) +
          (b.isPaket ? '<div class="item-sub-meta" style="font-weight:600;color:var(--paket-text);">Harga 1 Paket</div>' : '') +
        '</td>' +
        '<td>' +
          '<div class="fw-semi">' + (b.targetBeli ? escapeHtml(b.targetBeli) : '<span class="text-muted">-</span>') + '</div>' +
          '<div class="mt-1">' + renderDurationBadge(b.targetBeli, isBought) + '</div>' +
        '</td>' +
        '<td>' + statusHtml + '</td>' +
        '<td>' + (isBought && b.tanggalDibeli ? '<span class="fw-semi text-green">' + escapeHtml(b.tanggalDibeli) + '</span>' : '<span class="text-muted">-</span>') + '</td>' +
        '<td>' +
          '<div class="action-group">' +
            (linkUrl ? '<a href="' + escapeHtml(linkUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔗 Link</a>' : '') +
            photoBtn +
            (!linkUrl && !photoBtn ? '<span class="text-muted">-</span>' : '') +
          '</div>' +
        '</td>' +
        (ro ? '' :
          '<td>' +
            '<div class="action-group">' +
              '<button type="button" class="btn btn-secondary btn-sm" onclick="openBarangModal(\'' + escapeHtml(b.id) + '\')" title="Edit">✏️</button>' +
              '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'barang\', \'' + escapeHtml(b.id) + '\')" title="Arsipkan (keluarkan dari hitungan aktif)">📦</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'barang\', \'' + escapeHtml(b.id) + '\')" title="Hapus permanen">🗑️</button>' +
            '</div>' +
          '</td>') +
      '</tr>'
    );
  }).join('');

  const cardsHtml = items.map(function (b) {
    const isBought = b.statusBeli === 'Sudah Dibeli';
    const linkUrl = sanitizeUrl(b.tautan);
    const photoBtn = renderBarangPhotoBtn(b, ro);
    const statusBadge = ro
      ? '<span class="badge ' + (isBought ? 'badge-green' : 'badge-red') + '">' +
          (isBought ? '✓ Sudah Dibeli' : '✕ Belum Dibeli') +
        '</span>'
      : '<button type="button" class="badge status-toggle-btn ' + (isBought ? 'badge-green' : 'badge-red') + '" ' +
          'onclick="quickToggleBarangStatus(\'' + escapeHtml(b.id) + '\', \'' + (isBought ? 'Sudah Dibeli' : 'Belum Dibeli') + '\')">' +
          (isBought ? '✓ Sudah Dibeli' : '✕ Belum Dibeli') +
        '</button>';

    const leftTools = '<div class="action-group">' +
      (linkUrl ? '<a href="' + escapeHtml(linkUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔗 Link</a>' : '') +
      photoBtn +
    '</div>';

    const footerHtml = ro
      ? ((linkUrl || photoBtn) ? '<div class="m-card-foot">' + leftTools + '</div>' : '')
      : '<div class="m-card-foot">' +
          leftTools +
          '<div class="action-group">' +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="openBarangModal(\'' + escapeHtml(b.id) + '\')">✏️ Edit</button>' +
            '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'barang\', \'' + escapeHtml(b.id) + '\')">📦 Arsip</button>' +
            '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'barang\', \'' + escapeHtml(b.id) + '\')">🗑️</button>' +
          '</div>' +
        '</div>';

    return (
      '<div class="m-card ' + (isBought ? 'status-green' : 'status-red') + '">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' +
              '<span>' + escapeHtml(b.namaBarang) + '</span>' +
              renderPaketBadge(b.isPaket, b.isiPaket, 'item') +
            '</div>' +
            '<div class="item-sub-meta">' + escapeHtml(b.fase) + ' &bull; ' + escapeHtml(b.kategori) + (b.merk ? ' &bull; ' + escapeHtml(b.merk) : '') + '</div>' +
          '</div>' +
          statusBadge +
        '</div>' +
        renderPaketChips(b.isPaket, b.isiPaket, 'Isi Paket:') +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">' + (b.isPaket ? 'Harga 1 Paket' : 'Harga') + '</span><span class="m-meta-val">' + formatRupiah(b.harga) + '</span></div>' +
          '<div><span class="m-meta-label">Target Beli</span><span class="m-meta-val">' + (b.targetBeli ? escapeHtml(b.targetBeli) : '-') + '</span></div>' +
          '<div><span class="m-meta-label">Jarak Waktu</span><div class="mt-1">' + renderDurationBadge(b.targetBeli, isBought) + '</div></div>' +
          '<div><span class="m-meta-label">Tanggal Dibeli</span><span class="m-meta-val">' + (isBought && b.tanggalDibeli ? escapeHtml(b.tanggalDibeli) : '-') + '</span></div>' +
        '</div>' +
        (b.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(b.catatan) + '</div>' : '') +
        footerHtml +
      '</div>'
    );
  }).join('');

  return (
    '<div class="table-wrap desktop-only-table">' +
      '<table class="data-table">' +
        '<thead><tr>' +
          '<th>Barang, Fase &amp; Merk</th>' +
          (showCategoryCol ? '<th>Kategori</th>' : '') +
          '<th class="text-right">Harga (IDR)</th>' +
          '<th>Target &amp; Jarak Waktu</th>' +
          '<th>Status</th>' +
          '<th>Tgl Dibeli</th>' +
          '<th>Tautan &amp; Bukti</th>' +
          (ro ? '' : '<th>Aksi</th>') +
        '</tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
      '</table>' +
    '</div>' +
    '<div class="mobile-cards">' + cardsHtml + '</div>'
  );
}

/* ==========================================================================
   4. MODUL 3: VENDOR & POS ACARA (FASE + PAKETAN + ARSIPKAN)
   ========================================================================== */
function renderVendorPage() {
  const ro = isReadOnlyMode();
  const f = APP_STATE.filters.vendor;
  const lamaranCount = getActiveRecords(APP_STATE.data.vendor).filter(function (v) { return v.fase === 'Lamaran'; }).length;

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">🏛️ Vendor &amp; Pos Acara</h2>' +
        '<p class="page-desc">' +
          (ro
            ? 'Daftar vendor aktif satuan maupun paketan all-in beserta biaya, DP, sisa tagihan, dan tenggat pelunasan.'
            : 'Kelola vendor satuan maupun 📦 paketan 1 harga, DP, pelunasan, atau 📦 arsipkan jika tidak jadi dipakai.') +
        '</p>' +
      '</div>' +
      (ro ? '' : '<div class="header-btns"><button type="button" class="btn btn-primary" onclick="openVendorModal()">➕ Tambah Vendor</button></div>') +
    '</div>' +

    renderPhaseInfoStrip('vendor', f.fase, lamaranCount) +

    '<div id="vendorSummaryArea">' + buildVendorSummaryHtml() + '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari nama vendor, cakupan paket, pos acara, kontak, atau catatan..." value="' + escapeHtml(f.search) + '" oninput="onVendorFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onVendorFilterChange(\'fase\', this.value)">' + buildPhaseFilterOptions(f.fase) + '</select>' +
      '<select class="form-control filter-select" onchange="onVendorFilterChange(\'status\', this.value)">' +
        '<option value="ALL"' + (f.status === 'ALL' ? ' selected' : '') + '>Semua Status</option>' +
        '<option value="Belum Deal"' + (f.status === 'Belum Deal' ? ' selected' : '') + '>Belum Deal</option>' +
        '<option value="DP / Cicil"' + (f.status === 'DP / Cicil' ? ' selected' : '') + '>DP / Cicil</option>' +
        '<option value="Lunas"' + (f.status === 'Lunas' ? ' selected' : '') + '>Lunas</option>' +
      '</select>' +
    '</div>' +

    '<div id="vendorListArea">' + buildVendorListHtml() + '</div>'
  );
}

function onVendorFilterChange(key, value) {
  APP_STATE.filters.vendor[key] = value;
  if (key === 'fase') {
    renderActiveView();
    return;
  }
  const sumEl = document.getElementById('vendorSummaryArea');
  const listEl = document.getElementById('vendorListArea');
  if (sumEl) sumEl.innerHTML = buildVendorSummaryHtml();
  if (listEl) listEl.innerHTML = buildVendorListHtml();
}

function getFilteredVendor() {
  const f = APP_STATE.filters.vendor;
  const q = (f.search || '').trim().toLowerCase();
  return getActiveRecords(APP_STATE.data.vendor).filter(function (v) {
    if (!matchesPhaseFilter(v.fase, f.fase)) return false;
    if (f.status !== 'ALL' && v.status !== f.status) return false;
    if (q) {
      const hay = (v.namaVendor + ' ' + v.kategoriVendor + ' ' + v.kontak + ' ' + v.catatan + ' ' + v.fase + ' ' + (v.isiPaket || '') + (v.isPaket ? ' paketan paket' : '')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function buildVendorSummaryHtml() {
  const list = getFilteredVendor();
  const total = list.reduce(function (s, v) { return s + (Number(v.totalBiaya) || 0); }, 0);
  const dp = list.reduce(function (s, v) { return s + (Number(v.sudahBayar) || 0); }, 0);
  const sisa = list.reduce(function (s, v) { return s + (Number(v.sisaBayar) || 0); }, 0);
  const lunasCount = list.filter(function (v) { return v.status === 'Lunas'; }).length;
  const paketCount = list.filter(function (v) { return v.isPaket; }).length;

  return (
    '<div class="kpi-grid">' +
      '<div class="kpi-card accent-sage">' +
        '<span class="kpi-label">Total Biaya Vendor Aktif</span>' +
        '<div class="kpi-value">' + formatRupiah(total) + '</div>' +
        '<div class="kpi-sub">' + formatNumber(list.length) + ' pos vendor' + (paketCount > 0 ? ' &bull; 📦 ' + formatNumber(paketCount) + ' paketan' : '') + '</div>' +
      '</div>' +
      '<div class="kpi-card accent-green">' +
        '<span class="kpi-label">Sudah Dibayar / DP</span>' +
        '<div class="kpi-value text-green">' + formatRupiah(dp) + '</div>' +
        '<div class="kpi-sub">' + formatNumber(lunasCount) + ' vendor berstatus Lunas</div>' +
      '</div>' +
      '<div class="kpi-card accent-red">' +
        '<span class="kpi-label">Total Sisa Pelunasan</span>' +
        '<div class="kpi-value text-red">' + formatRupiah(sisa) + '</div>' +
        '<div class="kpi-sub">Perlu dilunasi sebelum hari-H</div>' +
      '</div>' +
      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Persentase Terbayar</span>' +
        '<div class="kpi-value">' + (total > 0 ? Math.round((dp / total) * 100) : 0) + '%</div>' +
        '<div class="progress-track mt-1"><div class="progress-fill gold" style="width:' + (total > 0 ? Math.min(100, Math.round((dp / total) * 100)) : 0) + '%;"></div></div>' +
      '</div>' +
    '</div>'
  );
}

function buildVendorListHtml() {
  const ro = isReadOnlyMode();
  const list = getFilteredVendor();
  if (!list.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">🏛️</div>' +
        '<div class="fw-bold">Belum ada data vendor aktif untuk filter ini</div>' +
        (ro ? '' : '<p class="text-muted mt-1">Tambahkan pos satuan maupun vendor paketan all-in seperti Venue, Catering, MUA, Dekorasi, atau Foto/Video.</p>') +
      '</div>'
    );
  }

  const badgeForVendor = function (st) {
    if (st === 'Lunas') return '<span class="badge badge-green">✓ Lunas</span>';
    if (st === 'DP / Cicil') return '<span class="badge badge-amber">◐ DP / Cicil</span>';
    return '<span class="badge badge-red">✕ Belum Deal</span>';
  };

  const rowsHtml = list.map(function (v) {
    const isLunas = v.status === 'Lunas';
    return (
      '<tr class="' + (isLunas ? 'row-bought' : '') + '">' +
        '<td>' + renderFaseBadge(v.fase) + '</td>' +
        '<td>' +
          '<div class="item-main-title">' +
            '<span>' + escapeHtml(v.namaVendor) + '</span>' +
            renderPaketBadge(v.isPaket, v.isiPaket, 'layanan') +
          '</div>' +
          '<div class="item-sub-meta">' + escapeHtml(v.kategoriVendor) + (v.kontak ? ' &bull; 📞 ' + escapeHtml(v.kontak) : '') + '</div>' +
          renderPaketChips(v.isPaket, v.isiPaket, 'Cakupan:') +
          (v.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(v.catatan) + '</div>' : '') +
        '</td>' +
        '<td class="text-right fw-bold" style="white-space:nowrap;">' +
          formatRupiah(v.totalBiaya) +
          (v.isPaket ? '<div class="item-sub-meta" style="font-weight:600;color:var(--paket-text);">Harga 1 Paket</div>' : '') +
        '</td>' +
        '<td class="text-right text-green fw-semi" style="white-space:nowrap;">' + formatRupiah(v.sudahBayar) + '</td>' +
        '<td class="text-right ' + (v.sisaBayar > 0 ? 'text-red fw-bold' : 'text-green') + '" style="white-space:nowrap;">' + formatRupiah(v.sisaBayar) + '</td>' +
        '<td>' +
          '<div>' + (v.tenggatPelunasan ? escapeHtml(v.tenggatPelunasan) : '<span class="text-muted">-</span>') + '</div>' +
          (v.tenggatPelunasan ? '<div class="mt-1">' + renderDurationBadge(v.tenggatPelunasan, isLunas) + '</div>' : '') +
        '</td>' +
        '<td>' + badgeForVendor(v.status) + '</td>' +
        (ro ? '' :
          '<td>' +
            '<div class="action-group">' +
              '<button type="button" class="btn btn-secondary btn-sm" onclick="openVendorModal(\'' + escapeHtml(v.id) + '\')" title="Edit">✏️</button>' +
              '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'vendor\', \'' + escapeHtml(v.id) + '\')" title="Arsipkan">📦</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'vendor\', \'' + escapeHtml(v.id) + '\')" title="Hapus permanen">🗑️</button>' +
            '</div>' +
          '</td>') +
      '</tr>'
    );
  }).join('');

  const cardsHtml = list.map(function (v) {
    const isLunas = v.status === 'Lunas';
    const cardTone = isLunas ? 'status-green' : (v.status === 'DP / Cicil' ? 'status-amber' : 'status-red');
    const footerHtml = ro
      ? (v.tenggatPelunasan
          ? '<div class="m-card-foot"><div>' + renderDurationBadge(v.tenggatPelunasan, isLunas) + '</div></div>'
          : '')
      : '<div class="m-card-foot">' +
          '<div>' + (v.tenggatPelunasan ? renderDurationBadge(v.tenggatPelunasan, isLunas) : '') + '</div>' +
          '<div class="action-group">' +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="openVendorModal(\'' + escapeHtml(v.id) + '\')">✏️ Edit</button>' +
            '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'vendor\', \'' + escapeHtml(v.id) + '\')">📦 Arsip</button>' +
            '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'vendor\', \'' + escapeHtml(v.id) + '\')">🗑️</button>' +
          '</div>' +
        '</div>';

    return (
      '<div class="m-card ' + cardTone + '">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' +
              '<span>' + escapeHtml(v.namaVendor) + '</span>' +
              renderPaketBadge(v.isPaket, v.isiPaket, 'layanan') +
            '</div>' +
            '<div class="item-sub-meta">' + escapeHtml(v.fase) + ' &bull; ' + escapeHtml(v.kategoriVendor) + '</div>' +
          '</div>' +
          badgeForVendor(v.status) +
        '</div>' +
        renderPaketChips(v.isPaket, v.isiPaket, 'Cakupan:') +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">' + (v.isPaket ? 'Total 1 Paket' : 'Total Biaya') + '</span><span class="m-meta-val">' + formatRupiah(v.totalBiaya) + '</span></div>' +
          '<div><span class="m-meta-label">Sudah DP/Bayar</span><span class="m-meta-val text-green">' + formatRupiah(v.sudahBayar) + '</span></div>' +
          '<div><span class="m-meta-label">Sisa Bayar</span><span class="m-meta-val ' + (v.sisaBayar > 0 ? 'text-red' : 'text-green') + '">' + formatRupiah(v.sisaBayar) + '</span></div>' +
          '<div><span class="m-meta-label">Tenggat Lunas</span><span class="m-meta-val">' + (v.tenggatPelunasan ? escapeHtml(v.tenggatPelunasan) : '-') + '</span></div>' +
        '</div>' +
        (v.kontak ? '<div class="item-sub-meta">📞 Kontak: ' + escapeHtml(v.kontak) + '</div>' : '') +
        (v.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(v.catatan) + '</div>' : '') +
        footerHtml +
      '</div>'
    );
  }).join('');

  return (
    '<section class="group-section">' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Fase</th><th>Vendor &amp; Pos Acara</th><th class="text-right">Total Biaya</th>' +
            '<th class="text-right">Sudah DP</th><th class="text-right">Sisa Bayar</th>' +
            '<th>Tenggat</th><th>Status</th>' +
            (ro ? '' : '<th>Aksi</th>') +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
    '</section>'
  );
}

/* ==========================================================================
   5. MODUL 4: TREATMENT & PERAWATAN (FASE + PAKETAN + ARSIPKAN)
   ========================================================================== */
function renderTreatmentPage() {
  const ro = isReadOnlyMode();
  const f = APP_STATE.filters.treatment;
  const allActiveTrt = getActiveRecords(APP_STATE.data.treatment);
  const lamaranCount = allActiveTrt.filter(function (t) { return t.fase === 'Lamaran'; }).length;

  const katList = [];
  (COMBO_PRESETS.trtKategori || []).forEach(function (v) { if (katList.indexOf(v) === -1) katList.push(v); });
  collectUniqueValues(allActiveTrt, 'kategoriTreatment').forEach(function (v) { if (katList.indexOf(v) === -1) katList.push(v); });
  let katOptions = '<option value="ALL">Semua Kategori</option>';
  katList.forEach(function (kName) {
    katOptions += '<option value="' + escapeHtml(kName) + '"' + (f.kategori === kName ? ' selected' : '') + '>' + escapeHtml(kName) + '</option>';
  });

  const untukList = [];
  (COMBO_PRESETS.trtUntuk || []).forEach(function (v) { if (untukList.indexOf(v) === -1) untukList.push(v); });
  collectUniqueValues(allActiveTrt, 'untukSiapa').forEach(function (v) { if (untukList.indexOf(v) === -1) untukList.push(v); });
  let untukOptions = '<option value="ALL">Semua Penerima</option>';
  untukList.forEach(function (uName) {
    untukOptions += '<option value="' + escapeHtml(uName) + '"' + (f.untuk === uName ? ' selected' : '') + '>' + escapeHtml(uName) + '</option>';
  });

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">💆 Treatment &amp; Perawatan</h2>' +
        '<p class="page-desc">' +
          (ro
            ? 'Daftar jadwal perawatan wajah, tubuh, rambut, gigi, dan kebugaran pra-lamaran & pra-nikah.'
            : 'Rencanakan perawatan wajah, bridal spa, rambut, gigi, hingga grooming — dukung satuan, 📦 paketan 1 harga, & 📦 arsip.') +
        '</p>' +
      '</div>' +
      (ro ? '' : '<div class="header-btns"><button type="button" class="btn btn-primary" onclick="openTreatmentModal()">➕ Tambah Treatment</button></div>') +
    '</div>' +

    renderPhaseInfoStrip('treatment', f.fase, lamaranCount) +

    '<div id="treatmentSummaryArea">' + buildTreatmentSummaryHtml() + '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari nama treatment, isi paket, kategori, klinik/salon, atau catatan..." value="' + escapeHtml(f.search) + '" oninput="onTreatmentFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onTreatmentFilterChange(\'fase\', this.value)">' + buildPhaseFilterOptions(f.fase) + '</select>' +
      '<select class="form-control filter-select" onchange="onTreatmentFilterChange(\'kategori\', this.value)">' + katOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onTreatmentFilterChange(\'untuk\', this.value)">' + untukOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onTreatmentFilterChange(\'status\', this.value)">' +
        '<option value="ALL"' + (f.status === 'ALL' ? ' selected' : '') + '>Semua Status</option>' +
        '<option value="Belum"' + (f.status === 'Belum' ? ' selected' : '') + '>Belum</option>' +
        '<option value="Dijadwalkan"' + (f.status === 'Dijadwalkan' ? ' selected' : '') + '>Dijadwalkan</option>' +
        '<option value="Selesai"' + (f.status === 'Selesai' ? ' selected' : '') + '>Selesai</option>' +
      '</select>' +
    '</div>' +

    '<div id="treatmentListArea">' + buildTreatmentListHtml() + '</div>'
  );
}

function onTreatmentFilterChange(key, value) {
  APP_STATE.filters.treatment[key] = value;
  if (key === 'fase') {
    renderActiveView();
    return;
  }
  const sumEl = document.getElementById('treatmentSummaryArea');
  const listEl = document.getElementById('treatmentListArea');
  if (sumEl) sumEl.innerHTML = buildTreatmentSummaryHtml();
  if (listEl) listEl.innerHTML = buildTreatmentListHtml();
}

function getFilteredTreatment() {
  const f = APP_STATE.filters.treatment;
  const q = (f.search || '').trim().toLowerCase();
  return getActiveRecords(APP_STATE.data.treatment).filter(function (t) {
    if (!matchesPhaseFilter(t.fase, f.fase)) return false;
    if (f.kategori !== 'ALL' && t.kategoriTreatment !== f.kategori) return false;
    if (f.untuk !== 'ALL' && t.untukSiapa !== f.untuk) return false;
    if (f.status !== 'ALL' && t.status !== f.status) return false;
    if (q) {
      const hay = (t.namaTreatment + ' ' + t.kategoriTreatment + ' ' + t.untukSiapa + ' ' + t.tempat + ' ' + t.catatan + ' ' + t.fase + ' ' + (t.isiPaket || '') + (t.isPaket ? ' paketan paket' : '')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function buildTreatmentSummaryHtml() {
  const ro = isReadOnlyMode();
  const list = getFilteredTreatment();
  const totalBiaya = list.reduce(function (s, t) { return s + (Number(t.biaya) || 0); }, 0);
  const doneList = list.filter(function (t) { return t.status === 'Selesai'; });
  const scheduledCount = list.filter(function (t) { return t.status === 'Dijadwalkan'; }).length;
  const doneNom = doneList.reduce(function (s, t) { return s + (Number(t.biaya) || 0); }, 0);
  const remainNom = totalBiaya - doneNom;
  const paketCount = list.filter(function (t) { return t.isPaket; }).length;
  const pct = list.length > 0 ? Math.round((doneList.length / list.length) * 100) : 0;

  return (
    '<div class="kpi-grid">' +
      '<div class="kpi-card accent-paket">' +
        '<span class="kpi-label">Total Biaya Treatment Aktif</span>' +
        '<div class="kpi-value">' + formatRupiah(totalBiaya) + '</div>' +
        '<div class="kpi-sub">' + formatNumber(list.length) + ' jadwal' + (paketCount > 0 ? ' &bull; 📦 ' + formatNumber(paketCount) + ' paketan' : '') + '</div>' +
      '</div>' +
      '<div class="kpi-card accent-green">' +
        '<span class="kpi-label">Sudah Selesai Dilakukan</span>' +
        '<div class="kpi-value text-green">' + formatRupiah(doneNom) + '</div>' +
        '<div class="kpi-sub"><strong>' + formatNumber(doneList.length) + ' treatment</strong> selesai</div>' +
      '</div>' +
      '<div class="kpi-card accent-red">' +
        '<span class="kpi-label">Belum / Dijadwalkan</span>' +
        '<div class="kpi-value text-red">' + formatRupiah(remainNom) + '</div>' +
        '<div class="kpi-sub"><strong>' + formatNumber(scheduledCount) + '</strong> dijadwalkan &bull; <strong>' + formatNumber(list.length - doneList.length - scheduledCount) + '</strong> belum</div>' +
      '</div>' +
      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Progres Perawatan</span>' +
        '<div class="kpi-value">' + pct + '%</div>' +
        '<div class="progress-track mt-1"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
        (ro ? '' : '<div class="form-hint mt-1">Klik status untuk ganti cepat.</div>') +
      '</div>' +
    '</div>'
  );
}

function buildTreatmentListHtml() {
  const ro = isReadOnlyMode();
  const list = getFilteredTreatment();
  if (!list.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">💆</div>' +
        '<div class="fw-bold">Belum ada jadwal treatment aktif untuk filter ini</div>' +
        (ro ? '' : '<p class="text-muted mt-1">Klik <strong>Tambah Treatment</strong> untuk menambah perawatan wajah, spa, rambut, gigi, atau paket salon.</p>') +
      '</div>'
    );
  }

  const subNom = list.reduce(function (s, t) { return s + (Number(t.biaya) || 0); }, 0);

  const badgeForTrt = function (t) {
    const cls = t.status === 'Selesai' ? 'badge-green' : (t.status === 'Dijadwalkan' ? 'badge-amber' : 'badge-red');
    const ico = t.status === 'Selesai' ? '✓ ' : (t.status === 'Dijadwalkan' ? '📅 ' : '✕ ');
    if (ro) {
      return '<span class="badge ' + cls + '">' + ico + escapeHtml(t.status) + '</span>';
    }
    return (
      '<button type="button" class="badge status-toggle-btn ' + cls + '" ' +
        'onclick="quickCycleTreatmentStatus(\'' + escapeHtml(t.id) + '\', \'' + escapeHtml(t.status) + '\')" ' +
        'title="Klik untuk ganti status (Belum → Dijadwalkan → Selesai)">' +
        ico + escapeHtml(t.status) +
      '</button>'
    );
  };

  const rowsHtml = list.map(function (t) {
    const isDone = t.status === 'Selesai';
    return (
      '<tr class="' + (isDone ? 'row-bought' : '') + '">' +
        '<td>' + renderFaseBadge(t.fase) + '</td>' +
        '<td>' +
          '<div class="item-main-title">' +
            '<span style="' + (isDone ? 'text-decoration:line-through;opacity:0.78;' : '') + '">' + escapeHtml(t.namaTreatment) + '</span>' +
            renderPaketBadge(t.isPaket, t.isiPaket, 'perawatan') +
          '</div>' +
          '<div class="item-sub-meta">' +
            '<strong>' + escapeHtml(t.kategoriTreatment) + '</strong>' +
            (t.tempat ? ' &bull; 📍 ' + escapeHtml(t.tempat) : '') +
          '</div>' +
          renderPaketChips(t.isPaket, t.isiPaket, 'Termasuk:') +
          (t.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(t.catatan) + '</div>' : '') +
        '</td>' +
        '<td><span class="badge badge-sage">' + escapeHtml(t.untukSiapa) + '</span></td>' +
        '<td class="text-right fw-bold" style="white-space:nowrap;">' +
          formatRupiah(t.biaya) +
          (t.isPaket ? '<div class="item-sub-meta" style="font-weight:600;color:var(--paket-text);">Harga 1 Paket</div>' : '') +
        '</td>' +
        '<td>' +
          '<div>' + (t.targetJadwal ? escapeHtml(t.targetJadwal) : '<span class="text-muted">-</span>') + '</div>' +
          (t.targetJadwal ? '<div class="mt-1">' + renderDurationBadge(t.targetJadwal, isDone) + '</div>' : '') +
        '</td>' +
        '<td>' + badgeForTrt(t) + '</td>' +
        '<td>' + (isDone && t.tanggalSelesai ? '<span class="text-green fw-semi">' + escapeHtml(t.tanggalSelesai) + '</span>' : '<span class="text-muted">-</span>') + '</td>' +
        (ro ? '' :
          '<td>' +
            '<div class="action-group">' +
              '<button type="button" class="btn btn-secondary btn-sm" onclick="openTreatmentModal(\'' + escapeHtml(t.id) + '\')" title="Edit">✏️</button>' +
              '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'treatment\', \'' + escapeHtml(t.id) + '\')" title="Arsipkan">📦</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'treatment\', \'' + escapeHtml(t.id) + '\')" title="Hapus permanen">🗑️</button>' +
            '</div>' +
          '</td>') +
      '</tr>'
    );
  }).join('');

  const cardsHtml = list.map(function (t) {
    const isDone = t.status === 'Selesai';
    const tone = isDone ? 'status-green' : (t.status === 'Dijadwalkan' ? 'status-amber' : 'status-red');
    const footerHtml = ro
      ? (t.targetJadwal
          ? '<div class="m-card-foot"><div>' + renderDurationBadge(t.targetJadwal, isDone) + '</div></div>'
          : '')
      : '<div class="m-card-foot">' +
          '<div>' + (t.targetJadwal ? renderDurationBadge(t.targetJadwal, isDone) : '<span class="badge badge-sage">' + escapeHtml(t.untukSiapa) + '</span>') + '</div>' +
          '<div class="action-group">' +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="openTreatmentModal(\'' + escapeHtml(t.id) + '\')">✏️ Edit</button>' +
            '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'treatment\', \'' + escapeHtml(t.id) + '\')">📦 Arsip</button>' +
            '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'treatment\', \'' + escapeHtml(t.id) + '\')">🗑️</button>' +
          '</div>' +
        '</div>';

    return (
      '<div class="m-card ' + tone + '">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' +
              '<span>' + escapeHtml(t.namaTreatment) + '</span>' +
              renderPaketBadge(t.isPaket, t.isiPaket, 'perawatan') +
            '</div>' +
            '<div class="item-sub-meta">' + escapeHtml(t.fase) + ' &bull; ' + escapeHtml(t.kategoriTreatment) + ' &bull; ' + escapeHtml(t.untukSiapa) + '</div>' +
          '</div>' +
          badgeForTrt(t) +
        '</div>' +
        renderPaketChips(t.isPaket, t.isiPaket, 'Termasuk:') +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">' + (t.isPaket ? 'Biaya 1 Paket' : 'Biaya') + '</span><span class="m-meta-val">' + formatRupiah(t.biaya) + '</span></div>' +
          '<div><span class="m-meta-label">Klinik / Tempat</span><span class="m-meta-val">' + (t.tempat ? escapeHtml(t.tempat) : '-') + '</span></div>' +
          '<div><span class="m-meta-label">Target Jadwal</span><span class="m-meta-val">' + (t.targetJadwal ? escapeHtml(t.targetJadwal) : '-') + '</span></div>' +
          '<div><span class="m-meta-label">Tgl Selesai</span><span class="m-meta-val">' + (isDone && t.tanggalSelesai ? escapeHtml(t.tanggalSelesai) : '-') + '</span></div>' +
        '</div>' +
        (t.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(t.catatan) + '</div>' : '') +
        footerHtml +
      '</div>'
    );
  }).join('');

  return (
    '<section class="group-section">' +
      '<div class="group-header">' +
        '<div class="group-title-left"><span class="group-title">Daftar Treatment &amp; Perawatan (' + formatNumber(list.length) + ')</span></div>' +
        '<div class="group-subtotal">Subtotal Biaya: ' + formatRupiah(subNom) + '</div>' +
      '</div>' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Fase</th><th>Treatment, Kategori &amp; Tempat</th><th>Untuk</th>' +
            '<th class="text-right">Biaya (IDR)</th><th>Jadwal</th>' +
            '<th>Status</th><th>Tgl Selesai</th>' +
            (ro ? '' : '<th>Aksi</th>') +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
    '</section>'
  );
}

/* ==========================================================================
   6. MODUL 5: CHECKLIST ADMINISTRASI & KUA (+ ARSIPKAN)
   ========================================================================== */
function renderChecklistPage() {
  const ro = isReadOnlyMode();
  const f = APP_STATE.filters.checklist;
  const all = getActiveRecords(APP_STATE.data.checklist);
  const tahapan = [];
  all.forEach(function (c) {
    if (c.tahap && tahapan.indexOf(c.tahap) === -1) tahapan.push(c.tahap);
  });

  let tahapOptions = '<option value="ALL">Semua Tahap</option>';
  tahapan.forEach(function (t) {
    tahapOptions += '<option value="' + escapeHtml(t) + '"' + (f.tahap === t ? ' selected' : '') + '>' + escapeHtml(t) + '</option>';
  });

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">📋 Checklist Administrasi &amp; KUA</h2>' +
        '<p class="page-desc">Panduan berkas RT/RW, Kelurahan (N1–N4), Puskesmas, pendaftaran KUA, hingga persiapan hari-H.</p>' +
      '</div>' +
      (ro ? '' : '<div class="header-btns"><button type="button" class="btn btn-primary" onclick="openChecklistModal()">➕ Tambah Tugas</button></div>') +
    '</div>' +

    '<div id="checklistSummaryArea">' + buildChecklistSummaryHtml() + '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari berkas, tugas, tahap, atau penanggung jawab..." value="' + escapeHtml(f.search) + '" oninput="onChecklistFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onChecklistFilterChange(\'tahap\', this.value)">' + tahapOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onChecklistFilterChange(\'status\', this.value)">' +
        '<option value="ALL"' + (f.status === 'ALL' ? ' selected' : '') + '>Semua Status</option>' +
        '<option value="Belum"' + (f.status === 'Belum' ? ' selected' : '') + '>Belum</option>' +
        '<option value="Proses"' + (f.status === 'Proses' ? ' selected' : '') + '>Proses</option>' +
        '<option value="Selesai"' + (f.status === 'Selesai' ? ' selected' : '') + '>Selesai</option>' +
      '</select>' +
    '</div>' +

    '<div id="checklistListArea">' + buildChecklistListHtml() + '</div>'
  );
}

function onChecklistFilterChange(key, value) {
  APP_STATE.filters.checklist[key] = value;
  const sumEl = document.getElementById('checklistSummaryArea');
  const listEl = document.getElementById('checklistListArea');
  if (sumEl) sumEl.innerHTML = buildChecklistSummaryHtml();
  if (listEl) listEl.innerHTML = buildChecklistListHtml();
}

function getFilteredChecklist() {
  const f = APP_STATE.filters.checklist;
  const q = (f.search || '').trim().toLowerCase();
  return getActiveRecords(APP_STATE.data.checklist).filter(function (c) {
    if (f.tahap !== 'ALL' && c.tahap !== f.tahap) return false;
    if (f.status !== 'ALL' && c.status !== f.status) return false;
    if (q) {
      const hay = (c.namaTugas + ' ' + c.tahap + ' ' + c.penanggungJawab + ' ' + c.catatan).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function buildChecklistSummaryHtml() {
  const ro = isReadOnlyMode();
  const all = getActiveRecords(APP_STATE.data.checklist);
  const done = all.filter(function (c) { return c.status === 'Selesai'; }).length;
  const proses = all.filter(function (c) { return c.status === 'Proses'; }).length;
  const belum = all.length - done - proses;
  const pct = all.length > 0 ? Math.round((done / all.length) * 100) : 0;

  return (
    '<div class="card mb-3">' +
      '<div class="progress-meta">' +
        '<span>Total Progres Administrasi &amp; KUA: <strong class="text-green">' + formatNumber(done) + ' Selesai</strong> &bull; <strong class="text-gold">' + formatNumber(proses) + ' Proses</strong> &bull; <strong class="text-red">' + formatNumber(belum) + ' Belum</strong></span>' +
        '<strong>' + pct + '%</strong>' +
      '</div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      (ro ? '' : '<div class="form-hint mt-1">Tips: Klik lencana status pada tiap baris untuk mengubah cepat (Belum → Proses → Selesai).</div>') +
    '</div>'
  );
}

function buildChecklistListHtml() {
  const ro = isReadOnlyMode();
  const list = getFilteredChecklist();
  if (!list.length) {
    return '<div class="card empty-state"><div class="empty-icon">📋</div><div class="fw-bold">Tidak ada checklist aktif yang cocok</div></div>';
  }

  const badgeForChk = function (c) {
    const cls = c.status === 'Selesai' ? 'badge-green' : (c.status === 'Proses' ? 'badge-amber' : 'badge-red');
    const ico = c.status === 'Selesai' ? '✓ ' : (c.status === 'Proses' ? '◐ ' : '✕ ');
    if (ro) {
      return '<span class="badge ' + cls + '">' + ico + escapeHtml(c.status) + '</span>';
    }
    return (
      '<button type="button" class="badge status-toggle-btn ' + cls + '" ' +
        'onclick="quickCycleChecklistStatus(\'' + escapeHtml(c.id) + '\', \'' + escapeHtml(c.status) + '\')" ' +
        'title="Klik untuk ganti status (Belum → Proses → Selesai)">' +
        ico + escapeHtml(c.status) +
      '</button>'
    );
  };

  const rowsHtml = list.map(function (c) {
    const isDone = c.status === 'Selesai';
    return (
      '<tr class="' + (isDone ? 'row-bought' : '') + '">' +
        '<td><span class="badge badge-sage">' + escapeHtml(c.tahap) + '</span></td>' +
        '<td>' +
          '<div class="item-main-title" style="' + (isDone ? 'text-decoration:line-through;opacity:0.75;' : '') + '">' + escapeHtml(c.namaTugas) + '</div>' +
          (c.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(c.catatan) + '</div>' : '') +
        '</td>' +
        '<td>' + escapeHtml(c.penanggungJawab) + '</td>' +
        '<td>' +
          '<div>' + (c.targetSelesai ? escapeHtml(c.targetSelesai) : '<span class="text-muted">-</span>') + '</div>' +
          (c.targetSelesai ? '<div class="mt-1">' + renderDurationBadge(c.targetSelesai, isDone) + '</div>' : '') +
        '</td>' +
        '<td>' + badgeForChk(c) + '</td>' +
        '<td>' + (isDone && c.tanggalSelesai ? '<span class="text-green fw-semi">' + escapeHtml(c.tanggalSelesai) + '</span>' : '<span class="text-muted">-</span>') + '</td>' +
        (ro ? '' :
          '<td>' +
            '<div class="action-group">' +
              '<button type="button" class="btn btn-secondary btn-sm" onclick="openChecklistModal(\'' + escapeHtml(c.id) + '\')" title="Edit">✏️</button>' +
              '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'checklist\', \'' + escapeHtml(c.id) + '\')" title="Arsipkan">📦</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'checklist\', \'' + escapeHtml(c.id) + '\')" title="Hapus permanen">🗑️</button>' +
            '</div>' +
          '</td>') +
      '</tr>'
    );
  }).join('');

  const cardsHtml = list.map(function (c) {
    const isDone = c.status === 'Selesai';
    const tone = isDone ? 'status-green' : (c.status === 'Proses' ? 'status-amber' : 'status-red');
    const footerHtml = ro
      ? (c.targetSelesai
          ? '<div class="m-card-foot"><div>' + renderDurationBadge(c.targetSelesai, isDone) + '</div></div>'
          : '')
      : '<div class="m-card-foot">' +
          '<div>' + (c.targetSelesai ? renderDurationBadge(c.targetSelesai, isDone) : '') + '</div>' +
          '<div class="action-group">' +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="openChecklistModal(\'' + escapeHtml(c.id) + '\')">✏️ Edit</button>' +
            '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'checklist\', \'' + escapeHtml(c.id) + '\')">📦 Arsip</button>' +
            '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'checklist\', \'' + escapeHtml(c.id) + '\')">🗑️</button>' +
          '</div>' +
        '</div>';

    return (
      '<div class="m-card ' + tone + '">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' + escapeHtml(c.namaTugas) + '</div>' +
            '<div class="item-sub-meta">' + escapeHtml(c.tahap) + ' &bull; PJ: ' + escapeHtml(c.penanggungJawab) + '</div>' +
          '</div>' +
          badgeForChk(c) +
        '</div>' +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">Target Selesai</span><span class="m-meta-val">' + (c.targetSelesai ? escapeHtml(c.targetSelesai) : '-') + '</span></div>' +
          '<div><span class="m-meta-label">Tanggal Selesai</span><span class="m-meta-val">' + (isDone && c.tanggalSelesai ? escapeHtml(c.tanggalSelesai) : '-') + '</span></div>' +
        '</div>' +
        (c.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(c.catatan) + '</div>' : '') +
        footerHtml +
      '</div>'
    );
  }).join('');

  return (
    '<section class="group-section">' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Tahap</th><th>Nama Tugas / Dokumen</th><th>PJ</th>' +
            '<th>Target Selesai</th><th>Status</th><th>Tgl Selesai</th>' +
            (ro ? '' : '<th>Aksi</th>') +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
    '</section>'
  );
}

/* ==========================================================================
   7. MODUL 6: TAMU, ANTREAN ACC ORANG TUA, PAGINASI & CATERING
   ========================================================================== */
function renderAdminProposalsSection() {
  const ro = isReadOnlyMode();
  const allPrg = (APP_STATE.data && APP_STATE.data.pengajuanTamu) ? APP_STATE.data.pengajuanTamu.slice() : [];
  if (!allPrg.length) return '';

  allPrg.sort(function (a, b) {
    const orderMap = { 'Menunggu ACC': 0, Disetujui: 1, Ditolak: 2 };
    const oa = orderMap[a.status] !== undefined ? orderMap[a.status] : 1;
    const ob = orderMap[b.status] !== undefined ? orderMap[b.status] : 1;
    if (oa !== ob) return oa - ob;
    return (b.rowOrder || 0) - (a.rowOrder || 0);
  });

  const pending = allPrg.filter(function (p) { return p.status === 'Menunggu ACC'; });
  const processed = allPrg.filter(function (p) { return p.status !== 'Menunggu ACC'; });
  const shownList = pending.concat(processed.slice(0, 6));

  const itemsHtml = shownList.map(function (p) {
    const isPending = p.status === 'Menunggu ACC';
    const itemCls = isPending ? 'is-pending' : (p.status === 'Disetujui' ? 'is-approved' : 'is-rejected');

    const actionsHtml = ro
      ? ''
      : (isPending
          ? '<div class="acc-queue-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="openReviewProposalModal(\'' + escapeHtml(p.id) + '\', \'approve\')">✅ ACC &amp; Masukkan</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="openReviewProposalModal(\'' + escapeHtml(p.id) + '\', \'reject\')">✕ Tolak</button>' +
            '</div>'
          : '<div class="acc-queue-actions">' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'pengajuan\', \'' + escapeHtml(p.id) + '\')" title="Hapus riwayat pengajuan">🗑️</button>' +
            '</div>');

    return (
      '<div class="acc-queue-item ' + itemCls + '">' +
        '<div class="acc-queue-info">' +
          '<div class="item-main-title">' +
            '<span>' + escapeHtml(p.namaKelompok) + '</span>' +
            renderProposalStatusBadge(p.status) +
            renderFaseBadge(p.fase) +
          '</div>' +
          '<div class="item-sub-meta">' +
            '👨‍👩‍👧 Pengaju: <strong>' + escapeHtml(p.pengaju) + '</strong> &bull; ' +
            escapeHtml(p.pihak) +
            (p.kategoriUndangan ? (' &bull; ' + escapeHtml(p.kategoriUndangan)) : '') +
            ' &bull; <strong>' + formatNumber(p.jumlahUndangan) + ' undangan</strong> (&sim;' + formatNumber(p.estimasiHadir) + ' org hadir)' +
            (p.waktuPengajuan ? (' &bull; 🕒 ' + escapeHtml(p.waktuPengajuan)) : '') +
          '</div>' +
          (p.catatan ? '<div class="item-sub-meta">📝 Catatan Ortu: ' + escapeHtml(p.catatan) + '</div>' : '') +
          (p.catatanAdmin ? '<div class="item-sub-meta" style="color:var(--sage-dark);font-weight:600;">💬 Catatan Admin: ' + escapeHtml(p.catatanAdmin) + (p.tanggalDiproses ? (' (' + escapeHtml(p.tanggalDiproses) + ')') : '') + '</div>' : '') +
        '</div>' +
        actionsHtml +
      '</div>'
    );
  }).join('');

  return (
    '<section class="acc-queue-card' + (pending.length === 0 ? ' all-clear' : '') + '">' +
      '<div class="card-title-row" style="margin-bottom:10px;">' +
        '<h3 class="card-title">' +
          '👨‍👩‍👧 Pengajuan Tamu dari Orang Tua ' +
          (pending.length > 0
            ? '<span class="badge badge-amber">' + formatNumber(pending.length) + ' Menunggu ACC</span>'
            : '<span class="badge badge-green">✓ Semua Sudah Diproses</span>') +
        '</h3>' +
        (ro ? '' : '<button type="button" class="btn btn-outline btn-sm" onclick="copyParentPortalLink()">🔗 Salin Link Portal Ortu</button>') +
      '</div>' +
      '<div class="acc-queue-list">' + itemsHtml + '</div>' +
      (processed.length > 6
        ? '<div class="form-hint mt-2">Menampilkan 6 riwayat terbaru yang sudah diproses (seluruh riwayat tercatat di tab Pengajuan_Tamu Spreadsheet).</div>'
        : '') +
    '</section>'
  );
}

function renderTamuPage() {
  const ro = isReadOnlyMode();
  const lamDone = isLamaranCompleted();
  const f = APP_STATE.filters.tamu;
  const allActiveTamu = getActiveRecords(APP_STATE.data.tamu);
  const lamaranOnlyCount = allActiveTamu.filter(function (t) { return t.fase === 'Lamaran'; }).length;

  const lamaran = computeCateringSummary('Lamaran');
  const nikah = computeCateringSummary('Pernikahan');

  const pihakList = [];
  (COMBO_PRESETS.tmuPihak || []).forEach(function (v) { if (pihakList.indexOf(v) === -1) pihakList.push(v); });
  collectUniqueValues(allActiveTamu, 'pihak').forEach(function (v) { if (pihakList.indexOf(v) === -1) pihakList.push(v); });
  let pihakOptions = '<option value="ALL">Semua Pihak</option>';
  pihakList.forEach(function (pName) {
    pihakOptions += '<option value="' + escapeHtml(pName) + '"' + (f.pihak === pName ? ' selected' : '') + '>' + escapeHtml(pName) + '</option>';
  });

  const katList = [];
  (COMBO_PRESETS.tmuKategori || []).forEach(function (v) { if (katList.indexOf(v) === -1) katList.push(v); });
  collectUniqueValues(allActiveTamu, 'kategoriUndangan').forEach(function (v) { if (katList.indexOf(v) === -1) katList.push(v); });
  let katOptions = '<option value="ALL">Semua Kategori Undangan</option>';
  katList.forEach(function (kName) {
    katOptions += '<option value="' + escapeHtml(kName) + '"' + (f.kategori === kName ? ' selected' : '') + '>' + escapeHtml(kName) + '</option>';
  });

  const renderCalcCard = function (c, isSage, isArchived) {
    const rasioID = formatDecimalID(c.rasio);
    const isPaket = c.mode === 'paket';
    const settingsKey = isSage ? 'catering_lamaran' : 'catering_pernikahan';
    const cardBorder = isPaket ? ' paket-border' : (isSage ? ' sage-border' : '');

    if (isPaket) {
      const hasQuota = c.paxPaket > 0;
      const isSafe = hasQuota && c.rekomPorsi <= c.paxPaket;
      const quotaBoxClass = !hasQuota ? '' : (isSafe ? 'safe-highlight' : 'danger-highlight');

      let statusBannerHtml = '';
      if (!hasQuota) {
        statusBannerHtml =
          '<div class="catering-status-alert is-neutral">' +
            '⚠️ Kuota pax paket catering belum diatur. Klik <strong>Ubah Mode / Paket</strong> untuk memasukkan biaya &amp; kuota pax paket.' +
          '</div>';
      } else if (isSafe) {
        statusBannerHtml =
          '<div class="catering-status-alert is-safe">' +
            '✅ <strong>Kuota Paket Cukup!</strong> Paket <strong>' + formatNumber(c.paxPaket) + ' pax</strong> mencukupi kebutuhan aman (' + formatNumber(c.rekomPorsi) + ' porsi) — masih ada cadangan <strong>+' + formatNumber(c.selisihPax) + ' pax</strong>.' +
          '</div>';
      } else {
        statusBannerHtml =
          '<div class="catering-status-alert is-over">' +
            '⚠️ <strong>Kurang ' + formatNumber(c.kurangPax) + ' pax</strong> dari rekomendasi porsi aman (' + formatNumber(c.rekomPorsi) + ' porsi vs kuota paket ' + formatNumber(c.paxPaket) + ' pax).' +
            (c.hargaTambahan > 0
              ? (' Estimasi tambahan: ' + formatNumber(c.kurangPax) + ' &times; ' + formatRupiah(c.hargaTambahan) + ' = <strong>' + formatRupiah(c.biayaTambahan) + '</strong>.')
              : ' Pertimbangkan upgrade kuota pax atau isi harga tambahan/pax di Pengaturan.') +
          '</div>';
      }

      return (
        '<div class="catering-card' + cardBorder + (isArchived ? ' is-archived' : '') + '">' +
          '<div class="card-title-row" style="margin-bottom:6px;">' +
            '<h3 class="card-title">' +
              (isSage ? '💐 Catering — Lamaran' : '💍 Catering — Pernikahan') +
              ' <span class="badge badge-paket">📦 Paketan</span>' +
              (isArchived ? ' <span class="badge badge-green">✓ Selesai</span>' : '') +
            '</h3>' +
            (ro ? '' : '<button type="button" class="btn btn-outline btn-sm" onclick="openSettingsModal(\'' + settingsKey + '\')">⚙️ Ubah Mode / Paket</button>') +
          '</div>' +
          '<div class="calc-formula-note paket-note">' +
            (c.namaPaket ? '<strong>📦 ' + escapeHtml(c.namaPaket) + '</strong><br>' : '<strong>📦 Mode Paketan Catering (Biaya &amp; Pax Tetap)</strong><br>') +
            'Biaya Paket: <strong>' + formatRupiah(c.biayaPaket) + '</strong> untuk <strong>' + formatNumber(c.paxPaket) + ' pax</strong>' +
            (c.paxPaket > 0 ? ' (rata-rata ' + formatRupiah(c.hargaEfektifPerPax) + '/pax)' : '') +
            (c.hargaTambahan > 0 ? ' &bull; Tambahan: ' + formatRupiah(c.hargaTambahan) + '/pax' : '') +
          '</div>' +
          '<div class="calc-metrics">' +
            '<div class="calc-box">' +
              '<div class="calc-box-label">Perkiraan Tamu Hadir</div>' +
              '<div class="calc-box-val">' + formatNumber(c.totalHadir) + ' org</div>' +
              '<div class="kpi-sub">' + formatNumber(c.totalUndangan) + ' undangan (' + formatNumber(c.jumlahKelompok) + ' kelompok' + (c.bothCount > 0 ? ', ' + formatNumber(c.bothCount) + ' gabungan' : '') + ')</div>' +
            '</div>' +
            '<div class="calc-box highlight">' +
              '<div class="calc-box-label">Kebutuhan Porsi Aman</div>' +
              '<div class="calc-box-val">' + formatNumber(c.rekomPorsi) + ' porsi</div>' +
              '<div class="kpi-sub">Tamu hadir &times; ' + rasioID + ' (cadangan)</div>' +
            '</div>' +
            '<div class="calc-box ' + quotaBoxClass + '">' +
              '<div class="calc-box-label">Kuota Paket Catering</div>' +
              '<div class="calc-box-val">' + formatNumber(c.paxPaket) + ' pax</div>' +
              '<div class="kpi-sub">' + (!hasQuota ? 'Belum diisi' : (isSafe ? ('Surplus +' + formatNumber(c.selisihPax) + ' pax ✓') : ('Kurang ' + formatNumber(c.kurangPax) + ' pax'))) + '</div>' +
            '</div>' +
            '<div class="calc-box paket-highlight">' +
              '<div class="calc-box-label">Total Estimasi Biaya</div>' +
              '<div class="calc-box-val" style="color:var(--paket-text);">' + formatRupiah(c.estimasiBiaya) + '</div>' +
              '<div class="kpi-sub">' + (c.biayaTambahan > 0 ? ('Paket + ' + formatRupiah(c.biayaTambahan) + ' tambahan') : 'Sesuai harga 1 paket tetap') + '</div>' +
            '</div>' +
          '</div>' +
          statusBannerHtml +
        '</div>'
      );
    }

    return (
      '<div class="catering-card' + cardBorder + (isArchived ? ' is-archived' : '') + '">' +
        '<div class="card-title-row" style="margin-bottom:6px;">' +
          '<h3 class="card-title">' +
            (isSage ? '💐 Catering — Lamaran' : '💍 Catering — Pernikahan') +
            ' <span class="badge badge-sage">🍽️ Per Porsi</span>' +
            (isArchived ? ' <span class="badge badge-green">✓ Selesai</span>' : '') +
          '</h3>' +
          (ro ? '' : '<button type="button" class="btn btn-outline btn-sm" onclick="openSettingsModal(\'' + settingsKey + '\')">⚙️ Ubah Mode / Harga</button>') +
        '</div>' +
        '<div class="calc-formula-note">' +
          '<strong>Cara Hitung Otomatis (Mode Satuan Per Porsi):</strong><br>' +
          '1) <em>Perkiraan Tamu Hadir</em> = Jumlah Undangan &times; Perkiraan Orang per Undangan<br>' +
          '2) <em>Rekomendasi Porsi Catering</em> = Perkiraan Tamu Hadir &times; <strong>' + rasioID + '</strong> (kelipatan cadangan)<br>' +
          '3) <em>Estimasi Biaya Catering</em> = Rekomendasi Porsi &times; <strong>' + formatRupiah(c.hargaPorsi) + '</strong> / porsi' +
        '</div>' +
        '<div class="calc-metrics">' +
          '<div class="calc-box">' +
            '<div class="calc-box-label">Total Undangan</div>' +
            '<div class="calc-box-val">' + formatNumber(c.totalUndangan) + '</div>' +
            '<div class="kpi-sub">Dari ' + formatNumber(c.jumlahKelompok) + ' kelompok' + (c.bothCount > 0 ? ' (' + formatNumber(c.bothCount) + ' gabungan)' : '') + '</div>' +
          '</div>' +
          '<div class="calc-box">' +
            '<div class="calc-box-label">Perkiraan Tamu Hadir</div>' +
            '<div class="calc-box-val">' + formatNumber(c.totalHadir) + ' org</div>' +
            '<div class="kpi-sub">Perkiraan jumlah orang datang</div>' +
          '</div>' +
          '<div class="calc-box highlight">' +
            '<div class="calc-box-label">Rekomendasi Porsi Catering</div>' +
            '<div class="calc-box-val">' + formatNumber(c.rekomPorsi) + ' porsi</div>' +
            '<div class="kpi-sub">Tamu hadir &times; ' + rasioID + ' (termasuk cadangan)</div>' +
          '</div>' +
          '<div class="calc-box gold-highlight">' +
            '<div class="calc-box-label">Estimasi Biaya Catering</div>' +
            '<div class="calc-box-val" style="color:var(--gold-dark);">' + formatRupiah(c.estimasiBiaya) + '</div>' +
            '<div class="kpi-sub">@ ' + formatRupiah(c.hargaPorsi) + ' / porsi</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  };

  const headerActions = ro
    ? ''
    : '<div class="header-btns">' +
        '<button type="button" class="btn btn-outline" onclick="openSettingsModal(\'catering_pernikahan\')">⚙️ Mode &amp; Paketan Catering</button>' +
        '<button type="button" class="btn btn-primary" onclick="openTamuModal()">➕ Tambah Tamu (1–5 Baris)</button>' +
      '</div>';

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">👥 Estimasi Tamu &amp; Kalkulator Catering</h2>' +
        '<p class="page-desc">Kelola tamu undangan, ACC pengajuan dari orang tua, tampilan per 5/10/semua list, serta catering satuan/paketan.</p>' +
      '</div>' +
      headerActions +
    '</div>' +

    renderPhaseInfoStrip('tamu', f.fase, lamaranOnlyCount) +
    renderAdminProposalsSection() +

    '<div class="catering-grid">' +
      renderCalcCard(lamaran, true, lamDone) +
      renderCalcCard(nikah, false, false) +
    '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari nama tamu/kelompok, pihak, kategori, atau catatan..." value="' + escapeHtml(f.search) + '" oninput="onTamuFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onTamuFilterChange(\'fase\', this.value)">' + buildTamuPhaseFilterOptions(f.fase) + '</select>' +
      '<select class="form-control filter-select" onchange="onTamuFilterChange(\'pihak\', this.value)">' + pihakOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onTamuFilterChange(\'kategori\', this.value)">' + katOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onTamuFilterChange(\'sort\', this.value)" title="Urutan daftar tamu">' +
        '<option value="newest"' + (f.sort === 'newest' ? ' selected' : '') + '>Urutan: Terbaru Masuk</option>' +
        '<option value="oldest"' + (f.sort === 'oldest' ? ' selected' : '') + '>Urutan: Terlama Masuk</option>' +
        '<option value="nama_asc"' + (f.sort === 'nama_asc' ? ' selected' : '') + '>Urutan: Nama (A–Z)</option>' +
      '</select>' +
      '<select class="form-control filter-select" onchange="onTamuFilterChange(\'pageSize\', this.value)" title="Jumlah baris yang ditampilkan per halaman">' +
        '<option value="5"' + (String(f.pageSize) === '5' ? ' selected' : '') + '>Tampilkan: 5 list</option>' +
        '<option value="10"' + (String(f.pageSize) === '10' ? ' selected' : '') + '>Tampilkan: 10 list</option>' +
        '<option value="25"' + (String(f.pageSize) === '25' ? ' selected' : '') + '>Tampilkan: 25 list</option>' +
        '<option value="50"' + (String(f.pageSize) === '50' ? ' selected' : '') + '>Tampilkan: 50 list</option>' +
        '<option value="ALL"' + (String(f.pageSize) === 'ALL' ? ' selected' : '') + '>Tampilkan: Semua</option>' +
      '</select>' +
    '</div>' +

    '<div id="tamuListArea">' + buildTamuListHtml() + '</div>'
  );
}

function onTamuFilterChange(key, value) {
  APP_STATE.filters.tamu[key] = value;
  APP_STATE.filters.tamu.page = 1;
  if (key === 'fase') {
    renderActiveView();
    return;
  }
  const listEl = document.getElementById('tamuListArea');
  if (listEl) listEl.innerHTML = buildTamuListHtml();
}

function setTamuPage(nextPage) {
  APP_STATE.filters.tamu.page = Math.max(1, parseInt(nextPage, 10) || 1);
  const listEl = document.getElementById('tamuListArea');
  if (listEl) {
    listEl.innerHTML = buildTamuListHtml();
    listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function toggleTamuShowAll() {
  const cur = String(APP_STATE.filters.tamu.pageSize || '10');
  APP_STATE.filters.tamu.pageSize = (cur === 'ALL') ? '10' : 'ALL';
  APP_STATE.filters.tamu.page = 1;
  renderActiveView();
}

function getFilteredTamu() {
  const f = APP_STATE.filters.tamu;
  const q = (f.search || '').trim().toLowerCase();
  const list = getActiveRecords(APP_STATE.data.tamu).filter(function (t) {
    if (!matchesTamuPhaseFilter(t.fase, f.fase)) return false;
    if (f.pihak !== 'ALL' && t.pihak !== f.pihak) return false;
    if (f.kategori !== 'ALL' && (t.kategoriUndangan || '') !== f.kategori) return false;
    if (q) {
      const hay = (t.namaKelompok + ' ' + t.pihak + ' ' + (t.kategoriUndangan || '') + ' ' + t.fase + ' ' + t.catatan).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  if (f.sort === 'nama_asc') {
    list.sort(function (a, b) { return a.namaKelompok.localeCompare(b.namaKelompok); });
  } else if (f.sort === 'oldest') {
    list.sort(function (a, b) { return (a.rowOrder || 0) - (b.rowOrder || 0); });
  } else {
    list.sort(function (a, b) { return (b.rowOrder || 0) - (a.rowOrder || 0); });
  }
  return list;
}

function buildTamuListHtml() {
  const ro = isReadOnlyMode();
  const f = APP_STATE.filters.tamu;
  const allList = getFilteredTamu();
  if (!allList.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">👥</div>' +
        '<div class="fw-bold">Belum ada daftar kelompok tamu aktif untuk filter ini</div>' +
        (ro ? '' : '<p class="text-muted mt-1">Klik <strong>Tambah Tamu (1–5 Baris)</strong> untuk memasukkan daftar undangan per pihak dan kategori.</p>') +
      '</div>'
    );
  }

  const totalItems = allList.length;
  const sumUndangan = allList.reduce(function (s, t) { return s + (Number(t.jumlahUndangan) || 0); }, 0);
  const sumHadir = allList.reduce(function (s, t) { return s + (Number(t.estimasiHadir) || 0); }, 0);

  const isShowAll = String(f.pageSize) === 'ALL';
  const perPage = isShowAll ? totalItems : Math.max(1, parseInt(f.pageSize, 10) || 10);
  const totalPages = isShowAll ? 1 : Math.max(1, Math.ceil(totalItems / perPage));
  let curPage = Math.max(1, Math.min(totalPages, parseInt(f.page, 10) || 1));
  APP_STATE.filters.tamu.page = curPage;

  const startIdx = isShowAll ? 0 : (curPage - 1) * perPage;
  const endIdx = isShowAll ? totalItems : Math.min(totalItems, startIdx + perPage);
  const pageList = allList.slice(startIdx, endIdx);

  const rowsHtml = pageList.map(function (t) {
    const katBadge = t.kategoriUndangan
      ? '<span class="badge badge-sage">' + escapeHtml(t.kategoriUndangan) + '</span>'
      : '<span class="text-muted" style="font-size:12px;">-</span>';
    return (
      '<tr>' +
        '<td>' + renderFaseBadge(t.fase) + '</td>' +
        '<td>' +
          '<div class="fw-semi">' + escapeHtml(t.pihak) + '</div>' +
          '<div class="mt-1">' + katBadge + '</div>' +
        '</td>' +
        '<td>' +
          '<div class="item-main-title">' + escapeHtml(t.namaKelompok) + '</div>' +
          (t.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(t.catatan) + '</div>' : '') +
        '</td>' +
        '<td class="text-right fw-semi">' + formatNumber(t.jumlahUndangan) + '</td>' +
        '<td class="text-right">' + formatDecimalID(t.asumsiPerUndangan) + ' org</td>' +
        '<td class="text-right fw-bold text-green">' + formatNumber(t.estimasiHadir) + ' org</td>' +
        (ro ? '' :
          '<td>' +
            '<div class="action-group">' +
              '<button type="button" class="btn btn-secondary btn-sm" onclick="openTamuModal(\'' + escapeHtml(t.id) + '\')" title="Edit">✏️</button>' +
              '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'tamu\', \'' + escapeHtml(t.id) + '\')" title="Arsipkan (keluarkan dari hitungan catering)">📦</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'tamu\', \'' + escapeHtml(t.id) + '\')" title="Hapus permanen">🗑️</button>' +
            '</div>' +
          '</td>') +
      '</tr>'
    );
  }).join('');

  const cardsHtml = pageList.map(function (t) {
    const footerHtml = ro
      ? '<div class="m-card-foot"><span class="text-muted" style="font-size:11.5px;">Hitungan: ' + formatNumber(t.jumlahUndangan) + ' undangan &times; ' + formatDecimalID(t.asumsiPerUndangan) + ' org</span></div>'
      : '<div class="m-card-foot">' +
          '<span class="text-muted" style="font-size:11.5px;">' + formatNumber(t.jumlahUndangan) + ' undangan &times; ' + formatDecimalID(t.asumsiPerUndangan) + ' org</span>' +
          '<div class="action-group">' +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="openTamuModal(\'' + escapeHtml(t.id) + '\')">✏️ Edit</button>' +
            '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'tamu\', \'' + escapeHtml(t.id) + '\')">📦 Arsip</button>' +
            '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'tamu\', \'' + escapeHtml(t.id) + '\')">🗑️</button>' +
          '</div>' +
        '</div>';

    return (
      '<div class="m-card status-green">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' + escapeHtml(t.namaKelompok) + '</div>' +
            '<div class="item-sub-meta">' +
              escapeHtml(t.pihak) +
              (t.kategoriUndangan ? ' &bull; <strong>' + escapeHtml(t.kategoriUndangan) + '</strong>' : '') +
            '</div>' +
          '</div>' +
          renderFaseBadge(t.fase) +
        '</div>' +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">Jumlah Undangan</span><span class="m-meta-val">' + formatNumber(t.jumlahUndangan) + '</span></div>' +
          '<div><span class="m-meta-label">Orang / Undangan</span><span class="m-meta-val">' + formatDecimalID(t.asumsiPerUndangan) + ' orang</span></div>' +
          '<div style="grid-column:span 2;"><span class="m-meta-label">Perkiraan Tamu Hadir</span><span class="m-meta-val text-green">' + formatNumber(t.estimasiHadir) + ' orang</span></div>' +
        '</div>' +
        (t.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(t.catatan) + '</div>' : '') +
        footerHtml +
      '</div>'
    );
  }).join('');

  const paginationBarHtml =
    '<div class="pagination-bar">' +
      '<div class="pagination-info">' +
        (isShowAll
          ? ('Menampilkan <strong>seluruh ' + formatNumber(totalItems) + ' daftar tamu</strong> tanpa pemotongan halaman.')
          : ('Menampilkan <strong>' + formatNumber(startIdx + 1) + '–' + formatNumber(endIdx) + '</strong> dari <strong>' + formatNumber(totalItems) + '</strong> kelompok tamu')) +
      '</div>' +
      '<div class="pagination-controls">' +
        (!isShowAll && totalPages > 1
          ? ('<button type="button" class="btn btn-outline btn-sm" ' + (curPage <= 1 ? 'disabled' : 'onclick="setTamuPage(' + (curPage - 1) + ')"') + '>← Sebelumnya</button>' +
             '<span class="pagination-page-label">Hal. ' + curPage + ' / ' + totalPages + '</span>' +
             '<button type="button" class="btn btn-outline btn-sm" ' + (curPage >= totalPages ? 'disabled' : 'onclick="setTamuPage(' + (curPage + 1) + ')"') + '>Berikutnya →</button>')
          : '') +
        '<button type="button" class="btn btn-secondary btn-sm" onclick="toggleTamuShowAll()">' +
          (isShowAll ? '📄 Bagi Per 10 List' : '📋 Lihat Semua (' + formatNumber(totalItems) + ')') +
        '</button>' +
      '</div>' +
    '</div>';

  return (
    '<section class="group-section">' +
      '<div class="group-header">' +
        '<div class="group-title-left">' +
          '<span class="group-title">Daftar Kelompok Tamu (' + formatNumber(totalItems) + ')</span>' +
          (!isShowAll && totalItems > perPage ? '<span class="badge badge-sage">Hal. ' + curPage + '/' + totalPages + '</span>' : '<span class="badge badge-gold">Tampilan Menyeluruh</span>') +
        '</div>' +
        '<div class="group-subtotal">Total Filter: ' + formatNumber(sumUndangan) + ' Undangan &rarr; ' + formatNumber(sumHadir) + ' Perkiraan Hadir</div>' +
      '</div>' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Acara</th><th>Pihak &amp; Kategori</th><th>Nama Kelompok Tamu</th>' +
            '<th class="text-right">Undangan</th><th class="text-right">Orang / Undangan</th>' +
            '<th class="text-right">Perkiraan Hadir</th>' +
            (ro ? '' : '<th>Aksi</th>') +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
      paginationBarHtml +
    '</section>'
  );
}

/* ==========================================================================
   8. MODUL 7: TABUNGAN & SUMBER DANA (AKTIF + ARSIPKAN)
   ========================================================================== */
function renderTabunganPage() {
  const ro = isReadOnlyMode();
  const f = APP_STATE.filters.tabungan;
  const allActiveTabungan = getActiveRecords(APP_STATE.data.tabungan);
  const lamaranCount = allActiveTabungan.filter(function (t) { return t.fase === 'Lamaran'; }).length;

  const sumberList = [];
  (COMBO_PRESETS.tbgSumber || []).forEach(function (v) { if (sumberList.indexOf(v) === -1) sumberList.push(v); });
  collectUniqueValues(allActiveTabungan, 'sumberDana').forEach(function (v) { if (sumberList.indexOf(v) === -1) sumberList.push(v); });
  let sumberOptions = '<option value="ALL">Semua Sumber Dana</option>';
  sumberList.forEach(function (sName) {
    sumberOptions += '<option value="' + escapeHtml(sName) + '"' + (f.sumber === sName ? ' selected' : '') + '>' + escapeHtml(sName) + '</option>';
  });

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">💰 Tabungan &amp; Sumber Dana</h2>' +
        '<p class="page-desc">' +
          (ro
            ? 'Riwayat setoran dana aktif per fase dan perbandingannya terhadap kebutuhan barang, vendor, & treatment.'
            : 'Catat setoran tabungan rutin per fase (Lamaran / Pernikahan) dan bandingkan langsung dengan kebutuhan aktif.') +
        '</p>' +
      '</div>' +
      (ro ? '' : '<div class="header-btns"><button type="button" class="btn btn-primary" onclick="openTabunganModal()">➕ Tambah Setoran</button></div>') +
    '</div>' +

    renderPhaseInfoStrip('tabungan', f.fase, lamaranCount) +

    '<div id="tabunganSummaryArea">' + buildTabunganSummaryHtml() + '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari keterangan, sumber dana, atau rekening..." value="' + escapeHtml(f.search) + '" oninput="onTabunganFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onTabunganFilterChange(\'fase\', this.value)">' + buildPhaseFilterOptions(f.fase) + '</select>' +
      '<select class="form-control filter-select" onchange="onTabunganFilterChange(\'sumber\', this.value)">' + sumberOptions + '</select>' +
    '</div>' +

    '<div id="tabunganListArea">' + buildTabunganListHtml() + '</div>'
  );
}

function onTabunganFilterChange(key, value) {
  APP_STATE.filters.tabungan[key] = value;
  if (key === 'fase') {
    renderActiveView();
    return;
  }
  const sumEl = document.getElementById('tabunganSummaryArea');
  const listEl = document.getElementById('tabunganListArea');
  if (sumEl) sumEl.innerHTML = buildTabunganSummaryHtml();
  if (listEl) listEl.innerHTML = buildTabunganListHtml();
}

function getFilteredTabungan() {
  const f = APP_STATE.filters.tabungan;
  const q = (f.search || '').trim().toLowerCase();
  const list = getActiveRecords(APP_STATE.data.tabungan).filter(function (t) {
    if (!matchesPhaseFilter(t.fase, f.fase)) return false;
    if (f.sumber !== 'ALL' && t.sumberDana !== f.sumber) return false;
    if (q) {
      const hay = (t.keterangan + ' ' + t.sumberDana + ' ' + t.metode + ' ' + t.tanggalSetor + ' ' + t.fase).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  list.sort(function (a, b) {
    const da = parseDDMMYYYY(a.tanggalSetor);
    const db = parseDDMMYYYY(b.tanggalSetor);
    return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
  });
  return list;
}

function buildTabunganSummaryHtml() {
  const f = APP_STATE.filters.tabungan;
  const stats = computeFinancialStatsForPhase(f.fase);
  const grand = computeFinancialStatsForPhase('ALL');
  const tabunganPhaseList = getActiveRecords(APP_STATE.data.tabungan).filter(function (t) { return matchesPhaseFilter(t.fase, f.fase); });

  const scopeLabel = f.fase === 'Lamaran'
    ? 'Fase Lamaran'
    : (f.fase === 'Pernikahan' || (f.fase === 'ACTIVE' && isLamaranCompleted()))
      ? 'Fase Pernikahan'
      : 'Keseluruhan';

  const bySource = {};
  tabunganPhaseList.forEach(function (t) {
    const k = t.sumberDana || 'Lainnya';
    bySource[k] = (bySource[k] || 0) + (Number(t.nominal) || 0);
  });
  const sourceBadges = Object.keys(bySource).map(function (k) {
    return '<span class="badge badge-sage">' + escapeHtml(k) + ': ' + formatRupiah(bySource[k]) + '</span>';
  }).join(' ');

  return (
    '<div class="kpi-grid">' +
      '<div class="kpi-card accent-green">' +
        '<span class="kpi-label">Dana Terkumpul (' + scopeLabel + ')</span>' +
        '<div class="kpi-value text-green">' + formatRupiah(stats.totalTabungan) + '</div>' +
        '<div class="kpi-sub">Dari ' + formatNumber(stats.tabunganCount) + ' setoran &bull; Total semua fase: <strong>' + formatRupiah(grand.totalTabungan) + '</strong></div>' +
      '</div>' +
      '<div class="kpi-card accent-sage">' +
        '<span class="kpi-label">Kebutuhan Aktif (' + scopeLabel + ')</span>' +
        '<div class="kpi-value">' + formatRupiah(stats.totalKebutuhan) + '</div>' +
        '<div class="kpi-sub">Barang ' + formatRupiah(stats.brgTotalNom) + ' + Vendor ' + formatRupiah(stats.vndTotal) + ' + Treatment ' + formatRupiah(stats.trtTotalNom) + '</div>' +
      '</div>' +
      '<div class="kpi-card ' + (stats.selisihDana >= 0 ? 'accent-green' : 'accent-red') + '">' +
        '<span class="kpi-label">Selisih Dana (' + scopeLabel + ')</span>' +
        '<div class="kpi-value ' + (stats.selisihDana >= 0 ? 'text-green' : 'text-red') + '">' + (stats.selisihDana >= 0 ? '+' : '-') + formatRupiah(Math.abs(stats.selisihDana)) + '</div>' +
        '<div class="kpi-sub">' + (stats.selisihDana >= 0 ? 'Dana mencukupi estimasi kebutuhan' : 'Masih perlu tambahan dana') + '</div>' +
      '</div>' +
      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Kesiapan Dana (' + scopeLabel + ')</span>' +
        '<div class="kpi-value">' + stats.danaPct + '%</div>' +
        '<div class="progress-track mt-1"><div class="progress-fill gold" style="width:' + stats.danaPct + '%;"></div></div>' +
      '</div>' +
    '</div>' +
    (sourceBadges
      ? '<div class="card mb-3" style="padding:12px 16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><strong style="font-size:12.5px;color:var(--text-muted);">Rincian Sumber (' + scopeLabel + '):</strong> ' + sourceBadges + '</div>'
      : '')
  );
}

function buildTabunganListHtml() {
  const ro = isReadOnlyMode();
  const list = getFilteredTabungan();
  if (!list.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">💰</div>' +
        '<div class="fw-bold">Belum ada catatan tabungan aktif untuk filter ini</div>' +
        (ro ? '' : '<p class="text-muted mt-1">Klik <strong>Tambah Setoran</strong> untuk mulai mencatat dana yang terkumpul.</p>') +
      '</div>'
    );
  }

  const subNom = list.reduce(function (s, t) { return s + (Number(t.nominal) || 0); }, 0);

  const rowsHtml = list.map(function (t) {
    return (
      '<tr>' +
        '<td class="fw-semi" style="white-space:nowrap;">' + escapeHtml(t.tanggalSetor) + '</td>' +
        '<td>' + renderFaseBadge(t.fase) + '</td>' +
        '<td><span class="badge badge-sage">' + escapeHtml(t.sumberDana) + '</span></td>' +
        '<td class="item-main-title">' + escapeHtml(t.keterangan) + '</td>' +
        '<td>' + (t.metode ? escapeHtml(t.metode) : '<span class="text-muted">-</span>') + '</td>' +
        '<td class="text-right fw-bold text-green" style="white-space:nowrap;">' + formatRupiah(t.nominal) + '</td>' +
        (ro ? '' :
          '<td>' +
            '<div class="action-group">' +
              '<button type="button" class="btn btn-secondary btn-sm" onclick="openTabunganModal(\'' + escapeHtml(t.id) + '\')" title="Edit">✏️</button>' +
              '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'tabungan\', \'' + escapeHtml(t.id) + '\')" title="Arsipkan">📦</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'tabungan\', \'' + escapeHtml(t.id) + '\')" title="Hapus permanen">🗑️</button>' +
            '</div>' +
          '</td>') +
      '</tr>'
    );
  }).join('');

  const cardsHtml = list.map(function (t) {
    const footerHtml = ro
      ? '<div class="m-card-foot">' + renderFaseBadge(t.fase) + '<span class="badge badge-sage">' + escapeHtml(t.sumberDana) + '</span></div>'
      : '<div class="m-card-foot">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + renderFaseBadge(t.fase) + '<span class="badge badge-sage">' + escapeHtml(t.sumberDana) + '</span></div>' +
          '<div class="action-group">' +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="openTabunganModal(\'' + escapeHtml(t.id) + '\')">✏️ Edit</button>' +
            '<button type="button" class="btn btn-archive btn-sm" onclick="requestArchiveById(\'tabungan\', \'' + escapeHtml(t.id) + '\')">📦 Arsip</button>' +
            '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'tabungan\', \'' + escapeHtml(t.id) + '\')">🗑️</button>' +
          '</div>' +
        '</div>';

    return (
      '<div class="m-card status-green">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' + escapeHtml(t.keterangan) + '</div>' +
            '<div class="item-sub-meta">📅 ' + escapeHtml(t.tanggalSetor) + ' &bull; ' + escapeHtml(t.fase) + ' &bull; ' + escapeHtml(t.sumberDana) + '</div>' +
          '</div>' +
          '<div class="fw-bold text-green">' + formatRupiah(t.nominal) + '</div>' +
        '</div>' +
        (t.metode ? '<div class="item-sub-meta">🏦 Disimpan di: ' + escapeHtml(t.metode) + '</div>' : '') +
        footerHtml +
      '</div>'
    );
  }).join('');

  return (
    '<section class="group-section">' +
      '<div class="group-header">' +
        '<div class="group-title-left"><span class="group-title">Riwayat Setoran Dana (' + formatNumber(list.length) + ')</span></div>' +
        '<div class="group-subtotal">Subtotal: ' + formatRupiah(subNom) + '</div>' +
      '</div>' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Tanggal (DD/MM/YYYY)</th><th>Fase</th><th>Sumber Dana</th><th>Keterangan</th>' +
            '<th>Rekening / Metode</th><th class="text-right">Nominal (IDR)</th>' +
            (ro ? '' : '<th>Aksi</th>') +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
    '</section>'
  );
}

/* ==========================================================================
   9. MODUL 8: PUSAT ARSIP TERPADU (LINTAS SELURUH MODUL)
   ========================================================================== */
function buildUnifiedArchivedEntries() {
  const d = APP_STATE.data || {};
  const entries = [];

  getArchivedRecords(d.barang).forEach(function (b) {
    entries.push({
      entityType: 'barang',
      moduleLabel: '🛍️ Belanja Barang',
      id: b.id,
      title: b.namaBarang,
      fase: b.fase,
      subtitle: b.kategori + (b.merk ? ' • Merk: ' + b.merk : '') + ' • Status: ' + b.statusBeli,
      catatan: b.catatan || '',
      isPaket: b.isPaket,
      isiPaket: b.isiPaket,
      paketUnit: 'item',
      hasNominal: true,
      nominal: Number(b.harga) || 0,
      nominalNote: b.isPaket ? 'Harga 1 Paket' : 'Harga Barang',
      hasFoto: Boolean(b.hasFoto),
      tanggalArsip: b.tanggalArsip || '',
      alasanArsip: b.alasanArsip || ''
    });
  });

  getArchivedRecords(d.vendor).forEach(function (v) {
    entries.push({
      entityType: 'vendor',
      moduleLabel: '🏛️ Vendor & Acara',
      id: v.id,
      title: v.namaVendor,
      fase: v.fase,
      subtitle: v.kategoriVendor + ' • Status: ' + v.status + (v.sudahBayar > 0 ? ' • DP: ' + formatRupiah(v.sudahBayar) : ''),
      catatan: v.catatan || '',
      isPaket: v.isPaket,
      isiPaket: v.isiPaket,
      paketUnit: 'layanan',
      hasNominal: true,
      nominal: Number(v.totalBiaya) || 0,
      nominalNote: v.isPaket ? 'Total 1 Paket' : 'Total Biaya Vendor',
      hasFoto: false,
      tanggalArsip: v.tanggalArsip || '',
      alasanArsip: v.alasanArsip || ''
    });
  });

  getArchivedRecords(d.treatment).forEach(function (t) {
    entries.push({
      entityType: 'treatment',
      moduleLabel: '💆 Treatment',
      id: t.id,
      title: t.namaTreatment,
      fase: t.fase,
      subtitle: t.kategoriTreatment + ' • Untuk: ' + t.untukSiapa + (t.tempat ? ' • ' + t.tempat : '') + ' • Status: ' + t.status,
      catatan: t.catatan || '',
      isPaket: t.isPaket,
      isiPaket: t.isiPaket,
      paketUnit: 'perawatan',
      hasNominal: true,
      nominal: Number(t.biaya) || 0,
      nominalNote: t.isPaket ? 'Biaya 1 Paket' : 'Biaya Treatment',
      hasFoto: false,
      tanggalArsip: t.tanggalArsip || '',
      alasanArsip: t.alasanArsip || ''
    });
  });

  getArchivedRecords(d.checklist).forEach(function (c) {
    entries.push({
      entityType: 'checklist',
      moduleLabel: '📋 Checklist KUA',
      id: c.id,
      title: c.namaTugas,
      fase: '',
      subtitle: c.tahap + ' • PJ: ' + c.penanggungJawab + ' • Status: ' + c.status,
      catatan: c.catatan || '',
      isPaket: false,
      isiPaket: '',
      hasNominal: false,
      nominal: 0,
      nominalNote: 'Tugas / Berkas',
      hasFoto: false,
      tanggalArsip: c.tanggalArsip || '',
      alasanArsip: c.alasanArsip || ''
    });
  });

  getArchivedRecords(d.tamu).forEach(function (t) {
    entries.push({
      entityType: 'tamu',
      moduleLabel: '👥 Tamu & Catering',
      id: t.id,
      title: t.namaKelompok,
      fase: t.fase,
      subtitle: t.pihak + (t.kategoriUndangan ? ' • ' + t.kategoriUndangan : '') + ' • ' + formatNumber(t.jumlahUndangan) + ' undangan (~' + formatNumber(t.estimasiHadir) + ' org hadir)',
      catatan: t.catatan || '',
      isPaket: false,
      isiPaket: '',
      hasNominal: false,
      nominal: 0,
      nominalNote: formatNumber(t.jumlahUndangan) + ' und / ' + formatNumber(t.estimasiHadir) + ' org',
      hasFoto: false,
      tanggalArsip: t.tanggalArsip || '',
      alasanArsip: t.alasanArsip || ''
    });
  });

  getArchivedRecords(d.tabungan).forEach(function (t) {
    entries.push({
      entityType: 'tabungan',
      moduleLabel: '💰 Tabungan & Dana',
      id: t.id,
      title: t.keterangan,
      fase: t.fase,
      subtitle: 'Tgl Setor: ' + t.tanggalSetor + ' • Sumber: ' + t.sumberDana + (t.metode ? ' • ' + t.metode : ''),
      catatan: '',
      isPaket: false,
      isiPaket: '',
      hasNominal: true,
      nominal: Number(t.nominal) || 0,
      nominalNote: 'Setoran Tabungan',
      hasFoto: false,
      tanggalArsip: t.tanggalArsip || '',
      alasanArsip: t.alasanArsip || ''
    });
  });

  entries.sort(function (a, b) {
    const da = parseDDMMYYYY(a.tanggalArsip);
    const db = parseDDMMYYYY(b.tanggalArsip);
    return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
  });
  return entries;
}

function renderArsipPage() {
  const f = APP_STATE.filters.arsip;
  const stats = computeArchivedStats();

  return (
    '<div class="page-header">' +
      '<div>' +
        '<h2 class="page-title">📦 Pusat Arsip (Dipangkas / Tidak Jadi)</h2>' +
        '<p class="page-desc">Seluruh data yang Anda arsipkan dari semua modul tersimpan aman di sini tanpa masuk ke hitungan nominal utama. Anda dapat memulihkannya kapan saja.</p>' +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid">' +
      '<div class="kpi-card accent-archive">' +
        '<span class="kpi-label">Total Anggaran Diarsipkan</span>' +
        '<div class="kpi-value">' + formatRupiah(stats.totalKebutuhanDiarsipkan) + '</div>' +
        '<div class="kpi-sub">Barang ' + formatRupiah(stats.barang.nominal) + ' + Vendor ' + formatRupiah(stats.vendor.nominal) + ' + Treatment ' + formatRupiah(stats.treatment.nominal) + '</div>' +
      '</div>' +

      '<div class="kpi-card accent-sage">' +
        '<span class="kpi-label">Total Item Diarsipkan</span>' +
        '<div class="kpi-value">' + formatNumber(stats.totalCount) + ' data</div>' +
        '<div class="kpi-sub">Barang: ' + stats.barang.count + ' &bull; Vendor: ' + stats.vendor.count + ' &bull; Treatment: ' + stats.treatment.count + '</div>' +
      '</div>' +

      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Tamu &amp; Checklist Diarsipkan</span>' +
        '<div class="kpi-value">' + formatNumber(stats.tamu.undangan) + ' und</div>' +
        '<div class="kpi-sub">Tamu: ' + stats.tamu.count + ' klp (~' + formatNumber(stats.tamu.hadir) + ' org) &bull; Checklist: ' + stats.checklist.count + '</div>' +
      '</div>' +

      '<div class="kpi-card accent-green">' +
        '<span class="kpi-label">Tabungan Diarsipkan</span>' +
        '<div class="kpi-value">' + formatRupiah(stats.tabungan.nominal) + '</div>' +
        '<div class="kpi-sub">' + formatNumber(stats.tabungan.count) + ' catatan setoran diarsipkan</div>' +
      '</div>' +
    '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari nama item, alasan arsip, kategori, atau isi paket..." value="' + escapeHtml(f.search) + '" oninput="onArsipFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onArsipFilterChange(\'module\', this.value)">' +
        '<option value="ALL"' + (f.module === 'ALL' ? ' selected' : '') + '>Semua Modul (' + formatNumber(stats.totalCount) + ')</option>' +
        '<option value="barang"' + (f.module === 'barang' ? ' selected' : '') + '>🛍️ Belanja Barang (' + stats.barang.count + ')</option>' +
        '<option value="vendor"' + (f.module === 'vendor' ? ' selected' : '') + '>🏛️ Vendor &amp; Acara (' + stats.vendor.count + ')</option>' +
        '<option value="treatment"' + (f.module === 'treatment' ? ' selected' : '') + '>💆 Treatment (' + stats.treatment.count + ')</option>' +
        '<option value="checklist"' + (f.module === 'checklist' ? ' selected' : '') + '>📋 Checklist KUA (' + stats.checklist.count + ')</option>' +
        '<option value="tamu"' + (f.module === 'tamu' ? ' selected' : '') + '>👥 Tamu &amp; Catering (' + stats.tamu.count + ')</option>' +
        '<option value="tabungan"' + (f.module === 'tabungan' ? ' selected' : '') + '>💰 Tabungan &amp; Dana (' + stats.tabungan.count + ')</option>' +
      '</select>' +
    '</div>' +

    '<div id="arsipListArea">' + buildArsipListHtml() + '</div>'
  );
}

function onArsipFilterChange(key, value) {
  APP_STATE.filters.arsip[key] = value;
  const listEl = document.getElementById('arsipListArea');
  if (listEl) listEl.innerHTML = buildArsipListHtml();
}

function getFilteredArchivedEntries() {
  const f = APP_STATE.filters.arsip;
  const q = (f.search || '').trim().toLowerCase();
  return buildUnifiedArchivedEntries().filter(function (e) {
    if (f.module !== 'ALL' && e.entityType !== f.module) return false;
    if (q) {
      const hay = (e.title + ' ' + e.moduleLabel + ' ' + e.subtitle + ' ' + e.catatan + ' ' + e.alasanArsip + ' ' + e.isiPaket + ' ' + e.fase).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function buildArsipListHtml() {
  const ro = isReadOnlyMode();
  const list = getFilteredArchivedEntries();
  if (!list.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">📦</div>' +
        '<div class="fw-bold">Belum ada data di Pusat Arsip</div>' +
        '<p class="text-muted mt-1">Gunakan tombol <strong>📦 Arsipkan</strong> pada item di modul mana saja jika ingin memangkas atau membatalkan rencana tanpa menghapusnya secara permanen.</p>' +
      '</div>'
    );
  }

  const subNom = list.reduce(function (s, e) { return s + (e.hasNominal ? e.nominal : 0); }, 0);

  const rowsHtml = list.map(function (e) {
    const photoBtn = (e.entityType === 'barang' && e.hasFoto)
      ? '<button type="button" class="btn btn-photo btn-sm" onclick="openPhotoViewer(\'' + escapeHtml(e.id) + '\')" title="Lihat bukti foto">🖼️</button>'
      : '';
    return (
      '<tr class="row-archived">' +
        '<td>' +
          '<div><span class="badge badge-archive">' + e.moduleLabel + '</span></div>' +
          (e.fase ? '<div class="mt-1">' + renderFaseBadge(e.fase) + '</div>' : '') +
        '</td>' +
        '<td>' +
          '<div class="item-main-title">' +
            '<span>' + escapeHtml(e.title) + '</span>' +
            renderPaketBadge(e.isPaket, e.isiPaket, e.paketUnit) +
          '</div>' +
          '<div class="item-sub-meta">' + escapeHtml(e.subtitle) + '</div>' +
          renderPaketChips(e.isPaket, e.isiPaket, 'Isi Paket:') +
          (e.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(e.catatan) + '</div>' : '') +
          (e.alasanArsip ? '<div class="archive-reason-note">💬 Alasan: ' + escapeHtml(e.alasanArsip) + '</div>' : '') +
        '</td>' +
        '<td class="text-right" style="white-space:nowrap;">' +
          (e.hasNominal
            ? '<div class="fw-bold">' + formatRupiah(e.nominal) + '</div><div class="item-sub-meta">' + escapeHtml(e.nominalNote) + '</div>'
            : '<span class="fw-semi text-muted">' + escapeHtml(e.nominalNote) + '</span>') +
        '</td>' +
        '<td style="white-space:nowrap;">' + (e.tanggalArsip ? escapeHtml(e.tanggalArsip) : '<span class="text-muted">-</span>') + '</td>' +
        '<td>' +
          '<div class="action-group">' +
            photoBtn +
            (ro ? '' :
              '<button type="button" class="btn btn-outline btn-sm" onclick="requestRestoreById(\'' + e.entityType + '\', \'' + escapeHtml(e.id) + '\')" title="Pulihkan kembali ke daftar aktif">↩️ Pulihkan</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'' + e.entityType + '\', \'' + escapeHtml(e.id) + '\')" title="Hapus permanen">🗑️</button>') +
          '</div>' +
        '</td>' +
      '</tr>'
    );
  }).join('');

  const cardsHtml = list.map(function (e) {
    const photoBtn = (e.entityType === 'barang' && e.hasFoto)
      ? '<button type="button" class="btn btn-photo btn-sm" onclick="openPhotoViewer(\'' + escapeHtml(e.id) + '\')">🖼️ Bukti</button>'
      : '';
    return (
      '<div class="m-card status-archive">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' +
              '<span>' + escapeHtml(e.title) + '</span>' +
              renderPaketBadge(e.isPaket, e.isiPaket, e.paketUnit) +
            '</div>' +
            '<div class="item-sub-meta">' + escapeHtml(e.subtitle) + '</div>' +
          '</div>' +
          '<span class="badge badge-archive">' + e.moduleLabel + '</span>' +
        '</div>' +
        renderPaketChips(e.isPaket, e.isiPaket, 'Isi Paket:') +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">' + (e.hasNominal ? escapeHtml(e.nominalNote) : 'Info') + '</span><span class="m-meta-val">' + (e.hasNominal ? formatRupiah(e.nominal) : escapeHtml(e.nominalNote)) + '</span></div>' +
          '<div><span class="m-meta-label">Tanggal Diarsipkan</span><span class="m-meta-val">' + (e.tanggalArsip ? escapeHtml(e.tanggalArsip) : '-') + '</span></div>' +
        '</div>' +
        (e.alasanArsip ? '<div class="archive-reason-note">💬 Alasan: ' + escapeHtml(e.alasanArsip) + '</div>' : '') +
        (e.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(e.catatan) + '</div>' : '') +
        '<div class="m-card-foot">' +
          '<div>' + (e.fase ? renderFaseBadge(e.fase) : '') + '</div>' +
          '<div class="action-group">' +
            photoBtn +
            (ro ? '' :
              '<button type="button" class="btn btn-outline btn-sm" onclick="requestRestoreById(\'' + e.entityType + '\', \'' + escapeHtml(e.id) + '\')">↩️ Pulihkan</button>' +
              '<button type="button" class="btn btn-danger btn-sm" onclick="requestDeleteById(\'' + e.entityType + '\', \'' + escapeHtml(e.id) + '\')">🗑️ Hapus</button>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');

  return (
    '<section class="group-section">' +
      '<div class="group-header">' +
        '<div class="group-title-left"><span class="group-title">Daftar Data Diarsipkan (' + formatNumber(list.length) + ')</span></div>' +
        '<div class="group-subtotal">Subtotal Nominal Tampil: ' + formatRupiah(subNom) + '</div>' +
      '</div>' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Modul &amp; Fase</th><th>Detail Data &amp; Alasan Arsip</th>' +
            '<th class="text-right">Nominal / Info</th><th>Tgl Arsip</th><th>Aksi</th>' +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
    '</section>'
  );
}

/* ==========================================================================
   10. PORTAL KHUSUS MODE ORANG TUA (PILIH PIHAK -> LIHAT TAMU -> AJUKAN TAMU)
   ========================================================================== */
function matchesParentSide(pihakStr, selectedSide) {
  if (!selectedSide || selectedSide === 'ALL') return true;
  const p = String(pihakStr || '').trim().toLowerCase();
  if (selectedSide === 'Keluarga Pria') {
    return p === 'keluarga pria' || p.indexOf('pria') > -1 || p.indexOf('laki') > -1;
  }
  if (selectedSide === 'Keluarga Wanita') {
    return p === 'keluarga wanita' || p.indexOf('wanita') > -1 || p.indexOf('perempuan') > -1;
  }
  return pihakStr === selectedSide;
}

function renderParentPortalPage() {
  const pd = APP_STATE.parentData;
  if (!pd) return '';

  const allTamu = pd.tamu || [];
  const allPrg = pd.pengajuanTamu || [];
  const acara = pd.acara || {};

  const sumUndAll = allTamu.reduce(function (s, t) { return s + (Number(t.jumlahUndangan) || 0); }, 0);
  const sumHadirAll = allTamu.reduce(function (s, t) { return s + (Number(t.estimasiHadir) || 0); }, 0);

  const priaList = allTamu.filter(function (t) { return matchesParentSide(t.pihak, 'Keluarga Pria'); });
  const wanitaList = allTamu.filter(function (t) { return matchesParentSide(t.pihak, 'Keluarga Wanita'); });

  const priaUnd = priaList.reduce(function (s, t) { return s + (Number(t.jumlahUndangan) || 0); }, 0);
  const priaHadir = priaList.reduce(function (s, t) { return s + (Number(t.estimasiHadir) || 0); }, 0);

  const wanitaUnd = wanitaList.reduce(function (s, t) { return s + (Number(t.jumlahUndangan) || 0); }, 0);
  const wanitaHadir = wanitaList.reduce(function (s, t) { return s + (Number(t.estimasiHadir) || 0); }, 0);

  const pendingAllCount = allPrg.filter(function (p) { return p.status === 'Menunggu ACC'; }).length;

  /* --- TAHAP 1: LAYAR AWAL PILIH PIHAK KELUARGA LAKI-LAKI / PEREMPUAN --- */
  if (!APP_STATE.parentSelectedSide) {
    return (
      '<div class="parent-selector-wrap">' +
        '<div class="parent-selector-card">' +
          '<div class="parent-selector-emblem">👨‍👩‍👧</div>' +
          '<h2 class="parent-selector-title">Daftar Tamu Undangan</h2>' +
          '<p class="parent-selector-desc">' +
            'Selamat datang di Portal Orang Tua' +
            (acara.nama_pasangan ? (' untuk acara <strong>' + escapeHtml(acara.nama_pasangan) + '</strong>') : '') +
            '. Silakan pilih pihak keluarga terlebih dahulu untuk melihat daftar tamu atau mengajukan tambahan undangan.' +
          '</p>' +

          '<div class="parent-total-banner">' +
            '<div class="parent-total-stat">' +
              '<span class="parent-total-num">' + formatNumber(sumUndAll) + '</span>' +
              '<span class="parent-total-label">Total Undangan</span>' +
            '</div>' +
            '<div class="parent-total-sep"></div>' +
            '<div class="parent-total-stat">' +
              '<span class="parent-total-num text-green">' + formatNumber(sumHadirAll) + ' org</span>' +
              '<span class="parent-total-label">Perkiraan Tamu Hadir</span>' +
            '</div>' +
            '<div class="parent-total-sep"></div>' +
            '<div class="parent-total-stat">' +
              '<span class="parent-total-num text-gold">' + formatNumber(allTamu.length) + '</span>' +
              '<span class="parent-total-label">Total Kelompok / Nama</span>' +
            '</div>' +
          '</div>' +

          '<div class="parent-side-grid">' +
            '<button type="button" class="parent-side-btn pria" onclick="selectParentSide(\'Keluarga Pria\')">' +
              '<span class="parent-side-icon">👨</span>' +
              '<span class="parent-side-title">Pihak Keluarga Laki-laki</span>' +
              '<span class="parent-side-sub">Lihat seluruh daftar tamu undangan dari pihak keluarga pria dan ajukan tambahan tamu.</span>' +
              '<span class="parent-side-stat">' +
                '<span>✉️ ' + formatNumber(priaUnd) + ' Undangan</span>' +
                '<span class="badge badge-sage">' + formatNumber(priaList.length) + ' daftar (~' + formatNumber(priaHadir) + ' org)</span>' +
              '</span>' +
            '</button>' +

            '<button type="button" class="parent-side-btn wanita" onclick="selectParentSide(\'Keluarga Wanita\')">' +
              '<span class="parent-side-icon">👩</span>' +
              '<span class="parent-side-title">Pihak Keluarga Perempuan</span>' +
              '<span class="parent-side-sub">Lihat seluruh daftar tamu undangan dari pihak keluarga wanita dan ajukan tambahan tamu.</span>' +
              '<span class="parent-side-stat">' +
                '<span>✉️ ' + formatNumber(wanitaUnd) + ' Undangan</span>' +
                '<span class="badge badge-gold">' + formatNumber(wanitaList.length) + ' daftar (~' + formatNumber(wanitaHadir) + ' org)</span>' +
              '</span>' +
            '</button>' +
          '</div>' +

          '<div style="margin-top:18px;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-outline btn-sm" onclick="selectParentSide(\'ALL\')">👥 Lihat Gabungan Semua Pihak (' + formatNumber(sumUndAll) + ' Undangan)</button>' +
            (pendingAllCount > 0 ? '<span class="badge badge-amber">⏳ ' + formatNumber(pendingAllCount) + ' pengajuan menunggu ACC</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* --- TAHAP 2: DAFTAR TAMU & PENGAJUAN SESUAI PIHAK YANG DIPILIH --- */
  const side = APP_STATE.parentSelectedSide;
  const sideTitle = side === 'Keluarga Pria'
    ? '👨 Daftar Tamu — Pihak Keluarga Laki-laki'
    : (side === 'Keluarga Wanita' ? '👩 Daftar Tamu — Pihak Keluarga Perempuan' : '👥 Daftar Seluruh Tamu (Semua Pihak)');

  const sideTamu = allTamu.filter(function (t) { return matchesParentSide(t.pihak, side); });
  const sideUnd = sideTamu.reduce(function (s, t) { return s + (Number(t.jumlahUndangan) || 0); }, 0);
  const sideHadir = sideTamu.reduce(function (s, t) { return s + (Number(t.estimasiHadir) || 0); }, 0);

  const sidePrg = allPrg.filter(function (p) { return matchesParentSide(p.pihak, side); });
  const sidePendingPrg = sidePrg.filter(function (p) { return p.status === 'Menunggu ACC'; }).length;
  const sideApprovedPrg = sidePrg.filter(function (p) { return p.status === 'Disetujui'; }).length;

  const pf = APP_STATE.parentFilters;
  const katList = [];
  (COMBO_PRESETS.tmuKategori || []).forEach(function (v) { if (katList.indexOf(v) === -1) katList.push(v); });
  collectUniqueValues(sideTamu, 'kategoriUndangan').forEach(function (v) { if (katList.indexOf(v) === -1) katList.push(v); });
  let katOptions = '<option value="ALL">Semua Kategori Undangan</option>';
  katList.forEach(function (kName) {
    katOptions += '<option value="' + escapeHtml(kName) + '"' + (pf.kategori === kName ? ' selected' : '') + '>' + escapeHtml(kName) + '</option>';
  });

  return (
    '<div class="parent-side-switch-bar">' +
      '<div class="parent-side-pills">' +
        '<button type="button" class="btn btn-secondary btn-sm" onclick="selectParentSide(\'\')">← Pilih Pihak</button>' +
        '<button type="button" class="btn ' + (side === 'Keluarga Pria' ? 'btn-primary' : 'btn-outline') + ' btn-sm" onclick="selectParentSide(\'Keluarga Pria\')">👨 Keluarga Laki-laki (' + formatNumber(priaUnd) + ')</button>' +
        '<button type="button" class="btn ' + (side === 'Keluarga Wanita' ? 'btn-gold' : 'btn-outline') + ' btn-sm" onclick="selectParentSide(\'Keluarga Wanita\')">👩 Keluarga Perempuan (' + formatNumber(wanitaUnd) + ')</button>' +
        '<button type="button" class="btn ' + (side === 'ALL' ? 'btn-primary' : 'btn-outline') + ' btn-sm" onclick="selectParentSide(\'ALL\')">👥 Semua (' + formatNumber(sumUndAll) + ')</button>' +
      '</div>' +
      '<button type="button" class="btn btn-primary" onclick="openParentProposalModal()">✍️ Ajukan Tamu Tambahan</button>' +
    '</div>' +

    '<div class="page-header" style="margin-bottom:14px;">' +
      '<div>' +
        '<h2 class="page-title">' + sideTitle + '</h2>' +
        '<p class="page-desc">Periksa daftar tamu yang sudah tercatat. Jika ada kerabat/kenalan yang belum tercantum, klik <strong>Ajukan Tamu Tambahan</strong>.</p>' +
      '</div>' +
    '</div>' +

    '<div class="kpi-grid cols-3">' +
      '<div class="kpi-card accent-sage">' +
        '<span class="kpi-label">Total Undangan (' + (side === 'ALL' ? 'Semua Pihak' : escapeHtml(side)) + ')</span>' +
        '<div class="kpi-value">' + formatNumber(sideUnd) + ' undangan</div>' +
        '<div class="kpi-sub">Dari <strong>' + formatNumber(sideTamu.length) + ' daftar nama/kelompok</strong> &bull; Total semua pihak: <strong>' + formatNumber(sumUndAll) + '</strong></div>' +
      '</div>' +

      '<div class="kpi-card accent-green">' +
        '<span class="kpi-label">Perkiraan Tamu Hadir</span>' +
        '<div class="kpi-value text-green">' + formatNumber(sideHadir) + ' orang</div>' +
        '<div class="kpi-sub">Total perkiraan hadir seluruh pihak: <strong>' + formatNumber(sumHadirAll) + ' orang</strong></div>' +
      '</div>' +

      '<div class="kpi-card accent-gold">' +
        '<span class="kpi-label">Pengajuan Tamu Tambahan</span>' +
        '<div class="kpi-value">' + formatNumber(sidePendingPrg) + ' menunggu ACC</div>' +
        '<div class="kpi-sub">Sudah di-ACC: <strong class="text-green">' + formatNumber(sideApprovedPrg) + '</strong> &bull; Total pengajuan: ' + formatNumber(sidePrg.length) + '</div>' +
      '</div>' +
    '</div>' +

    '<div class="toolbar-card">' +
      '<div class="search-wrap">' +
        '<span class="search-icon">🔍</span>' +
        '<input type="text" class="form-control" placeholder="Cari nama tamu, kategori undangan, atau catatan..." value="' + escapeHtml(pf.search) + '" oninput="onParentFilterChange(\'search\', this.value)">' +
      '</div>' +
      '<select class="form-control filter-select" onchange="onParentFilterChange(\'fase\', this.value)">' +
        '<option value="ALL"' + (pf.fase === 'ALL' ? ' selected' : '') + '>Semua Acara</option>' +
        '<option value="Lamaran"' + (pf.fase === 'Lamaran' ? ' selected' : '') + '>Acara Lamaran</option>' +
        '<option value="Pernikahan"' + (pf.fase === 'Pernikahan' ? ' selected' : '') + '>Acara Pernikahan</option>' +
        '<option value="Lamaran &amp; Pernikahan"' + (pf.fase === 'Lamaran & Pernikahan' ? ' selected' : '') + '>Lamaran &amp; Nikah</option>' +
      '</select>' +
      '<select class="form-control filter-select" onchange="onParentFilterChange(\'kategori\', this.value)">' + katOptions + '</select>' +
      '<select class="form-control filter-select" onchange="onParentFilterChange(\'sort\', this.value)">' +
        '<option value="newest"' + (pf.sort === 'newest' ? ' selected' : '') + '>Urutan: Terbaru Masuk</option>' +
        '<option value="nama_asc"' + (pf.sort === 'nama_asc' ? ' selected' : '') + '>Urutan: Nama (A–Z)</option>' +
        '<option value="oldest"' + (pf.sort === 'oldest' ? ' selected' : '') + '>Urutan: Terlama Masuk</option>' +
      '</select>' +
      '<select class="form-control filter-select" onchange="onParentFilterChange(\'pageSize\', this.value)">' +
        '<option value="5"' + (String(pf.pageSize) === '5' ? ' selected' : '') + '>Tampilkan: 5 list</option>' +
        '<option value="10"' + (String(pf.pageSize) === '10' ? ' selected' : '') + '>Tampilkan: 10 list</option>' +
        '<option value="25"' + (String(pf.pageSize) === '25' ? ' selected' : '') + '>Tampilkan: 25 list</option>' +
        '<option value="50"' + (String(pf.pageSize) === '50' ? ' selected' : '') + '>Tampilkan: 50 list</option>' +
        '<option value="ALL"' + (String(pf.pageSize) === 'ALL' ? ' selected' : '') + '>Tampilkan: Semua</option>' +
      '</select>' +
    '</div>' +

    '<div id="parentTamuListArea">' + buildParentTamuListHtml() + '</div>' +
    renderParentProposalsHistorySection(sidePrg)
  );
}

function onParentFilterChange(key, value) {
  APP_STATE.parentFilters[key] = value;
  APP_STATE.parentFilters.page = 1;
  const listEl = document.getElementById('parentTamuListArea');
  if (listEl) listEl.innerHTML = buildParentTamuListHtml();
}

function setParentPage(nextPage) {
  APP_STATE.parentFilters.page = Math.max(1, parseInt(nextPage, 10) || 1);
  const listEl = document.getElementById('parentTamuListArea');
  if (listEl) {
    listEl.innerHTML = buildParentTamuListHtml();
    listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function toggleParentShowAll() {
  const cur = String(APP_STATE.parentFilters.pageSize || '10');
  APP_STATE.parentFilters.pageSize = (cur === 'ALL') ? '10' : 'ALL';
  APP_STATE.parentFilters.page = 1;
  renderParentView();
}

function getFilteredParentTamu() {
  const pd = APP_STATE.parentData;
  if (!pd) return [];
  const side = APP_STATE.parentSelectedSide;
  const pf = APP_STATE.parentFilters;
  const q = (pf.search || '').trim().toLowerCase();

  const list = (pd.tamu || []).filter(function (t) {
    if (!matchesParentSide(t.pihak, side)) return false;
    if (!matchesTamuPhaseFilter(t.fase, pf.fase)) return false;
    if (pf.kategori !== 'ALL' && (t.kategoriUndangan || '') !== pf.kategori) return false;
    if (q) {
      const hay = (t.namaKelompok + ' ' + t.pihak + ' ' + (t.kategoriUndangan || '') + ' ' + t.fase + ' ' + t.catatan).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  if (pf.sort === 'nama_asc') {
    list.sort(function (a, b) { return a.namaKelompok.localeCompare(b.namaKelompok); });
  } else if (pf.sort === 'oldest') {
    list.sort(function (a, b) { return (a.rowOrder || 0) - (b.rowOrder || 0); });
  } else {
    list.sort(function (a, b) { return (b.rowOrder || 0) - (a.rowOrder || 0); });
  }
  return list;
}

function buildParentTamuListHtml() {
  const pf = APP_STATE.parentFilters;
  const allList = getFilteredParentTamu();
  if (!allList.length) {
    return (
      '<div class="card empty-state">' +
        '<div class="empty-icon">👥</div>' +
        '<div class="fw-bold">Belum ada nama tamu yang cocok dengan pencarian/filter ini</div>' +
        '<p class="text-muted mt-1">Jika nama tamu yang dicari belum tercantum, silakan klik tombol <strong>✍️ Ajukan Tamu Tambahan</strong> di atas.</p>' +
      '</div>'
    );
  }

  const totalItems = allList.length;
  const sumUnd = allList.reduce(function (s, t) { return s + (Number(t.jumlahUndangan) || 0); }, 0);
  const sumHadir = allList.reduce(function (s, t) { return s + (Number(t.estimasiHadir) || 0); }, 0);

  const isShowAll = String(pf.pageSize) === 'ALL';
  const perPage = isShowAll ? totalItems : Math.max(1, parseInt(pf.pageSize, 10) || 10);
  const totalPages = isShowAll ? 1 : Math.max(1, Math.ceil(totalItems / perPage));
  let curPage = Math.max(1, Math.min(totalPages, parseInt(pf.page, 10) || 1));
  APP_STATE.parentFilters.page = curPage;

  const startIdx = isShowAll ? 0 : (curPage - 1) * perPage;
  const endIdx = isShowAll ? totalItems : Math.min(totalItems, startIdx + perPage);
  const pageList = allList.slice(startIdx, endIdx);

  const rowsHtml = pageList.map(function (t) {
    const katBadge = t.kategoriUndangan
      ? '<span class="badge badge-sage">' + escapeHtml(t.kategoriUndangan) + '</span>'
      : '<span class="text-muted" style="font-size:12px;">-</span>';
    return (
      '<tr>' +
        '<td>' + renderFaseBadge(t.fase) + '</td>' +
        '<td>' +
          '<div class="fw-semi">' + escapeHtml(t.pihak) + '</div>' +
          '<div class="mt-1">' + katBadge + '</div>' +
        '</td>' +
        '<td>' +
          '<div class="item-main-title">' + escapeHtml(t.namaKelompok) + '</div>' +
          (t.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(t.catatan) + '</div>' : '') +
        '</td>' +
        '<td class="text-right fw-semi">' + formatNumber(t.jumlahUndangan) + '</td>' +
        '<td class="text-right">' + formatDecimalID(t.asumsiPerUndangan) + ' org</td>' +
        '<td class="text-right fw-bold text-green">' + formatNumber(t.estimasiHadir) + ' org</td>' +
      '</tr>'
    );
  }).join('');

  const cardsHtml = pageList.map(function (t) {
    return (
      '<div class="m-card status-green">' +
        '<div class="m-card-head">' +
          '<div style="min-width:0;">' +
            '<div class="item-main-title">' + escapeHtml(t.namaKelompok) + '</div>' +
            '<div class="item-sub-meta">' +
              escapeHtml(t.pihak) +
              (t.kategoriUndangan ? ' &bull; <strong>' + escapeHtml(t.kategoriUndangan) + '</strong>' : '') +
            '</div>' +
          '</div>' +
          renderFaseBadge(t.fase) +
        '</div>' +
        '<div class="m-card-grid">' +
          '<div><span class="m-meta-label">Jumlah Undangan</span><span class="m-meta-val">' + formatNumber(t.jumlahUndangan) + '</span></div>' +
          '<div><span class="m-meta-label">Perkiraan Hadir</span><span class="m-meta-val text-green">' + formatNumber(t.estimasiHadir) + ' orang</span></div>' +
        '</div>' +
        (t.catatan ? '<div class="item-sub-meta">📝 ' + escapeHtml(t.catatan) + '</div>' : '') +
      '</div>'
    );
  }).join('');

  const paginationBarHtml =
    '<div class="pagination-bar">' +
      '<div class="pagination-info">' +
        (isShowAll
          ? ('Menampilkan <strong>seluruh ' + formatNumber(totalItems) + ' daftar tamu</strong>.')
          : ('Menampilkan <strong>' + formatNumber(startIdx + 1) + '–' + formatNumber(endIdx) + '</strong> dari <strong>' + formatNumber(totalItems) + '</strong> daftar tamu')) +
      '</div>' +
      '<div class="pagination-controls">' +
        (!isShowAll && totalPages > 1
          ? ('<button type="button" class="btn btn-outline btn-sm" ' + (curPage <= 1 ? 'disabled' : 'onclick="setParentPage(' + (curPage - 1) + ')"') + '>← Sebelumnya</button>' +
             '<span class="pagination-page-label">Hal. ' + curPage + ' / ' + totalPages + '</span>' +
             '<button type="button" class="btn btn-outline btn-sm" ' + (curPage >= totalPages ? 'disabled' : 'onclick="setParentPage(' + (curPage + 1) + ')"') + '>Berikutnya →</button>')
          : '') +
        '<button type="button" class="btn btn-secondary btn-sm" onclick="toggleParentShowAll()">' +
          (isShowAll ? '📄 Bagi Per 10 List' : '📋 Lihat Semua (' + formatNumber(totalItems) + ')') +
        '</button>' +
      '</div>' +
    '</div>';

  return (
    '<section class="group-section">' +
      '<div class="group-header">' +
        '<div class="group-title-left">' +
          '<span class="group-title">Daftar Tamu Tercatat (' + formatNumber(totalItems) + ')</span>' +
          (!isShowAll && totalItems > perPage ? '<span class="badge badge-sage">Hal. ' + curPage + '/' + totalPages + '</span>' : '<span class="badge badge-gold">Tampilan Menyeluruh</span>') +
        '</div>' +
        '<div class="group-subtotal">Total Tampil: ' + formatNumber(sumUnd) + ' Undangan &rarr; ' + formatNumber(sumHadir) + ' Orang Hadir</div>' +
      '</div>' +
      '<div class="table-wrap desktop-only-table">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Acara</th><th>Pihak &amp; Kategori</th><th>Nama Tamu / Kelompok</th>' +
            '<th class="text-right">Undangan</th><th class="text-right">Orang / Undangan</th>' +
            '<th class="text-right">Perkiraan Hadir</th>' +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="mobile-cards">' + cardsHtml + '</div>' +
      paginationBarHtml +
    '</section>'
  );
}

function renderParentProposalsHistorySection(proposalsList) {
  const list = (proposalsList || []).slice();
  if (!list.length) {
    return (
      '<section class="card mt-3" style="background:var(--bg-warm);">' +
        '<div class="card-title-row" style="margin-bottom:6px;">' +
          '<h3 class="card-title">📨 Riwayat Pengajuan Tamu Tambahan</h3>' +
          '<button type="button" class="btn btn-primary btn-sm" onclick="openParentProposalModal()">✍️ Ajukan Tamu Baru</button>' +
        '</div>' +
        '<p class="text-muted" style="margin:0;font-size:13px;">Belum ada pengajuan tamu tambahan untuk pihak ini.</p>' +
      '</section>'
    );
  }

  list.sort(function (a, b) { return (b.rowOrder || 0) - (a.rowOrder || 0); });

  const itemsHtml = list.map(function (p) {
    const cls = p.status === 'Menunggu ACC' ? 'is-pending' : (p.status === 'Disetujui' ? 'is-approved' : 'is-rejected');
    return (
      '<div class="acc-queue-item ' + cls + '">' +
        '<div class="acc-queue-info">' +
          '<div class="item-main-title">' +
            '<span>' + escapeHtml(p.namaKelompok) + '</span>' +
            renderProposalStatusBadge(p.status) +
            renderFaseBadge(p.fase) +
          '</div>' +
          '<div class="item-sub-meta">' +
            'Diajukan oleh: <strong>' + escapeHtml(p.pengaju) + '</strong> &bull; ' +
            escapeHtml(p.pihak) +
            (p.kategoriUndangan ? (' &bull; ' + escapeHtml(p.kategoriUndangan)) : '') +
            ' &bull; <strong>' + formatNumber(p.jumlahUndangan) + ' undangan</strong> (&sim;' + formatNumber(p.estimasiHadir) + ' org)' +
            (p.waktuPengajuan ? (' &bull; 🕒 ' + escapeHtml(p.waktuPengajuan)) : '') +
          '</div>' +
          (p.catatan ? '<div class="item-sub-meta">📝 Catatan: ' + escapeHtml(p.catatan) + '</div>' : '') +
          (p.catatanAdmin ? '<div class="item-sub-meta" style="color:var(--sage-dark);font-weight:600;">💬 Respon Admin: ' + escapeHtml(p.catatanAdmin) + '</div>' : '') +
        '</div>' +
      '</div>'
    );
  }).join('');

  return (
    '<section class="acc-queue-card all-clear mt-3">' +
      '<div class="card-title-row" style="margin-bottom:10px;">' +
        '<h3 class="card-title">📨 Riwayat Pengajuan Tamu Tambahan (' + formatNumber(list.length) + ')</h3>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="openParentProposalModal()">✍️ Ajukan Tamu Baru</button>' +
      '</div>' +
      '<div class="acc-queue-list">' + itemsHtml + '</div>' +
    '</section>'
  );
}
