/* Filme la scène image par image. Chaque image est la moyenne de N passes légèrement décalées :
   bords nets, ombres douces, lumière du ciel et flou d'objectif. */
import { creerScene, FIN } from './scene.js';
import * as T from './three.min.js';
const V = (x,y,z) => new T.Vector3(x,y,z), frac = x => x - Math.floor(x);
/* Temps des passants, nuages et pluie : il repart en arrière pendant le rembobinage */
const temps = b => 40 + (b < 6 ? b*3.4 : b < 7 ? 20.4*(7-b) : (b-7)*3.4);

export async function creerFilm(canvas, w, h) {
  const S = creerScene(canvas, { reduit: false }); S.taille(w, h); await S.pret; S.renderer.toneMapping = T.NoToneMapping;
  const r = S.renderer, opt = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const passe = new T.WebGLRenderTarget(w, h, { ...opt, samples: 0 }), somme = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false }), miroir = new T.WebGLRenderTarget(w>>1, h>>1, opt);
  const q = [0,1].map(() => new T.WebGLRenderTarget(w>>2, h>>2, { ...opt, depthBuffer: false }));
  const camQ = new T.OrthographicCamera(-1,1,1,-1,0,1), plan = new T.Mesh(new T.PlaneGeometry(2,2)), sQ = new T.Scene(); plan.frustumCulled = false; sQ.add(plan);
  const filtre = (fs, u, extra = {}) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fs, ...extra });
  const ajoute = filtre('uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(12.))*k,1.);}', { t: { value: passe.texture }, k: { value: 1 } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true });
  const clair = filtre('uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.5,m),1.);}', { t: { value: somme.texture } });
  const flou = filtre('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);c+=texture2D(t,v+d*float(i)).rgb*g;s+=g;}gl_FragColor=vec4(c/s,1.);}', { t: { value: null }, d: { value: new T.Vector2() } });
  const fin = filtre(`uniform sampler2D t,b;uniform float g;
    vec3 neutre(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24;float n=1.-d*d/(p+d-.76);c*=n/p;float k=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),k);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.55;c=max(neutre(c*1.04),0.);
      vec2 e=v-.5;c*=1.-.32*smoothstep(.25,.95,dot(e,e)*2.);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
      c=mix(c,c*c*(3.-2.*c),.16);c+=(h(v*917.+g)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: { value: somme.texture }, b: { value: q[0].texture }, g: { value: 0 } });
  const tire = (m, cible) => { plan.material = m; r.setRenderTarget(cible); r.render(sQ, camQ); };
  const cM = S.cam.clone(), biais = new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1), Y0 = -.1, coupe = [new T.Plane(V(0,1,0), -Y0 - .03)], dir = V(0,0,1), haut = V(0,1,0);
  r.autoClear = true;

  return { FIN, S, etat: S.etat, async image(b, N = 12, pas = FIN/319) {
    r.setRenderTarget(somme); r.setClearColor(0, 1); r.clear();
    for (let i = 0; i < N; i++) {
      const a = frac((i+.5)*.7548776662), c = frac((i+.5)*.5698402910), e = frac((i+.5)*.6180339887), f = (i+.5)/N, ang = 2*Math.PI*e, R = Math.sqrt(f)*.045;
      const bi = Math.min(FIN, Math.max(0, b + (f-.5)*pas*(b > 6.12 && b < 6.92 ? .6 : 0))); /* flou de mouvement pendant le rembobinage seulement */
      S.lentille = { x: Math.cos(ang)*R, y: Math.sin(ang)*R };
      S.rendu(bi, temps(bi), 1);
      S.cam.setViewOffset(w, h, a-.5, S.W.dec + c-.5, w, h); S.cam.updateMatrixWorld();
      /* soleil élargi : bord d'ombre doux */
      const d = S.DIRV, t1 = V(d.z,0,-d.x).normalize(), t2 = V(0,0,0).crossVectors(d,t1), rs = Math.sqrt(a)*.03, as = 2*Math.PI*c;
      S.soleil.position.copy(d).addScaledVector(t1, Math.cos(as)*rs).addScaledVector(t2, Math.sin(as)*rs).normalize().multiplyScalar(60);
      /* voûte : direction du ciel tirée devant les façades */
      const y = .25 + .7*f, q1 = Math.sqrt(1-y*y), av = Math.PI*(.06 + .88*a);
      S.voute.position.set(Math.cos(av)*q1, y, Math.sin(av)*q1).multiplyScalar(60);
      /* reflet dans la route */
      S.scene.updateMatrixWorld(); S.cam.getWorldDirection(dir); cM.position.set(S.cam.position.x, 2*Y0-S.cam.position.y, S.cam.position.z);
      cM.up.copy(haut); cM.lookAt(cM.position.x+dir.x, cM.position.y-dir.y, cM.position.z+dir.z); cM.updateMatrixWorld(); cM.fov = S.cam.fov; cM.aspect = S.cam.aspect; cM.clearViewOffset(); cM.fov = Math.min(100, S.cam.fov*1.35); cM.updateProjectionMatrix();
      cM.matrixWorldInverse.copy(cM.matrixWorld).invert(); S.refl.m.value.copy(biais).multiply(cM.projectionMatrix).multiply(cM.matrixWorldInverse);
      S.mSol.visible = false; r.clippingPlanes = coupe; r.setRenderTarget(miroir); r.clear(); r.render(S.scene, cM); r.clippingPlanes = []; S.mSol.visible = true;
      S.refl.t.value = miroir.texture; S.refl.k.value = S.mouille; S.refl.j.value.set((c-.5)*.02, (e-.5)*.05);
      r.setRenderTarget(passe); r.clear(); r.render(S.scene, S.cam);
      ajoute.uniforms.k.value = 1/N; r.autoClear = false; tire(ajoute, somme); r.autoClear = true;
    }
    tire(clair, q[0]); flou.uniforms.t.value = q[0].texture; flou.uniforms.d.value.set(4/w*1.3,0); tire(flou, q[1]); flou.uniforms.t.value = q[1].texture; flou.uniforms.d.value.set(0,4/h*1.3); tire(flou, q[0]);
    fin.uniforms.g.value = b; tire(fin, null);
  } };
}
