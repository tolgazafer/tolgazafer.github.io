/* Sesin tamamı burada üretilir, ses dosyası yok.
   Müziği rüzgâr çalar: ağaçta yükseklik perdedir, alt dallar bas, tepe soprano. */
export const SES = [[-5, 1], [2, 7], [8, 13], [14, 20]];                  // bas, tenor, alto, soprano: dizi basamağı sınırları, 0 = La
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

  /* rüzgârın değdiği meyve: yumuşak bir tel ve ardında kalan ince bir yaylı */
  function degme(v, m, yer, sure, t) {
    tel(m, [.145, .10, .09, .10][v], yer, t, 3.4);
    const f = hzM(m), z = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(yer), G = [.05, .03, .026, .022][v], u = Math.max(.8, sure), son = t + u + 1.8;
    lp.type = 'lowpass'; lp.Q.value = .3; lp.frequency.value = Math.min(2400, f * 2.6 + 150);
    z.gain.setValueAtTime(0, t); z.gain.linearRampToValueAtTime(G, t + .35); z.gain.setTargetAtTime(0, t + u, .5);
    [-4, 3.5].forEach(c => { const o = ac.createOscillator(); o.setPeriodicWave(kart[v]); o.frequency.value = f; o.detune.value = c; const g = ac.createGain(); g.gain.value = .5; o.connect(g); g.connect(lp); o.start(t); o.stop(son); });
    lp.connect(z); z.connect(p); p.connect(ana); p.connect(gec);
  }
  /* havanın kendisi: çok kısık, boğuk bir soluk */
  const hb = ac.createBuffer(1, sr * 4, sr); { const d = hb.getChannelData(0); let a = 0; for (let i = 0; i < d.length; i++) { a += .05 * (Math.random() * 2 - 1 - a); d[i] = a * 3 * Math.min(1, i / 9000, (d.length - i) / 9000); } }
  const hs = ac.createBufferSource(), hf = ac.createBiquadFilter(), hg = ac.createGain(), hp = pan(0); hs.buffer = hb; hs.loop = true; hf.type = 'bandpass'; hf.Q.value = .6; hf.frequency.value = 260; hg.gain.value = 0; hs.connect(hf); hf.connect(hg); hg.connect(hp); hp.connect(ana); hs.start();
  function hava(g, yer) { const t = ac.currentTime; hg.gain.setTargetAtTime(g * .05, t, .3); hf.frequency.setTargetAtTime(220 + g * 260, t, .4); if (hp.pan) hp.pan.setTargetAtTime(yer, t, .3); }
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
  return { ac, degme, hava, tel, seviye: v => ana.gain.setTargetAtTime(v, ac.currentTime, .06), kis: v => sus.gain.setTargetAtTime(v, ac.currentTime, .5) };
}

/* ═══ ezgi: rüzgârın önündeki meyvelerden dört ses seçer ═══
   Meyvenin perdesi değişmez, yalnızca o anki akora uyanlar çalar. 24 vuruşluk cümle üç akor yürür. */
const KALIP = [[[0], [0], [0, 5]], [[0, 4], [2, 6], [0, 3]], [[1, 4], [2, 5], [0, 3, 6]], [[0, 2, 3, 6], [1, 3, 4, 6], [0, 3, 5, 6], [2, 4, 5]]];
export function ezgi(rast = Math.random) {
  const sec = a => a[Math.floor(rast() * a.length)], son = [null, null, null, null]; let kok = 0, cumle = 0, kalip = null;
  const akorda = d => [0, 2, 4].indexOf((((d - kok) % 7) + 7) % 7);
  return {
    basla() { cumle++; },
    vurus(v, aday) {
      const olcu = v >> 3, x = v % 8;
      if (x === 0 || !kalip) { kok = olcu === 0 ? (cumle % 2 ? 0 : sec([3, 5])) : olcu === 1 ? sec(SONRA[kok]) : cumle % 2 ? 4 : 0; kalip = KALIP.map(sec); }
      const cal = [], once = son.slice();
      for (let s = 0; s < 4; s++) { if (!kalip[s].includes(x)) continue; const [lo, hi] = SES[s]; let en = 1e9, iyi = null;
        for (const a of aday) { if (a.d < lo || a.d > hi) continue; const k = akorda(a.d), at = once[s] === null ? 2 : Math.abs(a.d - once[s]); if (k < 0 && !(s === 3 && x % 2 && at === 1)) continue;
          let c = a.uzak * 1.6 + a.arka * .12 + (a.eski ? 5 : 0) + (at === 0 ? 2.2 : at * .4) + rast() * .6; if (s === 0) c += [0, 2.5, 5][k];
          for (const q of cal) if (once[q.v] !== null && once[s] !== null && once[q.v] !== q.d && at) { const y = Math.abs(a.d - q.d) % 7; if (y === Math.abs(once[s] - once[q.v]) % 7 && (y === 0 || y === 4)) c += 8; }
          if (c < en) { en = c; iyi = a; } }
        if (iyi) { const sonraki = kalip[s].find(k => k > x) ?? 8; son[s] = iyi.d; cal.push({ v: s, d: iyi.d, n: iyi.n, u: sonraki - x }); } }
      return cal;
    }
  };
}
