/**
 * ============================================================================
 * PENGHUBUNG API HYBRID: GITHUB PAGES -> GOOGLE APPS SCRIPT (api.js)
 * ============================================================================
 * File ini menggantikan google.script.run agar frontend statis di GitHub Pages
 * dapat berkomunikasi cepat & aman dengan backend Kode.gs tanpa kendala CORS.
 * ============================================================================
 */

(function (global) {
  'use strict';

  const API_CONFIG = {
    ENDPOINT_URL: 'https://script.google.com/macros/s/AKfycbx617o4wPTQYXkhZAc5SOvkcds28Ry7AVRRuSRPRE5btSE_OwD2urcU39SSHaUed3G5/exec',
    DEFAULT_TIMEOUT_MS: 42000
  };

  /**
   * Mengirim panggilan aksi ke backend Kode.gs (doPost) dalam format JSON.
   * Menggunakan text/plain agar browser tidak memicu CORS preflight (OPTIONS)
   * yang tidak didukung oleh Google Apps Script Web App.
   *
   * @param {string} methodName - Nama aksi/handler di Kode.gs
   * @param {Array} args - Daftar argumen yang dikirim ke fungsi backend
   * @param {number} [timeoutMs] - Batas waktu tunggu dalam milidetik
   * @returns {Promise<Object>}
   */
  function callServer(methodName, args, timeoutMs) {
    const endpoint = String(API_CONFIG.ENDPOINT_URL || '').trim();
    if (!endpoint || endpoint.indexOf('https://script.google.com/') !== 0) {
      return Promise.reject(new Error('URL API Google Apps Script belum dikonfigurasi dengan benar di api.js.'));
    }

    const limit = Number(timeoutMs) > 0 ? Number(timeoutMs) : API_CONFIG.DEFAULT_TIMEOUT_MS;
    const payload = JSON.stringify({
      action: String(methodName || '').trim(),
      args: Array.isArray(args) ? args : []
    });

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timedOut = false;

    const timerId = setTimeout(function () {
      timedOut = true;
      if (controller) {
        try {
          controller.abort();
        } catch (e) {}
      }
    }, limit);

    const fetchOptions = {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: payload
    };

    if (controller) {
      fetchOptions.signal = controller.signal;
    }

    return fetch(endpoint, fetchOptions)
      .then(function (response) {
        clearTimeout(timerId);
        if (!response.ok) {
          throw new Error('Server mengembalikan status HTTP ' + response.status + '. Coba muat ulang atau periksa deployment GAS.');
        }
        return response.text();
      })
      .then(function (rawText) {
        const trimmed = String(rawText || '').trim();
        if (!trimmed) {
          throw new Error('Server mengembalikan respons kosong. Silakan coba lagi.');
        }

        try {
          return JSON.parse(trimmed);
        } catch (parseErr) {
          // Deteksi jika GAS mengembalikan halaman HTML login/izin Google
          if (/^<!doctype|<html/i.test(trimmed)) {
            throw new Error(
              'Server GAS mengembalikan halaman HTML bukan JSON. Pastikan pengaturan Deploy di Google Apps Script sudah diset "Yang memiliki akses: Siapa saja (Anyone)" dan sudah diotorisasi.'
            );
          }
          throw new Error('Format respons dari server tidak valid. Silakan muat ulang halaman.');
        }
      })
      .catch(function (err) {
        clearTimeout(timerId);
        if (timedOut || (err && err.name === 'AbortError')) {
          throw new Error('Koneksi ke server terlalu lama (timeout). Periksa koneksi internet Anda lalu coba lagi.');
        }
        if (err && /Failed to fetch|NetworkError|Load failed/i.test(String(err.message || ''))) {
          throw new Error('Gagal terhubung ke server Google Apps Script. Periksa internet Anda atau pastikan URL deployment sudah aktif.');
        }
        throw err instanceof Error ? err : new Error(String(err || 'Terjadi gangguan koneksi server.'));
      });
  }

  /**
   * Cek cepat status koneksi API (doGet) jika dibutuhkan untuk diagnostik.
   * @returns {Promise<Object>}
   */
  function pingApiServer() {
    const endpoint = String(API_CONFIG.ENDPOINT_URL || '').trim();
    return fetch(endpoint, { method: 'GET', mode: 'cors', credentials: 'omit', redirect: 'follow' })
      .then(function (res) { return res.text(); })
      .then(function (txt) { return JSON.parse(txt); });
  }

  global.API_CONFIG = API_CONFIG;
  global.callServer = callServer;
  global.pingApiServer = pingApiServer;
})(window);
