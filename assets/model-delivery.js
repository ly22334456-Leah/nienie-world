// The game uses relative URLs on Pages. Try static asset mirrors, then the
// first-party GitHub Release delivered payload; never use a preview as an original.
(() => {
  'use strict';
  const NienieModels = window.NienieModels = window.NienieModels || {};
  const verified = new Map();
  let delivery = null;
  let deliveryReleaseBase = '';
  let deliveryReady;
  let started = false;
  const existingFetch = window.fetch.bind(window);
  const base = new URL('./models/', document.baseURI).href;

  function lookup(path) {
    if (!path) return null;
    const name = path.split('/').pop();
    if (path.startsWith('assets/previews/')) {
      const preview = delivery?.previewAssets?.[name];
      return preview ? [preview[1], preview[0], preview[2]] : null;
    }
    return delivery?.asset?.[name] || null;
  }
  function indexPath(url) {
    try {
      const u = new URL(url, location.href);
      const origin = new URL(base);
      if (u.origin !== origin.origin || !u.pathname.startsWith(origin.pathname)) return null;
      const modelPath = decodeURIComponent(u.pathname.slice(origin.pathname.length));
      return lookup(modelPath) ? modelPath : null;
    } catch { return null; }
  }
  function errorPage(message) {
    const p = document.querySelector('#ploadError');
    if (p) { p.textContent = message; p.hidden = false; }
  }
  window.addEventListener('error', e => { if (String(e.message).includes('WebGL')) errorPage('浏览器未能启用 WebGL，请开硬件加速或换一个浏览器。'); });
  NienieModels.assetURL = path => NienieModels.mirrors?.[path.split('/').pop()]?.[1] || null;
  NienieModels.assetBytes = path => lookup(path)?.[0] || 0;
  NienieModels.releaseURL = path => {
    const name = path.split('/').pop();
    const preview = delivery?.glbPreviewFallbacks?.[name];
    return preview && NienieModels.mirrors?.[preview]?.[1] || null;
  };
  NienieModels.assetHash = async path => {
    const info=lookup(path), mirror=NienieModels.mirrors?.[path.split('/').pop()]?.[1];
    if (!info || !mirror) return false;
    if (delivery.glbPreviewFallbacks?.[path.split('/').pop()] && !path.startsWith('assets/previews/')) return false;
    const cached = verified.get(mirror);
    if (cached?.size !== info[0] || cached.hash !== info[2]) return false;
    const md = await crypto.subtle.digest('SHA-256', await (await existingFetch(mirror,{cache:'force-cache'})).arrayBuffer());
    return Array.from(new Uint8Array(md),x=>x.toString(16).padStart(2,'0')).join('') === info[2];
  };
  // Optional static mirrors use the same paths and are tried one at a time.
  // A full size check prevents accepting an HTML error page or partial file.
  window.fetch = async (input, options) => {
    const url = typeof input === 'string' ? input : input.url;
    const key = indexPath(url);
    if (key) await deliveryReady;
    const info = lookup(key);
    const mirrors = key && lookup(key) && delivery?.mirrors?.[key.split('/').pop()];
    if (mirrors?.length) {
      // Web previews are part of the Pages build itself. Fetching them
      // same-origin is reliable and avoids GitHub Release CORS limits.
      if (key.startsWith('assets/previews/')) return existingFetch(input, options);
      const originalGLB = key.endsWith('.glb') && !key.startsWith('assets/previews/');
      const expectedSize = originalGLB ? (delivery?.asset?.[key.split('/').pop()]?.[0] || info[0]) : info[0];
      const order = location.hostname === 'ly22334456-leah.github.io' ? [...mirrors].reverse() : mirrors;
      const requestOptions = input instanceof Request ? undefined : (options || {});
      for (const mirror of order) {
        try {
          const r = await existingFetch(mirror, {...(requestOptions || {}), cache:'no-cache'});
          if (!r.ok) continue;
          const body = await r.arrayBuffer();
          if (body.byteLength !== expectedSize || typeof crypto === 'undefined' || !crypto.subtle || !info[2]) continue;
          const md = await crypto.subtle.digest('SHA-256', body);
          const hex = Array.from(new Uint8Array(md), x => x.toString(16).padStart(2, '0')).join('');
          if (hex !== info[2]) continue;
          verified.set(mirror, {size:body.byteLength, hash:hex});
          const contentType = r.headers.get('content-type') || '';
          if (contentType.startsWith('text/') || contentType.includes('json')) continue;
          return new Response(body, {status:200,headers:{'Content-Type':originalGLB ? 'model/gltf-binary' : contentType || info[1]}});
        } catch (_) { /* A different verified free mirror can recover. */ }
      }
      throw new Error('模型资源暂时无法从镜像读取，请刷新并重试。');
    }
    return existingFetch(input, options);
  };
  deliveryReady = new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    req.open('GET', new URL('assets/model-delivery.json', document.baseURI).href);
    req.onload = () => {
      if (req.status !== 200) { reject(new Error('模型清单读取失败')); return; }
      try { delivery = JSON.parse(req.responseText); window.NienieModelMirrors = delivery.mirrors || delivery.asset; NienieModels.mirrors = delivery.mirrors || delivery.asset; deliveryReleaseBase = delivery.downloadBase || delivery.release; resolve(); } catch (e) { reject(e); }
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
    const onPlay = async ev => {
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (started) return;
      started = true; clone.disabled = true;
      document.querySelector('#cloche').hidden = false;
      document.querySelector('#clText').textContent = '载入模型…';
      function busy(active) { document.documentElement.toggleAttribute('data-nienie-loading', active); }
      busy(true);
      try {
        await deliveryReady;
        await import('./game.mjs');
        clone.removeEventListener('click', onPlay);
        clone.disabled = false;
        busy(false);
        clone.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true}));
      }
      catch (e) { errorPage('游戏启动失败，请刷新并检查网络。' + (e?.message ? '\n' + e.message : '')); started = false; clone.disabled = false; busy(false); document.querySelector('#cloche').hidden = true; }
    };
    clone.addEventListener('click', onPlay);
  });
})();
