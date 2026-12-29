/* ==========================================================================
   1. STATE GLOBAL APLIKASI & KONSTANTA PROTEKSI LOADING (app-core.js)
   ========================================================================== */
const RECOVERY_STORAGE_KEY = 'PLP_AUTO_RELOAD_RECOVERY_v1';
const LOADING_WARN_SEC = 20;
const LOADING_RELOAD_SEC = 35;
const MAX_TAMU_BATCH_ROWS = 5;

const COMBO_PRESETS = {
  vndKategori: [
    'Venue / Gedung / Tenda',
    'Catering & Konsumsi',
    'MUA & Busana Pengantin',
    'Dekorasi Pelaminan',
    'Dokumentasi (Foto & Video)',
    'Wedding Organizer (WO)',
    'Undangan (Cetak & Digital)',
    'Souvenir Tamu',
    'MC & Hiburan / Musik',
    'Hantaran / Box Seserahan',
    'Seragam Keluarga',
    'Lainnya'
  ],
  trtKategori: [
    'Perawatan Wajah (Facial/Klinik)',
    'Perawatan Tubuh (Spa & Lulur)',
    'Perawatan Rambut & Kuku',
    'Perawatan Gigi',
    'Perawatan Calon Pria (Grooming)',
    'Kebugaran & Kesehatan',
    'Lainnya'
  ],
  trtUntuk: [
    'Berdua (Couple)',
    'Calon Wanita',
    'Calon Pria',
    'Keluarga'
  ],
  chkTahap: [
    'Persiapan Lamaran',
    'Administrasi RT/RW & Kelurahan',
    'Pra-Nikah & Kesehatan',
    'Pendaftaran KUA',
    'Menjelang Hari-H'
  ],
  chkPj: [
    'Bersama',
    'Calon Pria',
    'Calon Wanita',
    'Keluarga'
  ],
  tmuPihak: [
    'Keluarga Pria',
    'Keluarga Wanita'
  ],
  tmuKategori: [
    'Keluarga Inti',
    'Keluarga Besar',
    'Rekan Kerja / Kantor',
    'Teman Sekolah / Kuliah',
    'Tetangga / Lingkungan',
    'VIP / Tokoh',
    'Lainnya'
  ],
  tbgSumber: [
    'Tabungan Bersama',
    'Calon Pria',
    'Calon Wanita',
    'Bantuan Keluarga',
    'Lainnya'
  ],
  tbgMetode: [
    'Rekening Bersama',
    'Transfer Bank (BCA / BRI / Mandiri / BSI)',
    'E-Wallet (GoPay / OVO / DANA / ShopeePay)',
    'Reksadana / Tabungan Emas',
    'Tunai / Cash'
  ]
};

function createDefaultFilters() {
  return {
    barang: { search: '', fase: 'ACTIVE', kategori: 'ALL', status: 'ALL', sort: 'kategori' },
    vendor: { search: '', fase: 'ACTIVE', status: 'ALL' },
    treatment: { search: '', fase: 'ACTIVE', kategori: 'ALL', untuk: 'ALL', status: 'ALL' },
    checklist: { search: '', tahap: 'ALL', status: 'ALL' },
    tamu: { search: '', fase: 'ACTIVE', pihak: 'ALL', kategori: 'ALL', pageSize: '10', page: 1, sort: 'newest' },
    tabungan: { search: '', fase: 'ACTIVE', sumber: 'ALL' },
    arsip: { search: '', module: 'ALL' }
  };
}

function createDefaultParentFilters() {
  return {
    search: '',
    fase: 'ALL',
    kategori: 'ALL',
    pageSize: '10',
    page: 1,
    sort: 'newest'
  };
}

const APP_STATE = {
  token: null,
  role: 'admin',
  isReadOnly: false,
  version: null,
  data: null,
  presence: { count: 0, selfCode: '', users: [] },
  activeTab: 'dashboard',
  isBusy: false,
  isSyncing: false,
  prayerActive: false,
  prayerTimerId: null,
  prayerRemaining: 30,
  syncTimerId: null,
  loadingTimerId: null,
  loadingSeconds: 0,
  loadingActionLabel: '',
  reloadingNow: false,
  lastUserTypingAt: 0,
  pendingDelete: null,
  pendingArchive: null,
  returnToBarangAfterKategori: false,
  tamuBatchRows: [],
  tamuBatchCounter: 0,
  tamuEditId: '',
  barangModalPhoto: {
    dataUrl: '',
    info: '',
    removeExisting: false,
    existingHasFoto: false,
    existingInfo: ''
  },
  photoViewer: {
    barangId: '',
    namaBarang: '',
    hasFoto: false,
    previewOnly: false,
    deleteArmed: false
  },
  parentMode: false,
  parentData: null,
  parentSelectedSide: '', // '' = layar pilih pihak keluarga, 'Keluarga Pria', 'Keluarga Wanita', 'ALL'
  parentFilters: createDefaultParentFilters(),
  parentProposalDupIgnoredSig: '',
  filters: createDefaultFilters()
};

function isReadOnlyMode() {
  return Boolean(APP_STATE.isReadOnly);
}

function isLamaranCompleted() {
  if (APP_STATE.parentMode && APP_STATE.parentData && APP_STATE.parentData.acara) {
    return Boolean(APP_STATE.parentData.acara.lamaran_selesai);
  }
  return Boolean(APP_STATE.data && APP_STATE.data.pengaturan && APP_STATE.data.pengaturan.lamaran_selesai);
}

function applyRoleState(role) {
  const normalized = role === 'readonly' ? 'readonly' : 'admin';
  APP_STATE.role = normalized;
  APP_STATE.isReadOnly = normalized === 'readonly';

  if (document.body) {
    document.body.classList.toggle('mode-readonly', APP_STATE.isReadOnly);
  }
  const roPill = document.getElementById('readOnlyPill');
  if (roPill) {
    roPill.classList.toggle('hidden', !APP_STATE.isReadOnly);
  }
}

/* ==========================================================================
   2. LOADING OVERLAY + TIMER DETIK + PROTEKSI 20 DETIK & AUTO-RELOAD 35 DETIK
   ========================================================================== */
function showLoading(title, sub) {
  APP_STATE.isBusy = true;
  APP_STATE.loadingSeconds = 0;
  APP_STATE.loadingActionLabel = title || 'Memproses data';

  const overlay = document.getElementById('loadingOverlay');
  const titleEl = document.getElementById('loadingTitle');
  const subEl = document.getElementById('loadingSub');
  const badgeEl = document.getElementById('loadingTimerBadge');
  const slowBox = document.getElementById('loadingSlowBox');
  const slowMsg = document.getElementById('loadingSlowMsg');

  titleEl.textContent = title || 'Memproses data...';
  subEl.textContent = sub || 'Mohon tunggu sebentar, data sedang disinkronkan.';
  badgeEl.textContent = '⏱️ 0 detik';
  badgeEl.classList.remove('warn');
  slowBox.classList.add('hidden');
  slowMsg.innerHTML = '⚠️ Proses memakan waktu lebih lama dari biasanya. Halaman akan dimuat ulang otomatis dalam <strong>' + (LOADING_RELOAD_SEC - LOADING_WARN_SEC) + ' detik</strong> jika belum merespons.';

  overlay.classList.remove('hidden');

  clearInterval(APP_STATE.loadingTimerId);
  APP_STATE.loadingTimerId = setInterval(function () {
    if (!APP_STATE.isBusy || APP_STATE.reloadingNow) return;
    APP_STATE.loadingSeconds += 1;
    const sec = APP_STATE.loadingSeconds;
    badgeEl.textContent = '⏱️ ' + sec + ' detik';

    if (sec >= LOADING_WARN_SEC && sec < LOADING_RELOAD_SEC) {
      const remain = LOADING_RELOAD_SEC - sec;
      badgeEl.classList.add('warn');
      slowBox.classList.remove('hidden');
      slowMsg.innerHTML =
        '⚠️ Loading sudah berlangsung <strong>' + sec + ' detik</strong> (melebihi 20 detik). ' +
        'Sistem akan memuat ulang otomatis dalam <strong>' + remain + ' detik</strong> sambil mengingat posisi terakhir Anda.';
    } else if (sec >= LOADING_RELOAD_SEC) {
      triggerAutoReload('auto');
    }
  }, 1000);
}

function hideLoading() {
  APP_STATE.isBusy = false;
  clearInterval(APP_STATE.loadingTimerId);
  APP_STATE.loadingTimerId = null;
  APP_STATE.loadingSeconds = 0;
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) overlay.classList.add('hidden');
}

function triggerManualReloadFromLoading() {
  triggerAutoReload('manual');
}

function triggerAutoReload(triggerMode) {
  if (APP_STATE.reloadingNow) return;
  APP_STATE.reloadingNow = true;
  clearInterval(APP_STATE.loadingTimerId);

  const snapshot = {
    token: APP_STATE.token,
    role: APP_STATE.role,
    activeTab: APP_STATE.activeTab,
    filters: APP_STATE.filters,
    parentMode: APP_STATE.parentMode,
    parentSelectedSide: APP_STATE.parentSelectedSide,
    actionLabel: APP_STATE.loadingActionLabel || 'Memproses data',
    mode: triggerMode || 'auto',
    savedAt: Date.now()
  };

  try {
    sessionStorage.setItem(RECOVERY_STORAGE_KEY, JSON.stringify(snapshot));
  } catch (e) {}

  const badgeEl = document.getElementById('loadingTimerBadge');
  const slowMsg = document.getElementById('loadingSlowMsg');
  if (badgeEl) badgeEl.textContent = '🔄 Memuat ulang...';
  if (slowMsg) {
    slowMsg.innerHTML = '🔄 Sedang memuat ulang halaman secara aman dan mempertahankan posisi terakhir Anda...';
  }

  setTimeout(function () {
    window.location.reload();
  }, 250);
}

function clearRecoveryStorage() {
  try {
    sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
  } catch (e) {}
}

function dismissRecoveryBanner() {
  const wrap = document.getElementById('recoveryBannerWrap');
  if (wrap) wrap.classList.add('hidden');
}

function getTabDisplayName(tabKey) {
  const names = {
    dashboard: 'Dashboard',
    barang: 'Belanja Barang',
    vendor: 'Vendor & Acara',
    treatment: 'Treatment & Perawatan',
    checklist: 'Checklist KUA',
    tamu: 'Tamu & Catering',
    tabungan: 'Tabungan & Dana',
    arsip: 'Pusat Arsip'
  };
  return names[tabKey] || 'Dashboard';
}

function tryRestoreAfterReload() {
  let raw = null;
  try {
    raw = sessionStorage.getItem(RECOVERY_STORAGE_KEY);
  } catch (e) {
    return false;
  }
  if (!raw) return false;
  clearRecoveryStorage();

  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch (e) {
    return false;
  }
  if (!saved || (Date.now() - (saved.savedAt || 0)) > 5 * 60 * 1000) {
    return false;
  }

  if (saved.parentMode && !saved.token) {
    enterParentMode(saved.parentSelectedSide || '');
    return true;
  }

  const reasonText = saved.mode === 'manual'
    ? 'Halaman baru saja dimuat ulang secara manual saat proses "' + saved.actionLabel + '" berlangsung lama.'
    : 'Halaman dimuat ulang otomatis karena proses "' + saved.actionLabel + '" melebihi 35 detik.';

  if (!saved.token) {
    const loginNotice = document.getElementById('loginRecoveryNotice');
    if (loginNotice) {
      loginNotice.innerHTML =
        '<strong>⚠️ Pemberitahuan Muat Ulang</strong><div>' +
        escapeHtml(reasonText) + ' Silakan masukkan PIN Anda kembali untuk masuk.</div>';
      loginNotice.classList.remove('hidden');
    }
    return false;
  }

  const restoredTab = saved.activeTab || 'dashboard';
  const defFilters = createDefaultFilters();
  if (saved.filters && typeof saved.filters === 'object') {
    Object.keys(defFilters).forEach(function (k) {
      if (saved.filters[k] && typeof saved.filters[k] === 'object') {
        defFilters[k] = Object.assign({}, defFilters[k], saved.filters[k]);
      }
    });
  }
  APP_STATE.activeTab = restoredTab;
  APP_STATE.filters = defFilters;

  showLoading('Memulihkan Sesi Terakhir...', 'Mengambil data terbaru dari Google Spreadsheet untuk memastikan status penyimpanan.');
  callServer('getAllData', [saved.token])
    .then(function (res) {
      hideLoading();
      if (!res || !res.success || res.authError || !res.data) {
        const loginNotice = document.getElementById('loginRecoveryNotice');
        if (loginNotice) {
          loginNotice.innerHTML =
            '<strong>⚠️ Pemberitahuan Muat Ulang</strong><div>' +
            escapeHtml(reasonText) + ' Sesi login perlu diverifikasi ulang — silakan masukkan PIN Anda lalu periksa apakah perubahan terakhir sudah tersimpan.</div>';
          loginNotice.classList.remove('hidden');
        }
        return;
      }

      APP_STATE.token = saved.token;
      applyRoleState(res.role || saved.role || 'admin');
      APP_STATE.version = res.version;
      APP_STATE.data = res.data;

      document.getElementById('loginView').classList.add('hidden');
      document.getElementById('parentShell').classList.add('hidden');
      document.getElementById('appShell').classList.remove('hidden');

      document.querySelectorAll('#mainNavTabs .nav-tab').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === APP_STATE.activeTab);
      });

      updateShellMeta();
      if (res.presence) renderPresenceUI(res.presence);
      renderActiveView();
      updateSyncIndicator('ok', formatClockNow());
      startSmartAutoRefresh();

      const wrap = document.getElementById('recoveryBannerWrap');
      const txt = document.getElementById('recoveryBannerText');
      if (txt) {
        txt.textContent =
          reasonText +
          ' Tab terakhir (' + getTabDisplayName(APP_STATE.activeTab) + ') dan filter Anda tetap dipertahankan. ' +
          'Mohon periksa daftar data di bawah untuk memastikan apakah perubahan terakhir Anda sudah tersimpan.';
      }
      if (wrap) wrap.classList.remove('hidden');
    })
    .catch(function () {
      hideLoading();
      const loginNotice = document.getElementById('loginRecoveryNotice');
      if (loginNotice) {
        loginNotice.innerHTML =
          '<strong>⚠️ Pemberitahuan Muat Ulang</strong><div>' +
          escapeHtml(reasonText) + ' Silakan login kembali untuk memeriksa data terbaru Anda.</div>';
        loginNotice.classList.remove('hidden');
      }
    });

  return true;
}

/* ==========================================================================
   3. INDIKATOR PENGUNJUNG AKTIF (AVATAR HEWAN ANONIM + PERAN ADMIN/READ-ONLY)
   ========================================================================== */
function renderPresenceUI(presenceData) {
  if (!presenceData || typeof presenceData !== 'object') return;
  APP_STATE.presence = presenceData;

  const users = Array.isArray(presenceData.users) ? presenceData.users : [];
  const count = users.length || Number(presenceData.count) || 1;

  const pill = document.getElementById('presencePill');
  const avatarsEl = document.getElementById('presenceAvatars');
  const countTextEl = document.getElementById('presenceCountText');
  const badgeEl = document.getElementById('presencePopoverBadge');
  const listEl = document.getElementById('presenceUserList');

  if (!pill || !avatarsEl || !countTextEl) return;

  pill.classList.toggle('multi-active', count > 1);

  const maxVisible = 3;
  const shown = users.slice(0, maxVisible);
  let avatarsHtml = shown.map(function (u) {
    const bg = u.color || '#3A5A40';
    const roleTag = u.role === 'readonly' ? 'Read-Only' : 'Admin';
    const title = u.isSelf
      ? ('Anda (' + u.name + ' - ' + roleTag + ')')
      : (u.name + ' (' + roleTag + ')');
    return '<span class="presence-avatar" style="background:' + escapeHtml(bg) + ';" title="' + escapeHtml(title) + '">' + escapeHtml(u.icon || '🦥') + '</span>';
  }).join('');

  if (users.length > maxVisible) {
    avatarsHtml += '<span class="presence-avatar extra-count">+' + (users.length - maxVisible) + '</span>';
  }
  if (!avatarsHtml) {
    avatarsHtml = '<span class="presence-avatar" style="background:#3A5A40;">🦥</span>';
  }

  avatarsEl.innerHTML = avatarsHtml;
  countTextEl.textContent = count > 1 ? (count + ' aktif') : '1 aktif';
  pill.title = count > 1
    ? ('Ada ' + count + ' perangkat (termasuk Anda) yang sedang mengakses aplikasi ini. Klik untuk detail.')
    : 'Hanya Anda yang sedang aktif saat ini. Klik untuk detail.';

  if (badgeEl) {
    badgeEl.textContent = count + ' orang';
    badgeEl.className = 'badge ' + (count > 1 ? 'badge-gold' : 'badge-sage');
  }

  if (listEl) {
    if (!users.length) {
      listEl.innerHTML = '<div class="text-muted" style="font-size:12px;padding:6px 0;">Hanya Anda yang sedang aktif.</div>';
    } else {
      listEl.innerHTML = users.map(function (u) {
        const bg = u.color || '#3A5A40';
        const isRo = u.role === 'readonly';
        const subText = u.isSelf
          ? (isRo ? 'Perangkat Anda (Mode Hanya Lihat)' : 'Perangkat Anda (Akses Penuh)')
          : (isRo ? 'Pengunjung lain (Hanya Lihat)' : 'Pengunjung lain (Admin)');
        const roleBadge = isRo
          ? '<span class="badge badge-blue" style="font-size:10.5px;">Read-Only</span>'
          : '<span class="badge badge-sage" style="font-size:10.5px;">Admin</span>';
        const selfBadge = u.isSelf
          ? '<span class="badge badge-gold" style="font-size:10px;">Anda</span>'
          : '';

        return (
          '<div class="presence-user-item' + (u.isSelf ? ' is-self' : '') + '">' +
            '<span class="presence-user-icon" style="background:' + escapeHtml(bg) + ';">' + escapeHtml(u.icon || '🦥') + '</span>' +
            '<div style="min-width:0;flex:1;">' +
              '<div class="presence-user-name">' +
                escapeHtml(u.name || 'Anonim') + ' <span class="text-muted" style="font-weight:500;">#' + escapeHtml(u.code || '') + '</span>' +
              '</div>' +
              '<div class="presence-user-sub">' + escapeHtml(subText) + '</div>' +
            '</div>' +
            '<div class="presence-user-badges">' + roleBadge + selfBadge + '</div>' +
          '</div>'
        );
      }).join('');
    }
  }
}

