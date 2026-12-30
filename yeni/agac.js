import * as THREE from 'three';
import { Reflector } from './Reflector.js?v=5d2e7339';
import { efektKur } from './efekt.js?v=5d2e7339';
import { sesKur, tema, VURUS_SAYISI } from './muzik.js?v=5d2e7339';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const yumusak = (a, b, x) => { x = kis((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const durgun = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SITE = 'https://www.tolgazaferozdemir.com';
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const RENK = ['#B8453C', '#4A7F58', '#3A6690'];
const ACIK = ['#ff9d8c', '#a5dba0', '#a5cbf5'];
let tohum = 20260801;                       // sitedeki ağacın tohumu
const rnd = () => { tohum |= 0; tohum = tohum + 0x6D2B79F5 | 0; let t = Math.imul(tohum ^ tohum >>> 15, 1 | tohum);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ═══ 1. VERİ ═══ veri.json: sitedeki STRUCTURE'ın düz listesi, p = üst düğüm */
const N = await (await fetch('veri.json?v=5d2e7339')).json();
N.forEach((n, i) => { n.i = i; n.c = []; if (n.p >= 0) N[n.p].c.push(n); });
const tarih = n => { if (!n.d) return ''; const [y, m] = n.d.split('-'); return m ? AYLAR[m - 1] + ' ' + y : y; };
const kokler = N.filter(n => n.p < 0);
kokler.forEach(k => dogumla(k, 2013));
function dogumla(n, yedek) {
  const own = n.d ? +n.d.slice(0, 4) + ((+n.d.slice(5, 7) || 1) - .5) / 12 : null;
  const kardes = n.c.filter(c => c.d).map(c => +c.d.slice(0, 4) + .5);
  n.c.forEach(c => dogumla(c, kardes.length ? kardes[Math.floor(rnd() * kardes.length)] + rnd() * .4 : own ?? yedek));
  n.b0 = n.c.length ? Math.min(...n.c.map(c => c.b0)) : own ?? yedek;
  n.w = n.c.length ? n.c.reduce((s, c) => s + c.w, 0) : 1;
}
const ILK = 1993, SON = 2027;

/* ═══ 2. AĞACIN İSKELETİ ═══
   Her eser bir dal ucu. Dal kalınlığı taşıdığı eser sayısından çıkar;
   her köşe kendi doğum yılını taşır, büyümeyi gölgelendirici yapar. */
const seg = [], uclar = [];
const g = { p: [], c: [], n: [], b: [], s: [], z: [], ix: [] };
const kalin = w => .034 * Math.pow(w, .43);
function boru(p0, k, p1, r0, r1, b0, b1, s, z, halka, yan) {
  const bas = g.p.length / 3, ref = Math.abs(p1.y - p0.y) > .8 * p0.distanceTo(p1) ? V(1, 0, 0) : V(0, 1, 0);
  for (let i = 0; i <= halka; i++) {
    const t = i / halka, u = 1 - t;
    const m = V().addScaledVector(p0, u * u).addScaledVector(k, 2 * u * t).addScaledVector(p1, t * t);
    const T = V().addScaledVector(k.clone().sub(p0), u).addScaledVector(p1.clone().sub(k), t).normalize();
    const A = V().crossVectors(T, ref).normalize(), B = V().crossVectors(T, A);
    const r = r0 + (r1 - r0) * t;
    for (let j = 0; j < yan; j++) {
      const a = j / yan * 6.2832, q = V().addScaledVector(A, Math.cos(a)).addScaledVector(B, Math.sin(a));
      g.p.push(m.x + q.x * r, m.y + q.y * r, m.z + q.z * r); g.c.push(m.x, m.y, m.z); g.n.push(q.x, q.y, q.z);
      g.b.push(b0 + (b1 - b0) * t); g.s.push(s); g.z.push(z);
      if (i < halka) { const a0 = bas + i * yan + j, a1 = bas + i * yan + (j + 1) % yan;
        g.ix.push(a0, a0 + yan, a1, a1, a0 + yan, a1 + yan); }
    }
  }
}
function dal(par, p0, d0, yon, len, r0, r1, dogum, z, dolu = true) {
  const s = seg.length, bas = par >= 0 ? seg[par].b1 : ILK - 1;
  const b1 = Math.max(bas + .06, dogum), b0 = Math.max(bas, b1 - 1.3);
  const p1 = p0.clone().addScaledVector(yon, len), k = p0.clone().addScaledVector(d0, len * .45);
  seg.push({ par, b1, p1, yon, z });
  boru(p0, k, p1, r0, r1, b0, b1, s, z, r0 > .12 ? 9 : 5, r0 > .2 ? 12 : r0 > .08 ? 8 : 5);
  if (dolu) uclar.push(p1);
  return s;
}
const bosluk = p => { let m = 9; for (const u of uclar) { const d = u.distanceToSquared(p); if (d < m) m = d; } return m; };
const agirlik = V();                                // o ana dek büyüyen tacın yatay ağırlığı
function yonel(p, d, aci, len, kere = 9, w = 0) {   // boş ve hafif kalan yana doğru dön
  let iyi = null, en = -1e9; const dik = V().crossVectors(d, V(.3, .9, .2)).normalize();
  for (let i = 0; i < kere; i++) {
    const e = V().copy(dik).applyAxisAngle(d, i / kere * 6.2832 + rnd() * .6);
    const y = d.clone().applyAxisAngle(e, aci), dis = V(p.x, 0, p.z).normalize();
    y.addScaledVector(dis, .13); y.y += p.y < 4 ? .2 : .04; y.normalize();
    const q = p.clone().addScaledVector(y, len);
    const puan = Math.sqrt(bosluk(q)) - Math.max(0, 3.1 - q.y) * 2 - Math.max(0, Math.hypot(q.x, q.z * 1.05, (q.y - 5.6) * 1.12) - 6.6) * .9
      - (w ? (q.x * agirlik.x + q.z * agirlik.z) / (1 + agirlik.y) * .22 : 0);
    if (puan > en) { en = puan; iyi = y; }
  }
  if (w) { const q = p.clone().addScaledVector(iyi, len); agirlik.x += q.x * w; agirlik.z += q.z * w; agirlik.y += w; }
  return iyi;
}
const boyu = w => .5 * Math.pow(w, .27);
function buyut(items, par, z) {
  const S = seg[par], W = items.reduce((s, x) => s + x.w, 0);
  if (items.length === 1) {
    const n = items[0], y = yonel(S.p1, S.yon, .22, boyu(n.w), 9, 1);
    const s = dal(par, S.p1, S.yon, y, boyu(n.w) * (.85 + rnd() * .4), kalin(n.w), kalin(n.w) * .82, n.b0, z);
    n.s = s; n.pos = seg[s].p1;
    if (n.c.length) buyut(n.c, s, z);
    return;
  }
  const A = [], B = []; let a = 0, b = 0;
  for (const x of [...items].sort((p, q) => q.w - p.w || p.b0 - q.b0)) if (a <= b) { A.push(x); a += x.w; } else { B.push(x); b += x.w; }
  [[A, a, b], [B, b, a]].forEach(([k, w, o]) => {
    const l = boyu(w) * (.8 + rnd() * .45), y = yonel(S.p1, S.yon, .28 + .62 * o / W, l, 9, k.length === 1 ? 1 : 0);
    if (k.length === 1) { const n = k[0], s = dal(par, S.p1, S.yon, y, l, kalin(w), kalin(w) * .82, n.b0, z);
      n.s = s; n.pos = seg[s].p1; if (n.c.length) buyut(n.c, s, z); }
    else buyut(k, dal(par, S.p1, S.yon, y, l, kalin(w), kalin(w) * .85, Math.min(...k.map(x => x.b0)), z), z);
  });
}
tohum = 5245;                               // 6000 tohum içinde her yandan en dengeli görünen taç
/* gövde: üç bölge üst üste, sitedeki sırayla */
const [ISLER, KIM, GUC] = kokler;
let us = dal(-1, V(0, -.3, 0), V(0, 1, 0), V(.03, 1, .02).normalize(), 2.7, .62, .43, ILK - .6, -1, false);
const alt = us; us = dal(us, seg[us].p1, seg[us].yon, V(-.05, 1, .03).normalize(), 1.35, .40, .30, 1996, -1, false);
const ort = us; us = dal(us, seg[us].p1, seg[us].yon, V(.03, 1, -.04).normalize(), 1.5, .29, .22, 1999, -1, false);
/* Ana dallar gövdenin çevresine, ağırlıkları birbirini götürecek sırayla dizilir. */
function diz(L, faz) {
  let iyi = null, en = 1e9; const m = L.map(n => Math.pow(n.w, .75));
  const dene = (sira, kalan) => {
    if (kalan.length) { kalan.forEach((x, i) => dene([...sira, x], kalan.filter((_, j) => j !== i))); return; }
    const pay = sira.map(i => .6 + Math.sqrt(L[i].w) * .22), T = pay.reduce((a, b) => a + b); let a = 0, x = 0, z = 0; const A = [];
    sira.forEach((i, k) => { const o = (a + pay[k] / 2) / T * 6.2832; a += pay[k]; A.push(o); x += Math.cos(o) * m[i]; z += Math.sin(o) * m[i]; });
    const q = Math.hypot(x, z); if (q < en) { en = q; iyi = sira.map((i, k) => [L[i], A[k] + faz]); }
  };
  dene([0], L.map((_, i) => i).slice(1)); return iyi;
}
const EGIM = [.36, .62, 1.0], FAZ = rnd() * 6.28;
[[ISLER, alt], [KIM, ort], [GUC, us]].forEach(([K, s], z) => {
  K.s = s; K.pos = seg[s].p1; const top = Math.max(...K.c.map(n => n.w));
  diz(K.c, FAZ + z * 2.1).forEach(([n, a], i) => {
    const e = z === 2 && n.w === top ? 1.5 : EGIM[z] + (i % 2) * .2 + (z === 0 && n.w === top ? .22 : 0);
    const y = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize();
    const l = Math.max(boyu(n.w) * 1.25, 1.5) * (z === 1 ? 2 : 1), kok = seg[s].p1.clone(); kok.y -= .1 * i * (z === 0 ? 1.4 : .8);
    const t = seg[s], sakla = t.p1; t.p1 = kok;
    n.s = dal(s, kok, V(y.x * .5, 1, y.z * .5).normalize(), y, l, Math.max(kalin(n.w), .07), Math.max(kalin(n.w) * .85, .05), n.b0, z); t.p1 = sakla;
    n.pos = seg[n.s].p1; if (n.c.length) buyut(n.c, n.s, z);
  });
});
for (let i = 0; i < 7; i++) {                         // kökler suya iner
  const a = i / 7 * 6.283 + rnd() * .5, l = 1.5 + rnd() * 1.3, y = V(Math.cos(a), 0, Math.sin(a));
  boru(V(0, 1.05, 0).addScaledVector(y, .3), V(0, .12, 0).addScaledVector(y, .62), V(0, -.22, 0).addScaledVector(y, l), .2, .06, ILK - 1.5, ILK - .5, 0, -1, 9, 8);
}

/* yapraklar ve süs dallar */
const DAR = innerWidth < 760, YAPRAK = DAR ? 28 : 50;
const Y = { p: [], n: [], c: [], v: [] };
const yaprakRenk = [['#d9584c', '#b83a38', '#ea8157', '#c74358'], ['#6fae6c', '#3f8058', '#a6bf62', '#579a78'], ['#6c9bd4', '#3b68a8', '#9dbfe6', '#5a7fcb']].map(a => a.map(h => new THREE.Color(h)));
for (const n of N) {
  if (n.c.length || n.s == null) continue;
  const S = seg[n.s], kume = [];
  for (let k = 0; k < 4; k++) {
    const y = yonel(S.p1, S.yon, .5 + rnd() * .5, .5, 4), l = .28 + rnd() * .34;
    boru(S.p1, S.p1.clone().addScaledVector(S.yon, l * .4), S.p1.clone().addScaledVector(y, l), .022, .008, S.b1, S.b1 + .8, n.s, n.z, 3, 3);
    kume.push(S.p1.clone().addScaledVector(y, l));
  }
  for (let k = 0; k < YAPRAK; k++) {
    const m = kume[k % 4], o = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(.36 * Math.sqrt(rnd()));
    const p = m.clone().add(o), nn = o.clone().normalize().addScaledVector(p.clone().sub(V(0, 4.6, 0)).normalize(), 1.1).normalize();
    const c = yaprakRenk[n.z][Math.floor(rnd() * rnd() * 4)];
    Y.p.push(p.x, p.y, p.z); Y.n.push(nn.x, nn.y, nn.z); Y.c.push(c.r, c.g, c.b);
    Y.v.push(S.b1 + .3 + rnd() * 1.1, n.s, rnd(), n.z);
  }
}

/* ═══ 3. SAHNE ═══ */
const tuval = $('c');
let R;
try { R = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('basla').textContent = 'Dizini aç'; $('basla').disabled = false; $('basla').onclick = () => dizin(true);
  $('alt-yazi').textContent = 'Bu tarayıcı üç boyutlu ağacı çizemiyor. Eserlerin tamamı Dizin’de.'; }
let DPR = Math.min(devicePixelRatio || 1, DAR ? 1.6 : 1.75);
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(32, 1, .1, 600), agac = new THREE.Group();
sahne.add(agac);
const IZ = 64, izVeri = new Uint8Array(IZ * IZ * 4), izTex = new THREE.DataTexture(izVeri, IZ, IZ);
const parla = new Float32Array(seg.length), hedefParla = new Float32Array(seg.length);
const U = {
  uT: { value: 0 }, uYil: { value: SON }, uRuzgar: { value: durgun ? 0 : 1 }, uKalin: { value: 1 },
  uGun: { value: V(0, 1, 0) }, uGunR: { value: new THREE.Color() }, uUfuk: { value: new THREE.Color() }, uTepe: { value: new THREE.Color() },
  uGece: { value: 0 }, uSolgun: { value: V(1, 1, 1) }, uIz: { value: izTex }, uSecim: { value: 0 }, uOdak: { value: V() }, uAcik: { value: 0 }
};
const ORTAK = `
uniform float uT,uYil,uRuzgar,uKalin,uGece,uSecim,uAcik;uniform vec3 uOdak;uniform vec3 uGun,uGunR,uUfuk,uTepe,uSolgun;uniform sampler2D uIz;
vec3 esinti(vec3 p){float k=smoothstep(1.5,10.,p.y)*uRuzgar;return vec3(sin(uT*.8+p.x*.45+p.z*.3),sin(uT*1.2+p.x*.6)*.35,cos(uT*.7+p.z*.5))*.085*k;}
float izi(float s){return texture2D(uIz,(vec2(mod(s,64.),floor(s/64.))+.5)/64.).r;}
float canli(float z){return z<-.5?1.:(z<.5?uSolgun.x:(z<1.5?uSolgun.y:uSolgun.z));}
vec3 isik(vec3 a,vec3 n,float gecir){float d=dot(n,uGun);float w=pow(max(d*.5+.5,0.),1.7);
 vec3 gok=mix(uUfuk*.55,uTepe*.9+uUfuk*.25,n.y*.5+.5);return a*(gok*1.05+uGunR*(w+gecir));}`;
const malz = (vs, fs, ek = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...(ek.uniforms || {}) }, vertexShader: ORTAK + vs, fragmentShader: ORTAK + fs, ...Object.fromEntries(Object.entries(ek).filter(([k]) => k !== 'uniforms')) });
const F = (a, k) => new THREE.Float32BufferAttribute(a, k);

{ const G = new THREE.BufferGeometry();
  G.setAttribute('position', F(g.p, 3)); G.setAttribute('aC', F(g.c, 3)); G.setAttribute('normal', F(g.n, 3));
  G.setAttribute('aB', F(g.b, 1)); G.setAttribute('aS', F(g.s, 1)); G.setAttribute('aZ', F(g.z, 1)); G.setIndex(g.ix);
  const m = new THREE.Mesh(G, malz(`
attribute vec3 aC;attribute float aB,aS,aZ;varying vec3 vN,vP;varying float vI,vZ,vR,vC;
void main(){float b=clamp((uYil-aB)/.7,0.,1.);vec3 o=position-aC;vR=length(o);
 o*=b*mix(.62,1.,clamp((uYil-aB)/12.,0.,1.))*uKalin;vec3 p=aC+o;p+=esinti(aC);
 vN=normalize(normalMatrix*normal);vN=normalize(mat3(modelMatrix)*normal);vP=aC*vec3(1.,.35,1.)+normal*.2;vI=izi(aS);vZ=aZ;vC=canli(aZ);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, `
varying vec3 vN,vP;varying float vI,vZ,vR,vC;
void main(){float ince=1.-smoothstep(.02,.16,vR);
 vec3 z=vZ<-.5?vec3(.30,.22,.165):(vZ<.5?vec3(.42,.15,.105):(vZ<1.5?vec3(.17,.23,.13):vec3(.13,.18,.29)));
 float d=sin(vP.x*26.+sin(vP.y*7.)*1.6)*sin(vP.z*23.+vP.y*4.);vec3 a=mix(vec3(.27,.195,.15),z,.25+.6*ince)*(1.+.22*d*(1.-ince));
 vec3 c=isik(a*1.25,normalize(vN),.0);c=mix(c,uUfuk*.7,(1.-vC)*.75);
 c*=1.-uSecim*.45*(1.-vI);c+=vec3(1.,.62,.28)*vI*vI*mix(.12,.4,ince);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`)); m.frustumCulled = false; agac.add(m); }

{ const G = new THREE.InstancedBufferGeometry();
  G.setAttribute('position', F([0, 0, 0, .27, .22, .07, .36, .5, .1, .22, .82, .04, 0, 1.2, -.14, -.22, .82, .04, -.36, .5, .1, -.27, .22, .07, 0, .55, 0], 3)); G.setIndex([8, 0, 1, 8, 1, 2, 8, 2, 3, 8, 3, 4, 8, 4, 5, 8, 5, 6, 8, 6, 7, 8, 7, 0]);
  const I = (a, k) => new THREE.InstancedBufferAttribute(new Float32Array(a), k);
  G.setAttribute('iP', I(Y.p, 3)); G.setAttribute('iN', I(Y.n, 3)); G.setAttribute('iC', I(Y.c, 3)); G.setAttribute('iV', I(Y.v, 4));
  const m = new THREE.Mesh(G, malz(`
attribute vec3 iP,iN,iC;attribute vec4 iV;varying vec3 vN,vC,vW;varying float vI,vL,vK;
void main(){float b=smoothstep(0.,1.,(uYil-iV.x)/1.1);vL=canli(iV.w);vI=izi(iV.y);
 float a=iV.z*6.283+sin(uT*1.7+iP.x*2.+iV.z*20.)*.22*uRuzgar;vec3 n=iN;vec3 t=normalize(cross(n,vec3(sin(iV.z*40.),cos(iV.z*31.),.4)));vec3 u=cross(n,t);
 vec3 x=t*cos(a)+u*sin(a);vec3 y=normalize(-t*sin(a)+u*cos(a)+n*(iV.z-.3)*1.2);
 float s=(.13+.10*fract(iV.z*7.7))*b*mix(.45,1.,vL)*(1.+vI*.25);
 vec3 dw=(modelMatrix*vec4(iP,1.)).xyz,cz=cameraPosition-uOdak;float tt=clamp(dot(dw-uOdak,cz)/dot(cz,cz),0.,1.);
 s*=1.-uAcik*(1.-smoothstep(.45,1.15,length(dw-uOdak-cz*tt)));
 vec3 p=iP+esinti(iP)+(x*position.x+y*position.y+n*position.z)*s;
 vN=normalize(mat3(modelMatrix)*n);vC=iC;vK=smoothstep(2.2,6.6,length(iP-vec3(0.,4.6,0.)));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `
varying vec3 vN,vC,vW;varying float vI,vL,vK;
void main(){vec3 v=normalize(cameraPosition-vW);float t=pow(max(dot(-v,uGun),0.),3.)*1.1;
 vec3 c=isik(vC*mix(.42,1.10,vK),normalize(vN),t);c=mix(c,uUfuk*.75,(1.-vL)*.8);
 c*=1.-uSecim*.5*(1.-vI);c=mix(c,c*1.5+vC*.10,vI*.75);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`, { side: THREE.DoubleSide })); m.frustumCulled = false; agac.add(m); }

/* meyveler: her eser bir ışık */
const meyve = N.filter(n => n.pos && !n.f);
{ const G = new THREE.InstancedBufferGeometry(), k = new THREE.IcosahedronGeometry(1, 2); G.index = k.index; G.attributes.position = k.attributes.position; G.attributes.normal = k.attributes.normal;
  const p = [], v = [];
  meyve.forEach(n => { p.push(n.pos.x, n.pos.y, n.pos.z); v.push(n.b0 + .5, n.s, n.c.length ? .125 : .085, n.z); });
  const ip = new THREE.InstancedBufferAttribute(new Float32Array(p), 3), iv = new THREE.InstancedBufferAttribute(new Float32Array(v), 4);
  G.setAttribute('iP', ip); G.setAttribute('iV', iv);
  const RZ = `vec3 rz(float z){return z<.5?vec3(1.,.36,.24):(z<1.5?vec3(.55,.86,.38):vec3(.38,.66,1.));}`;
  const m = new THREE.Mesh(G, malz(RZ + `
attribute vec3 iP;attribute vec4 iV;varying vec3 vN,vC,vW;varying float vI,vL;
void main(){float q=(uYil-iV.x)/.6;float b=clamp(q,0.,1.)*(1.+.9*exp(-q*q*.6)*step(0.,q));vI=izi(iV.y);vL=canli(iV.w);
 vec3 w=(modelMatrix*vec4(iP+esinti(iP),1.)).xyz+normal*iV.z*b*(1.+vI*.7)*mix(.5,1.,vL);vN=normal;vC=rz(iV.w);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `
varying vec3 vN,vC,vW;varying float vI,vL;
void main(){vec3 v=normalize(cameraPosition-vW);float f=max(dot(vN,v),0.);vec3 c=mix(vC,vec3(1.,.93,.78),smoothstep(.3,1.,f)*.62);
 c=mix(uUfuk*.8,c*(.92+vI*.4),vL);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`)); m.frustumCulled = false; agac.add(m);
  const H = new THREE.InstancedBufferGeometry(); H.setAttribute('position', F([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); H.setIndex([0, 1, 2, 0, 2, 3]); H.setAttribute('iP', ip); H.setAttribute('iV', iv);
  const h = new THREE.Mesh(H, malz(RZ + `
attribute vec3 iP;attribute vec4 iV;varying vec2 vU;varying vec3 vC;varying float vA;
void main(){float q=(uYil-iV.x)/.6;float b=clamp(q,0.,1.);float i=izi(iV.y);vU=position.xy;vC=rz(iV.w);
 float don=exp(-q*q*.12)*step(0.,q)*step(uYil,2026.9);vA=b*(.05+.24*uGece+i*.22+don*.25)*canli(iV.w);
 vec4 m=viewMatrix*modelMatrix*vec4(iP+esinti(iP),1.);m.xy+=position.xy*iV.z*(4.2+i*1.6+don*3.);m.z+=.15;gl_Position=projectionMatrix*m;}`, `
varying vec2 vU;varying vec3 vC;varying float vA;
void main(){float d=length(vU);float a=pow(max(1.-d,0.),3.);gl_FragColor=vec4(mix(vC,vec3(1.,.85,.6),a*.6)*a*vA,1.);
 #include <colorspace_fragment>
}`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.frustumCulled = false; h.renderOrder = 5; agac.add(h); }

/* tacın üstündeki üç simge: üçgen, Likya kaya mezarı, mekik */
const altin = { uR: { value: new THREE.Color('#f0b95e') }, uV: { value: 0 } };
const simgeMalz = () => malz(`varying vec3 vN;void main(){vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `uniform vec3 uR;uniform float uV;varying vec3 vN;void main(){vec3 c=isik(uR,normalize(vN),.12)+uR*(.12+uV*.5);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`, { uniforms: { uR: altin.uR, uV: { value: 0 } }, side: THREE.DoubleSide });
function simge(tur) {
  const G = new THREE.Group(), m = simgeMalz(), ek = (geo, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); G.add(q); return q; };
  const cubuk = (a, b, r) => { const q = ek(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8)); q.position.copy(a).lerp(b, .5); q.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); };
  if (tur === 'tri') { const k = [V(1, 1, 1), V(-1, -1, 1), V(-1, 1, -1), V(1, -1, -1)].map(v => v.multiplyScalar(.36));
    k.forEach((a, i) => { ek(new THREE.SphereGeometry(.095, 14, 10), a.x, a.y, a.z); k.slice(i + 1).forEach(b => cubuk(a, b, .032)); }); }
  if (tur === 'tomb') { const s = new THREE.Shape(); s.moveTo(-.36, 0); s.quadraticCurveTo(-.34, .42, 0, .62); s.quadraticCurveTo(.34, .42, .36, 0);
    const kapak = ek(new THREE.ExtrudeGeometry(s, { depth: .62, bevelEnabled: false, curveSegments: 10 }), 0, .16, -.31); kapak.scale.set(1.05, 1, 1.05);
    ek(new THREE.BoxGeometry(.92, .07, .8), 0, .13, 0); [-.3, 0, .3].forEach(x => { ek(new THREE.BoxGeometry(.1, .5, .1), x, -.15, .27); ek(new THREE.BoxGeometry(.1, .5, .1), x, -.15, -.27); });
    ek(new THREE.BoxGeometry(.5, .5, .4), 0, -.15, 0); ek(new THREE.BoxGeometry(.96, .09, .84), 0, -.44, 0); ek(new THREE.BoxGeometry(1.16, .09, 1.02), 0, -.53, 0); }
  if (tur === 'ship') { const pr = [[0, .78], [.1, .62], [.2, .3], [.22, 0], [.17, -.34], [.1, -.4], [0, -.4]].map(a => new THREE.Vector2(...a)); ek(new THREE.LatheGeometry(pr.reverse(), 20));
    for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(.17, .05); s.quadraticCurveTo(.46, -.18, .48, -.56); s.lineTo(.15, -.32); const q = ek(new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false })); q.rotation.y = i * 2.094; }
    const c = ek(new THREE.TorusGeometry(.1, .03, 8, 18), 0, .26, .19); c.rotation.x = -.12; G.userData.egik = 1; }
  return G;
}
const simgeler = N.filter(n => n.f).map((n, i) => {
  const G = simge(n.f), q = [V(-3, 12.8, 1.3), V(3, 12.9, 1.7), V(.2, 13.7, -3.2)][i];
  G.scale.setScalar(1.05); G.position.copy(q); agac.add(G); n.pos = q; n.simge = G; n.y0 = q.y;
  const a = [], uc = seg[n.s].p1; for (let k = 1; k < 26; k++) { const p = uc.clone().lerp(q, k / 28); a.push(p.x, p.y, p.z); }
  const L = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', F(a, 3)), new THREE.PointsMaterial({ color: '#f0c47e', size: .06, transparent: true, opacity: .8 })); agac.add(L); n.ip = L;
  return n;
});

/* gökyüzü, dağlar, su */
const gokF = `vec3 gok(vec3 d){float h=max(d.y,0.);vec3 c=mix(uUfuk,uTepe,1.-exp(-h*6.));float s=max(dot(d,uGun),0.);float v=1.-uGece;
 c+=uGunR*(pow(s,7.)*.20+pow(s,60.)*.32)*v;return c;}`;
{ const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), malz(`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, gokF + `
varying vec3 vD;float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*gr(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);vec3 c=gok(d);vec3 q=d*150.;
 {vec2 p=d.xz/(d.y+.20)*vec2(.62,1.5)+vec2(uT*.007,0.);float w=fb(p+vec2(fb(p*.8+3.),fb(p*.9+9.))*.8);float b=smoothstep(.40,.66,w)*smoothstep(.04,.20,d.y)*(1.-smoothstep(.6,.95,d.y));
  float s=pow(max(dot(d,uGun),0.),6.);float ic=smoothstep(.50,.80,w);vec3 k=mix(mix(uUfuk*1.12,vec3(1.),.16)+uGunR*.10,uTepe*.62+uUfuk*.22,ic)+uGunR*s*(.38-.2*ic);k=mix(k,uUfuk*.62,uGece);c=mix(c,k,b*(.78-.38*uGece));}vec3 i=floor(q);float r=h3(i);float y=smoothstep(.24+.14*fract(r*733.),.0,length(fract(q)-.5))*step(.984,r);
 c+=vec3(1.,.94,.82)*y*smoothstep(.55,1.,uGece)*(.6+.4*sin(uT*1.5+r*900.))*smoothstep(.05,.35,d.y)*step(0.,cameraPosition.y);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`, { side: THREE.BackSide, depthWrite: false })); m.renderOrder = -10; sahne.add(m); }
const fark = (a, b) => { let d = (a - b) % 6.283185; if (d > 3.141593) d -= 6.283185; if (d < -3.141593) d += 6.283185; return d; };
/* DAĞLAR: ilk sürümdeki üç yumuşak sıra. Biçimleri çok yavaş değişir (dakikalar), müzikle bağları yok. */
[[230, 40, .20, 5.1, 1], [165, 23, .40, 1.7, -1.3], [112, 10, .62, 9.2, 1.7]].forEach(([r, h, koyu, f, yon]) => {
  const p = [], ix = [], K = 420; for (let i = 0; i <= K; i++) { const a = i / K * 6.28319; p.push(a, 0, 0, a, 1, 0); if (i < K) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', F(p, 3)); G.setIndex(ix);
  const m = new THREE.Mesh(G, malz(`uniform float uH,uF,uY;varying vec3 vP;float s(float a,float k,float v){return sin(a*k+uF*k+uT*v*uY);}
void main(){float a=position.x;float y=uH*max(.06,.42+.24*s(a,3.,.008)+.17*s(a,7.,-.013)+.1*s(a,13.,.017)+.055*s(a,29.,-.012)+.03*s(a,61.,.01));
 vP=vec3(cos(a)*${r}.,mix(-1.,y,position.y),sin(a)*${r}.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, gokF + `uniform float uK,uH;varying vec3 vP;
void main(){vec3 d=normalize(vP);vec3 g=gok(d);vec3 s=mix(uTepe*.55,uUfuk*.45,.35);float y=clamp(vP.y/(uH*.6),0.,1.);gl_FragColor=vec4(mix(g,s,uK*(.35+.65*y)),1.);
 #include <colorspace_fragment>
}`, { uniforms: { uK: { value: koyu }, uH: { value: h }, uF: { value: f }, uY: { value: durgun ? 0 : yon } }, side: THREE.DoubleSide })); m.frustumCulled = false; sahne.add(m); });
/* pus: dağ sıralarının arasında, suyun üstünde yatan ince katmanlar */
[[214, 15, .55, 1.3], [146, 9, .5, 4.1], [100, 5, .42, 7.7]].forEach(([r, h, g, f]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1, true), malz(`varying vec3 vP;varying vec2 vU;void main(){vU=uv;vP=position+vec3(0.,${(h / 2 - .6).toFixed(2)},0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, gokF + `varying vec3 vP;varying vec2 vU;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(vP);float a=atan(d.z,d.x);vec2 p=vec2(a*9.+${f.toFixed(1)}+uT*.02,vU.y*2.2);float w=.6*gr(p)+.4*gr(p*2.3+uT*.03);float k=smoothstep(0.,.12,vU.y)*pow(clamp(1.-vU.y,0.,1.),1.4)*smoothstep(.15,.75,w);k*=smoothstep(3.14159,2.9,abs(a));
 vec3 c=mix(gok(vec3(d.x,0.,d.z)),vec3(1.),.10*(1.-uGece));gl_FragColor=vec4(c,k*${g.toFixed(2)});
 #include <colorspace_fragment>
}`, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = -3; m.frustumCulled = false; sahne.add(m); });
const gunes = new THREE.Mesh(new THREE.CircleGeometry(1, 48), malz(`varying vec2 vU;void main(){vU=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*30.;gl_Position=projectionMatrix*m;}`, `uniform float uA;varying vec2 vU;
void main(){float d=length(vU);float k=smoothstep(.27,.255,d);float h=pow(max(1.-d,0.),3.)*.55;gl_FragColor=vec4(mix(uGunR*.9+vec3(.25,.2,.1),mix(vec3(2.1,1.75,1.15),vec3(1.7,1.15,.62)*(.6+uGunR*.5),smoothstep(.12,.27,d)),k),max(k,h)*uA);
 #include <colorspace_fragment>
}`, { uniforms: { uA: { value: 1 } }, transparent: true, depthWrite: false })); gunes.frustumCulled = false; gunes.renderOrder = -5; gunes.layers.set(1); kam.layers.enable(1);   // suda diski değil ışıltısı görünür
 sahne.add(gunes);
const HALKA = 16, halkaV = Array.from({ length: HALKA }, () => new THREE.Vector4(0, 0, -99, 0)); let halkaI = 0;
const su = new Reflector(new THREE.CircleGeometry(300, 64), { textureWidth: 512, textureHeight: 512, clipBias: .003, multisample: 0, shader: {
  name: 'Su', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 vU;varying vec3 vW;void main(){vU=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: ORTAK + gokF + `uniform sampler2D tDiffuse;uniform vec3 color;uniform vec4 uH[${HALKA}];varying vec4 vU;varying vec3 vW;
/* dalga eğimi: her yöne giden dört boy dalganın türevi; yatay çizgi görüntüsünü perspektif kendisi verir */
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 eg(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);float a=hs(i),b=hs(i+vec2(1.,0.)),c=hs(i+vec2(0.,1.)),e=hs(i+1.);return d*vec2(b-a+(a-b-c+e)*u.y,c-a+(a-b-c+e)*u.x);}
vec2 egim(vec2 p,float uz){vec2 s=vec2(0.);mat2 m=mat2(.8,.6,-.6,.8);
 s+=eg(p*.42+uT*vec2(.10,.16))*.030*exp(-uz*.006);
 s+=eg(m*p*1.05+uT*vec2(-.22,.18))*m*.034*exp(-uz*.012);
 s+=eg(m*m*p*2.5+uT*vec2(.35,-.30))*(m*m)*.030*exp(-uz*.024);
 s+=eg(m*m*m*p*5.6+uT*vec2(-.5,.55))*(m*m*m)*.022*exp(-uz*.05);return s;}
void main(){vec3 v=cameraPosition-vW;float uz=length(v);v/=uz;vec2 p=vW.xz;vec2 w=egim(p,uz);
 vec2 e=vec2(0.);float cizgi=0.;
 for(int i=0;i<${HALKA};i++){vec4 h=uH[i];float y=uT-h.z;if(y<0.||y>7.)continue;vec2 q=p-h.xy;float d=length(q)+.001;float o=d-y*1.7;float s=exp(-o*o*2.6)*exp(-y*.55)*h.w;e+=q/d*sin(o*7.)*s*1.1;cizgi+=s*max(0.,1.-abs(o)*7.);}
 float r=length(p);e+=(p/(r+.01))*sin(r*5.-uT*1.6)*.06*exp(-r*.28);
 vec4 u=vU;w+=e*.10;vec2 sg=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]));u.xy+=vec2(dot(w,sg)*.22,dot(w,vec2(-sg.y,sg.x))*.34)*u.w*(.35+.65*exp(-uz*.01));vec3 y=texture2DProj(tDiffuse,u).rgb;float f=.42+.58*pow(1.-max(v.y,0.),2.2);
 vec3 dip=mix(uTepe*.30,uUfuk*.18,.3);vec3 c=mix(dip,y*.94,f);c+=(uUfuk+uGunR*.3)*cizgi*.32;
 /* güneş yolu: ışığı göze yansıtacak eğimle dalganın eğimi ne kadar tutuyorsa o kadar parlar */
 vec3 hv=normalize(v+uGun);vec2 fe=hv.xz/max(hv.y,.05)-w;float uzk=1.-exp(-uz*.022),sg2=mix(.00028,.0030,uzk);float sp=exp(-dot(fe,fe)/(2.*sg2))*mix(1.25,.50,uzk)+exp(-dot(fe,fe)/.018)*.13;
 c+=uGunR*sp*smoothstep(-.02,.06,uGun.y)*(1.-uGece*.75);
 vec3 g=gok(normalize(vec3(-v.x,.0,-v.z)));c=mix(c,g,smoothstep(70.,240.,uz)*.85);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` } });
Object.assign(su.material.uniforms, U, { uH: { value: halkaV } }); su.rotation.x = -Math.PI / 2; su.renderOrder = 0; sahne.add(su);
const zaman = { t: 0 };
function dalga(x, z, guc = 1) { halkaV[halkaI].set(x, z, zaman.t, guc); halkaI = (halkaI + 1) % HALKA; }

/* ═══ 4. GÜNEŞ → MAKAM → IŞIK ═══ */
const MAKAM = [
  ['lokriyen',    [0,1,3,5,6,8,10], '#0b1428', '#2b3b5c', '#8fa8d8', 0],
  ['frigyen',     [0,1,3,5,7,8,10], '#272850', '#c0685f', '#ff9a78', 0],
  ['eolyen',      [0,2,3,5,7,8,10], '#3f6890', '#e3b998', '#ffc9a0', 0],
  ['dorien',      [0,2,3,5,7,9,10], '#78a9c6', '#efe7da', '#fff0d8', 1],
  ['miksolidyen', [0,2,4,5,7,9,10], '#7eb0b8', '#f4ddae', '#ffe9b8', 1],
  ['iyonyen',     [0,2,4,5,7,9,11], '#4d7f9c', '#f3b567', '#ffcf86', 0],
  ['lidyen',      [0,2,4,6,7,9,11], '#33295a', '#e8795a', '#ffa468', 0]
].map(m => ({ ad: m[0], s: m[1], t: new THREE.Color(m[2]), u: new THREE.Color(m[3]), g: new THREE.Color(m[4]), koyu: m[5] }));
let faz = .722, makamNo = -1, makamT = 0;
/* Renkler basamak basamak değil, güneşle birlikte sürekli akar: hiçbir makamda durmaz, sınırda sıçramaz.
   Karışım göze göre eşit adımlı olsun diye gama uzayında yapılır. */
const gam = c => c.map(v => Math.pow(v, 1 / 2.2)), kar = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = c => c.map(v => Math.round(kis(v) * 255));
MAKAM.forEach(m => { ['t', 'u', 'g'].forEach(k => m[k] = gam(m[k].toArray())); });
const sr = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), KOYU = sr('#1d1720'), ACK = sr('#efe7da'), DERIN = sr('#181420'), kok = document.documentElement.style;
const yazR = (o, c) => o.setRGB(...c.map(v => Math.pow(v, 2.2)));
let cssOnce = '';
function gun() {
  const x = ((faz * 7 - .5) % 7 + 7) % 7, i = Math.floor(x), j = (i + 1) % 7, f = x - i, k = f * .45 + f * f * (3 - 2 * f) * .55, A = MAKAM[i], B = MAKAM[j], tp = kar(A.t, B.t, k);
  yazR(U.uTepe.value, tp); yazR(U.uUfuk.value, kar(A.u, B.u, k)); yazR(U.uGunR.value, kar(A.g, B.g, k));
  const gece = (i === 0 ? 1 - k : 0) + (j === 0 ? k : 0), koyu = A.koyu + (B.koyu - A.koyu) * k; U.uGece.value = gece; U.uGunR.value.multiplyScalar(1.05 - gece * .55);
  /* güneş gündüz ufkun üstünden, gece altından dolanır; ufukta hızı sıçramaz */
  const w = faz * 7, e = w < 1 ? ((w * w * w - 2 * w * w + w) + (w * w * w - w * w)) / 6 + 3 * w * w - 2 * w * w * w : 0, a = w < 1 ? Math.PI * (1 + e) : (w - 1) / 6 * Math.PI, d = V(-Math.cos(a) * .50, Math.sin(a) * .27, -1.25).normalize();
  gunes.position.copy(d).multiplyScalar(320); gunes.material.uniforms.uA.value = yumusak(-.12, .0, d.y);
  U.uGun.value.copy(d).lerp(V(-.45, .75, .5), gece).normalize();
  const golge = rgb(kar(kar(tp.map(v => v * .6), KOYU, .45), kar(tp.map(v => Math.min(1, v * 1.35)), ACK, .45), koyu)), derin = rgb(kar(tp.map(v => v * (.48 - .18 * koyu)), DERIN, .55)), css = golge + '|' + derin;
  if (css !== cssOnce) { cssOnce = css; kok.setProperty('--golge', `rgb(${golge})`); kok.setProperty('--derin', derin.join(' ')); }
  const n = Math.floor(faz * 7) % 7;
  if (n !== makamNo) { makamNo = n; const M = MAKAM[n]; $('makam').textContent = M.ad[0].toLocaleUpperCase('tr') + M.ad.slice(1); if (makamT) makamGoster(); kok.setProperty('--ui', M.koyu ? '#2A2622' : '#fff6e6'); }
}
let fazHiz = 0;
function makamGoster() { $('makam').classList.add('gor'); makamT = zaman.t + 7; }
function gunYuru(dt) { fazHiz += ((durgun || kapida ? 0 : 1 / 150) - fazHiz) * (1 - Math.exp(-dt * 1.2)); faz += fazHiz * dt; if (faz >= 1) faz -= 1; if (zaman.t > makamT) $('makam').classList.remove('gor'); }

/* ═══ 5. SES ═══ */
let ses = null, acikSes = .7; try { acikSes = +(localStorage.getItem('agac-ses') ?? .7); } catch (e) {}
const kareGuc = v => v * v * 2.9;
function sesBaslat() {
  let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  ses = sesKur(ac); ses.seviye(kareGuc(acikSes));
  /* iPhone: sessiz anahtarı açıkken de çalsın; arama ya da sekme değişiminden sonra ses geri gelsin */
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
  addEventListener('pointerup', () => { if (ac.state !== 'running') ac.resume().catch(() => {}); });
}
const midi = (der, okt, mk = makamNo) => { const s = MAKAM[mk].s; return 45 + 12 * (okt + Math.floor(der / 7)) + s[((der % 7) + 7) % 7]; };
const tel = (m, guc, yer = 0) => ses && ses.tel(m, guc, yer);
/* kapı açılırken hafif bir arpej */
function gecis() { if (!ses) return; [0, 2, 4, 6, 9].forEach((d, i) => ses.tel(midi(d, 1), .075, -.4 + i * .2, ses.ac.currentTime + .1 + i * .17, 3.2)); }
const nota = n => midi([3, 0, 4][n.z] + (n.i * 5 % 9), n.c.length ? 1 : 2);     // bölgenin derecesi sitedekiyle aynı
function vur(n, guc = .2) { const q = ekranda(n); tel(nota(n), guc, q ? q.x / innerWidth * 1.6 - .8 : 0); const p = agac.localToWorld(n.pos.clone()); dalga(p.x, p.z, guc * 4); for (let s = n.s, k = 1; s >= 0 && s != null; s = seg[s].par) { parla[s] = Math.max(parla[s], k); k *= .93; } }
let sonSes = acikSes || .7;
function sesAyarla(v) { acikSes = v; if (v) sonSes = v; $('ses').value = v; if (ses) ses.seviye(kareGuc(v)); $('sesKap').classList.toggle('kapali', !v); $('sus').setAttribute('aria-pressed', !v); $('sus').title = v ? 'Sesi kapat' : 'Sesi aç'; try { localStorage.setItem('agac-ses', v); } catch (_) {} }
$('ses').oninput = e => sesAyarla(+e.target.value); $('sus').onclick = () => sesAyarla(acikSes ? 0 : sonSes); sesAyarla(acikSes);
/* ═══ 6. KAMERA ═══ */
let W, Hh; const oy = V(); let efekt = R ? efektKur(R, DAR) : null;
const K0 = () => DAR || W < 760 ? { th: 0, ph: 1.44, d: 58, h: V(0, 6.6, 0) } : { th: 0, ph: 1.45, d: 51, h: V(0, 6.5, 0) };
let ka = { th: 0, ph: 1.45, d: 31, h: V(0, 6.1, 0), kx: 0, ky: 0 }, kh = { ...ka, h: ka.h.clone() }, sonDokun = -99;
function boyutla() { W = innerWidth; Hh = innerHeight; if (R) { R.setPixelRatio(DPR); R.setSize(W, Hh, false); efekt?.boyut(); const s = Math.min(1, 1100 / Math.max(W, Hh)); su.getRenderTarget().setSize(W * s | 0, Hh * s | 0); } kam.aspect = W / Hh; }
boyutla(); Object.assign(kh, K0()); kh.h = K0().h; Object.assign(ka, kh); ka.h = kh.h.clone();
addEventListener('resize', () => { boyutla(); if (!secili && !serbest) kh.d = K0().d; });
const ekranda = n => { oy.copy(n.pos); agac.localToWorld(oy); oy.project(kam); return oy.z > 1 ? null : { x: (oy.x + 1) / 2 * W, y: (1 - oy.y) / 2 * Hh, z: oy.z }; };
let kapida = true, secili = null, ustunde = null, buyuyor = null, yil = SON;
let serbest = false; const sagSol = V();
function kameraKur(dt) {
  if (!durgun && !secili && zaman.t - sonDokun > 5 && !kapida) { kh.th += dt * .035; }
  if (kapida && !durgun) kh.th = -.13 + Math.sin(zaman.t * .12) * .05;
  const k = 1 - Math.exp(-dt * (secili && !serbest ? 2.8 : serbest ? 11 : 5)); ka.th += (kh.th - ka.th) * k; ka.ph += (kh.ph - ka.ph) * k; ka.d += (kh.d - ka.d) * k; ka.h.lerp(kh.h, k);
  const dar = W < 760, acik = $('kart').classList.contains('on') || $('dizin').classList.contains('on');
  const hx = dar ? 0 : kapida ? -.17 : ($('kart').classList.contains('on') ? .14 : 0) - ($('dizin').classList.contains('on') ? .12 : 0), hy = dar ? (kapida ? .13 : acik ? .24 : .02) : indi ? 0 : .015; ka.kx += (hx - ka.kx) * k * .8; ka.ky += (hy - ka.ky) * k * .8;
  const s = Math.sin(ka.ph); kam.position.set(ka.h.x + Math.sin(ka.th) * s * ka.d, Math.max(.5, ka.h.y + Math.cos(ka.ph) * ka.d), ka.h.z + Math.cos(ka.th) * s * ka.d); kam.lookAt(ka.h);
  kam.setViewOffset(W, Hh, ka.kx * W, ka.ky * Hh, W, Hh); kam.updateMatrixWorld();
}

/* ═══ 7. DOKUNMA ═══ */
const par = new Map(); let surukle = 0, kis0 = 0;
function bul(x, y, esik) { let en = null, m = 1e9; for (const n of N) { if (!n.pos || n.p < 0 && 0 || n.b0 + .4 > yil || U.uSolgun.value.getComponent(n.z) < .6) continue; const q = ekranda(n); if (!q) continue;
    const d = Math.hypot(q.x - x, q.y - y), e = n.f ? esik * 1.9 : esik; if (d > e) continue; oy.copy(n.pos); agac.localToWorld(oy); const p = d + oy.distanceTo(kam.position) * 1.6 - (n.f ? 20 : 0); if (p < m) { m = p; en = n; } } return en; }
function uzerine(n, sesle = true) { if (n === ustunde) return; ustunde = n; tuval.classList.toggle('ustunde', !!n); const e = $('etiket');
  if (!n) { e.style.opacity = 0; return; } e.replaceChildren(n.l); const y = [tarih(n), n.c.length ? n.c.length + ' alt dal' : ''].filter(Boolean).join(', '); if (y) { const s = document.createElement('small'); s.textContent = y; e.append(s); } e.style.opacity = 1; if (sesle) vur(n, .16); }
tuval.addEventListener('pointerdown', e => { par.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { tuval.setPointerCapture(e.pointerId); } catch (_) {} surukle = 0; iki = null; sonDokun = zaman.t; if (par.size === 2) { const [a, b] = [...par.values()]; kis0 = Math.hypot(a.x - b.x, a.y - b.y); } });
tuval.addEventListener('pointermove', e => {
  const o = par.get(e.pointerId);
  if (!o) { if (!kapida && !buyuyor) { const n = bul(e.clientX, e.clientY, 20); uzerine(n); } suYu(e); return; }
  const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; sonDokun = zaman.t;
  if (par.size === 2) { const [a, b] = [...par.values()], m = Math.hypot(a.x - b.x, a.y - b.y); const ox = (a.x + b.x) / 2, oyy = (a.y + b.y) / 2, ac = Math.atan2(a.y - b.y, a.x - b.x); yakinlas(kis0 / m, ox, oyy); if (iki) { kaydir(ox - iki[0], oyy - iki[1]); kh.th += fark(ac, iki[2]); } iki = [ox, oyy, ac]; kis0 = m; surukle = 99; return; }
  if (e.buttons === 2 || e.shiftKey && e.buttons) { surukle = 99; if (!kapida) kaydir(dx, dy); return; }
  surukle += Math.abs(dx) + Math.abs(dy); if (surukle > 6 && !kapida) { tuval.classList.add('tut'); kh.th -= dx * .0055; kh.ph = kis(kh.ph - dy * .0045, .45, 1.6); uzerine(null); }
});
const birak = e => { if (!par.delete(e.pointerId)) return; tuval.classList.remove('tut'); if (e.type === 'pointerup' && surukle <= 6 && !kapida) { if (buyuyor) { buyumeBitir(); return; } const n = bul(e.clientX, e.clientY, e.pointerType === 'touch' ? 30 : 20); if (n) ac_(n); else { if ($('dizin').classList.contains('on')) dizin(false); if (secili) kapat(); suYu(e, 1); } } };
tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak); tuval.addEventListener('pointerleave', () => uzerine(null));
let iki = null; tuval.addEventListener('contextmenu', e => e.preventDefault());
/* ağacın üstünde kaydır */
function kaydir(dx, dy) { const k = kh.d * .58 / Hh; serbest = true; sagSol.set(Math.cos(ka.th), 0, -Math.sin(ka.th)); kh.h.addScaledVector(sagSol, -dx * k); kh.h.y += dy * k; sinirla(); }
function sinirla() { const r = Math.hypot(kh.h.x, kh.h.z); if (r > 9) { kh.h.x *= 9 / r; kh.h.z *= 9 / r; } kh.h.y = kis(kh.h.y, 1.2, 14); }
/* imlecin gösterdiği yere doğru yakınlaş, uzaklaşırken ağacın bütününe dön */
function yakinlas(f, x, y) { if (kapida) return; const eski = kh.d, K = K0(); kh.d = kis(kh.d * f, 3, K.d * 1.5); f = kh.d / eski; serbest = true; sonDokun = zaman.t;
  if (f < 1) { const n = V(Math.sin(ka.th) * Math.sin(ka.ph), Math.cos(ka.ph), Math.cos(ka.th) * Math.sin(ka.ph)); isin.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / Hh * 2), kam); const p = isin.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, ka.h), V()); if (p) { kh.h.lerp(p, 1 - f); sinirla(); } }
  else if (!secili) { kh.h.lerp(K.h, kis((f - 1) * 1.6)); if (kh.d >= K.d) serbest = false; } }
/* Fare tekerleği adım adım gelir; touchpad küçük ve iki eksenli gelir. İki parmak yukarı/aşağı: yakınlaş,
   sağa/sola: döndür, Shift ile: ağacın üstünde kay, kıstırma: hızlı yakınlaş, Safari'de çevirme: döndür. */
let safariKis = false;
tuval.addEventListener('wheel', e => { e.preventDefault(); if (kapida || safariKis) return; const b = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1; let x = e.deltaX * b, y = e.deltaY * b; sonDokun = zaman.t;
  if (e.ctrlKey || e.metaKey) { yakinlas(Math.exp(kis(y, -60, 60) * .016), e.clientX, e.clientY); return; }
  if (e.shiftKey) { kaydir(-(x || y), x ? -y : 0); return; }
  if (Math.abs(x) > Math.abs(y) * 1.2) { kh.th += x * .0042; return; }
  yakinlas(Math.exp(kis(y, -240, 240) * .0032), e.clientX, e.clientY); }, { passive: false });
let gs = 1, gr = 0; tuval.addEventListener('gesturestart', e => { e.preventDefault(); safariKis = !par.size; gs = 1; gr = 0; });
tuval.addEventListener('gesturechange', e => { e.preventDefault(); if (!safariKis) return; yakinlas(Math.pow(gs / e.scale, 1.5), e.clientX, e.clientY); kh.th += (e.rotation - gr) * .0175; gs = e.scale; gr = e.rotation; }); tuval.addEventListener('gestureend', e => { e.preventDefault(); safariKis = false; });
tuval.addEventListener('dblclick', e => { if (!kapida && !secili) { if (kh.d < K0().d * .6) kapat(); else for (let i = 0; i < 3; i++) yakinlas(.72, e.clientX, e.clientY); } });
tuval.addEventListener('keydown', e => { const m = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] }[e.key]; if (m && !kapida) { e.preventDefault(); kh.th += m[0]; kh.ph = kis(kh.ph + m[1], .45, 1.6); sonDokun = zaman.t; } });
const isin = new THREE.Raycaster(), yer = new THREE.Plane(V(0, 1, 0), 0); let suT = 0;
function suYu(e, guc = .35) { if (zaman.t - suT < .3 && guc < 1) return; isin.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / Hh * 2), kam); const p = isin.ray.intersectPlane(yer, V()); if (p && p.length() < 45) { suT = zaman.t; dalga(p.x, p.z, guc); if (guc === 1) tel(midi(Math.floor(kis(p.x / 12 + .5) * 9), 0), .16, p.x / 15); } }

/* ═══ 8. KART ═══ */
const el = (t, c, y) => { const e = document.createElement(t); if (c) e.className = c; if (y != null) e.textContent = y; return e; };
const dugme = (n, renk) => { const li = el('li'), b = el('button'); b.style.setProperty('--r', ACIK[n.z]); b.append(el('span', '', n.l)); if (n.d) b.append(el('small', '', n.d.slice(0, 4))); b.onclick = () => ac_(n); li.append(b); return li; };
function ac_(n) {
  if (kapida) kapiAc(false); if (buyuyor) buyumeBitir(); if (W < 1100) dizin(false); serbest = false; if (n.b0 + 1 > yil) yilAyarla(Math.min(SON, n.b0 + (yilSuz ? 1.1 : 2)));
  secili = n; uzerine(null); vur(n, .24); const K = $('kart'); K.replaceChildren(); K.style.setProperty('--r', ACIK[n.z]); K.scrollTop = 0;
  const x = el('button', 'kapat', '×'); x.setAttribute('aria-label', 'Kartı kapat'); x.onclick = kapat; const D = el('div', 'govde'); K.append(x, D);
  if (n.img) { const i = el('img'); i.src = n.img; i.alt = n.l; i.width = n.wh[0]; i.height = n.wh[1]; i.style.height = 'auto'; D.append(i); }
  if (n.kp) { const [s, x, y] = n.kp, i = el('div', 'kapakg'); i.setAttribute('role', 'img'); i.setAttribute('aria-label', n.l);   // 5×6'lık kapak levhası
    i.style.backgroundImage = `url(img/kapak-${s}.jpg)`; i.style.backgroundPosition = `${x * 25}% ${y * 20}%`; D.append(i); }
  const G = n.yt ? { ad: n.l, u: 'https://www.youtube.com/watch?v=' + n.yt } : n.sp ? { ad: n.l, u: `https://open.spotify.com/${n.sp[0]}/${n.sp[1]}` } : null;
  const kapak = K.querySelector('img,.kapakg');
  if (!kapak && GOMULUR && n.uz) { const i = el('img'); i.src = n.uz; i.alt = n.l; i.onerror = () => i.remove(); D.append(i); }
  if (G && kapak) { const b = el('a', 'oynat'); bagla(b, G.u, G.ad); b.setAttribute('aria-label', n.l + (n.yt ? ' videosunu izle' : ' kaydını dinle')); kapak.replaceWith(b); b.append(kapak); }
  const c = el('div', 'ic'); c.append(el('div', 'iz', (n.t || 'Ağaç').replaceAll(' · ', ' / ')), el('h2', '', n.l)); const ku = [tarih(n), n.r].filter(Boolean).join(', '); if (ku) c.append(el('div', 'kun', ku)); if (n.b) c.append(el('p', 'met', n.b));
  const b = el('div', 'bag'), bag = (u, y) => { const a = el('a', '', y + (gomme(u) ? '' : ' ↗')); bagla(a, u, n.l); b.append(a); };
  if (n.f) bag(SITE + '/?yol=' + n.h, { tri: 'Tritonet’i aç', tomb: 'Albüm kitapçığını aç', ship: 'Zaman tüneline gir' }[n.f]);
  if (G && !kapak) bag(G.u, n.yt ? 'Videoyu izle' : 'Dinle'); (n.bag || []).forEach(q => /^https:/.test(q[1]) && !(n.yt && q[1].includes(n.yt)) && !(n.sp && q[1].includes(n.sp[1])) && bag(q[1], q[0]));
  if (b.children.length) c.append(b); if (n.fo && (kapak || GOMULUR)) { const f = el('a', 'foto', 'Görsel: ' + n.fo[0]); bagla(f, n.fo[1], ''); c.append(f); }
  if (n.c.length) { const u = el('ul', 'liste'); n.c.forEach(q => u.append(dugme(q))); c.append(u); } D.append(c);
  K.classList.add('on');
  const p = agac.localToWorld(n.pos.clone()), dis = n.f ? 10.5 : n.p < 0 ? 20 : n.c.length ? kis(5 + Math.sqrt(n.w) * 1.1, 6, 15) : 6.2; kh.h.copy(p); if (n.p < 0) kh.h.y += 2; kh.d = dis * (W < 760 ? 1.5 : 1);
  let a = Math.atan2(p.x, p.z); if (n.p < 0) a = ka.th; while (a - ka.th > Math.PI) a -= 6.28319; while (a - ka.th < -Math.PI) a += 6.28319; kh.th = a; kh.ph = kis(1.5 - (p.y - 5) * .035, 1.1, 1.52);
}
function kapat() { serbest = false; if (!secili) { const k = K0(); kh.d = k.d; kh.ph = k.ph; kh.h.copy(k.h); return; } secili = null; $('kart').classList.remove('on'); const k = K0(); kh.d = k.d; kh.ph = k.ph; kh.h.copy(k.h); sonDokun = zaman.t; }
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('pencere').classList.contains('on')) pencereKapat(); else if ($('dizin').classList.contains('on') && !secili) dizin(false); else kapat(); });

