/* Sesin tamamı burada üretilir, ses dosyası yok.
   DÖRTLÜ: dört dağ sırası dört ses (bas, tenor, alto, soprano) ve dağların kendisi notadır.
   Zirvenin yüksekliği perde, iki vadi arası süre, yamacın eğimi sesin açılıp sönmesi. */
export const ALAN = [[-5, 4], [2, 10], [6, 14], [11, 20]];                // seslerin dizi basamağı sınırları, 0 = La
const GUC = [.150, .100, .092, .088], YER = [0, -.45, .42, -.08];
const SONRA = { 0: [3, 5, 1, 3, 4], 1: [4, 6, 4], 2: [5, 3], 3: [0, 4, 1, 0], 4: [0, 5, 0], 5: [3, 1, 2], 6: [0, 2, 0] };
export const hzM = m => 440 * Math.pow(2, (m - 69) / 12);

export function sesKur(ac, hedef = ac.destination) {
  const ana = ac.createGain(), sus = ac.createGain(), yum = ac.createBiquadFilter(), sik = ac.createDynamicsCompressor();
  yum.type = 'lowpass'; yum.frequency.value = 5200; yum.Q.value = .3;
  sik.threshold.value = -20; sik.ratio.value = 2.5; sik.attack.value = .02; sik.release.value = .4;
  ana.connect(sus); sus.connect(yum); yum.connect(sik); sik.connect(hedef);
  /* yankı: tizler baslardan önce söner, taş bir mekân gibi */
  const sr = ac.sampleRate, L = Math.floor(sr * 4.8), ir = ac.createBuffer(2, L, sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let a = 0, b = 0;
    for (let i = 0; i < L; i++) { const t = i / L, k = .5 * Math.pow(1 - t, 2.2) + .035; a += k * (Math.random() * 2 - 1 - a); b += k * (a - b); d[i] = b * Math.pow(1 - t, 2.6) * Math.min(1, i / (sr * .03)) / Math.sqrt(k); } }
  const oda = ac.createConvolver(); oda.buffer = ir; const gec = ac.createDelay(.2); gec.delayTime.value = .035; const odaG = ac.createGain(); odaG.gain.value = .85;
  gec.connect(oda); oda.connect(odaG); odaG.connect(ana);
  const dalga = (a) => { const r = new Float32Array(a.length + 1), m = new Float32Array(a.length + 1); a.forEach((v, i) => m[i + 1] = v); return ac.createPeriodicWave(r, m); };
  const kart = [dalga([1, .42, .20, .09, .05, .02]), dalga([1, .30, .20, .07, .04, .02]), dalga([1, .24, .13, .07, .03]), dalga([1, .16, .08, .03])];
  const pan = p => { if (!ac.createStereoPanner) return ac.createGain(); const n = ac.createStereoPanner(); n.pan.value = Math.max(-.8, Math.min(.8, p)); return n; };

  /* yaylı gibi uzun ses: `cik` saniyede zirveye açılır, `in_` saniyede vadiye söner */
  function uzun(v, m, t, cik, in_) {
    const f = hzM(m), z = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(YER[v]), tepe = t + cik, dip = tepe + in_, son = dip + 1.3, G = GUC[v];
    lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.setValueAtTime(f * 1.3, t); lp.frequency.linearRampToValueAtTime(Math.min(2800, f * 3.6 + 200), tepe); lp.frequency.linearRampToValueAtTime(f * 1.4, dip);
    z.gain.setValueAtTime(0, t); z.gain.linearRampToValueAtTime(G * .42, t + cik * .55); z.gain.linearRampToValueAtTime(G, tepe); z.gain.linearRampToValueAtTime(G * .3, dip); z.gain.setTargetAtTime(0, dip, .28);
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 4.6 + v * .23; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(3.5, tepe + .3); vib.connect(vg); vib.start(t); vib.stop(son);
    [-4, 3.5].forEach(c => { const o = ac.createOscillator(); o.setPeriodicWave(kart[v]); o.frequency.value = f; o.detune.value = c; vg.connect(o.detune); const g = ac.createGain(); g.gain.value = .5; o.connect(g); g.connect(lp); o.start(t); o.stop(son); });
    lp.connect(z); z.connect(p); p.connect(ana); const y = ac.createGain(); y.gain.value = .6; p.connect(y); y.connect(gec);
  }
  /* arp gibi, yumuşak kısa ses */
  let canli = 0;
  function tel(m, guc = .2, yer = 0, t = ac.currentTime + .005, sure = 2.6) {
    if (canli > 20) return; canli++;
    const f = hzM(m), z = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(yer), G = guc * .62 * Math.pow(Math.min(1, 330 / f), .45);
    lp.type = 'lowpass'; lp.Q.value = .3; lp.frequency.setValueAtTime(Math.min(4200, f * 5), t); lp.frequency.exponentialRampToValueAtTime(f * 1.3, t + .7);
    z.gain.setValueAtTime(0, t); z.gain.linearRampToValueAtTime(G, t + .014); z.gain.setTargetAtTime(G * .35, t + .014, .16); z.gain.setTargetAtTime(0, t + .4, sure * .2);
    [[1, 1], [2, .16], [3, .05]].forEach(([k, v], i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; o.detune.value = i * 2 - 1.5; g.gain.setValueAtTime(v, t); if (i) g.gain.setTargetAtTime(0, t, .18 / i); o.connect(g); g.connect(lp); o.start(t); o.stop(t + sure); if (!i) o.onended = () => canli--; });
    lp.connect(z); z.connect(p); p.connect(ana); p.connect(gec);
  }
  return { ac, uzun, tel, seviye: v => ana.gain.setTargetAtTime(v, ac.currentTime, .06), kis: v => sus.gain.setTargetAtTime(v, ac.currentTime, .5) };
}