function togglePresencePopover(ev) {
  if (ev) ev.stopPropagation();
  const pop = document.getElementById('presencePopover');
  const pill = document.getElementById('presencePill');
  if (!pop || !pill) return;
  const willOpen = pop.classList.contains('hidden');
  pop.classList.toggle('hidden', !willOpen);
  pill.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function closePresencePopover() {
  const pop = document.getElementById('presencePopover');
  const pill = document.getElementById('presencePill');
  if (pop) pop.classList.add('hidden');
  if (pill) pill.setAttribute('aria-expanded', 'false');
}

/* ==========================================================================
   4. HELPER PAKETAN (1 HARGA UNTUK BANYAK ITEM/LAYANAN) & COMBO-SELECT
   ========================================================================== */
function parsePaketItemsList(rawText) {
  const str = String(rawText || '').trim();
  if (!str) return [];
  return str.split(/[\n,;]+/).map(function (p) {
    return p.trim();
  }).filter(function (p) {
    return p.length > 0;
  });
}

function togglePaketField(prefix, focusInput) {
  const chk = document.getElementById(prefix + 'IsPaket');
  const grp = document.getElementById(prefix + 'IsiPaketGroup');
  const txt = document.getElementById(prefix + 'IsiPaket');
  if (!chk || !grp) return;

  const checked = Boolean(chk.checked);
  grp.classList.toggle('hidden', !checked);
  updatePaketCountPreview(prefix);

  if (checked && txt && focusInput !== false) {
    setTimeout(function () { txt.focus(); }, 40);
  }
}

function updatePaketCountPreview(prefix) {
  const txt = document.getElementById(prefix + 'IsiPaket');
  const out = document.getElementById(prefix + 'PaketCountPreview');
  if (!txt || !out) return;

  const items = parsePaketItemsList(txt.value);
  const unitMap = {
    brg: 'item',
    vnd: 'layanan',
    trt: 'perawatan'
  };
  const unit = unitMap[prefix] || 'item';
  out.textContent = formatNumber(items.length) + ' ' + unit + ' di dalam paket';
}

function collectUniqueValues(list, fieldName) {
  const out = [];
  (list || []).forEach(function (row) {
    const v = String((row && row[fieldName]) || '').trim();
    if (v && out.indexOf(v) === -1) out.push(v);
  });
  return out;
}

function populateComboSelect(comboId, presets, dynamicValues, currentValue, placeholderText, isOptional) {
  const sel = document.getElementById(comboId + 'Select');
  const inp = document.getElementById(comboId + 'Manual');
  if (!sel || !inp) return;

  const merged = [];
  (presets || []).forEach(function (v) {
    const clean = String(v || '').trim();
    if (clean && merged.indexOf(clean) === -1) merged.push(clean);
  });
  (dynamicValues || []).forEach(function (v) {
    const clean = String(v || '').trim();
    if (clean && merged.indexOf(clean) === -1) merged.push(clean);
  });

  const cur = String(currentValue || '').trim();
  if (cur && merged.indexOf(cur) === -1) {
    merged.push(cur);
  }

  let html = '<option value="">' + escapeHtml(placeholderText || (isOptional ? '-- Pilih (Opsional) --' : '-- Pilih dari Daftar --')) + '</option>';
  merged.forEach(function (optVal) {
    html += '<option value="' + escapeHtml(optVal) + '">' + escapeHtml(optVal) + '</option>';
  });
  html += '<option value="__MANUAL__">✏️ + Ketik Manual Sendiri...</option>';

  sel.innerHTML = html;
  inp.value = '';

  setComboManualMode(comboId, false, '');
  if (cur) {
    sel.value = cur;
  }
}

function setComboManualMode(comboId, isManual, prefillValue) {
  const sel = document.getElementById(comboId + 'Select');
  const inp = document.getElementById(comboId + 'Manual');
  const btn = document.getElementById(comboId + 'Btn');
  if (!sel || !inp || !btn) return;

  if (isManual) {
    sel.classList.add('hidden');
    inp.classList.remove('hidden');
    btn.classList.add('is-manual');
    btn.textContent = '↩️ Daftar';
    btn.title = 'Kembali pilih dari daftar dropdown';
    if (typeof prefillValue === 'string') {
      inp.value = prefillValue;
    }
    setTimeout(function () { inp.focus(); }, 40);
  } else {
    inp.classList.add('hidden');
    sel.classList.remove('hidden');
    btn.classList.remove('is-manual');
    btn.textContent = '✏️ Manual';
    btn.title = 'Ketik manual jika pilihan belum ada di daftar';
    if (sel.value === '__MANUAL__') {
      sel.value = '';
    }
  }
}

function handleComboSelectChange(comboId) {
  const sel = document.getElementById(comboId + 'Select');
  if (!sel) return;
  if (sel.value === '__MANUAL__') {
    setComboManualMode(comboId, true, '');
  }
}

function toggleComboManual(comboId) {
  const inp = document.getElementById(comboId + 'Manual');
  const sel = document.getElementById(comboId + 'Select');
  if (!inp || !sel) return;

  const currentlyManual = !inp.classList.contains('hidden');
  if (currentlyManual) {
    const typed = inp.value.trim();
    setComboManualMode(comboId, false, '');
    if (typed) {
      let matched = false;
      for (let i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value.toLowerCase() === typed.toLowerCase()) {
          sel.value = sel.options[i].value;
          matched = true;
          break;
        }
      }
      if (!matched) sel.value = '';
    }
  } else {
    const currentSelected = (sel.value && sel.value !== '__MANUAL__') ? sel.value : '';
    setComboManualMode(comboId, true, currentSelected);
  }
}

function readComboValue(comboId, fieldLabel, isRequired) {
  const sel = document.getElementById(comboId + 'Select');
  const inp = document.getElementById(comboId + 'Manual');
  if (!sel || !inp) return '';

  const isManual = !inp.classList.contains('hidden');
  let val = isManual ? inp.value.trim() : sel.value.trim();
  if (val === '__MANUAL__') val = '';

  if (isRequired && !val) {
    throw new Error(fieldLabel + ' wajib dipilih dari daftar atau diketik manual.');
  }
  return val;
}

/* ==========================================================================
   5. NOTIFIKASI TOAST & KOMPRESI FOTO OTOMATIS (TRANSPARANSI UKURAN)
   ========================================================================== */
function showToast(type, title, message, duration) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  const safeType = (type === 'success' || type === 'error') ? type : 'info';
  const icon = safeType === 'success' ? '✅' : (safeType === 'error' ? '❌' : 'ℹ️');

  toast.className = 'toast toast-' + safeType;
  toast.innerHTML =
    '<div class="toast-icon">' + icon + '</div>' +
    '<div class="toast-content">' +
      '<div class="toast-title">' + escapeHtml(title || '') + '</div>' +
      '<div class="toast-msg">' + escapeHtml(message || '') + '</div>' +
    '</div>' +
    '<button type="button" class="toast-close" aria-label="Tutup">&times;</button>';

  const closeBtn = toast.querySelector('.toast-close');
  const removeToast = function () {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  };
  closeBtn.addEventListener('click', removeToast);
  container.appendChild(toast);

  setTimeout(removeToast, duration || (safeType === 'error' ? 6000 : 3800));
}

