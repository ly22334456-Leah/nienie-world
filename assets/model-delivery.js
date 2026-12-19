// The game uses relative URLs on Pages. Try static asset mirrors, then the
// first-party GitHub Release delivered payload; never use a preview as an original.
(() => {
  'use strict';
  let delivery = null;
  let deliveryReady;
  let started = false;
  const existingFetch = window.fetch.bind(window);
  const base = new URL('../models/', document.baseURI).href;

  function lookup(path) {
    if (!path) return null;
    return delivery?.asset?.[path.split('/').pop()] || null;
  }
  function indexPath(url) {
    try {
      const u = new URL(url, location.href);
      const origin = new URL(base);
      if (u.origin !== origin.origin || !u.pathname.startsWith(origin.pathname)) return null;
      return decodeURIComponent(u.pathname.slice(origin.pathname.length));
    } catch { return null; }
  }
  NienieModels.assetURL = path => lookup(path)?.[1] || null;
  function errorPage(message) {
    const p = document.querySelector('#ploadError');
    if (p) { p.textContent = message; p.hidden = false; }
  }
  window.addEventListener('error', e => { if (String(e.message).includes('WebGL')) errorPage('浏览器未能启用 WebGL，请开硬件加速或换一个浏览器。'); });
  NienieModels.assetBytes = path => lookup(path)?.[0] || 0;
  NienieModels.releaseURL = path => {
    const name = path.split('/').pop();
    return NienieModels.assetURL(name);
  };
  // Optional static mirrors use the same paths and are tried one at a time.
  // A full size check prevents accepting an HTML error page or partial file.
  window.fetch = async (input, options) => {
    const url = typeof input === 'string' ? input : input.url;
    const key = indexPath(url);
    if (key) await deliveryReady;
    const info = lookup(key);
    const mirrors = (window.NienieModelMirrors?.[key] || []).filter(Boolean);
    if (info && mirrors.length && !started) {
      const requestOptions = input instanceof Request ? undefined : (options || {});
      for (const mirror of mirrors) {
        try {
          const r = await existingFetch(mirror, requestOptions);
          if (!r.ok) continue;
          const body = await r.arrayBuffer();
          if (body.byteLength === info[0]) return new Response(body, {status: 200, headers:{'Content-Type': info[1]}});
        } catch (_) { /* the next mirror or first-party release can recover */ }
      }
    }
    return existingFetch(input, options);
  };
  deliveryReady = new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    req.open('GET', new URL('./model-delivery.json', document.baseURI).href);
    req.onload = () => {
      if (req.status !== 200) { reject(new Error('模型清单读取失败')); return; }
      try { delivery = JSON.parse(req.responseText); resolve(); } catch (e) { reject(e); }
    };
    req.onerror = () => reject(new Error('模型清单读取失败'));
    req.send();
  });
  // The bundled SDK browser entry is classic, not a static module.
  window.NienieGestureSetup = async () => { throw new Error('当前在线版暂不支持手势识别，请用鼠标或触屏。'); };
  window.addEventListener('DOMContentLoaded', () => {
    const old = document.querySelector('[data-go="play"]');
    if (!old) return;
    const clone = old.cloneNode(true);
    old.replaceWith(clone);
    for (const id of ['camBtnHome','camBtnGame']) {
      const button = document.getElementById(id);
      if (button) button.addEventListener('click', ev => {
        ev.preventDefault(); ev.stopImmediatePropagation();
        const line = button.id === 'camBtnHome' ? document.querySelector('.cam-bar .cam-status') : document.querySelector('#game .cam-row');
        const hint = line && (line.querySelector?.('.cam-status') || line);
        if (hint) { hint.setAttribute('role','status'); hint.textContent = '当前网页暂未启用手势识别，请用鼠标或触屏。'; }
      }, true);
    }
    clone.addEventListener('click', async ev => {
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (started) return;
      started = true; clone.disabled = true;
      document.querySelector('#cloche').hidden = false;
      document.querySelector('#clText').textContent = '载入模型…';
      function busy(active) { document.documentElement.toggleAttribute('data-nienie-loading', active); }
      busy(true);
      try { await deliveryReady; await import('./game.mjs'); }
      catch (e) { errorPage('游戏启动失败，请刷新并检查网络。' + (e?.message ? '\n' + e.message : '')); started = false; clone.disabled = false; busy(false); document.querySelector('#cloche').hidden = true; }
    });
  });
})();
