/* Görüntü işleme: sahne önce ara tabloya çizilir, sonra parlak yerler yumuşakça taşar,
   güneşten ağacın ve dağların arasından ışın süzülür, renkler film gibi toplanır. */
import * as THREE from 'three';
const VS = 'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export function efektKur(R, dar) {
  if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) return null;
  const tip = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, KAT = dar ? 4 : 5;
  const ana = new THREE.WebGLRenderTarget(4, 4, { ...tip, depthBuffer: true, samples: 4 }), kat = Array.from({ length: KAT }, () => new THREE.WebGLRenderTarget(4, 4, tip)), isn = new THREE.WebGLRenderTarget(4, 4, tip);
  const kam = new THREE.Camera(), sah = new THREE.Scene(), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const ek = new THREE.Mesh(G); ek.frustumCulled = false; sah.add(ek);
  const M = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vU;' + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...o });
  const in0 = 'uniform sampler2D tA;uniform vec2 uP;vec3 al(vec2 d){return min(texture2D(tA,vU+d*uP).rgb,vec3(6.));}vec3 kc(){return al(vec2(0.))*.25+(al(vec2(1.,1.))+al(vec2(-1.,1.))+al(vec2(1.,-1.))+al(vec2(-1.,-1.)))*.125+(al(vec2(2.,0.))+al(vec2(-2.,0.))+al(vec2(0.,2.))+al(vec2(0.,-2.)))*.0625;}';
  const ilk = M(in0 + 'uniform float uE;void main(){vec3 c=kc();float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(uE,uE+.45,l),1.);}', { tA: null, uP: new THREE.Vector2(), uE: .7 });
  const inis = M(in0 + 'void main(){gl_FragColor=vec4(kc(),1.);}', { tA: null, uP: new THREE.Vector2() });
  const cikis = M(in0 + 'void main(){gl_FragColor=vec4(kc()*.85,1.);}', { tA: null, uP: new THREE.Vector2() }, { blending: THREE.AdditiveBlending, transparent: true });
  const isin = M(`uniform sampler2D tA;uniform vec2 uS;uniform float uO;void main(){vec2 d=(uS-vU)*.85/${dar ? 18 : 28}.;vec2 p=vU+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);float g=1.;vec3 s=vec3(0.);for(int i=0;i<${dar ? 18 : 28};i++){vec2 q=clamp(p,0.,1.);float y=length((q-uS)*vec2(uO,1.));s+=min(texture2D(tA,q).rgb,vec3(2.))*g*smoothstep(.62,.0,y);p+=d;g*=.955;}gl_FragColor=vec4(s/${dar ? 18 : 28}.,1.);}`, { tA: null, uS: new THREE.Vector2(), uO: 1 });
  const son = M(`uniform sampler2D tA,tB,tI;uniform float uB,uI,uG,uT;uniform vec3 uR;
void main(){vec3 c=texture2D(tA,vU).rgb;c+=texture2D(tB,vU).rgb*uB+texture2D(tI,vU).rgb*uR*uI;
 vec2 q=vU-.5;c*=1.-dot(q,q)*.42;float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.02),0.);c=mix(c,c*c*(3.-2.*min(c,1.)),.08*step(c,vec3(1.)));
 vec3 y=max(c-.72,0.);c=min(c,.72)+.28*(1.-exp(-y/.42));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5)-.5)*.014;}`, { tA: null, tB: null, tI: null, uB: .1, uI: 0, uG: 0, uT: 0, uR: new THREE.Color() });
  const pas = (m, h) => { ek.material = m; R.setRenderTarget(h); R.render(sah, kam); };
  const v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
  function boyut() { R.getDrawingBufferSize(v2); ana.setSize(v2.x, v2.y); let w = v2.x, h = v2.y; kat.forEach((k, i) => { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); k.setSize(w, h); if (i === 1) isn.setSize(w, h); }); }
  function ciz(sahne, kamera, U, gunes) {
    const gece = U.uGece.value; R.setRenderTarget(ana); R.render(sahne, kamera); const oto = R.autoClear;
    ilk.uniforms.tA.value = ana.texture; ilk.uniforms.uP.value.set(1 / ana.width, 1 / ana.height); ilk.uniforms.uE.value = .82 - .3 * gece; pas(ilk, kat[0]);
    for (let i = 1; i < KAT; i++) { inis.uniforms.tA.value = kat[i - 1].texture; inis.uniforms.uP.value.set(1 / kat[i - 1].width, 1 / kat[i - 1].height); pas(inis, kat[i]); }
    /* güneş ekranda nerede; arkadaysa ışın yok */
    v3.copy(gunes.position).project(kamera); const gor = v3.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(v3.x), Math.abs(v3.y)) - 1) * 1.6) : 0, guc = gor * (1 - gece) * gunes.material.uniforms.uA.value * (1 - .72 * Math.min(1, Math.max(0, (gunes.position.y / 320 - .12) / .07)));
    if (guc > .01) { isin.uniforms.tA.value = kat[1].texture; isin.uniforms.uS.value.set(v3.x * .5 + .5, v3.y * .5 + .5); isin.uniforms.uO.value = ana.width / ana.height; pas(isin, isn); }
    R.autoClear = false; for (let i = KAT - 1; i > 0; i--) { cikis.uniforms.tA.value = kat[i].texture; cikis.uniforms.uP.value.set(1 / kat[i].width, 1 / kat[i].height); pas(cikis, kat[i - 1]); } R.autoClear = oto;
    const u = son.uniforms; u.tA.value = ana.texture; u.tB.value = kat[0].texture; u.tI.value = isn.texture; u.uB.value = .07 + .05 * gece; u.uI.value = guc * .55; u.uR.value.copy(U.uGunR.value); u.uT.value = U.uT.value % 7; pas(son, null);
  }
  return { boyut, ciz, ayar: { ilk, son } };
}