function formatBytesSize(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(1).replace('.', ',') + ' KB';
  return (b / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB';
}

function estimateDataUrlBytes(dataUrl) {
  const idx = String(dataUrl || '').indexOf(',');
  if (idx === -1) return 0;
  const b64 = dataUrl.slice(idx + 1);
  const pad = b64.endsWith('==') ? 2 : (b64.endsWith('=') ? 1 : 0);
  return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
}

function compressImageFile(file) {
  return new Promise(function (resolve, reject) {
    if (!file) {
      reject(new Error('File foto tidak ditemukan.'));
      return;
    }
    if (!/^image\//i.test(file.type || '')) {
      reject(new Error('File yang dipilih bukan gambar. Pilih foto JPG, PNG, atau WebP.'));
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      reject(new Error('Ukuran foto terlalu besar (maksimal 25 MB sebelum kompresi).'));
      return;
    }

    const originalSize = file.size;
    const reader = new FileReader();
    reader.onerror = function () {
      reject(new Error('Gagal membaca file foto dari perangkat Anda.'));
    };
    reader.onload = function (ev) {
      const img = new Image();
      img.onerror = function () {
        reject(new Error('Gambar tidak dapat diproses (format tidak didukung browser).'));
      };
      img.onload = function () {
        try {
          const maxDim = 1080;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;

          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          let quality = 0.72;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          let compBytes = estimateDataUrlBytes(dataUrl);

          if ((compBytes > 450 * 1024 || compBytes >= originalSize) && quality > 0.55) {
            quality = 0.58;
            const secondPass = canvas.toDataURL('image/jpeg', quality);
            const secondBytes = estimateDataUrlBytes(secondPass);
            if (secondBytes < compBytes) {
              dataUrl = secondPass;
              compBytes = secondBytes;
            }
          }

          if (compBytes >= originalSize && originalSize <= 250 * 1024) {
            dataUrl = ev.target.result;
            compBytes = originalSize;
          }

          const savedPct = originalSize > 0
            ? Math.max(0, Math.round(((originalSize - compBytes) / originalSize) * 100))
            : 0;

          const infoText = savedPct > 0
            ? ('📉 Dikompres: ' + formatBytesSize(originalSize) + ' → ' + formatBytesSize(compBytes) + ' (Hemat ' + savedPct + '%)')
            : ('📷 Ukuran optimal: ' + formatBytesSize(compBytes) + ' (' + w + '×' + h + ' px)');

          resolve({
            dataUrl: dataUrl,
            originalSize: originalSize,
            compressedSize: compBytes,
            savedPct: savedPct,
            width: w,
            height: h,
            infoText: infoText
          });
        } catch (err) {
          reject(new Error('Gagal mengompres gambar: ' + err.message));
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ==========================================================================
   6. FORMATTER NOMINAL IDR (TITIK RIBUAN OTOMATIS) & UTILITAS
   ========================================================================== */
function escapeHtml(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDigitsWithDots(val) {
  const digits = String(val === null || val === undefined ? '' : val).replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parseFormattedNumber(val) {
  const digits = String(val === null || val === undefined ? '' : val).replace(/\D/g, '');
  if (!digits) return 0;
  const n = parseInt(digits, 10);
  return isNaN(n) ? 0 : n;
}

function setFormattedInputValue(inputId, numVal, allowBlankIfZero) {
  const el = document.getElementById(inputId);
  if (!el) return;
  if (numVal === '' || numVal === null || numVal === undefined) {
    el.value = '';
    return;
  }
  const n = Math.round(Number(numVal) || 0);
  if (n === 0 && allowBlankIfZero) {
    el.value = '';
    return;
  }
  el.value = formatDigitsWithDots(String(Math.abs(n)));
}

function setupFormattedNumberInputs() {
  document.querySelectorAll('.idr-input, .int-input').forEach(function (inp) {
    inp.addEventListener('input', function () {
      const oldVal = inp.value;
      const oldPos = inp.selectionStart || oldVal.length;
      const digitsBefore = oldVal.slice(0, oldPos).replace(/\D/g, '').length;

      const formatted = formatDigitsWithDots(oldVal);
      inp.value = formatted;

      let newPos = 0;
      let seenDigits = 0;
      while (newPos < formatted.length && seenDigits < digitsBefore) {
        if (/\d/.test(formatted.charAt(newPos))) seenDigits += 1;
        newPos += 1;
      }
      try {
        inp.setSelectionRange(newPos, newPos);
      } catch (e) {}
    });
  });
}

function formatRupiah(num) {
  const n = Number(num) || 0;
  const neg = n < 0 ? '-' : '';
  const abs = Math.round(Math.abs(n));
  return neg + 'Rp ' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatNumber(num) {
  const n = Number(num) || 0;
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatDecimalID(num) {
  const n = Number(num);
  if (isNaN(n)) return '0';
  return String(n).replace('.', ',');
}

function sanitizeUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return 'https://' + s;
}

/* ==========================================================================
   7. DROPDOWN PEMILIH TANGGAL DD/MM/YYYY & HITUNG DURASI WAKTU
   ========================================================================== */
const ID_MONTH_LABELS = [
  '01 - Jan', '02 - Feb', '03 - Mar', '04 - Apr',
  '05 - Mei', '06 - Jun', '07 - Jul', '08 - Agu',
  '09 - Sep', '10 - Okt', '11 - Nov', '12 - Des'
];

function getTodayDDMMYYYY() {
  if (APP_STATE.parentMode && APP_STATE.parentData && isValidDDMMYYYY(APP_STATE.parentData.serverToday)) {
    return APP_STATE.parentData.serverToday;
  }
  if (APP_STATE.data && APP_STATE.data.serverToday && isValidDDMMYYYY(APP_STATE.data.serverToday)) {
    return APP_STATE.data.serverToday;
  }
  const now = new Date();
  const dd = ('0' + now.getDate()).slice(-2);
  const mm = ('0' + (now.getMonth() + 1)).slice(-2);
  return dd + '/' + mm + '/' + now.getFullYear();
}

function parseDDMMYYYY(str) {
  const s = String(str || '').trim();
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const d = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const y = parseInt(m[3], 10);
  const dt = new Date(y, mo - 1, d, 12, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt;
}

function isValidDDMMYYYY(str) {
  return parseDDMMYYYY(str) !== null;
}

function getDaysInMonth(year, month) {
  if (!month) return 31;
  const y = year || new Date().getFullYear();
  return new Date(y, month, 0).getDate();
}

function populateDayOptions(daySel, maxDays, currentVal) {
  let html = '<option value="">Tgl</option>';
  for (let d = 1; d <= maxDays; d++) {
    const dd = ('0' + d).slice(-2);
    html += '<option value="' + dd + '">' + dd + '</option>';
  }
  daySel.innerHTML = html;
  if (currentVal) {
    const n = parseInt(currentVal, 10);
    const clamped = n > maxDays ? ('0' + maxDays).slice(-2) : currentVal;
    daySel.value = clamped;
  }
}

function syncDmyPickerHidden(wrap) {
  const hidden = wrap.querySelector('input[type="hidden"]');
  const daySel = wrap.querySelector('.dmy-day');
  const monSel = wrap.querySelector('.dmy-month');
  const yrSel = wrap.querySelector('.dmy-year');
  if (!hidden || !daySel || !monSel || !yrSel) return;

  const d = daySel.value;
  const m = monSel.value;
  const y = yrSel.value;
  hidden.value = (d && m && y) ? (d + '/' + m + '/' + y) : '';
}

function setupDmyPickers() {
  const curYear = new Date().getFullYear();
  const startYear = curYear - 2;
  const endYear = curYear + 10;

  let monthHtml = '<option value="">Bulan</option>';
  ID_MONTH_LABELS.forEach(function (label, idx) {
    const mm = ('0' + (idx + 1)).slice(-2);
    monthHtml += '<option value="' + mm + '">' + label + '</option>';
  });

  let yearHtml = '<option value="">Tahun</option>';
  for (let y = startYear; y <= endYear; y++) {
    yearHtml += '<option value="' + y + '">' + y + '</option>';
  }

  document.querySelectorAll('.dmy-picker').forEach(function (wrap) {
    const daySel = wrap.querySelector('.dmy-day');
    const monSel = wrap.querySelector('.dmy-month');
    const yrSel = wrap.querySelector('.dmy-year');
    const clearBtn = wrap.querySelector('.dmy-clear-btn');
    if (!daySel || !monSel || !yrSel) return;

    populateDayOptions(daySel, 31, '');
    monSel.innerHTML = monthHtml;
    yrSel.innerHTML = yearHtml;

    const onMonthOrYearChange = function () {
      const y = parseInt(yrSel.value, 10) || curYear;
      const m = parseInt(monSel.value, 10) || 0;
      const maxD = getDaysInMonth(y, m);
      populateDayOptions(daySel, maxD, daySel.value);
      syncDmyPickerHidden(wrap);
    };

    daySel.addEventListener('change', function () { syncDmyPickerHidden(wrap); });
    monSel.addEventListener('change', onMonthOrYearChange);
    yrSel.addEventListener('change', onMonthOrYearChange);

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        daySel.value = '';
        monSel.value = '';
        yrSel.value = '';
        populateDayOptions(daySel, 31, '');
        syncDmyPickerHidden(wrap);
      });
    }
  });
}

function setDatePickerValue(dateId, dmyValue) {
  const wrap = document.querySelector('.dmy-picker[data-date-id="' + dateId + '"]');
  if (!wrap) return;
  const daySel = wrap.querySelector('.dmy-day');
  const monSel = wrap.querySelector('.dmy-month');
  const yrSel = wrap.querySelector('.dmy-year');
  const hidden = wrap.querySelector('input[type="hidden"]');

  const clean = String(dmyValue || '').trim();
  const m = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) {
    daySel.value = '';
    monSel.value = '';
    yrSel.value = '';
    populateDayOptions(daySel, 31, '');
    if (hidden) hidden.value = '';
    return;
  }

  const dd = m[1];
  const mm = m[2];
  const yyyy = m[3];

  let hasYear = false;
  for (let i = 0; i < yrSel.options.length; i++) {
    if (yrSel.options[i].value === yyyy) { hasYear = true; break; }
  }
  if (!hasYear) {
    const opt = document.createElement('option');
    opt.value = yyyy;
    opt.textContent = yyyy;
    yrSel.appendChild(opt);
  }

  yrSel.value = yyyy;
  monSel.value = mm;
  const maxD = getDaysInMonth(parseInt(yyyy, 10), parseInt(mm, 10));
  populateDayOptions(daySel, maxD, dd);
  if (hidden) hidden.value = dd + '/' + mm + '/' + yyyy;
}

function setDatePickerDisabled(dateId, disabled) {
  const wrap = document.querySelector('.dmy-picker[data-date-id="' + dateId + '"]');
  if (!wrap) return;
  wrap.querySelectorAll('select, button').forEach(function (el) {
    el.disabled = Boolean(disabled);
  });
}

function readDatePickerValue(dateId, fieldLabel, isRequired) {
  const wrap = document.querySelector('.dmy-picker[data-date-id="' + dateId + '"]');
  if (!wrap) return '';
  const d = wrap.querySelector('.dmy-day').value;
  const m = wrap.querySelector('.dmy-month').value;
  const y = wrap.querySelector('.dmy-year').value;

  const filledCount = (d ? 1 : 0) + (m ? 1 : 0) + (y ? 1 : 0);
  if (filledCount === 0) {
    if (isRequired) {
      throw new Error(fieldLabel + ' wajib dipilih (Tanggal, Bulan, dan Tahun).');
    }
    return '';
  }
  if (filledCount < 3) {
    throw new Error(fieldLabel + ' belum lengkap. Lengkapi Tanggal, Bulan, dan Tahun, atau klik tombol × untuk mengosongkan.');
  }

  const combined = d + '/' + m + '/' + y;
  if (!isValidDDMMYYYY(combined)) {
    throw new Error(fieldLabel + ' tidak valid (' + combined + ').');
  }
  return combined;
}

function getDurationInfo(targetDMY, isCompleted) {
  if (!targetDMY) {
    return { text: 'Belum diatur', tone: 'muted', diffDays: 999999 };
  }
  const target = parseDDMMYYYY(targetDMY);
  const today = parseDDMMYYYY(getTodayDDMMYYYY());
  if (!target || !today) {
    return { text: '-', tone: 'muted', diffDays: 999999 };
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((target.getTime() - today.getTime()) / msPerDay);

  if (isCompleted) {
    return { text: 'Sudah tercapai', tone: 'green', diffDays: diffDays };
  }
  if (diffDays === 0) {
    return { text: 'Hari ini!', tone: 'amber', diffDays: 0 };
  }

  const isPast = diffDays < 0;
  const start = isPast ? target : today;
  const end = isPast ? today : target;

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const parts = [];
  if (years > 0) parts.push(years + ' tahun');
  if (months > 0) parts.push(months + ' bulan');
  if (days > 0 || parts.length === 0) parts.push(days + ' hari');

  const joined = parts.join(' ');
  if (isPast) {
    return { text: 'Terlewat ' + joined, tone: 'red', diffDays: diffDays };
  }

  const tone = diffDays <= 14 ? 'amber' : 'sage';
  return { text: joined + ' lagi', tone: tone, diffDays: diffDays };
}

/* ==========================================================================
   8. LOGIN PIN, POPUP DOA 30 DETIK & LOGOUT BERSIH
   ========================================================================== */
function handleLoginSubmit(e) {
  e.preventDefault();
  const pinInput = document.getElementById('loginPinInput');
  const errBox = document.getElementById('loginErrorBox');
  const noticeBox = document.getElementById('loginRecoveryNotice');
  const wantPrayer = document.getElementById('chkShowPrayer').checked;
  const pin = String(pinInput.value || '').trim();

  errBox.classList.add('hidden');
  errBox.textContent = '';
  if (noticeBox) noticeBox.classList.add('hidden');

  if (!pin) {
    errBox.textContent = 'Mohon masukkan PIN terlebih dahulu.';
    errBox.classList.remove('hidden');
    pinInput.focus();
    return;
  }

  showLoading('Memverifikasi PIN...', 'Menyiapkan data perencanaan dari Spreadsheet.');
  callServer('loginWithPin', [pin])
    .then(function (res) {
      hideLoading();
      if (!res || !res.success) {
        const msg = (res && res.message) ? res.message : 'Login gagal. Periksa kembali PIN Anda.';
        errBox.textContent = msg;
        errBox.classList.remove('hidden');
        pinInput.value = '';
        pinInput.focus();
        return;
      }

      APP_STATE.parentMode = false;
      APP_STATE.parentData = null;
      APP_STATE.token = res.token;
      applyRoleState(res.role || (res.isReadOnly ? 'readonly' : 'admin'));
      APP_STATE.version = res.version;
      APP_STATE.data = res.data;
      APP_STATE.activeTab = 'dashboard';
      APP_STATE.filters = createDefaultFilters();

      pinInput.value = '';
      pinInput.type = 'password';

      document.getElementById('loginView').classList.add('hidden');
      document.getElementById('parentShell').classList.add('hidden');
      document.getElementById('appShell').classList.remove('hidden');
      dismissRecoveryBanner();
      closePresencePopover();

      document.querySelectorAll('#mainNavTabs .nav-tab').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === 'dashboard');
      });

      updateShellMeta();
      if (res.presence) renderPresenceUI(res.presence);
      renderActiveView();
      updateSyncIndicator('ok', 'Baru saja');
      startSmartAutoRefresh();

      if (wantPrayer) {
        startPrayerCountdown();
      } else {
        showToast(
          'success',
          APP_STATE.isReadOnly ? 'Mode Hanya Lihat Aktif' : 'Berhasil Masuk',
          res.message || 'Selamat datang di aplikasi perencanaan lamaran & pernikahan.'
        );
      }
    })
    .catch(function (err) {
      hideLoading();
      errBox.textContent = 'Gagal terhubung ke server: ' + err.message;
      errBox.classList.remove('hidden');
    });
}

function startPrayerCountdown() {
  clearInterval(APP_STATE.prayerTimerId);
  APP_STATE.prayerActive = true;
  APP_STATE.prayerRemaining = 30;

  const overlay = document.getElementById('prayerOverlay');
  const btnClose = document.getElementById('btnClosePrayer');
  const pillLabel = document.getElementById('prayerCountdownLabel');
  const statusText = document.getElementById('prayerStatusText');
  const progressFill = document.getElementById('prayerProgressFill');

  btnClose.disabled = true;
  btnClose.textContent = '⏳ Tunggu 30 Detik';
  pillLabel.textContent = '30 detik';
  statusText.textContent = 'Mohon baca doa hingga waktu selesai (tersisa 30 detik)...';
  progressFill.style.width = '0%';

  overlay.classList.remove('hidden');
  const bodyEl = overlay.querySelector('.prayer-body');
  if (bodyEl) bodyEl.scrollTop = 0;

  APP_STATE.prayerTimerId = setInterval(function () {
    APP_STATE.prayerRemaining -= 1;
    const rem = Math.max(0, APP_STATE.prayerRemaining);
    const pct = Math.min(100, Math.round(((30 - rem) / 30) * 100));
    progressFill.style.width = pct + '%';

    if (rem > 0) {
      pillLabel.textContent = rem + ' detik';
      btnClose.textContent = '⏳ Tunggu ' + rem + ' Detik';
      statusText.textContent = 'Mohon baca doa hingga waktu selesai (tersisa ' + rem + ' detik)...';
    } else {
      clearInterval(APP_STATE.prayerTimerId);
      APP_STATE.prayerTimerId = null;
      pillLabel.textContent = 'Selesai ✓';
      btnClose.disabled = false;
      btnClose.textContent = '✓ Aamiin, Lanjut ke Aplikasi';
      statusText.textContent = 'Waktu membaca selesai. Anda dapat menutup jendela doa sekarang.';
    }
  }, 1000);
}

function closePrayerModal() {
  if (APP_STATE.prayerRemaining > 0) return;
  clearInterval(APP_STATE.prayerTimerId);
  APP_STATE.prayerTimerId = null;
  APP_STATE.prayerActive = false;
  document.getElementById('prayerOverlay').classList.add('hidden');
  showToast('success', 'Aamiin Ya Rabbal Alamin', 'Semoga seluruh persiapan dilancarkan dan diberkahi.');
}

function handleLogout() {
  const tokenToInvalidate = APP_STATE.token;
  clearRecoveryStorage();
  closePresencePopover();
  showLoading('Keluar dari aplikasi...', 'Menutup sesi secara aman.');

  const finishLogout = function () {
    stopSmartAutoRefresh();
    clearInterval(APP_STATE.prayerTimerId);

    APP_STATE.token = null;
    applyRoleState('admin');
    APP_STATE.version = null;
    APP_STATE.data = null;
    APP_STATE.presence = { count: 0, selfCode: '', users: [] };
    APP_STATE.activeTab = 'dashboard';
    APP_STATE.isSyncing = false;
    APP_STATE.prayerActive = false;
    APP_STATE.prayerRemaining = 30;
    APP_STATE.pendingDelete = null;
    APP_STATE.pendingArchive = null;
    APP_STATE.returnToBarangAfterKategori = false;
    APP_STATE.tamuBatchRows = [];
    APP_STATE.parentMode = false;
    APP_STATE.parentData = null;
    APP_STATE.parentSelectedSide = '';
    APP_STATE.filters = createDefaultFilters();

    document.querySelectorAll('.modal-backdrop').forEach(function (m) {
      m.classList.add('hidden');
    });
    document.getElementById('prayerOverlay').classList.add('hidden');
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('parentShell').classList.add('hidden');
    dismissRecoveryBanner();
    closePresencePopover();
    document.getElementById('appContent').innerHTML = '';
    document.getElementById('parentContent').innerHTML = '';

    const loginView = document.getElementById('loginView');
    const pinInput = document.getElementById('loginPinInput');
    const chkPrayer = document.getElementById('chkShowPrayer');
    const errBox = document.getElementById('loginErrorBox');
    const noticeBox = document.getElementById('loginRecoveryNotice');

    pinInput.value = '';
    pinInput.type = 'password';
    chkPrayer.checked = false;
    errBox.classList.add('hidden');
    errBox.textContent = '';
    if (noticeBox) noticeBox.classList.add('hidden');

    loginView.classList.remove('hidden');
    hideLoading();
    showToast('info', 'Logout Berhasil', 'Anda telah kembali ke halaman login awal.');
    setTimeout(function () { pinInput.focus(); }, 100);
  };

  if (!tokenToInvalidate) {
    finishLogout();
    return;
  }

  callServer('logoutSession', [tokenToInvalidate], 10000)
    .then(finishLogout)
    .catch(finishLogout);
}

function handleAuthExpired(msg) {
  showToast('error', 'Sesi Berakhir', msg || 'Silakan login kembali dengan PIN Anda.');
  handleLogout();
}

/* ==========================================================================
   9. MODE ORANG TUA (LIHAT TOTAL & DAFTAR TAMU PER PIHAK + AJUKAN TAMU)
   ========================================================================== */
function copyParentPortalLink() {
  const baseUrl = window.location.href.split('#')[0].split('?')[0];
  const parentUrl = baseUrl + '#ortu';

  const onCopied = function () {
    showToast(
      'success',
      'Link Portal Orang Tua Disalin',
      'Bagikan tautan ini ke Orang Tua agar langsung masuk ke Mode Orang Tua: ' + parentUrl,
      5500
    );
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(parentUrl)
      .then(onCopied)
      .catch(function () {
        window.prompt('Salin tautan khusus Mode Orang Tua berikut:', parentUrl);
      });
  } else {
    window.prompt('Salin tautan khusus Mode Orang Tua berikut:', parentUrl);
  }
}

function enterParentMode(preselectedSide) {
  stopSmartAutoRefresh();
  APP_STATE.parentMode = true;
  APP_STATE.parentSelectedSide = preselectedSide || '';
  APP_STATE.parentFilters = createDefaultParentFilters();

  showLoading('Membuka Portal Orang Tua...', 'Memuat data total dan daftar tamu undangan terbaru.');
  callServer('getParentGuestData', [])
    .then(function (res) {
      hideLoading();
      if (!res || !res.success || !res.data) {
        APP_STATE.parentMode = false;
        showToast('error', 'Gagal Memuat Portal Orang Tua', (res && res.message) ? res.message : 'Coba beberapa saat lagi.');
        return;
      }

      APP_STATE.parentData = res.data;
      document.getElementById('loginView').classList.add('hidden');
      document.getElementById('appShell').classList.add('hidden');
      document.getElementById('parentShell').classList.remove('hidden');

      updateParentShellMeta();
      renderParentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    })
    .catch(function (err) {
      hideLoading();
      APP_STATE.parentMode = false;
      showToast('error', 'Gagal Memuat Portal Orang Tua', err.message);
    });
}

function refreshParentGuestData() {
  if (!APP_STATE.parentMode) return;
  showLoading('Memperbarui Daftar Tamu...', 'Mengambil data tamu dan status pengajuan terbaru.');
  callServer('getParentGuestData', [])
    .then(function (res) {
      hideLoading();
      if (res && res.success && res.data) {
        APP_STATE.parentData = res.data;
        updateParentShellMeta();
        renderParentView();
        showToast('success', 'Data Diperbarui', 'Daftar tamu dan status pengajuan terbaru berhasil dimuat.');
      } else {
        showToast('error', 'Gagal Memperbarui', (res && res.message) ? res.message : 'Tidak dapat memuat data.');
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Memperbarui', err.message);
    });
}

function exitParentMode() {
  APP_STATE.parentMode = false;
  APP_STATE.parentData = null;
  APP_STATE.parentSelectedSide = '';
  APP_STATE.parentFilters = createDefaultParentFilters();

  document.querySelectorAll('.modal-backdrop').forEach(function (m) {
    m.classList.add('hidden');
  });
  document.getElementById('parentShell').classList.add('hidden');
  document.getElementById('parentContent').innerHTML = '';
  document.getElementById('loginView').classList.remove('hidden');

  try {
    if (window.location.hash === '#ortu') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  } catch (e) {}

  const pinEl = document.getElementById('loginPinInput');
  if (pinEl) pinEl.focus();
}

function updateParentShellMeta() {
  const pd = APP_STATE.parentData;
  if (!pd) return;
  const couple = (pd.acara && pd.acara.nama_pasangan)
    ? ('Daftar Tamu — ' + pd.acara.nama_pasangan)
    : 'Portal Daftar Tamu Undangan';
  const titleEl = document.getElementById('parentHeaderCoupleName');
  const dateEl = document.getElementById('parentHeaderTodayDate');
  if (titleEl) titleEl.textContent = couple;
  if (dateEl) dateEl.textContent = getTodayDDMMYYYY();
}

function selectParentSide(side) {
  APP_STATE.parentSelectedSide = side || '';
  APP_STATE.parentFilters = createDefaultParentFilters();
  renderParentView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderParentView() {
  if (!APP_STATE.parentData) return;
  const container = document.getElementById('parentContent');
  if (!container) return;
  if (typeof window.renderParentPortalView === 'function') {
    container.innerHTML = window.renderParentPortalView();
  }
}

/* --- Modal Ajukan Tamu oleh Orang Tua --- */
function updateParentProposalPhaseStyles() {
  const chkLam = document.getElementById('prtFaseLamaran');
  const chkNik = document.getElementById('prtFasePernikahan');
  const optLam = document.getElementById('prtOptLamaran');
  const optNik = document.getElementById('prtOptPernikahan');
  if (optLam && chkLam) optLam.classList.toggle('is-checked', chkLam.checked);
  if (optNik && chkNik) optNik.classList.toggle('is-checked-gold', chkNik.checked);
}

function updateParentProposalPreview() {
  const und = parseFormattedNumber(document.getElementById('prtUndangan').value);
  const asm = Number(document.getElementById('prtAsumsi').value) || 0;
  const est = Math.round(und * asm);
  const el = document.getElementById('prtPreviewHadir');
  if (el) el.textContent = formatNumber(est) + ' orang';
}

function openParentProposalModal() {
  if (!APP_STATE.parentData) return;
  document.getElementById('formParentProposal').reset();
  APP_STATE.parentProposalDupIgnoredSig = '';

  const tamuList = APP_STATE.parentData.tamu || [];
  const prgList = APP_STATE.parentData.pengajuanTamu || [];
  const dynamicPihak = collectUniqueValues(tamuList.concat(prgList), 'pihak');
  const dynamicKat = collectUniqueValues(tamuList.concat(prgList), 'kategoriUndangan');

  const defaultSide = (APP_STATE.parentSelectedSide === 'Keluarga Pria' || APP_STATE.parentSelectedSide === 'Keluarga Wanita')
    ? APP_STATE.parentSelectedSide
    : 'Keluarga Pria';

  document.getElementById('prtFaseLamaran').checked = false;
  document.getElementById('prtFasePernikahan').checked = true;
  updateParentProposalPhaseStyles();

  populateComboSelect('prtPihak', COMBO_PRESETS.tmuPihak, dynamicPihak, defaultSide, '-- Pilih Pihak Keluarga --', false);
  populateComboSelect('prtKategori', COMBO_PRESETS.tmuKategori, dynamicKat, 'Keluarga Besar', '-- Pilih Kategori Undangan --', false);

  setFormattedInputValue('prtUndangan', 1, false);
  document.getElementById('prtAsumsi').value = 2;
  updateParentProposalPreview();

  const dupBox = document.getElementById('prtDupBox');
  if (dupBox) dupBox.innerHTML = '';

  openModal('modalParentProposal');
  setTimeout(function () {
    const inp = document.getElementById('prtKodeOrtu');
    if (inp) inp.focus();
  }, 100);
}

function findSimilarMatchesInParentMode(candidateName) {
  const trimmed = String(candidateName || '').trim();
  if (trimmed.length < 2 || !APP_STATE.parentData) return [];

  const tamuList = APP_STATE.parentData.tamu || [];
  const prgList = (APP_STATE.parentData.pengajuanTamu || []).filter(function (p) {
    return p.status === 'Menunggu ACC';
  });

  const trailingFreq = {};
  const addTrailing = function (raw) {
    const cleaned = String(raw || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
    const parts = cleaned ? cleaned.split(/\s+/) : [];
    if (parts.length >= 2) {
      const last = parts[parts.length - 1].toLowerCase();
      trailingFreq[last] = (trailingFreq[last] || 0) + 1;
    }
  };
  tamuList.forEach(function (t) { addTrailing(t.namaKelompok); });
  prgList.forEach(function (p) { addTrailing(p.namaKelompok); });
  addTrailing(trimmed);

  const matches = [];
  tamuList.forEach(function (t) {
    const cmp = compareTwoTamuNames(trimmed, t.namaKelompok, trailingFreq);
    if (cmp) {
      matches.push({
        key: 'TMU:' + t.id,
        name: t.namaKelompok,
        sourceLabel: t.pihak + (t.kategoriUndangan ? ' • ' + t.kategoriUndangan : '') + ' (' + t.fase + ')',
        reason: cmp.reason,
        score: cmp.score
      });
    }
  });

  prgList.forEach(function (p) {
    const cmp = compareTwoTamuNames(trimmed, p.namaKelompok, trailingFreq);
    if (cmp) {
      matches.push({
        key: 'PRG:' + p.id,
        name: p.namaKelompok,
        sourceLabel: 'Sudah diajukan oleh ' + p.pengaju + ' (Menunggu ACC)',
        reason: cmp.reason,
        score: cmp.score
      });
    }
  });

  matches.sort(function (a, b) { return b.score - a.score; });
  return matches.slice(0, 4);
}

function onParentProposalNameInput() {
  APP_STATE.parentProposalDupIgnoredSig = '';
  refreshParentProposalDupUI();
}

function refreshParentProposalDupUI() {
  const box = document.getElementById('prtDupBox');
  const inp = document.getElementById('prtNamaKelompok');
  if (!box || !inp) return;

  const name = inp.value.trim();
  const matches = findSimilarMatchesInParentMode(name);
  if (!matches.length) {
    box.innerHTML = '';
    return;
  }

  const sig = buildDupSignature(name, matches);
  if (APP_STATE.parentProposalDupIgnoredSig === sig) {
    box.innerHTML =
      '<div class="dup-ignored-box">' +
        '<span>✓ Ditandai sebagai <strong>orang yang berbeda</strong>. Pengajuan dapat dilanjutkan.</span>' +
        '<button type="button" class="btn btn-secondary btn-sm" style="min-height:26px;padding:2px 9px;font-size:11.5px;" onclick="unignoreParentProposalDup()">Tampilkan lagi</button>' +
      '</div>';
    return;
  }

  const itemsHtml = matches.map(function (m) {
    return '<li><strong>' + escapeHtml(m.name) + '</strong> <span class="badge badge-amber" style="font-size:10px;padding:1px 6px;">' + escapeHtml(m.reason) + '</span> — ' + escapeHtml(m.sourceLabel) + '</li>';
  }).join('');

  box.innerHTML =
    '<div class="dup-warn-box">' +
      '<div class="dup-warn-head">⚠️ Nama Mirip / Sudah Tercatat di Daftar Tamu:</div>' +
      '<ul class="dup-warn-list">' + itemsHtml + '</ul>' +
      '<div class="dup-warn-actions">' +
        '<span style="font-size:11.5px;">Mohon cek dulu agar tidak ganda. Jika orang berbeda, klik tombol di samping.</span>' +
        '<button type="button" class="btn btn-outline btn-sm" style="min-height:28px;padding:3px 10px;font-size:12px;" onclick="ignoreParentProposalDup()">✓ Abaikan, Ini Orang Berbeda</button>' +
      '</div>' +
    '</div>';
}

function ignoreParentProposalDup() {
  const inp = document.getElementById('prtNamaKelompok');
  if (!inp) return;
  const matches = findSimilarMatchesInParentMode(inp.value.trim());
  APP_STATE.parentProposalDupIgnoredSig = buildDupSignature(inp.value.trim(), matches);
  refreshParentProposalDupUI();
}

function unignoreParentProposalDup() {
  APP_STATE.parentProposalDupIgnoredSig = '';
  refreshParentProposalDupUI();
}

function handleParentProposalSubmit(e) {
  e.preventDefault();
  try {
    const kodeOrangTua = (document.getElementById('prtKodeOrtu').value || '').trim();
    if (!kodeOrangTua) {
      showToast('error', 'Kode Panggilan Wajib Diisi', 'Masukkan kode panggilan orang tua Anda terlebih dahulu.');
      document.getElementById('prtKodeOrtu').focus();
      return;
    }

    const undangLamaran = document.getElementById('prtFaseLamaran').checked;
    const undangPernikahan = document.getElementById('prtFasePernikahan').checked;
    if (!undangLamaran && !undangPernikahan) {
      showToast('error', 'Acara Belum Dipilih', 'Centang minimal satu acara tujuan undangan (Lamaran dan/atau Pernikahan).');
      return;
    }

    const pihak = readComboValue('prtPihak', 'Pihak Keluarga', true);
    const kategoriUndangan = readComboValue('prtKategori', 'Kategori Undangan', true);
    const namaKelompok = (document.getElementById('prtNamaKelompok').value || '').trim();
    if (!namaKelompok) {
      showToast('error', 'Nama Tamu Kosong', 'Isi nama tamu atau kelompok yang ingin diajukan.');
      return;
    }

    const jumlahUndangan = parseFormattedNumber(document.getElementById('prtUndangan').value);
    const asumsi = Number(document.getElementById('prtAsumsi').value) || 0;
    if (jumlahUndangan <= 0) {
      showToast('error', 'Jumlah Undangan Tidak Valid', 'Jumlah undangan minimal 1.');
      return;
    }
    if (asumsi <= 0) {
      showToast('error', 'Perkiraan Orang Tidak Valid', 'Perkiraan orang per undangan harus lebih dari 0.');
      return;
    }

    const matches = findSimilarMatchesInParentMode(namaKelompok);
    if (matches.length > 0) {
      const sig = buildDupSignature(namaKelompok, matches);
      if (APP_STATE.parentProposalDupIgnoredSig !== sig) {
        refreshParentProposalDupUI();
        showToast(
          'error',
          'Cek Nama Mirip / Sudah Tercatat',
          'Nama "' + namaKelompok + '" mirip dengan data yang sudah ada. Jika memang orang berbeda, klik "✓ Abaikan, Ini Orang Berbeda" lalu kirim lagi.'
        );
        return;
      }
    }

    const payload = {
      kodeOrangTua: kodeOrangTua,
      undangLamaran: undangLamaran,
      undangPernikahan: undangPernikahan,
      pihak: pihak,
      kategoriUndangan: kategoriUndangan,
      namaKelompok: namaKelompok,
      jumlahUndangan: jumlahUndangan,
      asumsiPerUndangan: asumsi,
      catatan: (document.getElementById('prtCatatan').value || '').trim()
    };

    showLoading('Mengirim Pengajuan Tamu...', 'Memverifikasi kode panggilan dan mencatat pengajuan untuk di-ACC Admin.');
    callServer('submitParentGuestProposal', [payload])
      .then(function (res) {
        hideLoading();
        if (!res || !res.success) {
          showToast('error', 'Pengajuan Ditolak', (res && res.message) ? res.message : 'Gagal mengirim pengajuan tamu.');
          return;
        }
        closeModal('modalParentProposal');
        if (res.data) {
          APP_STATE.parentData = res.data;
          updateParentShellMeta();
          renderParentView();
        }
        showToast('success', 'Pengajuan Terkirim', res.message || 'Pengajuan tamu berhasil dikirim dan menunggu ACC.', 5200);
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Mengirim Pengajuan', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Data Belum Lengkap', valErr.message);
  }
}

/* --- Modal ACC / Tolak Pengajuan Tamu oleh Admin --- */
function openReviewProposalModal(proposalId, decision) {
  if (APP_STATE.isReadOnly) return;
  const list = (APP_STATE.data && APP_STATE.data.pengajuanTamu) ? APP_STATE.data.pengajuanTamu : [];
  const item = list.find(function (p) { return p.id === proposalId; });
  if (!item) return;

  const isApprove = decision === 'approve';
  document.getElementById('revPrgId').value = item.id;
  document.getElementById('revPrgDecision').value = isApprove ? 'approve' : 'reject';
  document.getElementById('revPrgAdminNote').value = '';

  const titleEl = document.getElementById('revPrgTitle');
  const descEl = document.getElementById('revPrgDesc');
  const sumEl = document.getElementById('revPrgSummary');
  const dupBox = document.getElementById('revPrgDupBox');
  const btn = document.getElementById('btnConfirmReviewProposal');

  titleEl.textContent = isApprove ? '✅ Setujui (ACC) Pengajuan Tamu' : '✕ Tolak Pengajuan Tamu';
  titleEl.style.color = isApprove ? 'var(--green-text)' : 'var(--red-text)';
  descEl.textContent = isApprove
    ? 'Jika disetujui, data berikut otomatis masuk ke Daftar Tamu resmi & perhitungan catering:'
    : 'Pengajuan berikut akan ditandai Ditolak (tidak dimasukkan ke Daftar Tamu resmi):';

  sumEl.innerHTML =
    '<div class="fw-bold" style="font-size:14px;">' + escapeHtml(item.namaKelompok) + '</div>' +
    '<div style="margin-top:4px;font-size:12.5px;color:var(--text-body);">' +
      '👨‍👩‍👧 Diajukan oleh: <strong>' + escapeHtml(item.pengaju) + '</strong><br>' +
      '🎉 Acara: <strong>' + escapeHtml(item.fase) + '</strong> &bull; Pihak: <strong>' + escapeHtml(item.pihak) + '</strong><br>' +
      '🏷️ Kategori: <strong>' + escapeHtml(item.kategoriUndangan || '-') + '</strong><br>' +
      '✉️ Jumlah: <strong>' + formatNumber(item.jumlahUndangan) + ' undangan</strong> (&times; ' + formatDecimalID(item.asumsiPerUndangan) + ' org = ~' + formatNumber(item.estimasiHadir) + ' org hadir)' +
      (item.catatan ? ('<br>📝 Catatan: ' + escapeHtml(item.catatan)) : '') +
    '</div>';

  // Cek otomatis apakah nama mirip dengan daftar tamu yang sudah ada
  if (dupBox) {
    const matches = isApprove ? findSimilarTamuMatches(item.namaKelompok, '', '') : [];
    if (matches.length > 0) {
      dupBox.innerHTML =
        '<div class="dup-warn-box">' +
          '<div class="dup-warn-head">⚠️ Peringatan: Nama Mirip Ditemukan di Daftar Tamu</div>' +
          '<ul class="dup-warn-list">' +
            matches.map(function (m) {
              return '<li><strong>' + escapeHtml(m.name) + '</strong> (' + escapeHtml(m.reason) + ') — ' + escapeHtml(m.sourceLabel) + '</li>';
            }).join('') +
          '</ul>' +
        '</div>';
    } else {
      dupBox.innerHTML = '';
    }
  }

  btn.className = isApprove ? 'btn btn-primary' : 'btn btn-danger-solid';
  btn.textContent = isApprove ? '✅ Ya, ACC & Masukkan Tamu' : '✕ Ya, Tolak Pengajuan';

  openModal('modalReviewProposal');
}

function handleReviewProposalSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;

  const id = document.getElementById('revPrgId').value.trim();
  const decision = document.getElementById('revPrgDecision').value.trim();
  const adminNote = (document.getElementById('revPrgAdminNote').value || '').trim();
  if (!id || !decision) return;

  const isApprove = decision === 'approve';
  showLoading(
    isApprove ? 'Menyetujui (ACC) Pengajuan Tamu...' : 'Menolak Pengajuan Tamu...',
    isApprove ? 'Memasukkan tamu ke Daftar Tamu resmi dan menghitung ulang catering.' : 'Memperbarui status pengajuan di Spreadsheet.'
  );
  callServer('reviewGuestProposal', [APP_STATE.token, id, decision, adminNote])
    .then(function (res) {
      hideLoading();
      applyWriteResponse(res, 'modalReviewProposal');
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Memproses Pengajuan', err.message);
    });
}

/* ==========================================================================
   10. SMART AUTO-REFRESH PER 30 DETIK + HEARTBEAT PENGUNJUNG AKTIF
   ========================================================================== */
function startSmartAutoRefresh() {
  stopSmartAutoRefresh();
  APP_STATE.syncTimerId = setInterval(function () {
    runBackgroundSync();
  }, 30000);
}

function stopSmartAutoRefresh() {
  if (APP_STATE.syncTimerId) {
    clearInterval(APP_STATE.syncTimerId);
    APP_STATE.syncTimerId = null;
  }
}

function shouldPauseAutoRefresh() {
  if (!APP_STATE.token || APP_STATE.parentMode) return true;
  if (APP_STATE.isBusy || APP_STATE.isSyncing) return true;
  if (APP_STATE.prayerActive) return true;
  if (document.hidden) return true;
  if (isAnyModalOpen()) return true;
  if (Date.now() - APP_STATE.lastUserTypingAt < 4000) return true;

  const activeEl = document.activeElement;
  if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT')) {
    return true;
  }
  return false;
}

function runBackgroundSync() {
  if (!APP_STATE.token || APP_STATE.parentMode || document.hidden || APP_STATE.isBusy || APP_STATE.isSyncing) {
    return;
  }

  if (shouldPauseAutoRefresh()) {
    updateSyncIndicator('paused', 'Dijeda sementara');
    callServer('heartbeatPresence', [APP_STATE.token], 10000)
      .then(function (res) {
        if (res && res.success && res.presence && APP_STATE.token) {
          renderPresenceUI(res.presence);
        }
      })
      .catch(function () {});
    return;
  }

  APP_STATE.isSyncing = true;
  updateSyncIndicator('syncing', 'Menyinkronkan...');

  callServer('syncData', [APP_STATE.token, APP_STATE.version], 20000)
    .then(function (res) {
      APP_STATE.isSyncing = false;
      if (!APP_STATE.token) return;

      if (res && res.authError) {
        handleAuthExpired(res.message);
        return;
      }

      if (res && res.success) {
        if (res.role) applyRoleState(res.role);
        if (res.presence) renderPresenceUI(res.presence);
        const nowTime = formatClockNow();
        if (res.hasChanges && res.data) {
          const scrollY = window.scrollY;
          APP_STATE.version = res.version;
          APP_STATE.data = res.data;
          updateShellMeta();
          renderActiveView();
          window.scrollTo(0, scrollY);
          updateSyncIndicator('ok', nowTime + ' (Diperbarui)');
        } else {
          updateSyncIndicator('ok', nowTime);
        }
      } else {
        updateSyncIndicator('paused', 'Menunggu koneksi');
      }
    })
    .catch(function () {
      APP_STATE.isSyncing = false;
      if (APP_STATE.token) {
        updateSyncIndicator('paused', 'Offline sementara');
      }
    });
}

function manualRefreshData() {
  if (!APP_STATE.token) return;
  showLoading('Menyinkronkan Data...', 'Mengambil pembaruan terbaru dari Google Spreadsheet.');
  callServer('getAllData', [APP_STATE.token])
    .then(function (res) {
      hideLoading();
      if (res && res.authError) {
        handleAuthExpired(res.message);
        return;
      }
      if (res && res.success && res.data) {
        if (res.role) applyRoleState(res.role);
        APP_STATE.version = res.version;
        APP_STATE.data = res.data;
        updateShellMeta();
        if (res.presence) renderPresenceUI(res.presence);
        renderActiveView();
        updateSyncIndicator('ok', formatClockNow());
        showToast('success', 'Data Tersinkronisasi', 'Seluruh data terbaru dari Spreadsheet berhasil dimuat.');
      } else {
        showToast('error', 'Gagal Sinkronisasi', (res && res.message) ? res.message : 'Tidak dapat memuat data.');
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Sinkronisasi', err.message);
    });
}

function updateSyncIndicator(state, text) {
  const dot = document.getElementById('syncDot');
  const timeEl = document.getElementById('syncTimeText');
  if (!dot || !timeEl) return;
  dot.className = 'sync-dot' + (state === 'syncing' ? ' syncing' : (state === 'paused' ? ' paused' : ''));
  timeEl.textContent = text || 'Baru saja';
}

function formatClockNow() {
  const d = new Date();
  const hh = ('0' + d.getHours()).slice(-2);
  const mm = ('0' + d.getMinutes()).slice(-2);
  const ss = ('0' + d.getSeconds()).slice(-2);
  return hh + ':' + mm + ':' + ss;
}

/* ==========================================================================
   11. NAVIGASI TAB, CEKLIS "LAMARAN SELESAI" & PENGHITUNG AKTIF vs ARSIP
   ========================================================================== */
function tamuIncludesPhase(itemFase, targetPhase) {
  const f = String(itemFase || 'Pernikahan');
  if (targetPhase === 'Lamaran') return f === 'Lamaran' || f === 'Lamaran & Pernikahan';
  if (targetPhase === 'Pernikahan') return f === 'Pernikahan' || f === 'Lamaran & Pernikahan';
  return true;
}

function getActiveRecords(list) {
  return (list || []).filter(function (x) { return !x.isArchived; });
}

function getArchivedRecords(list) {
  return (list || []).filter(function (x) { return Boolean(x.isArchived); });
}

function countActivePhaseItems(list) {
  const activeOnly = getActiveRecords(list);
  if (!isLamaranCompleted()) return activeOnly.length;
  return activeOnly.filter(function (x) { return x.fase !== 'Lamaran'; }).length;
}

function countPendingProposals(d) {
  const arr = (d && d.pengajuanTamu) ? d.pengajuanTamu : [];
  return arr.filter(function (p) { return p.status === 'Menunggu ACC'; }).length;
}

function countAllArchivedItems(d) {
  if (!d) return 0;
  return (
    getArchivedRecords(d.barang).length +
    getArchivedRecords(d.vendor).length +
    getArchivedRecords(d.treatment).length +
    getArchivedRecords(d.checklist).length +
    getArchivedRecords(d.tamu).length +
    getArchivedRecords(d.tabungan).length
  );
}

function updateShellMeta() {
  const d = APP_STATE.data;
  if (!d) return;

  const coupleName = (d.pengaturan && d.pengaturan.nama_pasangan)
    ? d.pengaturan.nama_pasangan
    : 'Perencanaan Lamaran & Pernikahan';
  document.getElementById('headerCoupleName').textContent = coupleName;
  document.getElementById('headerTodayDate').textContent = getTodayDDMMYYYY();

  const sheetLink = document.getElementById('btnOpenSheet');
  if (sheetLink) {
    if (!APP_STATE.isReadOnly && d.spreadsheetUrl) {
      sheetLink.href = d.spreadsheetUrl;
      sheetLink.classList.remove('hidden');
    } else {
      sheetLink.href = '#';
      sheetLink.classList.add('hidden');
    }
  }

  document.getElementById('navCountBarang').textContent = formatNumber(countActivePhaseItems(d.barang));
  document.getElementById('navCountVendor').textContent = formatNumber(countActivePhaseItems(d.vendor));
  const navTrt = document.getElementById('navCountTreatment');
  if (navTrt) navTrt.textContent = formatNumber(countActivePhaseItems(d.treatment));
  document.getElementById('navCountChecklist').textContent = formatNumber(getActiveRecords(d.checklist).length);
  document.getElementById('navCountTamu').textContent = formatNumber(countActivePhaseItems(d.tamu));
  document.getElementById('navCountTabungan').textContent = formatNumber(countActivePhaseItems(d.tabungan));
  const navArsip = document.getElementById('navCountArsip');
  if (navArsip) navArsip.textContent = formatNumber(countAllArchivedItems(d));

  const pendingBadge = document.getElementById('navPendingTamuBadge');
  if (pendingBadge) {
    const pendingCount = countPendingProposals(d);
    pendingBadge.textContent = formatNumber(pendingCount) + ' ACC';
    pendingBadge.classList.toggle('hidden', pendingCount === 0);
  }
}

function switchTab(tabName) {
  closePresencePopover();
  APP_STATE.activeTab = tabName;
  document.querySelectorAll('#mainNavTabs .nav-tab').forEach(function (btn) {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
  });
  renderActiveView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderActiveView() {
  if (!APP_STATE.data) return;
  const container = document.getElementById('appContent');
  if (!container) return;

  if (typeof window.renderModuleView === 'function') {
    container.innerHTML = window.renderModuleView(APP_STATE.activeTab);
  }
}

function handleToggleLamaranSelesai(checkboxEl) {
  if (APP_STATE.isReadOnly) {
    if (checkboxEl) checkboxEl.checked = isLamaranCompleted();
    return;
  }
  const nextDone = Boolean(checkboxEl && checkboxEl.checked);
  const tgl = nextDone ? getTodayDDMMYYYY() : '';

  showLoading(
    nextDone ? 'Menandai Lamaran Selesai...' : 'Mengaktifkan Kembali Fase Lamaran...',
    'Memisahkan perhitungan nominal fase aktif di Dashboard dan Spreadsheet.'
  );
  callServer('toggleLamaranSelesai', [APP_STATE.token, nextDone, tgl])
    .then(function (res) {
      hideLoading();
      if (!applyWriteResponse(res, null)) {
        renderActiveView();
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Memperbarui Status Lamaran', err.message);
      renderActiveView();
    });
}

function applyWriteResponse(res, modalToClose) {
  if (res && res.authError) {
    handleAuthExpired(res.message);
    return false;
  }
  if (!res || !res.success) {
    showToast('error', 'Proses Gagal', (res && res.message) ? res.message : 'Terjadi kesalahan saat menyimpan data.');
    return false;
  }
  if (modalToClose) closeModal(modalToClose);
  if (res.presence) renderPresenceUI(res.presence);
  if (res.data) {
    APP_STATE.version = res.version;
    APP_STATE.data = res.data;
    updateShellMeta();
    renderActiveView();
    updateSyncIndicator('ok', formatClockNow());
  }
  showToast('success', 'Berhasil', res.message || 'Data berhasil diperbarui dan disinkronkan.');
  return true;
}

/* ==========================================================================
   12. MANAJEMEN MODAL, KONFIRMASI ARSIP & KONFIRMASI HAPUS ("hapus")
   ========================================================================== */
function openModal(modalId) {
  closePresencePopover();
  const el = document.getElementById(modalId);
  if (el) {
    el.classList.remove('hidden');
    const body = el.querySelector('.modal-body');
    if (body) body.scrollTop = 0;
  }
}

function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.add('hidden');

  if (modalId === 'modalDeleteConfirm') {
    const inp = document.getElementById('deleteConfirmInput');
    const btn = document.getElementById('btnConfirmDeleteExec');
    if (inp) {
      inp.value = '';
      inp.classList.remove('is-valid');
    }
    if (btn) btn.disabled = true;
  }

  if (modalId === 'modalArchiveConfirm') {
    const inp = document.getElementById('archiveReasonInput');
    if (inp) inp.value = '';
    APP_STATE.pendingArchive = null;
  }

  if (modalId === 'modalPhotoViewer') {
    APP_STATE.photoViewer.deleteArmed = false;
    const img = document.getElementById('photoViewerImg');
    if (img) img.classList.remove('is-zoomed');
  }

  if (modalId === 'modalKategori' && APP_STATE.returnToBarangAfterKategori && !APP_STATE.isReadOnly) {
    APP_STATE.returnToBarangAfterKategori = false;
    populateBarangKategoriSelect(document.getElementById('brgKategori').value);
    openModal('modalBarang');
  }
}

function isAnyModalOpen() {
  return document.querySelectorAll('.modal-backdrop:not(.hidden)').length > 0;
}

function openArchiveConfirm(entityType, id, labelText) {
  if (APP_STATE.isReadOnly) return;
  APP_STATE.pendingArchive = { type: entityType, id: id, label: labelText };
  document.getElementById('archiveItemSummary').textContent = labelText || id;
  const inp = document.getElementById('archiveReasonInput');
  if (inp) inp.value = '';
  openModal('modalArchiveConfirm');
  setTimeout(function () { if (inp) inp.focus(); }, 100);
}

function handleArchiveConfirmSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  const target = APP_STATE.pendingArchive;
  if (!target || !APP_STATE.token) return;

  const reason = (document.getElementById('archiveReasonInput').value || '').trim();
  closeModal('modalArchiveConfirm');
  showLoading('Mengarsipkan Data...', 'Memindahkan "' + target.label + '" ke Pusat Arsip.');

  callServer('setArchiveStatus', [APP_STATE.token, target.type, target.id, true, reason])
    .then(function (res) {
      hideLoading();
      applyWriteResponse(res, null);
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Mengarsipkan', err.message);
    });
}

function restoreArchivedItem(entityType, id, labelText) {
  if (APP_STATE.isReadOnly || !APP_STATE.token) return;
  showLoading('Memulihkan Data...', 'Mengembalikan "' + (labelText || id) + '" ke daftar aktif.');
  callServer('setArchiveStatus', [APP_STATE.token, entityType, id, false, ''])
    .then(function (res) {
      hideLoading();
      applyWriteResponse(res, null);
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Memulihkan Data', err.message);
    });
}

function openDeleteConfirm(entityType, id, labelText) {
  if (APP_STATE.isReadOnly) return;
  APP_STATE.pendingDelete = { type: entityType, id: id, label: labelText };
  document.getElementById('deleteItemSummary').textContent = labelText || id;

  const inp = document.getElementById('deleteConfirmInput');
  const btn = document.getElementById('btnConfirmDeleteExec');
  const hint = document.getElementById('deleteVerifyHint');

  if (inp) {
    inp.value = '';
    inp.classList.remove('is-valid');
  }
  if (btn) btn.disabled = true;
  if (hint) {
    hint.textContent = 'Tombol hapus akan aktif otomatis setelah kata "hapus" diketik dengan benar.';
    hint.style.color = '';
  }

  openModal('modalDeleteConfirm');
  setTimeout(function () {
    if (inp) inp.focus();
  }, 100);
}

function onDeleteConfirmInputChange() {
  const inp = document.getElementById('deleteConfirmInput');
  const btn = document.getElementById('btnConfirmDeleteExec');
  const hint = document.getElementById('deleteVerifyHint');
  if (!inp || !btn) return;

  const val = String(inp.value || '').trim().toLowerCase();
  const isMatch = val === 'hapus';

  btn.disabled = !isMatch;
  inp.classList.toggle('is-valid', isMatch);

  if (hint) {
    if (isMatch) {
      hint.textContent = '✓ Kata cocok. Klik "Ya, Hapus Permanen" untuk melanjutkan penghapusan.';
      hint.style.color = 'var(--green-text)';
    } else if (val.length > 0) {
      hint.textContent = 'Ketik persis kata "hapus" untuk membuka tombol hapus.';
      hint.style.color = 'var(--red-text)';
    } else {
      hint.textContent = 'Tombol hapus akan aktif otomatis setelah kata "hapus" diketik dengan benar.';
      hint.style.color = '';
    }
  }
}

function handleDeleteConfirmSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  const inp = document.getElementById('deleteConfirmInput');
  const val = String(inp ? inp.value : '').trim().toLowerCase();
  if (val !== 'hapus') {
    showToast('error', 'Konfirmasi Belum Sesuai', 'Ketik kata "hapus" terlebih dahulu untuk menghapus data.');
    if (inp) inp.focus();
    return;
  }
  executeConfirmedDelete();
}

function executeConfirmedDelete() {
  if (APP_STATE.isReadOnly) return;
  const target = APP_STATE.pendingDelete;
  if (!target || !APP_STATE.token) return;

  const methodMap = {
    barang: 'deleteBarang',
    kategori: 'deleteKategori',
    vendor: 'deleteVendor',
    treatment: 'deleteTreatment',
    checklist: 'deleteChecklist',
    tamu: 'deleteTamu',
    pengajuan: 'deleteGuestProposal',
    tabungan: 'deleteTabungan'
  };

  const serverMethod = methodMap[target.type];
  if (!serverMethod) return;

  closeModal('modalDeleteConfirm');
  showLoading('Menghapus data...', 'Menghapus "' + target.label + '" dan memperbarui tampilan.');

  callServer(serverMethod, [APP_STATE.token, target.id])
    .then(function (res) {
      hideLoading();
      APP_STATE.pendingDelete = null;
      const ok = applyWriteResponse(res, null);
      if (ok && target.type === 'kategori') {
        renderKategoriManagerList();
      }
    })
    .catch(function (err) {
      hideLoading();
      APP_STATE.pendingDelete = null;
      showToast('error', 'Gagal Menghapus', err.message);
    });
}

/* ==========================================================================
   13. MODAL & FORM: BELANJA BARANG (FASE + PAKETAN + BUKTI FOTO) + KATEGORI
   ========================================================================== */
function getDefaultFaseForNewForm(tabKey) {
  const f = APP_STATE.filters[tabKey];
  if (f && f.fase === 'Lamaran') return 'Lamaran';
  return 'Pernikahan';
}

function populateBarangKategoriSelect(selectedValue) {
  const select = document.getElementById('brgKategori');
  const cats = (APP_STATE.data && APP_STATE.data.kategori) ? APP_STATE.data.kategori : [];
  let html = '<option value="">-- Pilih Kategori / Jenis Barang --</option>';
  let foundSelected = false;

  cats.forEach(function (c) {
    const sel = (selectedValue && selectedValue === c.nama) ? ' selected' : '';
    if (sel) foundSelected = true;
    html += '<option value="' + escapeHtml(c.nama) + '"' + sel + '>' + escapeHtml(c.nama) + '</option>';
  });

  if (selectedValue && !foundSelected) {
    html += '<option value="' + escapeHtml(selectedValue) + '" selected>' + escapeHtml(selectedValue) + '</option>';
  }
  select.innerHTML = html;
}

function resetBarangModalPhotoState() {
  APP_STATE.barangModalPhoto = {
    dataUrl: '',
    info: '',
    removeExisting: false,
    existingHasFoto: false,
    existingInfo: ''
  };
  const cam = document.getElementById('brgPhotoCameraInput');
  const gal = document.getElementById('brgPhotoGalleryInput');
  if (cam) cam.value = '';
  if (gal) gal.value = '';
  refreshBarangModalPhotoUI();
}

function refreshBarangModalPhotoUI() {
  const st = APP_STATE.barangModalPhoto;
  const existBox = document.getElementById('brgExistingPhotoBox');
  const existInfo = document.getElementById('brgExistingPhotoInfo');
  const prevBox = document.getElementById('brgPhotoPreviewArea');
  const thumb = document.getElementById('brgPhotoThumb');
  const compInfo = document.getElementById('brgPhotoCompressInfo');

  if (st.dataUrl) {
    if (existBox) existBox.classList.add('hidden');
    if (prevBox) prevBox.classList.remove('hidden');
    if (thumb) thumb.src = st.dataUrl;
    if (compInfo) compInfo.textContent = st.info || 'Foto siap disimpan';
  } else {
    if (prevBox) prevBox.classList.add('hidden');
    if (thumb) thumb.src = '';
    if (st.existingHasFoto && !st.removeExisting) {
      if (existBox) existBox.classList.remove('hidden');
      if (existInfo) existInfo.textContent = st.existingInfo || 'Foto bukti terkompresi tersimpan';
    } else {
      if (existBox) existBox.classList.add('hidden');
    }
  }
}

function handleBarangModalPhotoFile(inputEl) {
  if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
  const file = inputEl.files[0];
  inputEl.value = '';

  showLoading('Mengompres Bukti Foto...', 'Menyesuaikan ukuran foto agar ringan namun tetap jelas dilihat.');
  compressImageFile(file)
    .then(function (res) {
      hideLoading();
      APP_STATE.barangModalPhoto.dataUrl = res.dataUrl;
      APP_STATE.barangModalPhoto.info = res.infoText;
      APP_STATE.barangModalPhoto.removeExisting = false;
      refreshBarangModalPhotoUI();
      showToast('success', 'Foto Berhasil Dikompres', res.infoText);
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Memproses Foto', err.message);
    });
}

function clearPendingBarangModalPhoto() {
  APP_STATE.barangModalPhoto.dataUrl = '';
  APP_STATE.barangModalPhoto.info = '';
  refreshBarangModalPhotoUI();
}

function markRemoveBarangModalPhoto() {
  APP_STATE.barangModalPhoto.removeExisting = true;
  APP_STATE.barangModalPhoto.dataUrl = '';
  APP_STATE.barangModalPhoto.info = '';
  refreshBarangModalPhotoUI();
  showToast('info', 'Foto Ditandai Dihapus', 'Klik "Simpan Barang" untuk mengonfirmasi penghapusan bukti foto.');
}

function openCurrentBarangPhotoFromModal() {
  const id = document.getElementById('brgId').value.trim();
  if (!id) return;
  openPhotoViewer(id);
}

function previewPendingModalPhoto() {
  const st = APP_STATE.barangModalPhoto;
  if (!st.dataUrl) return;
  const nama = document.getElementById('brgNama').value.trim() || 'Pratinjau Foto';
  APP_STATE.photoViewer = {
    barangId: '',
    namaBarang: nama,
    hasFoto: true,
    previewOnly: true,
    deleteArmed: false
  };

  document.getElementById('photoViewerTitle').textContent = '🖼️ Pratinjau Bukti Foto: ' + nama;
  document.getElementById('photoViewerLoading').classList.add('hidden');
  document.getElementById('photoViewerEmpty').classList.add('hidden');

  const img = document.getElementById('photoViewerImg');
  img.src = st.dataUrl;
  img.classList.remove('hidden', 'is-zoomed');

  document.getElementById('photoViewerInfoText').textContent = st.info || 'Pratinjau foto sebelum disimpan';
  const btnZoom = document.getElementById('btnToggleViewerZoom');
  btnZoom.classList.remove('hidden');
  btnZoom.textContent = '🔍 Perbesar';

  document.getElementById('viewerCompressStatus').classList.add('hidden');
  document.getElementById('photoViewerAdminBar').classList.add('hidden');
  openModal('modalPhotoViewer');
}

function openPhotoViewer(barangId) {
  const item = (APP_STATE.data && APP_STATE.data.barang || []).find(function (b) { return b.id === barangId; });
  if (!item) return;

  APP_STATE.photoViewer = {
    barangId: item.id,
    namaBarang: item.namaBarang,
    hasFoto: Boolean(item.hasFoto),
    previewOnly: false,
    deleteArmed: false
  };

  document.getElementById('photoViewerTitle').textContent = '🖼️ Bukti Foto: ' + item.namaBarang;
  const img = document.getElementById('photoViewerImg');
  const loadingEl = document.getElementById('photoViewerLoading');
  const emptyEl = document.getElementById('photoViewerEmpty');
  const infoEl = document.getElementById('photoViewerInfoText');
  const btnZoom = document.getElementById('btnToggleViewerZoom');
  const compStatus = document.getElementById('viewerCompressStatus');
  const adminBar = document.getElementById('photoViewerAdminBar');
  const btnDel = document.getElementById('btnDeleteViewerPhoto');

  img.classList.add('hidden');
  img.classList.remove('is-zoomed');
  img.src = '';
  compStatus.classList.add('hidden');
  btnDel.textContent = '🗑️ Hapus Foto';

  if (!APP_STATE.isReadOnly && item.statusBeli === 'Sudah Dibeli') {
    adminBar.classList.remove('hidden');
  } else {
    adminBar.classList.add('hidden');
  }

  if (!item.hasFoto) {
    loadingEl.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    btnZoom.classList.add('hidden');
    btnDel.classList.add('hidden');
    infoEl.textContent = 'Belum ada bukti foto yang diunggah untuk barang ini.';
    openModal('modalPhotoViewer');
    return;
  }

  emptyEl.classList.add('hidden');
  loadingEl.classList.remove('hidden');
  btnZoom.classList.add('hidden');
  btnDel.classList.add('hidden');
  infoEl.textContent = item.fotoInfo || 'Memuat rincian bukti foto dari Google Drive...';
  openModal('modalPhotoViewer');

  callServer('getBarangPhotoData', [APP_STATE.token, item.id], 30000)
    .then(function (res) {
      if (APP_STATE.photoViewer.barangId !== item.id) return;
      loadingEl.classList.add('hidden');

      if (res && res.authError) {
        closeModal('modalPhotoViewer');
        handleAuthExpired(res.message);
        return;
      }
      if (!res || !res.success || !res.dataUrl) {
        emptyEl.classList.remove('hidden');
        infoEl.textContent = (res && res.message) ? res.message : 'Gagal menampilkan bukti foto.';
        return;
      }
      if (res.presence) renderPresenceUI(res.presence);

      img.src = res.dataUrl;
      img.classList.remove('hidden');
      btnZoom.classList.remove('hidden');
      btnZoom.textContent = '🔍 Perbesar';
      if (!APP_STATE.isReadOnly) btnDel.classList.remove('hidden');
      infoEl.textContent = res.fotoInfo || ('File: ' + (res.fileName || 'Bukti foto'));
    })
    .catch(function (err) {
      if (APP_STATE.photoViewer.barangId !== item.id) return;
      loadingEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      infoEl.textContent = 'Gagal memuat bukti foto: ' + err.message;
    });
}

function togglePhotoViewerZoom() {
  const img = document.getElementById('photoViewerImg');
  const btn = document.getElementById('btnToggleViewerZoom');
  if (!img || img.classList.contains('hidden')) return;
  const zoomed = img.classList.toggle('is-zoomed');
  if (btn) btn.textContent = zoomed ? '🔎 Ukuran Normal' : '🔍 Perbesar';
}

function handleViewerDirectPhotoUpload(inputEl) {
  if (APP_STATE.isReadOnly || !inputEl || !inputEl.files || !inputEl.files[0]) return;
  const barangId = APP_STATE.photoViewer.barangId;
  if (!barangId) return;
  const file = inputEl.files[0];
  inputEl.value = '';

  showLoading('Mengompres & Mengunggah Foto...', 'Foto sedang dikompres lalu disimpan ke Google Drive.');
  compressImageFile(file)
    .then(function (comp) {
      const compBadge = document.getElementById('viewerCompressStatus');
      if (compBadge) {
        compBadge.textContent = comp.infoText;
        compBadge.classList.remove('hidden');
      }
      return callServer('saveBarangPhotoOnly', [APP_STATE.token, barangId, {
        dataUrl: comp.dataUrl,
        info: comp.infoText
      }], 35000).then(function (res) {
        return { res: res, comp: comp };
      });
    })
    .then(function (pack) {
      hideLoading();
      if (applyWriteResponse(pack.res, null)) {
        const img = document.getElementById('photoViewerImg');
        document.getElementById('photoViewerEmpty').classList.add('hidden');
        document.getElementById('photoViewerLoading').classList.add('hidden');
        img.src = pack.comp.dataUrl;
        img.classList.remove('hidden', 'is-zoomed');
        document.getElementById('photoViewerInfoText').textContent = pack.comp.infoText;
        const btnZoom = document.getElementById('btnToggleViewerZoom');
        btnZoom.classList.remove('hidden');
        btnZoom.textContent = '🔍 Perbesar';
        document.getElementById('btnDeleteViewerPhoto').classList.remove('hidden');
        APP_STATE.photoViewer.hasFoto = true;
        APP_STATE.photoViewer.deleteArmed = false;

        if (document.getElementById('brgId').value.trim() === barangId) {
          APP_STATE.barangModalPhoto.existingHasFoto = true;
          APP_STATE.barangModalPhoto.existingInfo = pack.comp.infoText;
          APP_STATE.barangModalPhoto.removeExisting = false;
          refreshBarangModalPhotoUI();
        }
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Mengunggah Foto', err.message);
    });
}

function deletePhotoFromViewer() {
  if (APP_STATE.isReadOnly) return;
  const barangId = APP_STATE.photoViewer.barangId;
  if (!barangId) return;

  const btn = document.getElementById('btnDeleteViewerPhoto');
  if (!APP_STATE.photoViewer.deleteArmed) {
    APP_STATE.photoViewer.deleteArmed = true;
    if (btn) btn.textContent = '⚠️ Klik Lagi untuk Hapus Foto';
    showToast('info', 'Konfirmasi Hapus Foto', 'Klik tombol merah sekali lagi untuk menghapus bukti foto ini.');
    return;
  }

  APP_STATE.photoViewer.deleteArmed = false;
  if (btn) btn.textContent = '🗑️ Hapus Foto';

  showLoading('Menghapus Bukti Foto...', 'Menghapus foto dari Google Drive dan memperbarui data barang.');
  callServer('deleteBarangPhotoOnly', [APP_STATE.token, barangId])
    .then(function (res) {
      hideLoading();
      if (applyWriteResponse(res, null)) {
        document.getElementById('photoViewerImg').classList.add('hidden');
        document.getElementById('photoViewerImg').src = '';
        document.getElementById('photoViewerEmpty').classList.remove('hidden');
        document.getElementById('btnToggleViewerZoom').classList.add('hidden');
        document.getElementById('btnDeleteViewerPhoto').classList.add('hidden');
        document.getElementById('viewerCompressStatus').classList.add('hidden');
        document.getElementById('photoViewerInfoText').textContent = 'Bukti foto telah dihapus.';
        APP_STATE.photoViewer.hasFoto = false;

        if (document.getElementById('brgId').value.trim() === barangId) {
          APP_STATE.barangModalPhoto.existingHasFoto = false;
          APP_STATE.barangModalPhoto.existingInfo = '';
          refreshBarangModalPhotoUI();
        }
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Menghapus Foto', err.message);
    });
}

function openBarangModal(id) {
  if (APP_STATE.isReadOnly) return;
  const form = document.getElementById('formBarang');
  form.reset();
  document.getElementById('brgId').value = '';
  resetBarangModalPhotoState();

  if (id) {
    const item = (APP_STATE.data.barang || []).find(function (b) { return b.id === id; });
    if (!item) {
      showToast('error', 'Data Tidak Ditemukan', 'Barang mungkin sudah dihapus.');
      return;
    }
    document.getElementById('modalBarangTitle').textContent = '✏️ Edit Barang Belanja';
    document.getElementById('brgId').value = item.id;
    document.getElementById('brgNama').value = item.namaBarang;
    document.getElementById('brgIsPaket').checked = Boolean(item.isPaket);
    document.getElementById('brgIsiPaket').value = item.isiPaket || '';
    document.getElementById('brgFase').value = item.fase === 'Lamaran' ? 'Lamaran' : 'Pernikahan';
    populateBarangKategoriSelect(item.kategori);
    document.getElementById('brgMerk').value = item.merk;
    setFormattedInputValue('brgHarga', item.harga, false);
    setDatePickerValue('brgTargetBeli', item.targetBeli);
    document.getElementById('brgTautan').value = item.tautan;
    document.getElementById('brgStatus').value = item.statusBeli === 'Sudah Dibeli' ? 'Sudah Dibeli' : 'Belum Dibeli';
    setDatePickerValue('brgTanggalDibeli', item.tanggalDibeli);
    document.getElementById('brgCatatan').value = item.catatan;

    APP_STATE.barangModalPhoto.existingHasFoto = Boolean(item.hasFoto);
    APP_STATE.barangModalPhoto.existingInfo = item.fotoInfo || '';
    refreshBarangModalPhotoUI();
  } else {
    document.getElementById('modalBarangTitle').textContent = '🛍️ Tambah Barang Belanja';
    document.getElementById('brgIsPaket').checked = false;
    document.getElementById('brgIsiPaket').value = '';
    document.getElementById('brgFase').value = getDefaultFaseForNewForm('barang');
    populateBarangKategoriSelect('');
    setFormattedInputValue('brgHarga', '', true);
    document.getElementById('brgStatus').value = 'Belum Dibeli';
    setDatePickerValue('brgTargetBeli', '');
    setDatePickerValue('brgTanggalDibeli', '');
  }

  togglePaketField('brg', false);
  toggleBarangDateField();
  openModal('modalBarang');
}

function toggleBarangDateField() {
  const status = document.getElementById('brgStatus').value;
  const grp = document.getElementById('brgTanggalDibeliGroup');
  const fotoGrp = document.getElementById('brgFotoGroup');
  if (status === 'Sudah Dibeli') {
    grp.style.opacity = '1';
    setDatePickerDisabled('brgTanggalDibeli', false);
    if (!document.getElementById('brgTanggalDibeli').value) {
      setDatePickerValue('brgTanggalDibeli', getTodayDDMMYYYY());
    }
    if (fotoGrp) fotoGrp.classList.remove('hidden');
  } else {
    grp.style.opacity = '0.5';
    setDatePickerValue('brgTanggalDibeli', '');
    setDatePickerDisabled('brgTanggalDibeli', true);
    if (fotoGrp) fotoGrp.classList.add('hidden');
  }
}

function handleBarangSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const status = document.getElementById('brgStatus').value;
    const targetBeli = readDatePickerValue('brgTargetBeli', 'Target Waktu Pembelian', false);
    const tanggalDibeli = status === 'Sudah Dibeli'
      ? readDatePickerValue('brgTanggalDibeli', 'Tanggal Dibeli', false)
      : '';

    const isPaket = document.getElementById('brgIsPaket').checked;
    const isiPaketRaw = document.getElementById('brgIsiPaket').value.trim();
    if (isPaket && parsePaketItemsList(isiPaketRaw).length === 0) {
      showToast('error', 'Isi Paket Kosong', 'Tuliskan daftar barang yang termasuk dalam paket (pisahkan dengan koma atau baris baru).');
      document.getElementById('brgIsiPaket').focus();
      return;
    }

    const hargaRaw = document.getElementById('brgHarga').value.trim();
    if (!hargaRaw) {
      showToast('error', 'Data Belum Lengkap', 'Harga barang wajib diisi.');
      return;
    }

    const photoSt = APP_STATE.barangModalPhoto;
    const payload = {
      id: document.getElementById('brgId').value.trim(),
      fase: document.getElementById('brgFase').value,
      namaBarang: document.getElementById('brgNama').value.trim(),
      isPaket: isPaket,
      isiPaket: isPaket ? isiPaketRaw : '',
      kategori: document.getElementById('brgKategori').value.trim(),
      merk: document.getElementById('brgMerk').value.trim(),
      harga: parseFormattedNumber(hargaRaw),
      targetBeli: targetBeli,
      tautan: document.getElementById('brgTautan').value.trim(),
      statusBeli: status,
      tanggalDibeli: tanggalDibeli,
      catatan: document.getElementById('brgCatatan').value.trim(),
      photoData: (status === 'Sudah Dibeli' && photoSt.dataUrl) ? photoSt.dataUrl : '',
      photoInfo: (status === 'Sudah Dibeli' && photoSt.dataUrl) ? photoSt.info : '',
      removePhoto: Boolean(photoSt.removeExisting)
    };

    if (!payload.namaBarang || !payload.kategori) {
      showToast('error', 'Data Belum Lengkap', 'Nama barang dan kategori wajib diisi.');
      return;
    }

    showLoading(
      payload.photoData ? 'Menyimpan Barang & Bukti Foto...' : 'Menyimpan Barang...',
      payload.photoData ? 'Mengunggah bukti foto terkompresi ke Google Drive dan menyinkronkan Spreadsheet.' : 'Menyimpan ke Spreadsheet dan memuat ulang daftar terbaru.'
    );
    callServer('saveBarang', [APP_STATE.token, payload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalBarang');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Barang', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Tanggal Belum Lengkap', valErr.message);
  }
}

function quickToggleBarangStatus(id, currentStatus) {
  if (APP_STATE.isReadOnly) return;
  const nextStatus = currentStatus === 'Sudah Dibeli' ? 'Belum Dibeli' : 'Sudah Dibeli';
  const tgl = nextStatus === 'Sudah Dibeli' ? getTodayDDMMYYYY() : '';
  showLoading('Memperbarui Status...', 'Menyimpan status pembelian dan tanggal ke Spreadsheet.');
  callServer('toggleStatusBarang', [APP_STATE.token, id, nextStatus, tgl])
    .then(function (res) {
      hideLoading();
      applyWriteResponse(res, null);
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Mengubah Status', err.message);
    });
}

function openKategoriManager() {
  if (APP_STATE.isReadOnly) return;
  APP_STATE.returnToBarangAfterKategori = false;
  resetKategoriForm();
  renderKategoriManagerList();
  openModal('modalKategori');
}

function openKategoriManagerFromBarang() {
  if (APP_STATE.isReadOnly) return;
  APP_STATE.returnToBarangAfterKategori = true;
  document.getElementById('modalBarang').classList.add('hidden');
  resetKategoriForm();
  renderKategoriManagerList();
  openModal('modalKategori');
}

function resetKategoriForm() {
  document.getElementById('katId').value = '';
  document.getElementById('katNama').value = '';
  document.getElementById('katKeterangan').value = '';
  document.getElementById('btnSaveKategori').textContent = '➕ Tambah Kategori';
  document.getElementById('btnCancelEditKategori').classList.add('hidden');
}

function editKategori(id) {
  if (APP_STATE.isReadOnly) return;
  const cat = (APP_STATE.data.kategori || []).find(function (c) { return c.id === id; });
  if (!cat) return;
  document.getElementById('katId').value = cat.id;
  document.getElementById('katNama').value = cat.nama;
  document.getElementById('katKeterangan').value = cat.keterangan;
  document.getElementById('btnSaveKategori').textContent = '💾 Simpan Perubahan';
  document.getElementById('btnCancelEditKategori').classList.remove('hidden');
  document.getElementById('katNama').focus();
}

function renderKategoriManagerList() {
  const listEl = document.getElementById('kategoriManagerList');
  const cats = (APP_STATE.data && APP_STATE.data.kategori) ? APP_STATE.data.kategori : [];
  const items = (APP_STATE.data && APP_STATE.data.barang) ? APP_STATE.data.barang : [];

  if (!cats.length) {
    listEl.innerHTML = '<div class="empty-state" style="padding:18px;">Belum ada kategori barang.</div>';
    return;
  }

  listEl.innerHTML = cats.map(function (c) {
    const count = items.filter(function (b) { return b.kategori === c.nama && !b.isArchived; }).length;
    return (
      '<div class="cat-manager-row">' +
        '<div style="min-width:0;">' +
          '<div class="fw-bold">' + escapeHtml(c.nama) + ' <span class="badge badge-sage">' + formatNumber(count) + ' item</span></div>' +
          (c.keterangan ? '<div class="item-sub-meta">' + escapeHtml(c.keterangan) + '</div>' : '') +
        '</div>' +
        '<div class="action-group">' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="editKategori(\'' + escapeHtml(c.id) + '\')">✏️ Edit</button>' +
          '<button type="button" class="btn btn-danger btn-sm" onclick="openDeleteConfirm(\'kategori\',\'' + escapeHtml(c.id) + '\',\'' + escapeHtml('Kategori: ' + c.nama) + '\')">🗑️</button>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function handleKategoriSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  const payload = {
    id: document.getElementById('katId').value.trim(),
    nama: document.getElementById('katNama').value.trim(),
    keterangan: document.getElementById('katKeterangan').value.trim()
  };
  if (!payload.nama) {
    showToast('error', 'Data Belum Lengkap', 'Nama kategori wajib diisi.');
    return;
  }

  showLoading('Menyimpan Kategori...', 'Memperbarui daftar kategori di Spreadsheet.');
  callServer('saveKategori', [APP_STATE.token, payload])
    .then(function (res) {
      hideLoading();
      if (applyWriteResponse(res, null)) {
        resetKategoriForm();
        renderKategoriManagerList();
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Menyimpan Kategori', err.message);
    });
}

/* ==========================================================================
   14. MODAL & FORM: VENDOR, TREATMENT, CHECKLIST KUA & TABUNGAN
   ========================================================================== */
function openVendorModal(id) {
  if (APP_STATE.isReadOnly) return;
  document.getElementById('formVendor').reset();
  document.getElementById('vndId').value = '';

  const dynamicVendorCats = collectUniqueValues(APP_STATE.data.vendor, 'kategoriVendor');

  if (id) {
    const item = (APP_STATE.data.vendor || []).find(function (v) { return v.id === id; });
    if (!item) return;
    document.getElementById('modalVendorTitle').textContent = '✏️ Edit Vendor / Pos Acara';
    document.getElementById('vndId').value = item.id;
    document.getElementById('vndFase').value = item.fase === 'Lamaran' ? 'Lamaran' : 'Pernikahan';
    populateComboSelect('vndKategori', COMBO_PRESETS.vndKategori, dynamicVendorCats, item.kategoriVendor, '-- Pilih Pos / Kategori Vendor --', false);
    document.getElementById('vndNama').value = item.namaVendor;
    document.getElementById('vndKontak').value = item.kontak;
    document.getElementById('vndIsPaket').checked = Boolean(item.isPaket);
    document.getElementById('vndIsiPaket').value = item.isiPaket || '';
    setFormattedInputValue('vndTotal', item.totalBiaya, false);
    setFormattedInputValue('vndDp', item.sudahBayar, false);
    setDatePickerValue('vndTenggat', item.tenggatPelunasan);
    document.getElementById('vndStatus').value = item.status;
    document.getElementById('vndCatatan').value = item.catatan;
  } else {
    document.getElementById('modalVendorTitle').textContent = '🏛️ Tambah Vendor / Pos Acara';
    document.getElementById('vndFase').value = getDefaultFaseForNewForm('vendor');
    populateComboSelect('vndKategori', COMBO_PRESETS.vndKategori, dynamicVendorCats, '', '-- Pilih Pos / Kategori Vendor --', false);
    document.getElementById('vndIsPaket').checked = false;
    document.getElementById('vndIsiPaket').value = '';
    document.getElementById('vndStatus').value = 'Belum Deal';
    setFormattedInputValue('vndTotal', '', true);
    setFormattedInputValue('vndDp', '', true);
    setDatePickerValue('vndTenggat', '');
  }
  togglePaketField('vnd', false);
  updateVendorPreview();
  openModal('modalVendor');
}

function updateVendorPreview() {
  const total = parseFormattedNumber(document.getElementById('vndTotal').value);
  const dp = parseFormattedNumber(document.getElementById('vndDp').value);
  const sisa = Math.max(0, total - dp);
  document.getElementById('vndSisaPreview').textContent = 'Sisa bayar: ' + formatRupiah(sisa);
}

function handleVendorSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const kategoriVendor = readComboValue('vndKategori', 'Pos / Kategori Vendor', true);
    const tenggat = readDatePickerValue('vndTenggat', 'Tenggat Pelunasan', false);
    const isPaket = document.getElementById('vndIsPaket').checked;
    const isiPaketRaw = document.getElementById('vndIsiPaket').value.trim();
    if (isPaket && parsePaketItemsList(isiPaketRaw).length === 0) {
      showToast('error', 'Cakupan Paket Kosong', 'Tuliskan daftar layanan yang termasuk dalam paket vendor (pisahkan dengan koma atau baris baru).');
      document.getElementById('vndIsiPaket').focus();
      return;
    }

    const totalRaw = document.getElementById('vndTotal').value.trim();
    if (!totalRaw) {
      showToast('error', 'Data Belum Lengkap', 'Total Biaya vendor wajib diisi.');
      return;
    }

    const payload = {
      id: document.getElementById('vndId').value.trim(),
      fase: document.getElementById('vndFase').value,
      kategoriVendor: kategoriVendor,
      namaVendor: document.getElementById('vndNama').value.trim(),
      kontak: document.getElementById('vndKontak').value.trim(),
      isPaket: isPaket,
      isiPaket: isPaket ? isiPaketRaw : '',
      totalBiaya: parseFormattedNumber(totalRaw),
      sudahBayar: parseFormattedNumber(document.getElementById('vndDp').value),
      tenggatPelunasan: tenggat,
      status: document.getElementById('vndStatus').value,
      catatan: document.getElementById('vndCatatan').value.trim()
    };

    showLoading('Menyimpan Vendor...', 'Menyimpan data vendor dan menghitung ulang sisa tagihan.');
    callServer('saveVendor', [APP_STATE.token, payload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalVendor');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Vendor', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Data Belum Lengkap', valErr.message);
  }
}

function openTreatmentModal(id) {
  if (APP_STATE.isReadOnly) return;
  document.getElementById('formTreatment').reset();
  document.getElementById('trtId').value = '';

  const dynamicTrtCats = collectUniqueValues(APP_STATE.data.treatment, 'kategoriTreatment');
  const dynamicTrtUntuk = collectUniqueValues(APP_STATE.data.treatment, 'untukSiapa');

  if (id) {
    const item = (APP_STATE.data.treatment || []).find(function (t) { return t.id === id; });
    if (!item) return;
    document.getElementById('modalTreatmentTitle').textContent = '✏️ Edit Treatment & Perawatan';
    document.getElementById('trtId').value = item.id;
    document.getElementById('trtFase').value = item.fase === 'Lamaran' ? 'Lamaran' : 'Pernikahan';
    populateComboSelect('trtKategori', COMBO_PRESETS.trtKategori, dynamicTrtCats, item.kategoriTreatment, '-- Pilih Kategori Treatment --', false);
    document.getElementById('trtNama').value = item.namaTreatment;
    document.getElementById('trtIsPaket').checked = Boolean(item.isPaket);
    document.getElementById('trtIsiPaket').value = item.isiPaket || '';
    populateComboSelect('trtUntuk', COMBO_PRESETS.trtUntuk, dynamicTrtUntuk, item.untukSiapa || 'Berdua (Couple)', '-- Pilih Penerima --', false);
    document.getElementById('trtTempat').value = item.tempat || '';
    setFormattedInputValue('trtBiaya', item.biaya, false);
    setDatePickerValue('trtTargetJadwal', item.targetJadwal);
    document.getElementById('trtStatus').value = item.status || 'Belum';
    setDatePickerValue('trtTanggalSelesai', item.tanggalSelesai);
    document.getElementById('trtCatatan').value = item.catatan || '';
  } else {
    document.getElementById('modalTreatmentTitle').textContent = '💆 Tambah Treatment & Perawatan';
    document.getElementById('trtFase').value = getDefaultFaseForNewForm('treatment');
    populateComboSelect('trtKategori', COMBO_PRESETS.trtKategori, dynamicTrtCats, '', '-- Pilih Kategori Treatment --', false);
    document.getElementById('trtIsPaket').checked = false;
    document.getElementById('trtIsiPaket').value = '';
    populateComboSelect('trtUntuk', COMBO_PRESETS.trtUntuk, dynamicTrtUntuk, 'Berdua (Couple)', '-- Pilih Penerima --', false);
    setFormattedInputValue('trtBiaya', '', true);
    setDatePickerValue('trtTargetJadwal', '');
    document.getElementById('trtStatus').value = 'Belum';
    setDatePickerValue('trtTanggalSelesai', '');
  }

  togglePaketField('trt', false);
  toggleTreatmentDateField();
  openModal('modalTreatment');
}

function toggleTreatmentDateField() {
  const status = document.getElementById('trtStatus').value;
  const grp = document.getElementById('trtSelesaiGroup');
  if (status === 'Selesai') {
    grp.style.opacity = '1';
    setDatePickerDisabled('trtTanggalSelesai', false);
    if (!document.getElementById('trtTanggalSelesai').value) {
      setDatePickerValue('trtTanggalSelesai', getTodayDDMMYYYY());
    }
  } else {
    grp.style.opacity = '0.5';
    setDatePickerValue('trtTanggalSelesai', '');
    setDatePickerDisabled('trtTanggalSelesai', true);
  }
}

function handleTreatmentSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const kategoriTreatment = readComboValue('trtKategori', 'Kategori Treatment', true);
    const untukSiapa = readComboValue('trtUntuk', 'Untuk Siapa', true);
    const namaTreatment = document.getElementById('trtNama').value.trim();
    if (!namaTreatment) {
      showToast('error', 'Data Belum Lengkap', 'Nama treatment wajib diisi.');
      return;
    }

    const isPaket = document.getElementById('trtIsPaket').checked;
    const isiPaketRaw = document.getElementById('trtIsiPaket').value.trim();
    if (isPaket && parsePaketItemsList(isiPaketRaw).length === 0) {
      showToast('error', 'Rincian Paket Kosong', 'Tuliskan daftar perawatan yang termasuk dalam paket (pisahkan dengan koma atau baris baru).');
      document.getElementById('trtIsiPaket').focus();
      return;
    }

    const biayaRaw = document.getElementById('trtBiaya').value.trim();
    if (!biayaRaw) {
      showToast('error', 'Data Belum Lengkap', 'Biaya treatment wajib diisi (isi 0 jika belum tahu estimasinya).');
      return;
    }

    const status = document.getElementById('trtStatus').value;
    const targetJadwal = readDatePickerValue('trtTargetJadwal', 'Target / Jadwal Treatment', false);
    const tanggalSelesai = status === 'Selesai'
      ? readDatePickerValue('trtTanggalSelesai', 'Tanggal Selesai', false)
      : '';

    const payload = {
      id: document.getElementById('trtId').value.trim(),
      fase: document.getElementById('trtFase').value,
      kategoriTreatment: kategoriTreatment,
      namaTreatment: namaTreatment,
      isPaket: isPaket,
      isiPaket: isPaket ? isiPaketRaw : '',
      untukSiapa: untukSiapa,
      tempat: document.getElementById('trtTempat').value.trim(),
      biaya: parseFormattedNumber(biayaRaw),
      targetJadwal: targetJadwal,
      status: status,
      tanggalSelesai: tanggalSelesai,
      catatan: document.getElementById('trtCatatan').value.trim()
    };

    showLoading('Menyimpan Treatment...', 'Menyimpan jadwal & biaya treatment ke Spreadsheet.');
    callServer('saveTreatment', [APP_STATE.token, payload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalTreatment');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Treatment', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Data Belum Lengkap', valErr.message);
  }
}

function quickCycleTreatmentStatus(id, currentStatus) {
  if (APP_STATE.isReadOnly) return;
  const order = ['Belum', 'Dijadwalkan', 'Selesai'];
  const next = order[(order.indexOf(currentStatus) + 1) % order.length];
  showLoading('Memperbarui Status Treatment...', 'Mengubah status menjadi "' + next + '".');
  callServer('toggleTreatmentStatus', [APP_STATE.token, id, next])
    .then(function (res) {
      hideLoading();
      applyWriteResponse(res, null);
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Mengubah Status', err.message);
    });
}

function openChecklistModal(id) {
  if (APP_STATE.isReadOnly) return;
  document.getElementById('formChecklist').reset();
  document.getElementById('chkId').value = '';

  const dynamicStages = collectUniqueValues(APP_STATE.data.checklist, 'tahap');
  const dynamicPjs = collectUniqueValues(APP_STATE.data.checklist, 'penanggungJawab');

  if (id) {
    const item = (APP_STATE.data.checklist || []).find(function (c) { return c.id === id; });
    if (!item) return;
    document.getElementById('modalChecklistTitle').textContent = '✏️ Edit Checklist KUA';
    document.getElementById('chkId').value = item.id;
    populateComboSelect('chkTahap', COMBO_PRESETS.chkTahap, dynamicStages, item.tahap, '-- Pilih Tahap Persiapan --', false);
    document.getElementById('chkNamaTugas').value = item.namaTugas;
    populateComboSelect('chkPj', COMBO_PRESETS.chkPj, dynamicPjs, item.penanggungJawab || 'Bersama', '-- Pilih Penanggung Jawab --', false);
    setDatePickerValue('chkTarget', item.targetSelesai);
    document.getElementById('chkStatus').value = item.status;
    setDatePickerValue('chkTanggalSelesai', item.tanggalSelesai);
    document.getElementById('chkCatatan').value = item.catatan;
  } else {
    document.getElementById('modalChecklistTitle').textContent = '📋 Tambah Checklist KUA & Tugas';
    populateComboSelect('chkTahap', COMBO_PRESETS.chkTahap, dynamicStages, '', '-- Pilih Tahap Persiapan --', false);
    populateComboSelect('chkPj', COMBO_PRESETS.chkPj, dynamicPjs, 'Bersama', '-- Pilih Penanggung Jawab --', false);
    document.getElementById('chkStatus').value = 'Belum';
    setDatePickerValue('chkTarget', '');
    setDatePickerValue('chkTanggalSelesai', '');
  }
  toggleChecklistDateField();
  openModal('modalChecklist');
}

function toggleChecklistDateField() {
  const status = document.getElementById('chkStatus').value;
  const grp = document.getElementById('chkSelesaiGroup');
  if (status === 'Selesai') {
    grp.style.opacity = '1';
    setDatePickerDisabled('chkTanggalSelesai', false);
    if (!document.getElementById('chkTanggalSelesai').value) {
      setDatePickerValue('chkTanggalSelesai', getTodayDDMMYYYY());
    }
  } else {
    grp.style.opacity = '0.5';
    setDatePickerValue('chkTanggalSelesai', '');
    setDatePickerDisabled('chkTanggalSelesai', true);
  }
}

function handleChecklistSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const tahap = readComboValue('chkTahap', 'Tahap Persiapan', true);
    const pj = readComboValue('chkPj', 'Penanggung Jawab', false) || 'Bersama';
    const status = document.getElementById('chkStatus').value;
    const target = readDatePickerValue('chkTarget', 'Target Selesai', false);
    const tglSelesai = status === 'Selesai'
      ? readDatePickerValue('chkTanggalSelesai', 'Tanggal Selesai', false)
      : '';

    const payload = {
      id: document.getElementById('chkId').value.trim(),
      tahap: tahap,
      namaTugas: document.getElementById('chkNamaTugas').value.trim(),
      penanggungJawab: pj,
      targetSelesai: target,
      status: status,
      tanggalSelesai: tglSelesai,
      catatan: document.getElementById('chkCatatan').value.trim()
    };

    showLoading('Menyimpan Checklist...', 'Menyimpan tugas administrasi ke Spreadsheet.');
    callServer('saveChecklist', [APP_STATE.token, payload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalChecklist');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Checklist', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Data Belum Lengkap', valErr.message);
  }
}

function quickCycleChecklistStatus(id, currentStatus) {
  if (APP_STATE.isReadOnly) return;
  const order = ['Belum', 'Proses', 'Selesai'];
  const next = order[(order.indexOf(currentStatus) + 1) % order.length];
  showLoading('Memperbarui Checklist...', 'Mengubah status ke "' + next + '".');
  callServer('toggleChecklistStatus', [APP_STATE.token, id, next])
    .then(function (res) {
      hideLoading();
      applyWriteResponse(res, null);
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Mengubah Status', err.message);
    });
}

function openTabunganModal(id) {
  if (APP_STATE.isReadOnly) return;
  document.getElementById('formTabungan').reset();
  document.getElementById('tbgId').value = '';

  const dynamicSumber = collectUniqueValues(APP_STATE.data.tabungan, 'sumberDana');
  const dynamicMetode = collectUniqueValues(APP_STATE.data.tabungan, 'metode');

  if (id) {
    const item = (APP_STATE.data.tabungan || []).find(function (t) { return t.id === id; });
    if (!item) return;
    document.getElementById('modalTabunganTitle').textContent = '✏️ Edit Catatan Tabungan';
    document.getElementById('tbgId').value = item.id;
    document.getElementById('tbgFase').value = item.fase === 'Lamaran' ? 'Lamaran' : 'Pernikahan';
    setDatePickerValue('tbgTanggal', item.tanggalSetor);
    populateComboSelect('tbgSumber', COMBO_PRESETS.tbgSumber, dynamicSumber, item.sumberDana, '-- Pilih Sumber Dana --', false);
    document.getElementById('tbgKeterangan').value = item.keterangan;
    setFormattedInputValue('tbgNominal', item.nominal, false);
    populateComboSelect('tbgMetode', COMBO_PRESETS.tbgMetode, dynamicMetode, item.metode, '-- Pilih Metode (Opsional) --', true);
  } else {
    document.getElementById('modalTabunganTitle').textContent = '💰 Tambah Setoran Tabungan';
    document.getElementById('tbgFase').value = getDefaultFaseForNewForm('tabungan');
    setDatePickerValue('tbgTanggal', getTodayDDMMYYYY());
    populateComboSelect('tbgSumber', COMBO_PRESETS.tbgSumber, dynamicSumber, 'Tabungan Bersama', '-- Pilih Sumber Dana --', false);
    setFormattedInputValue('tbgNominal', '', true);
    populateComboSelect('tbgMetode', COMBO_PRESETS.tbgMetode, dynamicMetode, '', '-- Pilih Metode (Opsional) --', true);
  }
  openModal('modalTabungan');
}

function handleTabunganSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const tgl = readDatePickerValue('tbgTanggal', 'Tanggal Setor', true);
    const sumber = readComboValue('tbgSumber', 'Sumber Dana', true);
    const metode = readComboValue('tbgMetode', 'Metode / Disimpan Di', false);
    const nom = parseFormattedNumber(document.getElementById('tbgNominal').value);
    if (nom <= 0) {
      showToast('error', 'Nominal Tidak Valid', 'Masukkan Nominal Setoran lebih dari Rp 0.');
      return;
    }

    const payload = {
      id: document.getElementById('tbgId').value.trim(),
      fase: document.getElementById('tbgFase').value,
      tanggalSetor: tgl,
      sumberDana: sumber,
      keterangan: document.getElementById('tbgKeterangan').value.trim(),
      nominal: nom,
      metode: metode
    };

    showLoading('Menyimpan Tabungan...', 'Memperbarui saldo dana dan selisih kebutuhan.');
    callServer('saveTabungan', [APP_STATE.token, payload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalTabungan');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Tabungan', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Data Belum Lengkap', valErr.message);
  }
}

/* ==========================================================================
   15. ESTIMASI TAMU: DETEKSI NAMA KEMBAR CERDAS + INPUT MASSAL 1–5 BARIS
   ========================================================================== */
const TAMU_PREFIX_STOPWORDS = {
  bapak: 1, bpk: 1, ibu: 1, bu: 1, pak: 1, mas: 1, mbak: 1, mba: 1, bang: 1, kak: 1,
  om: 1, tante: 1, dr: 1, drg: 1, ir: 1, hj: 1, h: 1, kh: 1, ust: 1, ustadz: 1, ustadzah: 1,
  keluarga: 1, kel: 1, klrg: 1, saudara: 1, sdr: 1, sdri: 1, ny: 1, tn: 1, mr: 1, mrs: 1, ms: 1,
  kang: 1, teh: 1, teteh: 1, aa: 1, neng: 1, dek: 1, dik: 1, cici: 1, koko: 1, koh: 1, ci: 1
};

const TAMU_SUFFIX_CONTEXT_WORDS = {
  ppg: 1, kantor: 1, kerja: 1, divisi: 1, kuliah: 1, kampus: 1, sma: 1, smp: 1, sd: 1,
  alumni: 1, angkatan: 1, kelas: 1, prodi: 1, jurusan: 1, kkn: 1, pkl: 1, magang: 1,
  tetangga: 1, rt: 1, rw: 1, blok: 1, komplek: 1, perumahan: 1, desa: 1, kampung: 1,
  geng: 1, grup: 1, group: 1, komunitas: 1, tim: 1, team: 1, unit: 1, cabang: 1,
  pengajian: 1, arisan: 1, masjid: 1, rekan: 1, teman: 1, sahabat: 1, rombongan: 1,
  pns: 1, asn: 1, tni: 1, polri: 1, bimbel: 1, les: 1, klub: 1, club: 1, bem: 1, osis: 1
};

function computeLevenshtein(a, b) {
  const s = String(a || '');
  const t = String(b || '');
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const sc = s.charAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = sc === t.charAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function stringSimilarityRatio(a, b) {
  if (!a && !b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 0;
  return 1 - (computeLevenshtein(a, b) / maxLen);
}

function buildRepeatedTrailingTagMap() {
  const freq = {};
  const collect = function (rawName) {
    const cleaned = String(rawName || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
    if (!cleaned) return;
    const parts = cleaned.split(/\s+/);
    if (parts.length >= 2) {
      const last = parts[parts.length - 1].toLowerCase();
      freq[last] = (freq[last] || 0) + 1;
    }
  };
  ((APP_STATE.data && APP_STATE.data.tamu) || []).forEach(function (t) { collect(t.namaKelompok); });
  (APP_STATE.tamuBatchRows || []).forEach(function (r) { collect(r.namaKelompok); });
  return freq;
}

function extractCoreTamuTokens(rawName, trailingFreqMap) {
  const orig = String(rawName || '').trim();
  if (!orig) return [];
  const origParts = orig.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!origParts.length) return [];

  let tokens = origParts.map(function (w) {
    return {
      raw: w,
      low: w.toLowerCase(),
      isShortAcronym: w.length >= 2 && w.length <= 4 && w === w.toUpperCase() && /[A-Z]/.test(w)
    };
  });

  while (tokens.length > 1 && TAMU_PREFIX_STOPWORDS[tokens[0].low]) {
    tokens.shift();
  }

  while (tokens.length > 1) {
    const last = tokens[tokens.length - 1];
    const isNumberCode = /^\d+$/.test(last.low) || /^(rt|rw)\d+$/i.test(last.low);
    const isRepeatedTag = trailingFreqMap && (trailingFreqMap[last.low] || 0) >= 2;
    if (last.isShortAcronym || TAMU_SUFFIX_CONTEXT_WORDS[last.low] || isNumberCode || isRepeatedTag) {
      tokens.pop();
    } else {
      break;
    }
  }

  return tokens.map(function (t) { return t.low; });
}

function compareTwoTamuNames(rawA, rawB, trailingFreqMap) {
  const normA = String(rawA || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const normB = String(rawB || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normA || !normB) return null;
  if (normA === normB) {
    return { reason: 'Nama sama persis', score: 1 };
  }

  const coreA = extractCoreTamuTokens(rawA, trailingFreqMap);
  const coreB = extractCoreTamuTokens(rawB, trailingFreqMap);
  if (!coreA.length || !coreB.length) return null;

  const strA = coreA.join(' ');
  const strB = coreB.join(' ');

  if (strA === strB && strA.length >= 2) {
    return { reason: 'Nama inti sama persis', score: 0.98 };
  }

  const fullSim = stringSimilarityRatio(strA, strB);
  if (Math.min(strA.length, strB.length) >= 3 && fullSim >= 0.80) {
    return { reason: 'Nama sangat mirip', score: fullSim };
  }

  const firstA = coreA[0];
  const firstB = coreB[0];
  if (firstA.length >= 3 && firstB.length >= 3) {
    const firstDist = computeLevenshtein(firstA, firstB);
    const firstSim = stringSimilarityRatio(firstA, firstB);
    const firstIsClose = (firstA === firstB) ||
      (firstA.length >= 4 && firstB.length >= 4 && firstDist <= 1) ||
      (firstA.length >= 6 && firstB.length >= 6 && firstSim >= 0.83);

    if (firstIsClose) {
      if (coreA.length === 1 || coreB.length === 1) {
        return {
          reason: firstA === firstB ? 'Nama depan sama' : 'Nama depan mirip',
          score: firstSim
        };
      }
      const restA = coreA.slice(1).join(' ');
      const restB = coreB.slice(1).join(' ');
      const restSim = stringSimilarityRatio(restA, restB);
      if (restSim >= 0.65 || restA.indexOf(restB) === 0 || restB.indexOf(restA) === 0) {
        return { reason: 'Nama depan & belakang mirip', score: (firstSim + restSim) / 2 };
      }
    }
  }

  return null;
}

function findSimilarTamuMatches(candidateName, excludeExistingId, excludeBatchUid) {
  const trimmed = String(candidateName || '').trim();
  if (trimmed.length < 2) return [];

  const trailingFreqMap = buildRepeatedTrailingTagMap();
  const matches = [];

  const existingList = (APP_STATE.data && APP_STATE.data.tamu) ? APP_STATE.data.tamu : [];
  existingList.forEach(function (t) {
    if (excludeExistingId && t.id === excludeExistingId) return;
    const cmp = compareTwoTamuNames(trimmed, t.namaKelompok, trailingFreqMap);
    if (cmp) {
      matches.push({
        key: 'DB:' + t.id,
        name: t.namaKelompok,
        sourceLabel: t.pihak + (t.kategoriUndangan ? ' • ' + t.kategoriUndangan : '') + ' (' + t.fase + ')' + (t.isArchived ? ' [Diarsipkan]' : ''),
        reason: cmp.reason,
        score: cmp.score
      });
    }
  });

  (APP_STATE.tamuBatchRows || []).forEach(function (row, idx) {
    if (excludeBatchUid && row.uid === excludeBatchUid) return;
    if (!row.namaKelompok || !row.namaKelompok.trim()) return;
    const cmp = compareTwoTamuNames(trimmed, row.namaKelompok, trailingFreqMap);
    if (cmp) {
      matches.push({
        key: 'ROW:' + row.uid,
        name: row.namaKelompok,
        sourceLabel: 'Sama dengan isian Baris #' + (idx + 1) + ' di form ini',
        reason: cmp.reason,
        score: cmp.score
      });
    }
  });

  matches.sort(function (a, b) { return b.score - a.score; });
  return matches.slice(0, 4);
}

function buildDupSignature(name, matches) {
  const cleanName = String(name || '').trim().toLowerCase();
  const keys = (matches || []).map(function (m) { return m.key; }).sort().join('|');
  return cleanName + '::' + keys;
}

function updateTamuPhaseCardStyles() {
  const chkLam = document.getElementById('tmuFaseLamaran');
  const chkNik = document.getElementById('tmuFasePernikahan');
  const optLam = document.getElementById('tmuOptLamaran');
  const optNik = document.getElementById('tmuOptPernikahan');
  if (optLam && chkLam) optLam.classList.toggle('is-checked', chkLam.checked);
  if (optNik && chkNik) optNik.classList.toggle('is-checked-gold', chkNik.checked);
}

function createEmptyTamuBatchRow(prefill) {
  APP_STATE.tamuBatchCounter += 1;
  const p = prefill || {};
  return {
    uid: 'R' + APP_STATE.tamuBatchCounter,
    namaKelompok: p.namaKelompok || '',
    jumlahUndangan: (p.jumlahUndangan !== undefined && p.jumlahUndangan !== null) ? p.jumlahUndangan : 1,
    asumsiPerUndangan: (p.asumsiPerUndangan !== undefined && p.asumsiPerUndangan !== null) ? p.asumsiPerUndangan : 2,
    catatan: p.catatan || '',
    ignoredSig: ''
  };
}

function openTamuModal(id) {
  if (APP_STATE.isReadOnly) return;
  document.getElementById('formTamu').reset();
  document.getElementById('tmuId').value = '';
  APP_STATE.tamuEditId = '';
  APP_STATE.tamuBatchRows = [];

  const dynamicPihak = collectUniqueValues(APP_STATE.data.tamu, 'pihak');
  const dynamicKat = collectUniqueValues(APP_STATE.data.tamu, 'kategoriUndangan');
  const addBar = document.getElementById('tamuBatchAddBar');
  const btnSubmit = document.getElementById('btnSubmitTamu');

  if (id) {
    const item = (APP_STATE.data.tamu || []).find(function (t) { return t.id === id; });
    if (!item) return;
    APP_STATE.tamuEditId = item.id;
    document.getElementById('modalTamuTitle').textContent = '✏️ Edit Kelompok Tamu';
    document.getElementById('tmuId').value = item.id;
    document.getElementById('tmuFaseLamaran').checked = tamuIncludesPhase(item.fase, 'Lamaran');
    document.getElementById('tmuFasePernikahan').checked = tamuIncludesPhase(item.fase, 'Pernikahan');
    populateComboSelect('tmuPihak', COMBO_PRESETS.tmuPihak, dynamicPihak, item.pihak, '-- Pilih Pihak Pengundang --', false);
    populateComboSelect('tmuKategori', COMBO_PRESETS.tmuKategori, dynamicKat, item.kategoriUndangan || '', '-- Pilih Kategori Undangan --', false);

    APP_STATE.tamuBatchRows = [createEmptyTamuBatchRow({
      namaKelompok: item.namaKelompok,
      jumlahUndangan: item.jumlahUndangan,
      asumsiPerUndangan: item.asumsiPerUndangan,
      catatan: item.catatan
    })];
    if (addBar) addBar.classList.add('hidden');
    if (btnSubmit) btnSubmit.textContent = '💾 Simpan Perubahan';
  } else {
    document.getElementById('modalTamuTitle').textContent = '👥 Tambah Kelompok Tamu (Bisa s/d 5 Sekaligus)';
    const curFilterFase = APP_STATE.filters.tamu.fase;
    document.getElementById('tmuFaseLamaran').checked = (curFilterFase === 'Lamaran');
    document.getElementById('tmuFasePernikahan').checked = (curFilterFase !== 'Lamaran');
    populateComboSelect('tmuPihak', COMBO_PRESETS.tmuPihak, dynamicPihak, '', '-- Pilih Pihak Pengundang --', false);
    populateComboSelect('tmuKategori', COMBO_PRESETS.tmuKategori, dynamicKat, '', '-- Pilih Kategori Undangan --', false);

    APP_STATE.tamuBatchRows = [createEmptyTamuBatchRow()];
    if (addBar) addBar.classList.remove('hidden');
    if (btnSubmit) btnSubmit.textContent = '💾 Simpan Kelompok Tamu';
  }

  updateTamuPhaseCardStyles();
  renderTamuBatchRows();
  openModal('modalTamu');
}

function addTamuBatchRow() {
  if (APP_STATE.tamuEditId) return;
  if (APP_STATE.tamuBatchRows.length >= MAX_TAMU_BATCH_ROWS) {
    showToast('info', 'Maksimal 5 Baris', 'Anda dapat menyimpan hingga 5 kelompok tamu sekaligus dalam 1 kali pengisian.');
    return;
  }
  APP_STATE.tamuBatchRows.push(createEmptyTamuBatchRow());
  renderTamuBatchRows();
  const lastRow = APP_STATE.tamuBatchRows[APP_STATE.tamuBatchRows.length - 1];
  setTimeout(function () {
    const inp = document.getElementById('tmuRowNama_' + lastRow.uid);
    if (inp) inp.focus();
  }, 40);
}

function removeTamuBatchRow(uid) {
  if (APP_STATE.tamuBatchRows.length <= 1) return;
  APP_STATE.tamuBatchRows = APP_STATE.tamuBatchRows.filter(function (r) { return r.uid !== uid; });
  renderTamuBatchRows();
}

function renderTamuBatchRows() {
  const container = document.getElementById('tamuBatchRowsContainer');
  if (!container) return;

  const isEditMode = Boolean(APP_STATE.tamuEditId);
  const rows = APP_STATE.tamuBatchRows;

  container.innerHTML = rows.map(function (row, idx) {
    const est = Math.round((Number(row.jumlahUndangan) || 0) * (Number(row.asumsiPerUndangan) || 0));
    const canRemove = !isEditMode && rows.length > 1;
    return (
      '<div id="tmuRowCard_' + row.uid + '" class="tamu-batch-row">' +
        '<div class="tamu-batch-head">' +
          '<span class="tamu-batch-num">' +
            (isEditMode ? '👤 Detail Tamu / Kelompok' : ('👤 Baris Tamu #' + (idx + 1))) +
            ' <span id="tmuRowEst_' + row.uid + '" class="tamu-batch-preview-chip">~' + formatNumber(est) + ' orang hadir</span>' +
          '</span>' +
          (canRemove
            ? '<button type="button" class="btn btn-danger btn-sm" onclick="removeTamuBatchRow(\'' + row.uid + '\')" title="Hapus baris ini">✕ Hapus Baris</button>'
            : '') +
        '</div>' +

        '<div class="tamu-batch-row-grid">' +
          '<div class="form-group">' +
            '<label for="tmuRowNama_' + row.uid + '" class="form-label">Nama Tamu / Kelompok <span class="req">*</span></label>' +
            '<input type="text" id="tmuRowNama_' + row.uid + '" class="form-control" placeholder="Contoh: Ruslan PPG / Keluarga Besar Ibu" value="' + escapeHtml(row.namaKelompok) + '" required oninput="onTamuBatchFieldChange(\'' + row.uid + '\', \'namaKelompok\', this.value)">' +
          '</div>' +

          '<div class="form-group">' +
            '<label for="tmuRowUnd_' + row.uid + '" class="form-label">Jml Undangan <span class="req">*</span></label>' +
            '<input type="text" id="tmuRowUnd_' + row.uid + '" class="form-control int-input" inputmode="numeric" value="' + escapeHtml(formatDigitsWithDots(String(row.jumlahUndangan))) + '" required oninput="onTamuBatchFieldChange(\'' + row.uid + '\', \'jumlahUndangan\', this.value, this)">' +
          '</div>' +

          '<div class="form-group">' +
            '<label for="tmuRowAsm_' + row.uid + '" class="form-label">Orang / Undangan <span class="req">*</span></label>' +
            '<input type="number" id="tmuRowAsm_' + row.uid + '" class="form-control" min="0.5" step="0.5" value="' + escapeHtml(row.asumsiPerUndangan) + '" required oninput="onTamuBatchFieldChange(\'' + row.uid + '\', \'asumsiPerUndangan\', this.value)">' +
          '</div>' +
        '</div>' +

        '<div class="form-group">' +
          '<input type="text" id="tmuRowCat_' + row.uid + '" class="form-control" style="min-height:36px;padding:7px 11px;font-size:13px;" placeholder="Catatan opsional (misal: VIP, butuh kursi tambahan, undangan digital)..." value="' + escapeHtml(row.catatan) + '" oninput="onTamuBatchFieldChange(\'' + row.uid + '\', \'catatan\', this.value)">' +
        '</div>' +

        '<div id="tmuRowDupBox_' + row.uid + '"></div>' +
      '</div>'
    );
  }).join('');

  refreshAllTamuBatchDupWarnings();
  updateTamuBatchSummaryUI();
}

function onTamuBatchFieldChange(uid, field, val, inputEl) {
  const row = APP_STATE.tamuBatchRows.find(function (r) { return r.uid === uid; });
  if (!row) return;

  if (field === 'jumlahUndangan') {
    const formatted = formatDigitsWithDots(val);
    if (inputEl && inputEl.value !== formatted) inputEl.value = formatted;
    row.jumlahUndangan = parseFormattedNumber(formatted);
  } else if (field === 'asumsiPerUndangan') {
    row.asumsiPerUndangan = Number(val) || 0;
  } else if (field === 'namaKelompok') {
    row.namaKelompok = val;
    row.ignoredSig = '';
  } else {
    row[field] = val;
  }

  const est = Math.round((Number(row.jumlahUndangan) || 0) * (Number(row.asumsiPerUndangan) || 0));
  const estEl = document.getElementById('tmuRowEst_' + uid);
  if (estEl) estEl.textContent = '~' + formatNumber(est) + ' orang hadir';

  if (field === 'namaKelompok') {
    refreshAllTamuBatchDupWarnings();
  }
  updateTamuBatchSummaryUI();
}

function refreshAllTamuBatchDupWarnings() {
  APP_STATE.tamuBatchRows.forEach(function (row) {
    const box = document.getElementById('tmuRowDupBox_' + row.uid);
    const card = document.getElementById('tmuRowCard_' + row.uid);
    if (!box) return;

    const matches = findSimilarTamuMatches(row.namaKelompok, APP_STATE.tamuEditId, row.uid);
    if (!matches.length) {
      box.innerHTML = '';
      if (card) card.classList.remove('has-dup-warn');
      return;
    }

    const sig = buildDupSignature(row.namaKelompok, matches);
    if (row.ignoredSig && row.ignoredSig === sig) {
      if (card) card.classList.remove('has-dup-warn');
      box.innerHTML =
        '<div class="dup-ignored-box">' +
          '<span>✓ Peringatan nama mirip diabaikan — ditandai sebagai <strong>orang / kelompok berbeda</strong>.</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" style="min-height:26px;padding:2px 9px;font-size:11.5px;" onclick="unignoreTamuDup(\'' + row.uid + '\')">Tampilkan lagi</button>' +
        '</div>';
      return;
    }

    if (card) card.classList.add('has-dup-warn');
    const itemsHtml = matches.map(function (m) {
      return '<li><strong>' + escapeHtml(m.name) + '</strong> <span class="badge badge-amber" style="font-size:10px;padding:1px 6px;">' + escapeHtml(m.reason) + '</span> — ' + escapeHtml(m.sourceLabel) + '</li>';
    }).join('');

    box.innerHTML =
      '<div class="dup-warn-box">' +
        '<div class="dup-warn-head">⚠️ Potensi Nama Sama / Mirip Terdeteksi:</div>' +
        '<ul class="dup-warn-list">' + itemsHtml + '</ul>' +
        '<div class="dup-warn-actions">' +
          '<span style="font-size:11.5px;">Pastikan bukan nama ganda. Jika memang orang yang berbeda, klik tombol di samping.</span>' +
          '<button type="button" class="btn btn-outline btn-sm" style="min-height:28px;padding:3px 10px;font-size:12px;" onclick="ignoreTamuDup(\'' + row.uid + '\')">✓ Abaikan, Ini Orang Berbeda</button>' +
        '</div>' +
      '</div>';
  });
}

function ignoreTamuDup(uid) {
  const row = APP_STATE.tamuBatchRows.find(function (r) { return r.uid === uid; });
  if (!row) return;
  const matches = findSimilarTamuMatches(row.namaKelompok, APP_STATE.tamuEditId, row.uid);
  row.ignoredSig = buildDupSignature(row.namaKelompok, matches);
  refreshAllTamuBatchDupWarnings();
}

function unignoreTamuDup(uid) {
  const row = APP_STATE.tamuBatchRows.find(function (r) { return r.uid === uid; });
  if (!row) return;
  row.ignoredSig = '';
  refreshAllTamuBatchDupWarnings();
}

function updateTamuBatchSummaryUI() {
  const rows = APP_STATE.tamuBatchRows;
  const count = rows.length;
  const totalUnd = rows.reduce(function (s, r) { return s + (Number(r.jumlahUndangan) || 0); }, 0);
  const totalEst = rows.reduce(function (s, r) { return s + Math.round((Number(r.jumlahUndangan) || 0) * (Number(r.asumsiPerUndangan) || 0)); }, 0);

  const btnAdd = document.getElementById('btnAddTamuRow');
  const summaryEl = document.getElementById('tamuBatchTotalSummary');
  const btnSubmit = document.getElementById('btnSubmitTamu');

  if (btnAdd) {
    btnAdd.disabled = count >= MAX_TAMU_BATCH_ROWS;
    btnAdd.textContent = count >= MAX_TAMU_BATCH_ROWS
      ? ('✓ Maksimal ' + MAX_TAMU_BATCH_ROWS + ' Baris Tercapai')
      : ('➕ Tambah Baris Tamu (' + count + '/' + MAX_TAMU_BATCH_ROWS + ')');
  }

  if (summaryEl) {
    summaryEl.innerHTML = 'Total: <strong>' + formatNumber(count) + ' baris</strong> &bull; <strong>' + formatNumber(totalUnd) + ' undangan</strong> (&sim;' + formatNumber(totalEst) + ' orang hadir)';
  }

  if (btnSubmit && !APP_STATE.tamuEditId) {
    btnSubmit.textContent = count > 1
      ? ('💾 Simpan Semua (' + count + ' Tamu)')
      : '💾 Simpan Kelompok Tamu';
  }
}

function handleTamuSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const undangLamaran = document.getElementById('tmuFaseLamaran').checked;
    const undangPernikahan = document.getElementById('tmuFasePernikahan').checked;
    if (!undangLamaran && !undangPernikahan) {
      showToast('error', 'Acara Belum Dipilih', 'Centang minimal satu acara tujuan undangan (Lamaran dan/atau Pernikahan).');
      return;
    }

    const pihak = readComboValue('tmuPihak', 'Pihak Pengundang', true);
    const kategoriUndangan = readComboValue('tmuKategori', 'Kategori Undangan', true);

    const rows = APP_STATE.tamuBatchRows;
    if (!rows.length) {
      showToast('error', 'Data Kosong', 'Tambahkan minimal 1 baris tamu.');
      return;
    }

    refreshAllTamuBatchDupWarnings();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const nama = String(r.namaKelompok || '').trim();
      if (!nama) {
        showToast('error', 'Nama Belum Diisi', 'Isi Nama Tamu / Kelompok pada Baris #' + (i + 1) + '.');
        const inp = document.getElementById('tmuRowNama_' + r.uid);
        if (inp) inp.focus();
        return;
      }
      if ((Number(r.jumlahUndangan) || 0) <= 0) {
        showToast('error', 'Jumlah Undangan Tidak Valid', 'Jumlah undangan pada Baris #' + (i + 1) + ' minimal 1.');
        return;
      }
      if ((Number(r.asumsiPerUndangan) || 0) <= 0) {
        showToast('error', 'Perkiraan Orang Tidak Valid', 'Perkiraan orang per undangan pada Baris #' + (i + 1) + ' harus lebih dari 0.');
        return;
      }
      const matches = findSimilarTamuMatches(nama, APP_STATE.tamuEditId, r.uid);
      if (matches.length > 0) {
        const sig = buildDupSignature(nama, matches);
        if (r.ignoredSig !== sig) {
          showToast(
            'error',
            'Cek Potensi Nama Mirip (Baris #' + (i + 1) + ')',
            'Nama "' + nama + '" mirip dengan data lain. Ubah nama atau klik "✓ Abaikan, Ini Orang Berbeda" pada baris tersebut untuk tetap menyimpan.'
          );
          const card = document.getElementById('tmuRowCard_' + r.uid);
          if (card && typeof card.scrollIntoView === 'function') {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        }
      }
    }

    if (APP_STATE.tamuEditId) {
      const r0 = rows[0];
      const payload = {
        id: APP_STATE.tamuEditId,
        undangLamaran: undangLamaran,
        undangPernikahan: undangPernikahan,
        pihak: pihak,
        kategoriUndangan: kategoriUndangan,
        namaKelompok: r0.namaKelompok.trim(),
        jumlahUndangan: Number(r0.jumlahUndangan) || 0,
        asumsiPerUndangan: Number(r0.asumsiPerUndangan) || 2,
        catatan: String(r0.catatan || '').trim()
      };

      showLoading('Memperbarui Kelompok Tamu...', 'Menyimpan perubahan dan menghitung ulang estimasi catering.');
      callServer('saveTamu', [APP_STATE.token, payload])
        .then(function (res) {
          hideLoading();
          applyWriteResponse(res, 'modalTamu');
        })
        .catch(function (err) {
          hideLoading();
          showToast('error', 'Gagal Menyimpan Tamu', err.message);
        });
      return;
    }

    const batchPayload = rows.map(function (r) {
      return {
        undangLamaran: undangLamaran,
        undangPernikahan: undangPernikahan,
        pihak: pihak,
        kategoriUndangan: kategoriUndangan,
        namaKelompok: r.namaKelompok.trim(),
        jumlahUndangan: Number(r.jumlahUndangan) || 0,
        asumsiPerUndangan: Number(r.asumsiPerUndangan) || 2,
        catatan: String(r.catatan || '').trim()
      };
    });

    APP_STATE.filters.tamu.page = 1;
    showLoading(
      batchPayload.length > 1 ? ('Menyimpan ' + batchPayload.length + ' Kelompok Tamu...') : 'Menyimpan Daftar Tamu...',
      'Menyimpan ke Spreadsheet dan menghitung ulang estimasi catering.'
    );
    callServer('saveTamuBatch', [APP_STATE.token, batchPayload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalTamu');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Tamu', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Data Belum Lengkap', valErr.message);
  }
}

/* ==========================================================================
   16. MODAL PENGATURAN ACARA, CATERING (SATUAN / PAKETAN) & UBAH PIN
   ========================================================================== */
function selectCateringMode(phaseKey, mode) {
  const isLam = phaseKey === 'lamaran';
  const isPaket = mode === 'paket';

  const hiddenEl = document.getElementById(isLam ? 'setModeCateringLamaran' : 'setModeCateringNikah');
  const btnSat = document.getElementById(isLam ? 'btnCatModeLamaranSatuan' : 'btnCatModeNikahSatuan');
  const btnPak = document.getElementById(isLam ? 'btnCatModeLamaranPaket' : 'btnCatModeNikahPaket');
  const panelEl = document.getElementById(isLam ? 'panelCatLamaran' : 'panelCatNikah');
  const grpSat = document.getElementById(isLam ? 'groupCatLamaranSatuan' : 'groupCatNikahSatuan');
  const grpPak = document.getElementById(isLam ? 'groupCatLamaranPaket' : 'groupCatNikahPaket');

  if (hiddenEl) hiddenEl.value = isPaket ? 'paket' : 'satuan';
  if (btnSat) btnSat.classList.toggle('active', !isPaket);
  if (btnPak) {
    btnPak.classList.toggle('active', isPaket);
    btnPak.classList.toggle('paket-accent', isPaket);
  }
  if (panelEl) panelEl.classList.toggle('is-paket', isPaket);
  if (grpSat) grpSat.classList.toggle('hidden', isPaket);
  if (grpPak) grpPak.classList.toggle('hidden', !isPaket);
}

function toggleSettingsLamaranDate() {
  const chk = document.getElementById('setLamaranSelesai');
  const grp = document.getElementById('setTglLamaranSelesaiGroup');
  if (!chk || !grp) return;
  if (chk.checked) {
    grp.style.opacity = '1';
    setDatePickerDisabled('setTglLamaranSelesai', false);
    if (!document.getElementById('setTglLamaranSelesai').value) {
      setDatePickerValue('setTglLamaranSelesai', getTodayDDMMYYYY());
    }
  } else {
    grp.style.opacity = '0.5';
    setDatePickerValue('setTglLamaranSelesai', '');
    setDatePickerDisabled('setTglLamaranSelesai', true);
  }
}

function openSettingsModal(focusSection) {
  if (APP_STATE.isReadOnly) return;
  const p = (APP_STATE.data && APP_STATE.data.pengaturan) ? APP_STATE.data.pengaturan : {};

  document.getElementById('setNamaPasangan').value = p.nama_pasangan || '';
  setDatePickerValue('setTglLamaran', p.tanggal_lamaran || '');
  setDatePickerValue('setTglPernikahan', p.tanggal_pernikahan || '');
  document.getElementById('setLamaranSelesai').checked = Boolean(p.lamaran_selesai);
  setDatePickerValue('setTglLamaranSelesai', p.tanggal_lamaran_selesai || '');
  toggleSettingsLamaranDate();

  selectCateringMode('lamaran', p.mode_catering_lamaran === 'paket' ? 'paket' : 'satuan');
  document.getElementById('setRasioLamaran').value = p.rasio_catering_lamaran || 1.5;
  setFormattedInputValue('setHargaLamaran', p.harga_porsi_lamaran || 0, false);
  document.getElementById('setNamaPaketLamaran').value = p.nama_paket_catering_lamaran || '';
  setFormattedInputValue('setBiayaPaketLamaran', p.biaya_paket_catering_lamaran || 0, true);
  setFormattedInputValue('setPaxPaketLamaran', p.pax_paket_catering_lamaran || 0, true);
  setFormattedInputValue('setHargaTambahanLamaran', p.harga_tambahan_pax_lamaran || 0, true);

  selectCateringMode('pernikahan', p.mode_catering_pernikahan === 'paket' ? 'paket' : 'satuan');
  document.getElementById('setRasioNikah').value = p.rasio_catering_pernikahan || 2;
  setFormattedInputValue('setHargaNikah', p.harga_porsi_pernikahan || 0, false);
  document.getElementById('setNamaPaketNikah').value = p.nama_paket_catering_pernikahan || '';
  setFormattedInputValue('setBiayaPaketNikah', p.biaya_paket_catering_pernikahan || 0, true);
  setFormattedInputValue('setPaxPaketNikah', p.pax_paket_catering_pernikahan || 0, true);
  setFormattedInputValue('setHargaTambahanNikah', p.harga_tambahan_pax_pernikahan || 0, true);

  openModal('modalSettings');

  if (focusSection === 'catering_lamaran' || focusSection === 'catering_pernikahan') {
    setTimeout(function () {
      const target = document.getElementById(focusSection === 'catering_lamaran' ? 'panelCatLamaran' : 'panelCatNikah');
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
  }
}

function handleSettingsSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  try {
    const tglLamaran = readDatePickerValue('setTglLamaran', 'Target Tanggal Lamaran', false);
    const tglNikah = readDatePickerValue('setTglPernikahan', 'Target Tanggal Pernikahan', false);
    const isDone = document.getElementById('setLamaranSelesai').checked;
    const tglLamaranSelesai = isDone
      ? readDatePickerValue('setTglLamaranSelesai', 'Tanggal Lamaran Selesai', false)
      : '';

    const modeLam = document.getElementById('setModeCateringLamaran').value === 'paket' ? 'paket' : 'satuan';
    const biayaPaketLam = parseFormattedNumber(document.getElementById('setBiayaPaketLamaran').value);
    const paxPaketLam = parseFormattedNumber(document.getElementById('setPaxPaketLamaran').value);

    if (modeLam === 'paket' && (biayaPaketLam <= 0 || paxPaketLam <= 0)) {
      showToast('error', 'Data Paket Lamaran Belum Lengkap', 'Isi Total Biaya Paket dan Kuota Pax untuk Catering Lamaran (lebih dari 0).');
      return;
    }

    const modeNik = document.getElementById('setModeCateringNikah').value === 'paket' ? 'paket' : 'satuan';
    const biayaPaketNik = parseFormattedNumber(document.getElementById('setBiayaPaketNikah').value);
    const paxPaketNik = parseFormattedNumber(document.getElementById('setPaxPaketNikah').value);

    if (modeNik === 'paket' && (biayaPaketNik <= 0 || paxPaketNik <= 0)) {
      showToast('error', 'Data Paket Pernikahan Belum Lengkap', 'Isi Total Biaya Paket dan Kuota Pax untuk Catering Pernikahan (lebih dari 0).');
      return;
    }

    const payload = {
      nama_pasangan: document.getElementById('setNamaPasangan').value.trim() || 'Calon Pengantin',
      tanggal_lamaran: tglLamaran,
      tanggal_pernikahan: tglNikah,
      lamaran_selesai: isDone,
      tanggal_lamaran_selesai: tglLamaranSelesai,

      mode_catering_lamaran: modeLam,
      rasio_catering_lamaran: document.getElementById('setRasioLamaran').value,
      harga_porsi_lamaran: parseFormattedNumber(document.getElementById('setHargaLamaran').value),
      nama_paket_catering_lamaran: document.getElementById('setNamaPaketLamaran').value.trim(),
      biaya_paket_catering_lamaran: biayaPaketLam,
      pax_paket_catering_lamaran: paxPaketLam,
      harga_tambahan_pax_lamaran: parseFormattedNumber(document.getElementById('setHargaTambahanLamaran').value),

      mode_catering_pernikahan: modeNik,
      rasio_catering_pernikahan: document.getElementById('setRasioNikah').value,
      harga_porsi_pernikahan: parseFormattedNumber(document.getElementById('setHargaNikah').value),
      nama_paket_catering_pernikahan: document.getElementById('setNamaPaketNikah').value.trim(),
      biaya_paket_catering_pernikahan: biayaPaketNik,
      pax_paket_catering_pernikahan: paxPaketNik,
      harga_tambahan_pax_pernikahan: parseFormattedNumber(document.getElementById('setHargaTambahanNikah').value)
    };

    showLoading('Menyimpan Pengaturan...', 'Memperbarui target hari-H, status fase, dan kalkulator catering.');
    callServer('savePengaturan', [APP_STATE.token, payload])
      .then(function (res) {
        hideLoading();
        applyWriteResponse(res, 'modalSettings');
      })
      .catch(function (err) {
        hideLoading();
        showToast('error', 'Gagal Menyimpan Pengaturan', err.message);
      });
  } catch (valErr) {
    showToast('error', 'Tanggal Belum Lengkap', valErr.message);
  }
}

function selectPinTargetType(type) {
  const kind = type === 'readonly' ? 'readonly' : 'admin';
  const hidden = document.getElementById('pinTargetType');
  const btnAdmin = document.getElementById('btnPinTypeAdmin');
  const btnRo = document.getElementById('btnPinTypeReadOnly');
  const noteEl = document.getElementById('pinTypeNote');
  const newLabel = document.getElementById('pinNewLabel');
  const submitBtn = document.getElementById('btnSubmitChangePin');

  if (hidden) hidden.value = kind;
  if (btnAdmin) {
    btnAdmin.classList.toggle('active', kind === 'admin');
  }
  if (btnRo) {
    btnRo.classList.toggle('active', kind === 'readonly');
    btnRo.classList.toggle('ro-accent', kind === 'readonly');
  }

  if (kind === 'readonly') {
    if (noteEl) noteEl.textContent = 'Mengubah PIN untuk mode Hanya Lihat (Read-Only) tanpa akses tambah/edit/hapus.';
    if (newLabel) newLabel.innerHTML = 'PIN Read-Only Baru (4–16 karakter) <span class="req">*</span>';
    if (submitBtn) submitBtn.textContent = '🔒 Simpan PIN Read-Only';
  } else {
    if (noteEl) noteEl.textContent = 'Mengubah PIN utama untuk akses penuh (tambah, edit, hapus, & pengaturan).';
    if (newLabel) newLabel.innerHTML = 'PIN Admin Baru (4–16 karakter) <span class="req">*</span>';
    if (submitBtn) submitBtn.textContent = '🔒 Simpan PIN Admin';
  }
}

function openChangePinModal() {
  if (APP_STATE.isReadOnly) return;
  document.getElementById('formChangePin').reset();
  selectPinTargetType('admin');
  openModal('modalChangePin');
  setTimeout(function () { document.getElementById('pinOld').focus(); }, 100);
}

function handleChangePinSubmit(e) {
  e.preventDefault();
  if (APP_STATE.isReadOnly) return;
  const targetType = document.getElementById('pinTargetType').value || 'admin';
  const oldPin = document.getElementById('pinOld').value.trim();
  const newPin = document.getElementById('pinNew').value.trim();
  const confirmPin = document.getElementById('pinConfirm').value.trim();

  if (newPin !== confirmPin) {
    showToast('error', 'Konfirmasi Tidak Cocok', 'PIN Baru dan Ulangi PIN Baru harus sama.');
    return;
  }

  showLoading('Memperbarui PIN...', 'Mengenkripsi dan menyimpan PIN baru secara aman di server.');
  callServer('changePin', [APP_STATE.token, targetType, oldPin, newPin])
    .then(function (res) {
      hideLoading();
      if (res && res.authError) {
        handleAuthExpired(res.message);
        return;
      }
      if (res && res.success) {
        if (res.presence) renderPresenceUI(res.presence);
        closeModal('modalChangePin');
        showToast('success', 'PIN Berhasil Diubah', res.message);
      } else {
        showToast('error', 'Gagal Mengubah PIN', (res && res.message) ? res.message : 'PIN Admin saat ini salah.');
      }
    })
    .catch(function (err) {
      hideLoading();
      showToast('error', 'Gagal Mengubah PIN', err.message);
    });
}

/* ==========================================================================
   17. INISIALISASI EVENT LISTENER & DETEKSI TAUTAN LANGSUNG #ortu
   ========================================================================== */
function isDirectParentUrl() {
  const hash = String(window.location.hash || '').toLowerCase();
  const search = String(window.location.search || '').toLowerCase();
  return hash === '#ortu' || hash === '#orangtua' || search.indexOf('mode=ortu') > -1;
}

document.addEventListener('DOMContentLoaded', function () {
  setupDmyPickers();
  setupFormattedNumberInputs();

  document.getElementById('loginForm').addEventListener('submit', handleLoginSubmit);
  document.getElementById('toggleLoginPinBtn').addEventListener('click', function () {
    const inp = document.getElementById('loginPinInput');
    inp.type = inp.type === 'password' ? 'text' : 'password';
    inp.focus();
  });

  document.getElementById('btnClosePrayer').addEventListener('click', closePrayerModal);

  document.getElementById('formBarang').addEventListener('submit', handleBarangSubmit);
  document.getElementById('formKategori').addEventListener('submit', handleKategoriSubmit);
  document.getElementById('formVendor').addEventListener('submit', handleVendorSubmit);
  document.getElementById('formTreatment').addEventListener('submit', handleTreatmentSubmit);
  document.getElementById('formChecklist').addEventListener('submit', handleChecklistSubmit);
  document.getElementById('formTamu').addEventListener('submit', handleTamuSubmit);
  document.getElementById('formParentProposal').addEventListener('submit', handleParentProposalSubmit);
  document.getElementById('formReviewProposal').addEventListener('submit', handleReviewProposalSubmit);
  document.getElementById('formTabungan').addEventListener('submit', handleTabunganSubmit);
  document.getElementById('formSettings').addEventListener('submit', handleSettingsSubmit);
  document.getElementById('formChangePin').addEventListener('submit', handleChangePinSubmit);
  document.getElementById('formArchiveConfirm').addEventListener('submit', handleArchiveConfirmSubmit);
  document.getElementById('formDeleteConfirm').addEventListener('submit', handleDeleteConfirmSubmit);

  document.addEventListener('input', function () {
    APP_STATE.lastUserTypingAt = Date.now();
  });

  document.addEventListener('click', function (ev) {
    const wrap = document.getElementById('presenceWrap');
    if (wrap && !wrap.contains(ev.target)) {
      closePresencePopover();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && APP_STATE.token && !APP_STATE.parentMode) {
      setTimeout(function () { runBackgroundSync(); }, 1200);
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (APP_STATE.prayerActive) {
        ev.preventDefault();
        return;
      }
      closePresencePopover();
      const openModals = document.querySelectorAll('.modal-backdrop:not(.hidden)');
      if (openModals.length > 0) {
        closeModal(openModals[openModals.length - 1].id);
      }
    }
  });

  const restored = tryRestoreAfterReload();
  if (!restored) {
    if (isDirectParentUrl()) {
      enterParentMode('');
    } else {
      const pinEl = document.getElementById('loginPinInput');
      if (pinEl) pinEl.focus();
    }
  }
});
