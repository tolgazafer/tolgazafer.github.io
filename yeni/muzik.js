/* Sesin tamamı burada üretilir, ses dosyası yok.
   TEMA: tek bir ezgi, altında seyrek bir eşlik. */
const GUC = [.062, .05, .032, .05], YER = [0, -.45, .42, -.08];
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
    [[-4, .65], [3.5, .35]].forEach(([c, a]) => { const o = ac.createOscillator(); o.setPeriodicWave(kart[v]); o.frequency.value = f; o.detune.value = c; vg.connect(o.detune); const g = ac.createGain(); g.gain.value = a; o.connect(g); g.connect(lp); o.start(t); o.stop(son); });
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
  /* temayı söyleyen ses: viyolonsele yakın, her notası belli başlar, uzun notada açılır */
  function ezgi(m, t, sure, guc = .2) {
    const f = hzM(m), z = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(-.05), son = t + sure + .9, G = guc * Math.pow(Math.min(1.25, 262 / f), .3), uz = sure > 1;
    lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.setValueAtTime(f * 2, t); lp.frequency.linearRampToValueAtTime(Math.min(3200, f * 5 + 300), t + .14); lp.frequency.linearRampToValueAtTime(f * 2.4, t + sure);
    z.gain.setValueAtTime(0, t); z.gain.linearRampToValueAtTime(G * .85, t + .075); z.gain.linearRampToValueAtTime(uz ? G : G * .8, t + sure * .45); z.gain.linearRampToValueAtTime(G * (uz ? .55 : .7), t + sure); z.gain.setTargetAtTime(0, t + sure, uz ? .22 : .1);
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.setValueAtTime(0, t + .35); vg.gain.linearRampToValueAtTime(9, t + 1.1); vib.connect(vg); vib.start(t); vib.stop(son);
    [[-2.5, .7], [3, .3]].forEach(([c, a]) => { const o = ac.createOscillator(); o.setPeriodicWave(kart[1]); o.frequency.value = f; o.detune.value = c; vg.connect(o.detune); const g = ac.createGain(); g.gain.value = a; o.connect(g); g.connect(lp); o.start(t); o.stop(son); });
    lp.connect(z); z.connect(p); p.connect(ana); const y = ac.createGain(); y.gain.value = .4; p.connect(y); y.connect(gec);
  }
  /* temanın bir notasını doğru sese verir; v: bir vuruşun saniyesi */
  function cal(n, m, t, v) {
    const u = n.u * v;
    if (n.ses === 'ezgi') { ezgi(m, t, u * .97, m < 57 ? .2 : .25); tel(m, .06, -.05, t, 1.6); }
    else if (n.ses === 'arp') tel(m, .062, .4, t, 2.6);
    else uzun(n.ses === 'bas' ? 0 : 2, m, t, .5, Math.max(.4, u - .7));
  }
  return { ac, uzun, tel, cal, seviye: v => ana.gain.setTargetAtTime(v, ac.currentTime, .06), kis: v => sus.gain.setTargetAtTime(v, ac.currentTime, .5) };
}

/* ═══ TEMA ═══
   Dokuz ölçü, 3/4. Perdeler makamdan bağımsız basamak: aynı ezgi her makamda döner, yalnızca rengi değişir.
   Güneş bir makamdan ötekine geçerken tema tam bir kez söylenir. [vuruş, basamak, süre] */
export const VURUS_SAYISI = 27;
export const EZGI = [[0, 0, 1], [1, 4, 2], [3, 5, 1], [4, 4, .5], [4.5, 3, .5], [5, 2, 1], [6, 2, .5], [6.5, 3, .5], [7, 1, 3.6],
  [12, 0, 1], [13, 4, 2], [15, 5, 1], [16, 7, 2], [18, 6, .5], [18.5, 5, .5], [19, 4, 1], [20, 2, .5], [20.5, 1, .5], [21, 0, 4.2]];
const KOK = [0, 3, 6, 4, 0, 5, 4, 0, 0];
/* gece tek başına, gün ilerledikçe kalabalıklaşır, gün batımında yeniden seyrelir: ezginin sekizlisi, bas, iç ses, arp */
const DOKU = [[0, 1, 0, 0], [1, 1, 0, 0], [1, 1, 0, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [2, 1, 0, 1]];
/* o makamda söylenecek bütün notalar, vuruş sırasıyla. ses: 'ezgi' | 'bas' | 'ic' | 'arp' */
export function tema(makam) {
  const [ok, bas, ic, arp] = DOKU[makam], L = EZGI.map(([b, d, u]) => ({ ses: 'ezgi', b, d: d + ok * 7, u })); let once = 9;
  KOK.forEach((k, o) => { const b = o * 3, ak = [0, 2, 4].map(x => (k + x) % 7);
    if (bas && o < 8) L.push({ ses: 'bas', b, d: k > 3 ? k - 7 : k, u: o === 7 ? 5 : 3 });
    if (ic && o < 8) { let en = null; for (let d = 5; d <= 12; d++) if (ak.includes(d % 7) && d % 7 !== k && (en === null || Math.abs(d - once) < Math.abs(en - once))) en = d; once = en; L.push({ ses: 'ic', b, d: en, u: o === 7 ? 5 : 3 }); }
    if (arp && o < 8) [[1, k + 4], [2, k + 9]].forEach(([x, d]) => L.push({ ses: 'arp', b: b + x, d: d > 13 ? d - 7 : d, u: 2 })); });
  return L.sort((a, b) => a.b - b.b);
}
