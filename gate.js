/* 伯劳鸟档案馆 · 访问验证：PBKDF2 + AES-GCM 解密目录数据后加载应用 */
(function () {
  'use strict';
  const KEY_NAME = 'shrike_key_v1';
  const GATE = document.getElementById('gate');
  const form = document.getElementById('gateForm');
  const input = document.getElementById('gatePwd');
  const msg = document.getElementById('gateMsg');
  const btn = document.getElementById('gateBtn');
  const remember = document.getElementById('gateRemember');
  const b64buf = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const buf2b64 = u => btoa(String.fromCharCode.apply(null, u));
  let appLoaded = false;

  function loadApp() {
    if (appLoaded) return;
    appLoaded = true;
    const s = document.createElement('script');
    s.src = 'app.js?v=2';
    s.onload = () => { document.body.classList.remove('locked'); if (GATE) GATE.hidden = true; };
    document.body.appendChild(s);
  }

  async function derive(pwd, salt, iter) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pwd), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  async function decryptWith(key) {
    const S = window.__SEALED__;
    const data = b64buf(S.ct);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12), tagLength: 128 }, key, data.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  function storeKey(key) {
    const raw = buf2b64(new Uint8Array(key.__raw || []));
    // 重新导出原始 key 字节
  }
  async function exportKey(key) {
    const raw = await crypto.subtle.exportKey('raw', key);
    return buf2b64(new Uint8Array(raw));
  }
  async function importStored(b64) {
    return crypto.subtle.importKey('raw', b64buf(b64), { name: 'AES-GCM' }, false, ['decrypt']);
  }

  async function unlock(pwd, useRemember) {
    const S = window.__SEALED__;
    if (!S) { msg.textContent = '目录数据未加载，请刷新重试。'; return; }
    btn.disabled = true; msg.textContent = '正在验证…'; msg.className = 'gate-msg';
    try {
      const key = await derive(pwd, b64buf(S.salt), S.iter || 120000);
      const cat = await decryptWith(key);
      window.__CATALOG__ = cat;
      try {
        const raw = await exportKey(key);
        if (useRemember) localStorage.setItem(KEY_NAME, JSON.stringify({ k: raw, until: Date.now() + 30 * 864e5 }));
        else sessionStorage.setItem(KEY_NAME, raw);
        localStorage.removeItem(KEY_NAME + '_x');
      } catch (e) { /* 无痕模式忽略 */ }
      msg.textContent = '验证通过，正在打开档案…'; msg.className = 'gate-msg ok';
      input.value = '';
      loadApp();
    } catch (e) {
      msg.textContent = '访问密码不正确，请重试。'; msg.className = 'gate-msg err';
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      btn.disabled = false; input.select();
    }
  }

  async function autoTry() {
    const S = window.__SEALED__; if (!S) return false;
    let raw = null;
    try { raw = sessionStorage.getItem(KEY_NAME); } catch (e) {}
    if (!raw) {
      try {
        const o = JSON.parse(localStorage.getItem(KEY_NAME) || 'null');
        if (o && o.k && o.until > Date.now()) raw = o.k;
        else localStorage.removeItem(KEY_NAME);
      } catch (e) {}
    }
    if (!raw) return false;
    try {
      const key = await importStored(raw);
      const cat = await decryptWith(key);
      window.__CATALOG__ = cat;
      loadApp();
      return true;
    } catch (e) { return false; }
  }

  function bind() {
    if (window.__CATALOG__ && !window.__SEALED__) { loadApp(); return; }  // 离线版直接进入
    if (!window.__SEALED__) { msg.textContent = '缺少 data/sealed.js，无法解锁。'; return; }
    if (window.crypto && crypto.subtle) {
      autoTry().then(ok => { if (ok) return; if (GATE) GATE.hidden = false; if (input) input.focus(); });
    } else {
      msg.textContent = '请通过 HTTPS 打开（当前浏览器不支持本地解密）。';
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      const pwd = (input.value || '').trim();
      if (!pwd) return;
      unlock(pwd, !!(remember && remember.checked));
    });
    window.addEventListener('shrike-lock', () => {
      try { sessionStorage.removeItem(KEY_NAME); } catch (e) {}
      try { localStorage.removeItem(KEY_NAME); } catch (e) {}
      location.hash = '#/home'; location.reload();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
})();