/* ═══ 8b. BAĞLANTILAR İÇERİDE ═══
   Video, kayıt ve sitenin kendi pencereleri bu sayfanın içinde açılır. claude.ai önizlemesi
   başka siteleri çerçevede göstermeye izin vermediği için orada aynı bağlantı yeni sekmeye düşer. */
const GOMULUR = location.protocol.startsWith('http') && /^(localhost|127\.0\.0\.1|(www\.)?tolgazaferozdemir\.com|tolgazafer\.github\.io)$/.test(location.hostname);
function gomme(u) { const U = new URL(u), h = U.hostname.replace(/^www\./, ''); let m;
  if (h === 'youtu.be') return { v: 1, u: 'https://www.youtube.com/embed/' + U.pathname.slice(1) + '?autoplay=1&rel=0&playsinline=1' };
  if (h === 'youtube.com') { if (U.searchParams.get('v')) return { v: 1, u: 'https://www.youtube.com/embed/' + U.searchParams.get('v') + '?autoplay=1&rel=0&playsinline=1' }; if (U.searchParams.get('list')) return { v: 1, u: 'https://www.youtube.com/embed/videoseries?list=' + U.searchParams.get('list') }; }
  if (h === 'open.spotify.com' && (m = U.pathname.match(/\/(album|track|playlist)\/(\w+)/))) return { v: 2, u: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
  if (h === 'music.apple.com') return { v: 2, u: u.replace('music.apple.com', 'embed.music.apple.com') };
  if (h === 'tolgazaferozdemir.com' || h === 'tritonetcalculator.com') return { v: 0, u: h === 'tolgazaferozdemir.com' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1' ? U.pathname + U.search : u };
  return null; }
function bagla(a, u, ad) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', e => { const g = GOMULUR && gomme(u); if (!g || e.metaKey || e.ctrlKey) return; e.preventDefault(); pencereAc(g, ad); }); }
let pencereOdak = null;
function pencereAc(g, ad) { const P = $('pencere'), f = document.createElement('iframe'); f.src = g.u; f.title = ad; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  P.className = 'on ' + ['sayfa', 'video', 'kayit'][g.v]; $('pencereAd').textContent = ad; $('pencereIc').replaceChildren(f); pencereOdak = document.activeElement; if (g.v === 0) icSayfa(f); P.querySelector('button').focus(); if (ses) ses.kis(0); }
/* Sitenin kendi penceresi: perdeyi geç, içerideki pencere kapanınca bizimkini de kapat (yalnızca aynı alan adında) */
function icSayfa(f) { let acildi = false, el = 0; const bak = setInterval(() => { if (!f.isConnected) { clearInterval(bak); return; }
  try { const d = f.contentDocument, y = f.contentWindow.location.pathname, k = d && d.querySelector('.gate button'); if (k && el < 40 && !k.closest('.gate').classList.contains('gone')) { el++; k.click(); } if (/^\/evren\//.test(y)) acildi = true; else if (acildi && y === '/') pencereKapat(); } catch (e) { clearInterval(bak); } }, 400); }
function pencereKapat() { $('pencere').className = ''; $('pencereIc').replaceChildren(); if (ses) ses.kis(1); pencereOdak?.focus?.(); }
$('pencere').querySelector('button').onclick = pencereKapat; $('pencere').onclick = e => { if (e.target === $('pencere')) pencereKapat(); };

/* ═══ 8c. ADININ ALTINDAKİ DİZİN ═══ */
let kolSec = null, yilSuz = null, yilHedef = null;
const solHedef = [1, 1, 1]; function kolYap(z) { z ??= kolSec; [0, 1, 2].forEach(i => solHedef[i] = z === null || z === i ? 1 : 0); }
/* renklerin açıklaması: basınca yalnız o kol kalır, bir daha basınca hepsi döner */
kokler.forEach(k => { const b = el('button', '', k.l); b.style.setProperty('--r', ['#e5726a', '#7fc08f', '#7eabd8'][k.z]); b.setAttribute('aria-pressed', false);
  b.onclick = () => { kolSec = kolSec === k.z ? null : k.z; kolYap(null); $('kol').classList.toggle('sec', kolSec !== null); [...$('kol').children].forEach(c => c.setAttribute('aria-pressed', c === b && kolSec !== null)); if (yilSuz !== null) listele(); }; $('kol').append(b); });
const duz = s => s.toLocaleLowerCase('tr');
function satir(n) { const li = el('li'), b = el('button', n.c.length ? 'dal' : ''); b.append(el('span', '', n.l)); if (n.d && !n.c.length) b.append(el('small', '', n.d.slice(0, 4))); li.style.setProperty('--r', ACIK[n.z]); li.append(b);
  if (n.c.length) { let u = null; b.setAttribute('aria-expanded', false); b.onclick = () => { if (!u) { u = el('ul'); n.c.forEach(c => u.append(satir(c))); li.append(u); } const a = li.classList.toggle('acik'); b.setAttribute('aria-expanded', a); }; if (n.f) { const s = el('button', 'gir', 'Kartını aç'); s.onclick = () => ac_(n); li.append(s); } } else b.onclick = () => ac_(n);
  b.onpointerenter = e => { if (e.pointerType !== 'mouse') return; if (n.p < 0) { kolYap(n.z); ustunde = null; } else { kolYap(null); ustunde = n; $('etiket').style.opacity = 0; vur(n, .1); } }; return li; }

{ const pf = [['Besteci', 'composer'], ['Eğitimci', 'educator'], ['Yazılım geliştirici', 'developer']].map(([ad, y]) => { const li = el('li'), a = el('a', '', ad); bagla(a, SITE + '/portfolio/' + y + '/', ad); li.append(a); return li; });
  const P = el('ul', 'pf'); P.append(...pf); const A = el('ul', 'agac'); kokler.forEach(k => { const li = satir(k); li.firstChild.click(); A.append(li); }); $('dizinListe').append(el('p', 'bas', 'Portfolyo'), P, A); }
const AY = n => (n.d || '').slice(5, 7);
/* arama ve yıl aynı listeyi süzer: çizgide yıl seçilince o yılın eserleri burada sıralanır */
function listele() { const q = duz($('ara').value.trim()), Y = yilSuz, S = $('sonuc'); $('dizinListe').hidden = !!q || Y !== null; $('dizin').classList.toggle('yilda', Y !== null); $('yilBas').hidden = Y === null; S.replaceChildren(); if (!q && Y === null) return;
  let ic = N.filter(n => !q || duz([n.l, n.t, n.d, n.r, n.b].join(' ')).includes(q)); if (Y !== null) { ic = ic.filter(n => n.d && !n.c.length && +n.d.slice(0, 4) === Y && (kolSec === null || n.z === kolSec)).sort((a, b) => a.z - b.z || (AY(a) < AY(b) ? -1 : AY(a) > AY(b) ? 1 : a.i - b.i)); $('yilAd').textContent = Y; $('yilSay').textContent = ic.length ? ic.length + ' eser' : ''; }
  let z = -1; ic.slice(0, 80).forEach(n => { if (Y !== null && n.z !== z) { z = n.z; const b = el('li', 'kolBas', kokler.find(k => k.z === z).l); b.style.setProperty('--r', ACIK[z]); S.append(b); } const li = satir(n); if (n.c.length) li.firstChild.onclick = () => ac_(n); if (Y !== null) li.querySelector('small')?.remove(); S.append(li); });
  if (!ic.length) S.append(el('li', 'yok', q ? 'Bu aramaya uyan eser yok.' : kolSec === null ? 'Bu yıla ait eser yok.' : kokler.find(k => k.z === kolSec).l + ' kolunda bu yıla ait eser yok.')); $('dizinIc').scrollTop = 0; }
$('ara').oninput = listele;
function yilSec(y) { if (y === yilSuz) return; yilSuz = y; yilHedef = null; $('ara').value = ''; listele(); yilYazi = 0; yilAyarla(yil, true); }
$('yilKapat').onclick = () => { yilSec(null); yilHedef = SON; $('ara').focus({ preventScroll: true }); };
function dizin(a) { $('dizin').classList.toggle('on', a); $('ad').setAttribute('aria-expanded', a); kolYap(null); if (!a) { ustunde = null; if (yilSuz !== null) yilSec(null); inisT = zaman.t + 2; } else if (W < 1100 && secili) kapat(); }
$('dizin').onpointerleave = e => { if (e.pointerType === 'mouse') { kolYap(null); ustunde = null; } };
$('ad').onclick = () => { if (kapida) kapiAc(false); dizin(!$('dizin').classList.contains('on')); };

/* Yıl çizgisi: büyüme bitince aşağı iner, imleç alt kenara gelince ya da yıla basınca çıkar */
let indi = false, inisT = 0;
function indir(a) { if (indi === a) return; indi = a; $('alt').classList.toggle('indi', a); $('perde').classList.toggle('indi', a); }
let cikisT = -9; $('yil').onclick = () => { if (indi || zaman.t - cikisT > .8) indir(!indi); inisT = zaman.t + 6; };
addEventListener('pointermove', e => { if (kapida || e.pointerType !== 'mouse') return; if (e.clientY > Hh - 46 || !indi && e.target.closest?.('#alt')) { if (!e.buttons || !indi) { if (indi) cikisT = zaman.t; indir(false); } inisT = zaman.t + 1.6; } });
$('alt').addEventListener('focusin', e => { if (e.target.id === 'yilSec') { indir(false); inisT = zaman.t + 8; } });

/* zaman çizgisi: her sütun o yıl doğan eserler */
{ const say = {}; N.forEach(n => { if (n.d && !n.c.length) { const y = +n.d.slice(0, 4); (say[y] ??= [0, 0, 0])[n.z]++; } }); const m = Math.max(...Object.values(say).map(a => a[0] + a[1] + a[2]));
  for (let y = 1993; y <= 2026; y++) { const i = el('i'); i.dataset.y = y; (say[y] || []).forEach((v, z) => { if (v) { const s = el('s'); s.style.cssText = `height:${v / m * 100}%;background:${['#d9635a', '#6fae80', '#6c9bc9'][z]}`; i.append(s); } }); $('cubuk').append(i); }
  [1995, 2000, 2005, 2010, 2015, 2020, 2025].forEach(y => { const s = el('span', '', y); s.style.left = (y - 1993 + .5) / 34 * 100 + '%'; $('zaman').append(s); }); }
const cub = [...$('cubuk').children], doganlar = N.filter(n => n.pos && !n.c.length).sort((a, b) => a.b0 - b.b0); let yilYazi = 0;
function yilAyarla(y, elle) { yil = kis(y, ILK, SON); const t = yilSuz ?? Math.min(2026, Math.floor(yil)); if (t !== yilYazi) { yilYazi = t; $('yil').textContent = t; cub.forEach(c => c.classList.toggle('sonra', +c.dataset.y > t)); } if (!elle) $('yilSec').value = yil; }
let sonTel = 0; function dogur(a, b) { for (const n of doganlar) { const d = n.b0 + .5; if (d > a && d <= b) { if (performance.now() - sonTel > 55) { sonTel = performance.now(); vur(n, .13); } } } }
const yilOku = () => Math.min(2026, Math.floor(+$('yilSec').value));
$('yilSec').oninput = e => { buyuyor = null; yilHedef = null; const o = yil; yilAyarla(+e.target.value, true); dogur(o, yil); sonDokun = zaman.t; inisT = zaman.t + 4; if (W >= 760) { if (!$('dizin').classList.contains('on')) dizin(true); yilSec(yilOku()); } };
$('yilSec').onchange = () => { if (!$('dizin').classList.contains('on')) dizin(true); yilSec(yilOku()); yilHedef = Math.min(SON, yilOku() + .99); };      // telefonda liste parmak kalkınca açılır
$('yilSec').onkeydown = e => { const a = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!a) return; e.preventDefault(); $('yilSec').value = kis(yilOku() + a, 1993, 2026) + .9; $('yilSec').oninput({ target: $('yilSec') }); $('yilSec').onchange(); };
function buyumeBitir() { buyuyor = null; inisT = zaman.t + 2.5; yilAyarla(SON); }
function kapiAc(buyu) { kapida = false; $('kapi').classList.add('git'); ['ad', 'sesKap', 'alt'].forEach(i => $(i).classList.remove('uyu')); if (!ses) sesBaslat(); ses?.ac.resume?.(); kh.th = ka.th; inisT = zaman.t + 3; makamGoster(); gecis(); if (buyu && !durgun) { buyuyor = { t: 0 }; yilAyarla(ILK); } sonDokun = zaman.t - 4; }

/* ═══ 9. DÖNGÜ ═══ */
/* Temanın saati güneştir: bir makam boyunca bir kez söylenir. Ağaç büyürken susar, sonra ilk cümle başında girer.
   Notalar biraz önceden, tam zamanına yazılır, kare atlasa da ritim bozulmaz. */
const VURUS = 150 / 7 / VURUS_SAYISI, ILERI = .4, cumle = MAKAM.map((_, i) => tema(i)); let durB = 0, yazilan = null;
function temaKur(dt) {
  if (!ses || ses.ac.state !== 'running' || buyuyor || kapida || $('pencere').classList.contains('on')) { yazilan = null; return; }
  durB += Math.min(.5, dt) / VURUS; const T = VURUS_SAYISI, B = durgun ? durB + makamNo * T : faz * 7 * T, son = B + ILERI / VURUS;
  if (yazilan === null || Math.abs(son - yazilan) > 1 && Math.abs(son - yazilan) < 7 * T - 1) { const x = B % T; yazilan = B - x + (x < .02 ? 0 : x <= 12 ? 12 : T) - 1e-4; }
  if (yazilan > son + T) yazilan -= 7 * T;
  if (son <= yazilan) return;
  for (let k = Math.floor(yazilan / T); k <= Math.floor(son / T); k++) { const mk = durgun ? makamNo : ((k % 7) + 7) % 7; for (const n of cumle[mk]) { const b = k * T + n.b; if (b > yazilan && b <= son) ses.cal(n, midi(n.d, 0, mk), ses.ac.currentTime + Math.max(.005, (b - B) * VURUS), VURUS); } }
  yazilan = son;
}

let onceki = 0, yav = 0, kare = 0, secimG = 0;
function don(ms) {
  requestAnimationFrame(don); const dt = Math.min(.05, (ms - onceki) / 1000 || .016), ham = ms - onceki; onceki = ms; zaman.t += dt; U.uT.value = zaman.t;
  gunYuru(Math.min(.5, ham / 1000 || .016)); gun();      // güneş temanın saati: yavaş cihazda da gerçek zamanla yürür
  if (buyuyor) { buyuyor.t += dt / 21; const o = yil, t = buyuyor.t; yilAyarla(ILK + (SON - ILK) * (1 - Math.pow(1 - Math.min(t, 1), 1.25))); dogur(o, yil); kh.th += dt * .13; if (t >= 1) buyumeBitir(); }
  if (!kapida && !buyuyor && !indi && zaman.t > inisT && yilSuz === null) indir(true);
  if (yilHedef !== null) { const u = yilHedef - yil; yilAyarla(yil + Math.sign(u) * Math.min(Math.abs(u), Math.max(.4, Math.abs(u) * 1.6) * dt), yilHedef < SON); if (Math.abs(yilHedef - yil) < 1e-4) yilHedef = null; }
  const h = (yil - ILK) / (SON - ILK), olcek = .34 + .66 * Math.pow(h, .62); agac.scale.setScalar(olcek); U.uYil.value = yil; U.uKalin.value = .42 + .58 * h; agac.updateMatrixWorld();
  if (!secili && !serbest) kh.h.y = K0().h.y * (.45 + .55 * olcek);
  [0, 1, 2].forEach(i => { const v = U.uSolgun.value; v.setComponent(i, v.getComponent(i) + (solHedef[i] - v.getComponent(i)) * Math.min(1, dt * 5)); });
  const odak = ustunde || secili; hedefParla.fill(0); if (odak) for (let s = odak.s; s >= 0 && s != null; s = seg[s].par) hedefParla[s] = 1; if (odak && odak.c.length && odak.p >= 0) for (let i = odak.s + 1; i < seg.length; i++) { const q = seg[i].par; if (q >= 0 && (q === odak.s || hedefParla[q] === .55)) hedefParla[i] = .55; }
  const sn = Math.exp(-dt * 1.7); for (let i = 0; i < parla.length; i++) { parla[i] = Math.max(parla[i] * sn, parla[i] + (hedefParla[i] - parla[i]) * (hedefParla[i] > parla[i] ? Math.min(1, dt * 9) : 0)); izVeri[i * 4] = parla[i] * 255; } izTex.needsUpdate = true;
  secimG += ((odak && !kapida ? 1 : 0) - secimG) * Math.min(1, dt * 4); U.uSecim.value = secimG;
  if (secili) U.uOdak.value.copy(agac.localToWorld(oy.copy(secili.pos))); U.uAcik.value += ((secili && !secili.f && secili.p >= 0 ? 1 : 0) - U.uAcik.value) * Math.min(1, dt * 3);
  kameraKur(dt); temaKur(ham / 1000 || .016);
  simgeler.forEach((n, i) => { const v = yumusak(n.b0, n.b0 + 1.5, yil), G = n.simge; G.visible = n.ip.visible = v > .02; G.scale.setScalar(1.05 * v); if (!durgun) { G.rotation.y = zaman.t * (.35 - i * .06) + i; G.position.y = n.y0 + Math.sin(zaman.t * .7 + i * 2) * .13; } if (n.f === 'ship') G.rotation.z = -.42;
    const m = G.children[0].material.uniforms.uV; m.value += ((odak === n ? 1 : 0) - m.value) * .12; });
  if (ustunde) { const q = ekranda(ustunde), e = $('etiket'); if (q) { const w = e.offsetWidth; e.style.transform = `translate(${kis(q.x + 18, 8, W - w - 8)}px,${kis(q.y - e.offsetHeight - 10, 8, Hh - 60)}px)`; } }
  if (efekt) efekt.ciz(sahne, kam, U, gunes); else R.render(sahne, kam);
  if (++kare === 2) { const b = $('basla'); b.disabled = false; b.textContent = 'Ağaca dokun'; }
  if (kare > 20 && ham < 200) { yav += ((ham > 26 ? 1 : 0) - yav) * .02; if (yav > .6 && DPR > .8) { DPR = Math.max(.75, DPR * .8); yav = 0; boyutla(); } else if (yav > .8 && efekt) { efekt = null; R.setRenderTarget(null); yav = 0; } }
}
yilAyarla(SON);
if (R) { $('basla').onclick = () => kapiAc(true); window.__agac = { ka, kh, B: () => B, dizin, kapiAc, indir, ses: () => ses, ac: ac_, yil: y => { buyuyor = null; yilAyarla(y); }, faz: f => { faz = f; }, N, ekranda }; requestAnimationFrame(don); } else gun();
