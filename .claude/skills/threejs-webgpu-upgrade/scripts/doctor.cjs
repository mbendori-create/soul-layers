#!/usr/bin/env node
// node doctor.cjs : what this machine can draw with. Run it first: every later number and picture depends on the answer.
const { playwright, FLAGS, fail } = require('./common.cjs');
(async () => {
  for (const mode of ['gl', 'gpu']) {
    const b = await playwright.chromium.launch({ args: FLAGS[mode] }), p = await b.newPage(); await p.goto('about:blank');
    // WebGPU exists only in a secure context, and about:blank is not one: a page of its own is served for the look
    await p.route('https://doctor.test/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto('https://doctor.test/');
    console.log(mode.padEnd(4), await p.evaluate(async m => {
      if (m === 'gl') { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'no WebGL2'; const e = g.getExtension('WEBGL_debug_renderer_info'); return 'WebGL2: ' + g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); }
      if (!navigator.gpu) return 'no WebGPU in this browser'; const a = await navigator.gpu.requestAdapter(); if (!a) return 'WebGPU without an adapter';
      const i = a.info || {}, d = await a.requestDevice(); const s = d.createBuffer({ size: 4, usage: 8 }); d.destroy(); return 'WebGPU: ' + [i.vendor, i.architecture, i.device, i.description].filter(Boolean).join(' ') + (a.isFallbackAdapter || i.isFallbackAdapter ? ' (fallback)' : '');
    }, mode));
    await b.close();
  }
  console.log('"SwiftShader" means drawing in software: pictures are right, times are only good for comparing two versions with each other.');
})().catch(fail);