/* ═══ dört sesli nota ═══
   Perdeler makamdan bağımsız dizi basamağı olarak yazılır; makam değişince dağ aynı kalır, rengi değişir.
   sesler[v] = [{ b: başladığı vuruş (zirve), d: basamak, h: çizilen basamak }] */
const RITIM = [[[4], [4], [2, 2], [3, 1]], [[2, 2], [2, 2], [2, 1, 1], [3, 1]], [[2, 2], [1, 1, 2], [3, 1], [2, 1, 1]], [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [3, 1], [1.5, .5, 1, 1], [2, 2]]];
export function nota(rast = Math.random) {
  const sesler = [[], [], [], []], son = [null, null, null, null], once = [null, null, null, null]; let olcu = 0, kok = 0;
  const akorda = d => [0, 2, 4].indexOf((((d - kok) % 7) + 7) % 7), sec = a => a[Math.floor(rast() * a.length)];
  function perde(v, b, guclu, basla) {
    const [lo, hi] = ALAN[v], es = son[v], hedef = (lo + hi) / 2 + (hi - lo) * .42 * Math.sin(b * [.083, .117, .149, .213][v] + v * 1.9 + Math.sin(b * .031) * 2) + (rast() - .5) * 1.6; let en = 1e9, iyi = lo;
    for (let d = lo; d <= hi; d++) { const a = akorda(d); if (guclu && a < 0) continue; let c = Math.abs(d - hedef) * .8;
      if (es !== null) { const at = Math.abs(d - es); c += at === 0 ? 1.6 : at > 4 ? 3 + (at - 4) * 3 : at * .35; if (!guclu && a < 0 && at > 1) c += 9; }
      if (v === 0) c += [0, 2, 4.5][a] ?? 4;
      for (let k = 0; k < 4; k++) { if (k === v || son[k] === null) continue; if (k < v ? d <= son[k] : d >= son[k]) c += 40;
        if (basla[k] && once[k] !== null && es !== null && son[k] !== once[k] && d !== es) { const y = Math.abs(d - son[k]) % 7; if (y === Math.abs(es - once[k]) % 7 && (y === 0 || y === 4)) c += 14; } }   // koşut beşli ve sekizli yok
      if (c < en) { en = c; iyi = d; } }
    return iyi;
  }
  function yaz() {
    kok = olcu % 8 === 0 ? 0 : olcu % 8 === 7 ? 4 : sec(SONRA[kok]);
    const L = []; RITIM.forEach((R, v) => { let x = 0; for (const u of olcu % 8 === 7 && v === 3 ? [2, 2] : sec(R)) { L.push([x, v]); x += u; } }); L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (let i = 0; i < L.length;) { const x = L[i][0], basla = [0, 0, 0, 0]; for (; i < L.length && L[i][0] === x; i++) { const v = L[i][1], b = olcu * 4 + x, d = perde(v, b, x % 2 === 0, basla); once[v] = son[v]; son[v] = d; basla[v] = 1; sesler[v].push({ b, d, h: d }); } }
    olcu++;
  }
  const kadar = b => { while (olcu * 4 < b + 8) yaz(); };
  /* b vuruşunu içeren aralığın sol zirvesi */
  const bul = (v, b) => { const S = sesler[v]; let a = 0, z = S.length - 1; while (a < z) { const o = (a + z + 1) >> 1; if (S[o].b <= b) a = o; else z = o - 1; } return a; };
  /* sırtın b vuruşundaki yüksekliği, 0..1: zirvede tam notanın yeri, arada vadi */
  function yukseklik(v, b) { const S = sesler[v], i = bul(v, b), A = S[i], B = S[i + 1] || A, [lo, hi] = ALAN[v], u = n => (n.h - lo) / (hi - lo); if (B === A) return u(A);
    const t = Math.max(0, Math.min(1, (b - A.b) / (B.b - A.b))), g = B.b - A.b, q = t * t * (3 - 2 * t), derin = .17 + .07 * Math.min(3, g), s = Math.sin(Math.PI * t);
    return u(A) + (u(B) - u(A)) * q - derin * Math.pow(s, .85) + s * .028 * (Math.sin(b * 9.1 + v) + .6 * Math.sin(b * 21.7 + v * 3)); }
  return { sesler, kadar, bul, yukseklik };
}
