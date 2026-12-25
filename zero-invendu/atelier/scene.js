/* Zéro Invendu : le boulevard en 3D filmé par film.js pour produire la vidéo de la page.
   Deux temps se croisent (voir montage.py) :
   — « b » (beat), la position dans l'histoire, de 0 (aube) à FIN : heure, lumière, commerçants, caisses, caméra ;
   — « t », la vie de la rue, en secondes : passants, clients, oiseaux, nuages, pluie.
   Tout est calculé à partir de ces deux nombres : on peut donc avancer et reculer librement. */
import * as T from './three.min.js';

export const FIN = 10.6;
const { sin, cos, PI, min, max, abs, floor, round } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const inv = (x, a, b) => clamp((x - a) / (b - a));
const ss = (x, a, b) => { const t = inv(x, a, b); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
let graine = 7; const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

/* ====== RÉGLAGES DE L'HISTOIRE ====== */
/* Les cinq commerces. trips1 = allers-retours sans prévision (deux caisses à chaque fois), trips2 = avec prévision (une caisse). */
const SHOPS = [
  { nom: 'BOULANGERIE',  store: '#2340ff', mur: '#e9d3ae', bois: '#1c2b8f', produit: 'baguettes',     demain: 84, trips1: 2, trips2: 0, pain: 'baguette' },
  { nom: 'PÂTISSERIE',   store: '#d9566b', mur: '#f1e4d6', bois: '#7d2536', produit: 'tartelettes',   demain: 36, trips1: 2, trips2: 1, pain: 'rond' },
  { nom: 'LE FOURNIL',   store: '#e0a02f', mur: '#d99a78', bois: '#5a3418', produit: 'miches',        demain: 48, trips1: 2, trips2: 0, pain: 'miche' },
  { nom: 'ÉPICERIE',     store: '#2f8f5b', mur: '#dfd9c8', bois: '#1d4f35', produit: 'paniers frais', demain: 22, trips1: 2, trips2: 1, pain: 'legume' },
  { nom: 'VIENNOISERIE', store: '#0c0e14', mur: '#c9d3e6', bois: '#23273a', produit: 'croissants',    demain: 60, trips1: 2, trips2: 0, pain: 'croissant' }
];
const PAR_CAISSE = 9, LOT1 = 2, LOT2 = 1; // pièces par caisse, caisses portées à chaque trajet
/* Heure affichée en fonction de b */
const HEURES = [[0,6.4],[.7,7.2],[1.7,10.5],[2.5,13.2],[3.2,17.4],[3.8,19.2],[5.4,21.2],[6,22.5],[7,6.6],[7.7,9.2],[8.6,15],[9.2,18.9],[9.9,21],[FIN,22.7]];
/* Hauteur du soleil dans le ciel, par heure */
const HAUTEUR = [[6,.02],[6.4,.1],[7.2,.22],[10,.9],[12,1.4],[15,.95],[17,.56],[18,.43],[18.8,.31],[19.5,.16],[20.5,-.05]];
const lire = (k, x) => { for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return mix(k[i-1][1], k[i][1], inv(x, k[i-1][0], k[i][0])); return k.at(-1)[1]; };
export const heure = b => lire(HEURES, b);

/* Couleurs du ciel et lumière, par heure : haut, milieu, horizon, soleil, force, ambiance */
const CIEL = [
  [5.5,'#141b3d','#3b3f74','#c9786a','#ff9a60', .2, .8],
  [6.4,'#2b3f8c','#8b7fb8','#ffb27a','#ffb070',2.0,1.3],
  [8.2,'#4a8be0','#a3c8f0','#ffe3c2','#ffe0b4',3.0,1.8],
  [12, '#2f7fe6','#86bdf5','#d6ebff','#fff6e6',3.5,2.1],
  [16.8,'#3f7fd6','#a9c6ea','#ffe0b0','#ffd9a0',3.2,1.8],
  [19.1,'#3a4a9a','#d0708a','#ff9a4a','#ff8038',3.2,1.3],
  [20.2,'#1c2358','#6b3f7c','#e8654a','#ff5a30', .9,1.0],
  [21.1,'#0a1030','#1c2350','#4a3560','#8fa4ff', .0, .8],
  [22.6,'#050817','#0d1433','#1f2a58','#8fa4ff', .55,.7]
].map(k => [k[0], ...k.slice(1, 5).map(c => new T.Color(c)), k[5], k[6]]);

/* Caméra : [b, position, cible] pour écran large ; pour téléphone la cible glisse d'une boutique à l'autre */
const V = (x, y, z) => new T.Vector3(x, y, z);
const CAM_L = [
  [0,   V(50,19,11),   V(-40,14,10.5)],
  [.45, V(33,8,11),    V(-30,8.5,10)],
  [.85, V(20,3.2,11.5),V(-14,5.6,7)],
  [1.25,V(9,3,15.5),   V(-6,4.2,0)],
  [1.8, V(-4.6,3.5,22),V(-4.4,4.5,0)],
  [3,   V(5,3.4,22.5), V(4.6,4.6,0)],
  [3.55,V(0,3.4,35),   V(1,8.2,0)],
  [4.2, V(-8,2.9,19.5),V(-6.5,3.4,0)],
  [5.3, V(8,2.5,17.5), V(6.5,3,0)],
  [6,   V(0,8,31),     V(0,5.4,0)],
  [6.6, V(-9,6,27),    V(-1,5,0)],
  [7.2, V(-6,4,21),    V(-5,4.9,0)],
  [8.6, V(6,4.2,21),   V(5,4.9,0)],
  [9.2, V(3,3.6,24),   V(1,4.6,0)],
  [9.9, V(0,3.6,30), V(0,5.2,0)],
  [FIN, V(0,5,42),     V(0,12.5,0)]
];
const CAM_P = [
  [0,   V(50,20,11),   V(-40,13,10.5)],
  [.45, V(33,8.5,11),  V(-30,8.5,10)],
  [.85, V(20,3.2,11.5),V(-14,5.6,7)],
  [1.25,V(9,3.2,15.5), V(-4,4.2,0)],
  [1.8, V(-6,3.8,23),  V(-6.4,4.4,0)],
  [3,   V(6,3.8,23),   V(6.4,4.4,0)],
  [3.55,V(1,3.4,33),   V(1,7,0)],
  [4.2, V(-12,2.8,19), V(-12,3.3,0)],
  [5.3, V(12,2.6,19),  V(12,3.2,0)],
  [6,   V(0,8,33),     V(0,5.4,0)],
  [6.6, V(-6,5,28),    V(-6.4,5,0)],
  [7.2, V(-12.4,4,21), V(-12.8,4.8,0)],
  [8.6, V(6,4,21),     V(6.4,4.8,0)],
  [9.2, V(12,3.6,23),  V(12.4,4.4,0)],
  [9.9, V(-6,3.6,27),  V(-6.4,4.6,0)],
  [FIN, V(0,5,42),     V(0,11,0)]
];

/* ====== FABRIQUE DE GÉOMÉTRIES : tout ce qui ne bouge pas est fondu en un seul objet ====== */
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = V(0,0,0), _s = V(1,1,1), _c = new T.Color(), _n = new T.Matrix3(), _v = V(0,0,0);
const G = {
  box: new T.BoxGeometry(1,1,1).toNonIndexed(),
  cyl: new T.CylinderGeometry(1,1,1,28).toNonIndexed(),
  cone: new T.CylinderGeometry(.72,1,1,28).toNonIndexed(),
  sph: new T.IcosahedronGeometry(1,4),
  ico: new T.IcosahedronGeometry(1,3),
  plan: new T.PlaneGeometry(1,1).toNonIndexed(),
  cap: new T.CapsuleGeometry(.5,1.6,8,16).toNonIndexed(),
  arc: new T.TorusGeometry(.6,.3,12,22,PI*1.15).toNonIndexed(),
  oct: new T.IcosahedronGeometry(1,0),
  grille: new T.PlaneGeometry(1,1,8,5).toNonIndexed(),
  toit: new T.CylinderGeometry(.4,.7071,1,4,1).rotateY(PI/4).toNonIndexed(),
  profil: (() => { const p = [], n = []; const q = (a,b,c,d,N) => { for (const v of [a,b,c,a,c,d]) { p.push(...v); n.push(...N); } }, h = .5; /* boîte réduite à sa face avant et ses deux côtés */
    q([-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h],[0,0,1]); q([h,-h,h],[h,-h,-h],[h,h,-h],[h,h,h],[1,0,0]); q([-h,-h,-h],[-h,-h,h],[-h,h,h],[-h,h,-h],[-1,0,0]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p,3)); g.setAttribute('normal', new T.Float32BufferAttribute(n,3)); return g; })()
};
/* réunit les sommets identiques : trois à cinq fois moins de calculs */
function soude(g) {
  const at = Object.entries(g.attributes), n = g.attributes.position.count, vus = new Map(), garde = [], idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) { let k = ''; for (const [, a] of at) for (let j = 0; j < a.itemSize; j++) k += round(a.array[i*a.itemSize+j]*2e3) + ','; let v = vus.get(k); if (v === undefined) { vus.set(k, v = garde.length); garde.push(i); } idx[i] = v; }
  const h = new T.BufferGeometry(); for (const [nom, a] of at) { const t = new Float32Array(garde.length*a.itemSize); garde.forEach((i, v) => { for (let j = 0; j < a.itemSize; j++) t[v*a.itemSize+j] = a.array[i*a.itemSize+j]; }); h.setAttribute(nom, new T.BufferAttribute(t, a.itemSize)); }
  h.setIndex(new T.BufferAttribute(idx, 1)); return h;
}
class Lot {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, base, var_ = .03) {
    _m.compose(_p.set(x,y,z), _q.setFromEuler(_e.set(rx,ry,rz)), _s.set(sx,sy,sz));
    if (base) _m.premultiply(base);
    _n.getNormalMatrix(_m); _c.set(col).multiplyScalar(1 + (rnd() - .5) * 2 * var_);
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x,_v.y,_v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x,_v.y,_v.z);
      this.c.push(_c.r,_c.g,_c.b);
    }
    return this;
  }
  box(x,y,z,sx,sy,sz,col,o={}) { return this.add(G.box,x,y,z,sx,sy,sz,col,o.rx,o.ry,o.rz,o.base,o.v); }
  pro(x,y,z,sx,sy,sz,col,base) { return this.add(G.profil,x,y,z,sx,sy,sz,col,0,0,0,base); }
  /* lueur : lumière du soir reçue par chaque sommet (vitrines, réverbères), calculée une fois pour toutes */
  geo(lueur) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n,3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c,3));
    const n = this.p.length/3, l = new Float32Array(n*2);
    if (Array.isArray(lueur)) for (let i = 0; i < n; i++) { l[i*2] = lueur[0]; l[i*2+1] = lueur[1]; }
    else if (lueur) for (let i = 0; i < n; i++) lueur(this.p, this.n, i*3, l, i*2);
    g.setAttribute('lueur', new T.BufferAttribute(l,2)); return soude(g);
  }
  /* découpe en tranches selon x : la caméra et les ombres ne calculent que les tranches utiles */
  tranches(pas = 9) {
    const m = new Map(); for (let i = 0; i < this.p.length; i += 9) { const k = floor((this.p[i] + this.p[i+3] + this.p[i+6])/3/pas); let l = m.get(k); if (!l) m.set(k, l = new Lot());
      for (const c of ['p','n','c']) for (let j = 0; j < 9; j++) l[c].push(this[c][i+j]); }
    return [...m.values()];
  }
}

/* ====== CONSTRUCTION ====== */
const LARG = 6.4, TROTTOIR = 5, AXE = 11;         // façades à z=0, trottoir jusqu'à 5, axe du boulevard à 11
const sx = i => (i - 2) * LARG;                    // centre de la boutique i

export function creerScene(canvas, { reduit = false } = {}) {
  /* Sans carte graphique, le navigateur dessine tout avec le processeur : on vise tout de suite plus léger. */
  const logiciel = (() => { try { const g = document.createElement('canvas').getContext('webgl'), i = g.getExtension('WEBGL_debug_renderer_info'), n = i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch { return false; } })();
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  const mobile = false;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; /* recalculées seulement quand le soleil a bougé */
  const scene = new T.Scene();
  scene.fog = new T.Fog('#ffffff', 45, 330);
  const cam = new T.PerspectiveCamera(40, 1, .3, 900);

  const mat = new T.MeshLambertMaterial({ vertexColors: true }), uSoir = { value: new T.Vector2() };
  mat.onBeforeCompile = p => { p.uniforms.uSoir = uSoir;
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lueur;varying float vL;uniform vec2 uSoir;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=dot(lueur,uSoir);');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.47,.13)*vL;'); };
  const ombre = new Lot(); /* volumes simples qui projettent les ombres à la place du décor détaillé */
  const fixe = new Lot(), gauche = new Lot(), droite = new Lot(), lotDe = x => x < -21 ? gauche : x > 17 ? droite : fixe, etage = [new Lot(), new Lot(), new Lot()], enFace = new Lot(), enFaceVitres = new Lot();

  /* --- Sol : trottoirs, route, voie de tram engazonnée --- */
  const sol = new Lot();
  sol.box(0,-.3,0, 260,.6,TROTTOIR*2,'#c9c3b8',{v:0}).box(0,-.3,AXE*2, 260,.6,TROTTOIR*2,'#c9c3b8',{v:0});
  sol.box(0,-.45,AXE, 260,.6,12.2,'#5d626e',{v:0});
  for (let k = 0; k < 92; k++) sol.box(-130 + (k+.5)*260/92,-.4,AXE, 260/92,.6,5, k % 2 ? '#6c9a52' : '#76a55b',{v:0}); /* pelouse tondue en bandes */
  for (let x = -128; x < 130; x += 4.2) for (const z of [5.75, AXE*2-5.75]) sol.box(x,-.445,z, 1.9,.6,.1,'#c9cdd6',{v:0}); /* marquage de la chaussée */
  for (const z of [TROTTOIR, AXE*2-TROTTOIR]) sol.box(0,-.28,z, 260,.6,.28,'#eae6dc',{v:0});
  for (const z of [-1.6,-.7,.7,1.6]) sol.box(0,-.38,AXE+z, 260,.6,.09,'#d5d9e2',{v:0});
  for (let x = -128; x < 130; x += 1.6) for (const z of [2.6, AXE*2-2.6]) sol.box(x,-.299,z, .035,.6,4.6,'#b3ada2',{v:0});
  for (let i = 0; i < 9; i++) sol.box(-19.5,-.44,5.7+i*1.32, 3,.6,.62,'#f4f4f4',{v:0});
  const refl = { t: { value: null }, m: { value: new T.Matrix4() }, k: { value: 0 }, j: { value: new T.Vector2() } };
  const matSol = new T.MeshLambertMaterial({ vertexColors: true }); matSol.customProgramCacheKey = () => 'sol';
  matSol.onBeforeCompile = p => { Object.assign(p.uniforms, { rT: refl.t, rM: refl.m, rK: refl.k, rJ: refl.j });
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 rM;varying vec4 rP;varying vec3 rW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrW=(modelMatrix*vec4(position,1.)).xyz;rP=rM*vec4(rW,1.);');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rT;uniform float rK;uniform vec2 rJ;varying vec4 rP;varying vec3 rW;')
      .replace('#include <opaque_fragment>', 'vec3 vd=normalize(cameraPosition-rW);float fr=.18+.82*pow(1.-clamp(vd.y,0.,1.),4.);vec2 ru=rP.xy/rP.w+rJ*vec2(.35,1.);float route=smoothstep(4.9,5.2,rW.z),herbe=smoothstep(8.3,8.6,rW.z)*(1.-smoothstep(13.4,13.7,rW.z));vec3 rc=texture2D(rT,ru).rgb;outgoingLight=mix(outgoingLight,rc,clamp(fr*rK*mix(.45,1.,route)*(1.-herbe*.85),0.,.8));\n#include <opaque_fragment>'); };
  const mSol = new T.Mesh(sol.geo(), matSol); mSol.receiveShadow = true; scene.add(mSol);

  const cheminees = [];
  /* --- Un immeuble : étages, volets, balcons, corniche, toit --- */
  function immeuble(lot, vitres, x, w, etages, mur, volet, base, simple) {
    const y0 = 4, H = 2.75, h = etages * H, o = { base };
    lot.add(G.grille, x, y0 + h/2, 0, w, h, 1, mur, 0,0,0, base, 0).box(x, y0 + h/2, -4.02, w, h, 8, mur, o);
    if (!base) ombre.box(x, (y0+h)/2 + .8, -4.3, w, y0 + h + 1.6, 7.6, '#fff').box(x, y0 + h + .1, .1, w, .3, .5, '#fff');
    lot.pro(x, y0 + .06, .08, w, .22, .36, '#efe8da', base).box(x, y0 + h + .1, .12, w + .1, .34, .6, '#efe8da', o);
    const n = max(2, round(w / 2.1));
    for (let e = 0; e < etages; e++) for (let k = 0; k < n; k++) {
      const wx = x - w/2 + (k + .5) * w / n, wy = y0 + e * H + 1.45;
      lot.pro(wx, wy, .03, 1.16, 1.86, .1, '#f3eee3', base);
      const lv = Array.isArray(vitres) ? vitres[floor(rnd()*3)] : vitres;
      lv.add(G.plan, wx, wy, .09, .94, 1.64, 1, '#ffffff', 0,0,0, base, .12);
      lot.pro(wx - .84, wy, .09, .46, 1.78, .08, volet, base).pro(wx + .84, wy, .09, .46, 1.78, .08, volet, base);
      if (!simple) lot.add(G.plan, wx, wy, .12, .06, 1.64, 1, '#f3eee3', 0,0,0, base).add(G.plan, wx, wy + .25, .12, .94, .05, 1, '#f3eee3', 0,0,0, base);
      if (e === 0 || (e === 1 && w > 6 && k % 2)) {
        lot.box(wx, wy - .98, .36, 1.7, .1, .6, '#d9d2c4', o).pro(wx, wy - .3, .63, 1.7, .06, .05, '#23273a', base);
        const nr = simple ? 4 : 8; for (let r = 0; r < nr; r++) lot.pro(wx - .8 + r * 1.61/(nr-1), wy - .62, .63, .035, .62, .035, '#23273a', base);
        if (!simple && rnd() < .55) for (let f = 0; f < 11; f++) lot.add(G.oct, wx - .68 + f * .136, wy - .78 + rnd()*.16, .5 + rnd()*.1, .11,.11,.11, ['#5c8f45','#d9566b','#5c8f45','#6f9f4f','#f3dfb0'][f%5], 0,rnd()*3,0, base);
      }
    }
    /* toit d'ardoise, lucarnes, cheminées */
    lot.add(G.box, x, y0 + h + .95, -1.25, w, .2, 2.7, '#59617a', .75,0,0, base).box(x, y0 + h + .95, -4.6, w, 1.9, 5.4, '#59617a', o);
    for (let k = 0; k < 2; k++) { const lx = x + (k ? 1 : -1) * w * .24; lot.box(lx, y0+h+1.05, -.75, 1.1, 1.3, 1.5, '#efe8da', o).box(lx, y0+h+1.78, -.75, 1.36, .14, 1.8, '#454c63', o);
      (Array.isArray(vitres) ? vitres[k] : vitres).add(G.plan, lx, y0+h+1.08, .015, .72,.92,1,'#ffffff',0,0,0,base); }
    lot.box(x + w*.36, y0+h+2.4, -3.4, .9, 1.7, .7, '#b9735a', o).box(x+w*.36-.2, y0+h+3.4, -3.4, .22,.4,.22,'#8c4f3c',o).box(x+w*.36+.2, y0+h+3.4, -3.4, .22,.4,.22,'#8c4f3c',o);
    if (!base) cheminees.push([x + w*.36 - .2, y0+h+3.65, -3.4]);
  }

  /* --- Store rayé --- */
  function store(lot, x, w, col, base, y = 2.84) {
    const n = round(w / .42); if (!base) ombre.add(G.box, x, y, .85, w, .06, 1.75, '#fff', .33);
    for (let k = 0; k < n; k++) { const c = k % 2 ? '#fbf7ee' : col, px = x - w/2 + (k+.5)*w/n;
      lot.add(G.box, px, y, .85, w/n, .06, 1.75, c, .33,0,0, base, 0).add(G.plan, px, y - .42, 1.7, w/n, .3, 1, c, 0,0,0, base, 0); }
  }

  /* --- Les cinq commerces --- */
  const interieur = new Lot(), boutiques = [], enseignes = [];
  const murs = ['#e9d3ae','#e7b79a','#f1e4d6','#cfd6c0','#d99a78','#dfd9c8'], volets = ['#7f94a8','#5e7f74','#94644f','#6b7390'];
  SHOPS.forEach((S, i) => {
    const x = sx(i), w = LARG;
    immeuble(fixe, etage, x, w - .06, [1,2,1,2,1][i], S.mur, volets[i % 4]);
    /* devanture : piliers, bandeau, soubassement ; porte à gauche, vitrine à droite */
    fixe.box(x - w/2 + .22, 2, -.1, .44, 4, .5, S.bois).box(x + w/2 - .22, 2, -.1, .44, 4, .5, S.bois);
    fixe.box(x, 3.55, -.02, w, .9, .5, S.bois).box(x - .95, 1.5, -.08, .2, 3, .34, S.bois);
    fixe.box(x + .98, .32, -.08, 3.8, .64, .34, S.bois).box(x + 1.0, .68, .02, 3.8, .08, .5, '#efe8da');
    fixe.box(x + 1, 1.8, -.05, .07, 2.3, .1, S.bois);
    store(fixe, x, w - .3, S.store);
    /* intérieur éclairé : murs, étagères, comptoir */
    interieur.box(x, 1.6, -3.1, w, 3.3, .1, '#ffdca0',{v:0}).box(x - w/2 + .06, 1.6, -1.6, .1, 3.3, 3, '#f0b871').box(x + w/2 - .06, 1.6, -1.6, .1, 3.3, 3, '#f0b871');
    interieur.box(x, .02, -1.6, w, .05, 3, '#b77b48').box(x, 3.06, -1.6, w, .05, 3, '#ffe9c4');
    for (const y of [1.15,1.75,2.35]) interieur.box(x + 1, y, -2.75, 3.6, .06, .55, '#8a5427');
    interieur.box(x + 1, .72, -.62, 3.6, .06, .9, '#a56a37').box(x + 1, .36, -1.02, 3.6, .72, .08, '#a56a37');
    for (let k = 0; k < 3; k++) interieur.add(G.sph, x - .2 + k * 1.25, 2.72, -.9, .13,.13,.13, '#fff6d8',0,0,0,null,0);
    /* enseigne */
    const ens = new T.Mesh(new T.PlaneGeometry(4.9, .58), new T.MeshBasicMaterial({ transparent: true }));
    ens.position.set(x, 3.6, .245); scene.add(ens); enseignes.push(ens);
    /* rideau métallique */
    const rl = new Lot(); for (let k = 0; k < 14; k++) rl.box(0, -(k+.5)/14, 0, w - .9, 1/14*.86, .06, k % 2 ? '#a4abb9' : '#959dac', { v: 0 });
    const rideau = new T.Mesh(rl.geo([.1,.12]), mat); rideau.position.set(x, 3.05, .02); rideau.receiveShadow = true; rideau.castShadow = true; scene.add(rideau);
    boutiques.push({ x, rideau });
  });

  /* --- Voisins, de part et d'autre, et le côté d'en face --- */
  const retourne = new T.Matrix4().makeRotationY(PI).setPosition(0, 0, AXE * 2);
  function suite(lot, vit, x0, x1, base) {
    let x = x0; while (x < x1) { const w = 5.6 + rnd() * 3.4, c = murs[floor(rnd()*6)], b = ['#23273a','#1d4f35','#7d2536','#1c2b8f'][floor(rnd()*4)];
      immeuble(lot, vit, x + w/2, w - .05, 1 + floor(rnd()*2.2), c, volets[floor(rnd()*4)], base, true);
      lot.box(x + w/2, 2, -.3, w, 4, .5, b, { base }).box(x + w/2, 1.65, 0, w - 1.4, 2.3, .12, '#c8d6e6', { base });
      if (rnd() < .65) store(lot, x + w/2, w - .6, SHOPS[floor(rnd()*5)].store, base);
      x += w; }
  }
  suite(gauche, etage, -75, -21.5); suite(droite, etage, LARG*2.5, 52);
  suite(enFace, enFaceVitres, -36, 74, retourne);

  /* --- Arbres et lampadaires --- */
  const lampes = [];
  function arbre(lot, x, z, s = 1, t = 0) { /* t : hauteur de tronc en plus, pour laisser voir l'enseigne */
    if (lot !== enFace) ombre.box(x, 1.7*s + t/2, z, .2, 3.4*s + t, .2, '#fff').add(G.ico, x, 4.2*s + t, z, 1.25*s, 1.2*s, 1.2*s, '#fff');
    lot.add(G.cyl, x, 1.7*s + t/2, z, .12*s, 3.4*s + t, .12*s, '#7a5a42').box(x, .03, z, 1.3, .06, 1.3, '#8a7f70');
    for (let k = 0; k < 64; k++) { const y = 1 - 2*(k+.5)/64, q = Math.sqrt(1-y*y), an = k*2.39996, R = 1.05 + rnd()*.25, bb = .27 + rnd()*.17;
      lot.add(G.oct2 ||= new T.IcosahedronGeometry(1,1), x + cos(an)*q*R*s, (4.25 + y*1.12)*s + t, z + sin(an)*q*R*s, bb*s, bb*s*.85, bb*s, ['#5f8f45','#6f9f4f','#547f3f','#7fae58'][floor(rnd()*4)], rnd()*3, rnd()*3, 0, null, .1); }
    lot.add(G.ico, x, 4.25*s + t, z, 1.02*s, 1.05*s, 1.02*s, '#4a7238');
  }
  function lampadaire(lot, x, z, d) {
    lot.add(G.cyl, x, 2.3, z, .06, 4.6, .06, '#23273a').add(G.cyl, x, .25, z, .13, .5, .13, '#23273a').box(x, 4.6, z + d*.4, .06, .06, .85, '#23273a').add(G.cone, x, 4.5, z + d*.8, .27, .22, .27, '#23273a');
    lampes.push(V(x, 4.34, z + d*.8));
  }
  for (const x of [-LARG*.5-LARG, LARG*1.5]) arbre(fixe, x, 4.1, .9, 1.9);
  for (const x of [-LARG*2.5, -LARG*.5, LARG*.5, LARG*2.5]) lampadaire(fixe, x, 4.2, 1);
  for (let x = -72; x < -20; x += 9) { arbre(lotDe(x), x, 4.1, 1.05); if (x < -24) lampadaire(lotDe(x + 4.5), x + 4.5, 4.2, 1); }
  for (let x = 23; x < 52; x += 9) arbre(lotDe(x), x, 4.1, 1.05);
  for (let x = -70; x < 40; x += 9) { arbre(enFace, x, AXE*2 - 4.1, 1.05); if (x > -40) lampadaire(enFace, x + 4.5, AXE*2 - 4.2, -1); }
  /* bancs et vélos */
  for (const x of [-23.6, 18.8]) fixe.box(x, .48, 3.6, 1.8, .08, .5, '#a56a37').box(x, .85, 3.86, 1.8, .4, .06, '#a56a37').box(x-.7,.22,3.6,.08,.44,.44,'#23273a').box(x+.7,.22,3.6,.08,.44,.44,'#23273a');

  /* lumière du soir : [vitrines, réverbères] */
  const sources = [...SHOPS.map((_, i) => [sx(i) + .6, 2.3, 1.5, 0, 9, 11]), ...lampes.map(l => [l.x, l.y - .15, l.z, 1, 7, 9])];
  const eclaire = (P, N, i, l, j) => { for (const [x,y,z,c,f,R] of sources) { const dx = x-P[i], dy = y-P[i+1], dz = z-P[i+2]; if (abs(dx) > R || abs(dz) > R) continue; const d = max(.5, Math.hypot(dx,dy,dz)); if (d > R) continue; const k = (dx*N[i]+dy*N[i+1]+dz*N[i+2])/d; if (k > 0) l[j+c] += f*k*Math.pow(d,-1.6)*(1-(d/R)**4)**2; } };
  const M = (lot, m, recoit) => { if (lot.p.length > 90000) { const g = new T.Group(); lot.tranches().forEach(l => g.add(M(l, m, recoit))); scene.add(g); return g; } const o = new T.Mesh(lot.geo(m === mat ? eclaire : null), m); o.receiveShadow = !!recoit; o.castShadow = !!recoit; o.matrixAutoUpdate = false; scene.add(o); return o; };
  M(fixe, mat, true); M(gauche, mat, true); M(droite, mat, true);
  const mFace = M(enFace, mat, false);
  const vitreMat = [0,1,2].map(() => new T.MeshBasicMaterial({ vertexColors: true }));
  etage.forEach((l, i) => M(l, vitreMat[i]));
  const mFaceV = M(enFaceVitres, vitreMat[1]);
  const intMat = new T.MeshBasicMaterial({ vertexColors: true }); M(interieur, intMat);

  /* --- Montagnes autour de Grenoble --- */
  const mont = (() => {
    const p = [], c = [], roche = new T.Color('#5f7396'), foret = new T.Color('#46645c'), neige = new T.Color('#f4f7ff');
    const N = 150, R = 7, h = [];
    for (let j = 0; j <= R; j++) { h.push([]); for (let i = 0; i <= N; i++) { const a = (i % N) / N * PI * 2, k = j / R;
      const crete = 40 + 16*sin(a*3+1) + 12*sin(a*7+.4) + 9*sin(a*13+2) + 7*sin(a*29) + (i % 2 ? 5 : -5);
      const r = 175 + k * 95 + sin(a*11 + j*2) * 6, y = -3 + crete * Math.pow(k, 1.25) * (1 + .16 * sin(a*23 + j*1.7));
      h[j].push([cos(a)*r, y*1.12, sin(a)*r + 10]); } }
    const tri = (A,B,C) => { const y = (A[1]+B[1]+C[1])/3, col = y > 35 ? neige : y > 16 ? roche : foret; for (const P of [A,B,C]) { p.push(...P); c.push(col.r,col.g,col.b); } };
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { tri(h[j][i],h[j+1][i],h[j][i+1]); tri(h[j][i+1],h[j+1][i],h[j+1][i+1]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p,3)); g.setAttribute('color', new T.Float32BufferAttribute(c,3)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); scene.add(m); return m;
  })();

  /* --- La ville autour, vue d'en haut à l'ouverture ; la Bastille et ses bulles --- */
  const plaine = new T.Mesh(new T.PlaneGeometry(900,900).rotateX(-PI/2), new T.MeshLambertMaterial({ color: '#8f9384' })); plaine.position.y = -.75; scene.add(plaine);
  const ville = new Lot(), villeV = new Lot(), villeF = new Lot(), villeFV = new Lot();
  { const g0 = graine, tuiles = ['#59617a','#59617a','#6a6f86','#a5644c','#b9735a','#8c4f3c'];
    for (const [lot, vit, z0, dz] of [[ville, villeV, -17, -1], [villeF, villeFV, AXE*2 + 17, 1]]) for (let l = 0; l < 11; l++) for (let x = -165 + rnd()*6; x < 62; x += 9.5 + rnd()*4) {
      const z = z0 + dz*l*11.5 + rnd()*2.5, w = 7 + rnd()*3, d = 7 + rnd()*2.4, h = 5 + rnd()*3.6, toit = tuiles[floor(rnd()*6)];
      if (l > 1 && rnd() < .16) { for (let k = 0; k < 4; k++) lot.add(G.ico, x + (k%2)*4, 2.6 + rnd(), z + floor(k/2)*4, 2.1 + rnd(), 2.3 + rnd(), 2.1 + rnd(), ['#5f8f45','#547f3f','#6f9f4f'][k%3], 0, rnd()*3, 0, null, .1); continue; }
      lot.box(x, h/2 - .6, z, w, h, d, murs[floor(rnd()*6)]).box(x, h - .5, z, w + .5, .25, d + .5, '#efe8da').add(G.toit, x, h + .7, z, w + .3, 2.3, d + .3, toit).box(x + w*.22, h + 1.8, z - d*.12, .7, 1.6, .6, '#a5644c');
      for (let e = 0; e < floor((h - 1.2)/2.3); e++) for (let k = 0; k < 3; k++) if (rnd() < .62) vit.add(G.plan, x + w/2 + .03, 1.5 + e*2.3, z + (k-1)*d*.29, .85, 1.35, 1, '#ffffff', 0, PI/2, 0, null, .15);
    }
    graine = g0; }
  const bastille = new Lot(), hx = -150, hz = -50, hy = 41;
  { const c = new T.Color(), n = 15, R = 6, P = (j, i) => { const a = (i%n)/n*PI*2, k = j/R, f = 1 + .16*sin(a*3+1) + .1*sin(a*7+j) ; return V(hx + cos(a)*(52*(1-k) + 9)*f, -2 + hy*Math.pow(k,.82) + (j < R ? 1.4*sin(a*5+j*2) : 0), hz + sin(a)*(44*(1-k) + 7)*f); };
    const tri = (A, B, C, col) => { const N = V(0,0,0).crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize(); c.set(col); for (const v of [A,B,C]) { bastille.p.push(v.x,v.y,v.z); bastille.n.push(N.x,N.y,N.z); bastille.c.push(c.r,c.g,c.b); } };
    for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const v = ['#4f7a4a','#587f4c','#466f45','#6b8558'][(i*7+j*3)%4]; tri(P(j,i), P(j+1,i), P(j,i+1), v); tri(P(j,i+1), P(j+1,i), P(j+1,i+1), j > 3 ? '#a59d8c' : v); }
    const T0 = hy - 2; for (let i = 0; i < n; i++) tri(V(hx,T0+.4,hz), P(R,i+1), P(R,i), '#8d9a6c');
    bastille.box(hx+4,T0+1.8,hz, 13,3.6,9,'#d6c8a8').box(hx+4,T0+3.8,hz, 13.8,.5,9.8,'#b9a883').box(hx-3,T0+3,hz-3, 6,6,5,'#cbbb98').box(hx+10,T0+1.2,hz+3, 5,2.6,6,'#d6c8a8').add(G.cyl,hx-3,T0+9,hz-3,.12,6,.12,'#f4f4f4').box(hx-1.6,T0+11,hz-3,2.8,1.7,.08,'#2340ff',{v:0}); }
  const gareB = V(-98,8,-3), gareH = V(hx+13,hy+1.4,hz+5), bulles = [], cable = new Lot();
  { const d = gareH.clone().sub(gareB), L = d.length(), m = gareB.clone().add(gareH).multiplyScalar(.5), q = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0), d.clone().normalize())).setPosition(m);
    for (const e of [-1.3,1.3]) cable.add(G.cyl, e, 0, 0, .07, L, .07, '#3a4157', 0,0,0, q, 0); cable.box(gareB.x,3,gareB.z, 7,8,7,'#eef1fa').box(gareB.x,7.2,gareB.z, 8,.7,8,'#2340ff');
    for (let s = 0; s < 2; s++) for (let k = 0; k < 5; k++) { const l = new Lot().add(G.sph,0,-2.6,0,2.2,2.2,2.2,'#d6ecfa',0,0,0,null,0).add(G.cyl,0,-2.6,0,2.26,.5,2.26,'#e2702f',0,0,0,null,0).add(G.cyl,0,-2.6,0,2.26,.36,2.26,'#e2702f',0,0,PI/2,null,0).box(0,-.2,0,.2,1.2,.2,'#23273a'); const o = new T.Mesh(l.geo([0,.25]), mat); scene.add(o); bulles.push({ o, s, k }); } }

  /* --- Ciel : dégradé, soleil, lune, étoiles --- */
  const uC = { haut:{value:new T.Color()}, mil:{value:new T.Color()}, hor:{value:new T.Color()}, sol:{value:new T.Color()}, dir:{value:V(0,1,0)}, lune:{value:V(-.16,.375,-1).normalize()}, nuit:{value:0}, gris:{value:0}, vis:{value:1} };
  const ciel = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ uniforms: uC, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',
    fragmentShader: `varying vec3 d;uniform vec3 haut,mil,hor,sol,dir,lune;uniform float nuit,gris,vis;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,mil,smoothstep(.0,.34,y));c=mix(c,haut,smoothstep(.28,.85,y));
      float a=dot(n,dir);c+=sol*vis*(.42*pow(max(a,0.),14.)+.35*pow(max(a,0.),90.));c=mix(c,vec3(dot(c,vec3(.33)))*.86,gris*.75);
      c=mix(c,mix(sol,vec3(1.,.97,.86),.62),smoothstep(.99795,.9983,a)*vis*(1.-gris));
      if(nuit>.01){vec3 g=floor(n*380.);float s=step(.9982,h(g))*smoothstep(.1,.4,y);c+=s*nuit*(.45+.55*h(g+3.));}
      float l=dot(n,lune);float cr=smoothstep(.99905,.99925,l)*(1.-smoothstep(.99905,.9994,dot(n,normalize(lune+vec3(.016,.012,0.)))));c+=vec3(.95,.96,1.)*cr*nuit+vec3(.3,.36,.6)*pow(max(l,0.),160.)*nuit*.5;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` })); ciel.renderOrder = 5; /* après le décor : seuls les pixels de ciel visibles sont calculés */ ciel.frustumCulled = false; scene.add(ciel);

  /* --- Nuages --- */
  const nuages = new T.Group(), nuMat = new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .95, fog: false });
  for (let k = 0; k < 9; k++) { const l = new Lot(); for (let j = 0; j < 6; j++) l.add(G.ico, (j-2.5)*4.2, rnd()*2.4, rnd()*3, 3.4+rnd()*2.6, 2+rnd()*1.7, 3, '#ffffff');
    const m = new T.Mesh(l.geo(), nuMat); m.userData = { x: (k/9)*300-150, v: .5+rnd()*.7 }; m.position.set(0, 62+rnd()*34, -125-rnd()*30); nuages.add(m); }
  scene.add(nuages);

  M(ville, mat); M(villeV, vitreMat[1]); M(bastille, mat); M(cable, mat); const mVille = [M(villeF, mat), M(villeFV, vitreMat[1])];

  /* --- Lumières --- */
  const hemi = new T.HemisphereLight('#ffffff', '#b9a68c', 2); scene.add(hemi);
  const soleil = new T.DirectionalLight('#ffffff', 3); soleil.castShadow = true;
  soleil.shadow.mapSize.setScalar(3072); Object.assign(soleil.shadow.camera, { left:-30, right:30, top:24, bottom:-20, near:1, far:130 }); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .05;
  scene.add(soleil, soleil.target);
  const voute = new T.DirectionalLight('#ffffff', 1); voute.castShadow = true; voute.shadow.mapSize.setScalar(1024); Object.assign(voute.shadow.camera, { left:-30, right:30, top:24, bottom:-20, near:1, far:130 }); voute.shadow.bias = -.0012; voute.shadow.normalBias = .07; scene.add(voute, voute.target);
  let soleilVu = -9;

  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64,64,0,64,64,64);
    r.addColorStop(0,'rgba(255,214,150,1)'); r.addColorStop(.25,'rgba(255,190,110,.42)'); r.addColorStop(1,'rgba(255,170,90,0)'); g.fillStyle = r; g.fillRect(0,0,128,128); return new T.CanvasTexture(c); })();
  const haloMat = new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const flaqueMat = new T.MeshBasicMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const halosFace = new T.Group(), lueurs = new T.Group(); lueurs.add(halosFace); scene.add(lueurs);
  const flaqueG = new T.PlaneGeometry(1,1).rotateX(-PI/2);
  for (const L of lampes) { const cible = L.z > AXE ? halosFace : lueurs; const s = new T.Sprite(haloMat); s.position.copy(L); s.scale.setScalar(2.3); cible.add(s);
    const f = new T.Mesh(flaqueG, flaqueMat); f.position.set(L.x, .035, L.z); f.scale.set(7,1,4.6); cible.add(f); }
  SHOPS.forEach((_, i) => { const f = new T.Mesh(flaqueG, flaqueMat); f.position.set(sx(i)+.4, .03, 2.1); f.scale.set(9,1,6); lueurs.add(f); });

  /* --- Pains en vitrine : ils partent au fil de la journée --- */
  const TEINTE = { baguette:'#d08a3c', rond:'#e6a0a8', miche:'#b06a30', legume:'#6fa04a', croissant:'#dc9a45' };
  const gPain = { baguette: new T.CapsuleGeometry(.5,3.6,5,12).rotateZ(PI/2).scale(.13,.13,.13), rond: new T.CylinderGeometry(.13,.1,.1,10), miche: new T.SphereGeometry(.17,18,12).scale(1.15,.72,1), legume: new T.IcosahedronGeometry(.13,1), croissant: new T.TorusGeometry(.12,.062,6,8,PI*1.15).rotateX(-PI/2) };
  const vitrines = SHOPS.map((S, i) => {
    const pos = []; for (const [y,z,n] of [[.86,-.45,11],[.86,-.8,11],[1.28,-2.6,10],[1.88,-2.6,10],[2.48,-2.6,10]]) for (let k = 0; k < n; k++) pos.push([sx(i) - .68 + k * 3.36/(n-1), y, z + (rnd()-.5)*.1]);
    for (let k = pos.length - 1; k > 0; k--) { const j = floor(rnd()*(k+1)); [pos[k],pos[j]] = [pos[j],pos[k]]; }
    const im = new T.InstancedMesh(gPain[S.pain], new T.MeshBasicMaterial({ color: '#ffffff' }), pos.length);
    pos.forEach((p, k) => { im.setMatrixAt(k, _m.compose(_p.set(...p), _q.setFromEuler(_e.set(0,(rnd()-.5)*.7 + (S.pain==='baguette' ? PI/2*.75 : 0),0)), _s.set(1,1,1)));
      im.setColorAt(k, _c.set(S.pain==='legume' ? ['#6fa04a','#e2702f','#c93a36','#f0c04a'][k%4] : S.pain==='rond' ? ['#e6a0a8','#d9566b','#f0d9a0'][k%3] : TEINTE[S.pain]).multiplyScalar(.85+rnd()*.25)); });
    im.frustumCulled = false; scene.add(im); im.userData.n = pos.length; return im;
  });

  /* --- Caisses d'invendus, poubelles --- */
  function caisse(S) {
    const l = new Lot(), b = '#b98a55';
    l.box(0,.03,0,.95,.06,.62,b); for (const y of [.13,.29]) l.box(0,y,.3,.95,.11,.04,b).box(0,y,-.3,.95,.11,.04,b).box(.46,y,0,.04,.11,.62,b).box(-.46,y,0,.04,.11,.62,b);
    for (const [a,c] of [[1,1],[1,-1],[-1,1],[-1,-1]]) l.box(a*.45,.2,c*.28,.06,.4,.06,'#8a5f33');
    for (let k = 0; k < PAR_CAISSE; k++) { const x = -.32 + (k%3)*.32, z = -.17 + floor(k/3)*.17, c = TEINTE[S.pain];
      if (S.pain === 'baguette') l.add(G.cap, -.3 + k*.075, .44 + (k%2)*.06, 0, .11,.3,.11, c, 1.35 + rnd()*.1, 0, (rnd()-.5)*.4, null, .12);
      else if (S.pain === 'miche') l.add(G.ico, x, .37 + rnd()*.08, z, .19,.14,.17, c, 0,rnd()*3,0,null,.14);
      else if (S.pain === 'croissant') l.add(G.arc, x, .4 + rnd()*.06, z, .19,.19,.24, c, -PI/2+.3,0,rnd()*6,null,.12);
      else if (S.pain === 'legume') l.add(G.ico, x, .37 + rnd()*.08, z, .15,.14,.14, ['#6fa04a','#e2702f','#c93a36','#f0c04a'][k%4], rnd()*3,rnd()*3,0);
      else l.add(G.cyl, x, .37, z, .14,.1,.12, '#d9a05a').add(G.cyl, x, .43, z, .11,.05,.09, k%2 ? '#d9566b' : '#f3dfb0'); }
    return l.geo([.28,.35]);
  }
  const gCouv = new Lot().box(0,.04,-.36,.8,.08,.84,'#2a2f3a',{v:0}).geo([.25,.35]);

  /* --- Personnages --- */
  const PEAU = ['#f0c6a2','#c98f66','#8d5a3b','#e8b48c','#6e452e'];
  function perso({ haut, bas, peau, cheveux, tablier, toque, sac }) {
    const g = new T.Group(), c = new Lot();
    c.add(G.cone, 0,1.09,0, .235,.62,.165, haut).add(G.sph, 0,1.37,0, .172,.1,.125, haut).add(G.sph,-.06,1.68,.155,.016,.022,.012,'#1c1a1a').add(G.sph,.06,1.68,.155,.016,.022,.012,'#1c1a1a').add(G.sph,0,1.64,.17,.02,.024,.024,peau).add(G.sph, 0,1.66,0, .165,.19,.17, peau).add(G.cyl, 0,1.47,0, .06,.12,.06, peau);
    c.add(G.sph, 0,1.73,-.035, .18,.16,.175, cheveux);
    if (tablier) c.box(0,.98,.165,.36,.78,.05,'#fbf7ee').box(0,1.02,-.17,.4,.06,.05,'#fbf7ee');
    if (toque) c.add(G.cyl, 0,1.88,-.02, .16,.16,.16,'#ffffff').add(G.sph, 0,1.98,-.02, .21,.1,.21,'#ffffff');
    if (sac) c.box(.3,.72,.05,.22,.3,.16,'#d9b27a').add(G.cap,.3,.92,.05,.07,.18,.07,'#d08a3c',.2,0,.1);
    g.add(new T.Mesh(c.geo([.3,.35]), mat));
    const membre = (x, y, l, e, col, bout) => { const L = new Lot().add(G.cap, 0,-l/2,0, e*1.02,l/2.6,e*1.02, col).add(G.sph, 0,-l+.02, bout === peau ? 0 : .045, e*.52, bout === peau ? e*.55 : .055, bout === peau ? e*.5 : .115, bout); const m = new T.Mesh(L.geo([.3,.35]), mat); m.position.set(x,y,0); g.add(m); return m; };
    g.userData = { jg: membre(-.1,.82,.78,.14,bas,'#23273a'), jd: membre(.1,.82,.78,.14,bas,'#23273a'), bg: membre(-.255,1.4,.58,.1,haut,peau), bd: membre(.255,1.4,.58,.1,haut,peau) };
    g.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); scene.add(g); return g;
  }
  const marche = (g, ph, amp, porte) => { const u = g.userData, s = sin(ph) * amp; u.jg.rotation.x = s; u.jd.rotation.x = -s; if (porte) { u.bg.rotation.x = u.bd.rotation.x = -1.25; } else { u.bg.rotation.x = -s*.8; u.bd.rotation.x = s*.8; } u.bd.rotation.z = 0; u.bd.position.x = .255; };

  const equipe = SHOPS.map((S, i) => {
    const p = perso({ haut: S.store === '#0c0e14' ? '#4a5270' : S.store, bas: '#3a4157', peau: PEAU[i], cheveux: ['#3b2a20','#7a4a28','#1c1a1a','#c9a05a','#2a1d18'][i], tablier: true, toque: i !== 3 });
    p.scale.setScalar(1.06); p.traverse(c => { if (c.isMesh) { const l = c.geometry.attributes.lueur; for (let n = 0; n < l.count; n++) l.setX(n, .95); } });
    const geo = caisse(S), kx = sx(i) + .1, kz = 4.15;
    const caisses = [0,1,2,3].map(k => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.but = V(kx + floor(k/2)*1.06, (k%2)*.42, kz + floor(k/2)*.08); m.userData.ry = [.08,-.12,-.1,.14][k]; scene.add(m); return m; });
    const pl = new Lot().add(G.box,0,.52,0,.74,.96,.68,'#3c4454').box(0,.99,0,.8,.06,.74,'#2a2f3a').add(G.cyl,-.3,.1,-.34,.1,.08,.1,'#1a1d25',0,0,PI/2).add(G.cyl,.3,.1,-.34,.1,.08,.1,'#1a1d25',0,0,PI/2).box(0,.62,.345,.34,.2,.02,'#7fc26a');
    const poub = new T.Mesh(pl.geo([.25,.35]), mat); poub.position.set(kx + 2.05, 0, kz - .02); const couv = new T.Mesh(gCouv, mat); couv.position.set(0,1.0,.36); poub.add(couv); poub.castShadow = couv.castShadow = poub.receiveShadow = true; scene.add(poub);
    return { p, caisses, poub, couv, porteX: sx(i) - 1.85 };
  });

  /* --- Passants --- */
  const nb = 16, HAUTS = ['#2340ff','#d9566b','#f0c04a','#5f8f45','#eef1fa','#8b7fb8','#e2702f','#0c0e14'], BAS = ['#23273a','#6b7390','#8a7f70','#3b3f74'];
  const paraG = (() => { const g = new T.ConeGeometry(.72,.34,9,1,true).toNonIndexed(); g.computeVertexNormals(); return g; })(), mancheG = new T.CylinderGeometry(.015,.015,1,5);
  const passants = Array.from({ length: nb }, (_, k) => { const g = perso({ haut: HAUTS[k%8], bas: BAS[k%4], peau: PEAU[(k*3)%5], cheveux: ['#1c1a1a','#7a4a28','#c9a05a','#8f8f95'][k%4], sac: k % 3 === 1 });
    const s = .9 + rnd()*.16; g.scale.setScalar(s); const par = new T.Group(), toile = new T.Mesh(paraG, new T.MeshLambertMaterial({ color: HAUTS[(k+3)%8], side: T.DoubleSide })), manche = new T.Mesh(mancheG, mat2()); toile.position.y = .5; par.add(toile, manche); par.position.set(.2,1.75,.12); g.add(par);
    return { g, par, sens: k%2 ? 1 : -1, v: [1.18,1.32,1.4,1.12][k%4], x0: (floor(k/4) + .15 + rnd()*.6)*13, z: [2.55,3.3,2.95,3.65][k%4], seuil: ((k*7)%nb+.5)/nb }; }); /* une file par sens et par allure : personne ne se traverse */
  const clients = [ /* i : boutique ; t0 : arrivée, en secondes de vie de la rue ; cote : d'où il vient ; vide : repart sans rien */
    { i:1, t0:-1.6, cote:1 }, { i:3, t0:.4, cote:-1 }, { i:0, t0:2.2, cote:1 }, { i:2, t0:3.4, cote:-1 }, { i:4, t0:4.6, cote:-1 }, { i:3, t0:7.4, cote:1, vide:true }, { i:1, t0:7.9, cote:-1, vide:true }
  ].map((c, k) => { const g = perso({ haut: ['#2f8f5b','#e2702f','#8b7fb8','#d9566b','#f0c04a','#2340ff','#6fa04a'][k], bas: BAS[(k+1)%4], peau: PEAU[(k*2+1)%5], cheveux: ['#1c1a1a','#c9a05a','#7a4a28','#8f8f95'][k%4] }); g.scale.setScalar(.95 + (k%3)*.05);
    const L = new Lot().box(.3,.72,.05,.24,.32,.18,'#e7cfa0').add(G.cap,.27,.95,.05,.07,.2,.07,'#d08a3c',.2,0,.12).add(G.cap,.34,.93,.03,.07,.18,.07,'#d08a3c',-.1,0,-.1), sac = new T.Mesh(L.geo([.3,.35]), mat); sac.castShadow = true; g.add(sac);
    const par = new T.Group(), toile = new T.Mesh(paraG, new T.MeshLambertMaterial({ color: HAUTS[(k+5)%8], side: T.DoubleSide })), manche = new T.Mesh(mancheG, mat2()); toile.position.y = .5; par.add(toile, manche); par.position.set(.2,1.75,.12); g.add(par);
    return { ...c, z: 1.72 + (k%3)*.22, sac, p: { g, par } }; });
  function mat2() { return mat2.m ||= new T.MeshLambertMaterial({ color: '#23273a' }); }

  /* --- Oiseaux, fumée, étoile filante --- */
  const aile = new T.BufferGeometry(); aile.setAttribute('position', new T.Float32BufferAttribute([.2,0,0, -.16,0,0, .02,.05,.52,  -.16,0,0, -.12,.02,.95, .02,.05,.52,  .2,0,0, .02,.05,.52, .12,.04,.5],3)); aile.computeVertexNormals();
  const oisMat = new T.MeshBasicMaterial({ color: '#2b2440', side: T.DoubleSide, fog: true }), corps = new T.SphereGeometry(.13,10,8).scale(2.3,.8,.8);
  const oiseaux = [[0,0,0],[-1.7,.5,1.5],[-1.5,.2,-1.6],[-3.4,.9,2.9],[-3.3,.5,-3],[-5.2,1.3,4.1],[-4.6,.2,.5]].map(([x,y,z]) => { const g = new T.Group(), a = new T.Mesh(aile, oisMat), c = new T.Mesh(aile, oisMat); c.scale.z = -1; g.add(new T.Mesh(corps, oisMat), a, c); g.scale.setScalar(1.15); scene.add(g); return { g, ailes: [a, c], x: x*1.25, y, z: z*1.15, t0: 0 }; });
  const fumT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32,32,0,32,32,32); d.addColorStop(0,'rgba(255,255,255,.9)'); d.addColorStop(.45,'rgba(255,255,255,.45)'); d.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0,0,64,64); return new T.CanvasTexture(c); })(), fumees = [];
  cheminees.forEach(([x,y,z], k) => { if (k % 2 === 0) for (let j = 0; j < 9; j++) { const m = new T.Sprite(new T.SpriteMaterial({ map: fumT, transparent: true, depthWrite: false, fog: false })); m.userData = { x, y, z, v: .15 + (k%3)*.02, d: j/9 + k*.13 }; m.renderOrder = 7; scene.add(m); fumees.push(m); } });
  const filante = (() => { const L = 128, H = 32, c = document.createElement('canvas'); c.width = L; c.height = H; const g = c.getContext('2d'), im = g.createImageData(L, H); /* traînée : s'épaissit et s'éclaire vers la tête */
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const u = x/(L-1), a = u**2.2 * Math.exp(-(((y-15.5)/(1 + 3.4*u))**2)) * (1 - ss(u,.97,1)); im.data.set([255,255,255,round(255*a)], (y*L+x)*4); } g.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; const m = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.renderOrder = 9; m.visible = false; scene.add(m); return m; })();

  /* --- Tram --- */
  const tram = new T.Group(); {
    const c = new Lot(), v = new Lot();
    for (let k = 0; k < 3; k++) { const x = (k-1)*8.3; c.box(x,1.95,0,8,2.9,2.4,'#eef1fa',{v:0}).box(x,.62,0,8.02,.34,2.44,'#2340ff',{v:0}).box(x,3.5,0,6,.3,1.6,'#c3cad9',{v:0}).box(x,.28,0,5,.4,1.8,'#23273a',{v:0});
      for (const s of [1,-1]) { v.box(x,2.25,s*1.205,7.5,1.25,.02,'#ffffff',{v:0}); for (const d of [-2.2,2.2]) c.box(x+d,1.95,s*1.21,.08,2.5,.05,'#2340ff',{v:0}); for (const d of [-3.1,0,3.1]) c.box(x+d,2.25,s*1.215,.1,1.3,.04,'#eef1fa',{v:0}); } }
    for (const x of [-4.15,4.15]) c.box(x,1.9,0,.4,2.6,2.1,'#4a5270',{v:0});
    for (const s of [1,-1]) { c.box(s*12.7,1.6,0,1,2.1,2.2,'#eef1fa',{v:0}).box(s*12.95,.75,0,.7,.4,2,'#2340ff',{v:0}); v.box(s*12.55,2.75,0,1,.9,2.1,'#ffffff',{v:0}); }
    const a = new T.Mesh(c.geo(), mat); a.castShadow = a.receiveShadow = true; tram.add(a, new T.Mesh(v.geo(), tramV())); tram.position.z = AXE - 1.15; scene.add(tram);
  }
  function tramV() { return tramV.m ||= new T.MeshBasicMaterial({ vertexColors: true }); }

  /* --- Pluie --- */
  const nG = 1500, gP = new Float32Array(nG*6), g0 = Array.from({ length: nG }, () => [(rnd()-.5)*46, rnd()*20, rnd()*24, 13+rnd()*6]);
  const pluieG = new T.BufferGeometry(); pluieG.setAttribute('position', new T.BufferAttribute(gP,3));
  const pluie = new T.LineSegments(pluieG, new T.LineBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0, fog: false })); pluie.frustumCulled = false; scene.add(pluie);

  /* --- Étiquettes de la méthode, au-dessus de chaque commerce --- */
  const toileT = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const etiq = SHOPS.map((S, i) => { const vues = [0,1,2].map(() => toileT(1024,640)), m = new T.Mesh(new T.PlaneGeometry(4.3, 2.69), new T.MeshBasicMaterial({ map: vues[0], transparent: true, fog: false, toneMapped: false })); m.position.set(sx(i), 6.1, 2.3); scene.add(m); return { m, vues }; });
  const police = (g, p, f = 'extra-condensed') => { g.font = `800 ${p}px Archivo, "Arial Narrow", sans-serif`; try { g.fontStretch = f; } catch {} };
  function dessine(E, S, i, etape) {
    const g = E.vues[etape-1].image.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,1024,640); g.scale(2,2); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4,4,504,312,34); g.fill(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = etape === 3 ? '#2340ff' : '#0c0e14'; police(g, 38, 'normal'); g.fillText(['','Ventes et invendus','Ce qui change la demande','Demain, prévoir'][etape], 30, 58, 452);
    if (etape === 1) for (let k = 0; k < 7; k++) { const h = 120 + 50*sin(k*1.7+i*2), r = 22 + 26*abs(sin(k*2.3+i)), x = 28 + k*66; g.fillStyle = '#0c0e14'; g.fillRect(x, 262-h+r, 48, h-r); g.fillStyle = '#ff7a3c'; g.fillRect(x, 262-h, 48, r-5); police(g, 28); g.fillStyle = '#5a6275'; g.textAlign = 'center'; g.fillText('LMMJVSD'[k], x+24, 296); }
    if (etape === 2) [['Mardi','jour'],['Pluie','pluie'],['École','cal']].forEach(([t, ic], k) => { const x = 92 + k*164; g.strokeStyle = g.fillStyle = '#2340ff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      if (ic === 'jour') { g.rect(x-42,112,84,78); g.moveTo(x-42,138); g.lineTo(x+42,138); g.moveTo(x-20,98); g.lineTo(x-20,120); g.moveTo(x+20,98); g.lineTo(x+20,120); }
      else if (ic === 'pluie') { g.moveTo(x-30,160); g.arc(x-26,142,18,PI*.6,PI*1.45); g.arc(x,126,24,PI*1.05,PI*1.9); g.arc(x+28,143,17,PI*1.4,PI*.5); g.closePath(); for (const d of [-20,4,28]) { g.moveTo(x+d,176); g.lineTo(x+d-8,196); } }
      else { g.moveTo(x-46,128); g.lineTo(x,106); g.lineTo(x+46,128); g.lineTo(x,150); g.closePath(); g.moveTo(x-28,142); g.lineTo(x-28,172); g.quadraticCurveTo(x,192,x+28,172); g.lineTo(x+28,142); }
      g.stroke(); g.fillStyle = '#0c0e14'; police(g, 38, 'normal'); g.textAlign = 'center'; g.fillText(t, x, 262, 150); });
    if (etape === 3) { g.fillStyle = '#0c0e14'; police(g, 176, 'normal'); g.fillText(S.demain, 26, 222, 230); const w = min(230, g.measureText(S.demain).width); police(g, 40, 'normal'); g.fillText(S.produit, 30, 284, 450); g.strokeStyle = '#2340ff'; g.lineWidth = 12; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(60 + w + k*(400-w)/5, 200 - 34*sin(k*1.4+i) - k*8); g.stroke(); }
    E.vues[etape-1].needsUpdate = true;
  }
  enseignes.forEach(m => { m.material.map = toileT(2048,244); });
  function peintEnseignes() {
    enseignes.forEach((m, i) => { const t = m.material.map, g = t.image.getContext('2d'); g.setTransform(2,0,0,2,0,0); g.clearRect(0,0,1024,122); g.fillStyle = '#fbf7ee'; police(g, 104, 'semi-condensed'); g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '10px'; } catch {} g.fillText(SHOPS[i].nom, 512, 66, 1000); t.needsUpdate = true; });
    etiq.forEach((e, i) => { for (const k of [1,2,3]) dessine(e, SHOPS[i], i, k); });
  }
  peintEnseignes();
  const pret = (document.fonts ? document.fonts.load('800 40px Archivo', 'ÉA') : Promise.resolve()).then(peintEnseignes, () => {});

  /* ====== MISE À JOUR ====== */
  const W = { w: 1, h: 1, portrait: false }, souris = { x: 0, y: 0, cx: 0, cy: 0 };
  const cA3 = V(0,0,0), P0 = V(0,0,0), L0 = V(0,0,0), cA = new T.Color(), cB = new T.Color(), DIRJ = V(0,0,0), DIRV = V(0,0,0); let ambBase = 1, mouille = 0; const
  JAUNE = new T.Color('#ffc76e'), JOUR = new T.Color('#9fb8d4'), SOMBRE = new T.Color('#1a2140');
  /* Nombre maximal de pixels calculés par image, du plus fin au plus léger */
  const BUDGET = [1.9e6, 1.35e6, .9e6, .55e6, .32e6, .16e6]; let niveau = logiciel ? 4 : mobile ? 2 : 0;

  let lentille = null, vue = null, LA = 0; /* vue : caméra choisie à la main pour une photo, [x,y,z, visée x,y,z] ; la rue est alors sans passants */
  function taille(w, h) {
    W.w = w = max(1,w); W.h = h = max(1,h); W.portrait = w / h < .95; renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = W.portrait ? 46 : clamp(40 * 1.6 / max(cam.aspect, 1.15), 32, 52);
    /* on remonte la scène pour laisser la place au texte, posé sur la route */
    W.dec = h * (W.portrait ? .105 : .1); cam.setViewOffset(w, h, 0, W.dec, w, h); cam.updateProjectionMatrix();
  }
  function camera(b, dt) {
    const K = W.portrait ? CAM_P : CAM_L; let i = 1; while (i < K.length - 1 && b > K[i][0]) i++;
    const t0 = K[i-1][0], t1 = K[i][0], T1 = t1-t0, u = inv(b,t0,t1), u2 = u*u, u3 = u2*u;
    const her = (c, out) => { for (const ax of ['x','y','z']) { const p0 = K[i-1][c][ax], p1 = K[i][c][ax], d = (p1-p0)/T1, dA = i === 1 ? d*.7 : i > 1 ? (p0-K[i-2][c][ax])/(t0-K[i-2][0]) : 0, dB = i < K.length-1 ? (K[i+1][c][ax]-p1)/(K[i+1][0]-t1) : 0;
      const tan = (a, b) => a*b <= 0 ? 0 : 2*a*b/(a+b), m0 = tan(dA,d), m1 = tan(d,dB); /* tangentes monotones : jamais de dépassement */
      out[ax] = (2*u3-3*u2+1)*p0 + (u3-2*u2+u)*T1*m0 + (-2*u3+3*u2)*p1 + (u3-u2)*T1*m1; } };
    her(1, P0); her(2, L0);
    const k = 1 - Math.exp(-dt*4); souris.cx += (souris.x - souris.cx)*k; souris.cy += (souris.y - souris.cy)*k;
    if (!reduit) { P0.x += souris.cx*(b < 1.2 ? .4 : 1.3); P0.y = max(1.3, P0.y - souris.cy*.6); }
    if (vue) { P0.fromArray(vue); L0.fromArray(vue, 3); }
    if (lentille) { const f = P0.distanceTo(L0), dir = _v.subVectors(L0,P0).normalize().clone(), dr = V(-dir.z,0,dir.x).normalize(), ht = V(0,1,0); P0.addScaledVector(dr, lentille.x).addScaledVector(ht, lentille.y); }
    cam.position.copy(P0); cam.lookAt(L0);
  }

  function etat(b) {
    const h = heure(b), j2 = b >= 7;
    const q = j2 ? inv(h, 19.2, 20.7) : inv(h, 19.25, 21.3);
    let n = 0; const qs = SHOPS.map((S, i) => { const tr = j2 ? S.trips2 : S.trips1, qi = clamp(q*1.28 - i*.07), f = qi * max(tr,1), k = min(floor(f), max(tr,1)-1), r = qi >= 1 ? 1 : f - k; if (tr) n += (k + (r > .5 ? 1 : 0)) * (j2 ? LOT2 : LOT1); return { tr, k, r, qi, qa: q*1.28 - i*.07, lot: j2 ? LOT2 : LOT1 }; });
    return { h, j2, qs, caisses: n, invendus: n * PAR_CAISSE, pluie: j2 ? ss(h,10.4,11.6)*(1-ss(h,13.8,15)) : 0 };
  }

  function rendu(b, t, dt, tirage = .5) {
    const present = a => a > tirage;
    const E = etat(b), { h, j2 } = E;
    /* ciel et lumière */
    let i = 1; while (i < CIEL.length - 1 && h > CIEL[i][0]) i++; const A = CIEL[i-1], B = CIEL[i], k = inv(h, A[0], B[0]), pl = E.pluie;
    uC.haut.value.lerpColors(A[1],B[1],k); uC.mil.value.lerpColors(A[2],B[2],k); uC.hor.value.lerpColors(A[3],B[3],k); uC.sol.value.lerpColors(A[4],B[4],k);
    const nuit = ss(h,20.1,21.4), force = mix(A[5],B[5],k), amb = mix(A[6],B[6],k); uC.nuit.value = nuit; uC.gris.value = pl; uC.vis.value = 1 - ss(h,20.3,21);
    const d = inv(h,6,20.6), a = d*PI; /* course du soleil : se lève au bout du boulevard, se couche derrière les toits */
    uC.dir.value.set(mix(-1,W.portrait ? .05 : -.14,ss(d,0,.55)), lire(HAUTEUR,h), mix(-.02,-1,ss(d,.1,.6))).normalize();
    scene.fog.color.copy(uC.hor.value).lerp(uC.mil.value,.35).lerp(cA.set('#a9b3c2'), pl*.8); scene.fog.near = mix(45,25,pl); scene.fog.far = mix(420,230,pl);
    if (h < 21.1) DIRJ.set(mix(-.9,.85,d), .34 + sin(a)*.95, .62); else DIRJ.set(-.5,.9,.6); DIRJ.normalize();
    soleil.position.copy(DIRJ).multiplyScalar(60); soleil.color.copy(uC.sol.value); soleil.intensity = force * (1 - pl*.8); soleil.shadow.intensity = ss(force,.1,.5);
    renderer.shadowMap.needsUpdate = true; DIRV.copy(DIRJ);
    voute.color.copy(hemi.color); ambBase = amb * (1 - pl*.12); hemi.intensity = ambBase*.42; voute.intensity = ambBase*1.15; mouille = mix(.07,.42,max(nuit, ss(h,18.8,20.4)*.9, pl));
    hemi.color.copy(uC.mil.value).lerp(cA.set('#ffffff'),.62); hemi.groundColor.set('#c9b08c').lerp(cA.set('#3a4270'), nuit);
    nuMat.color.copy(uC.hor.value).lerp(cA.set('#ffffff'), .6*(1-nuit)).lerp(cA.set('#8d97a8'), pl).multiplyScalar(1 - nuit*.55); nuMat.opacity = .95*(1 - ss(h,16.6,17.5)); nuages.visible = nuMat.opacity > 0; /* plus de nuages au couchant : à contre-jour, ils feraient des taches brunes */
    nuages.children.forEach(m => { const u = m.userData; m.position.x = ((u.x + t*u.v + h*9 + 1500) % 300) - 150; });

    /* boutiques : rideaux, éclairage, vitrines */
    const lum = max(nuit, 1 - ss(h,6.6,8), pl*.45, ss(h,18.3,20)*.8);
    boutiques.forEach((s, i) => { const o = 6.7 + i*.09, f = (j2 ? 21.05 : 21.55) + i*.12, ouv = ss(h,o,o+.55)*(1-ss(h,f,f+.55)); s.rideau.scale.y = mix(3.02,.12,ouv); s.ouv = ouv;
      vitrines[i].count = round(vitrines[i].userData.n * fraction(E, i)); vitrines[i].visible = vitrines[i].count > 0; });
    intMat.color.setScalar(mix(.8,1.35,lum));
    vitreMat.forEach((m, i) => { const on = max(ss(h,18.6+i*.7,19.3+i*.7)*(1-ss(h,22+i*.5,22.6+i*.5)), i === 1 ? 1-ss(h,6.8,7.4) : 0); m.color.copy(JOUR).lerp(cA.copy(uC.mil.value),.35).lerp(SOMBRE,nuit*.9).lerp(JAUNE,on*.95).multiplyScalar(1 + on*nuit*.7); });
    tramV().color.copy(cB.set('#7f97b5')).lerp(JAUNE, lum);
    uSoir.value.set(max(lum,.3)*boutiques.reduce((a, s) => a + s.ouv, 0)/5, max(ss(h,19.6,20.4), 1-ss(h,6.5,7.1)));
    const la = LA = max(ss(h,19.6,20.4), 1-ss(h,6.5,7.1)); haloMat.opacity = la*.95; flaqueMat.opacity = la*.34;
    lueurs.visible = la > .01;
    enseignes.forEach(m => m.material.color.setScalar(mix(.95,1,lum)));

    /* commerçants et caisses */
    equipe.forEach((e, i) => { const { tr, k, r, qi } = E.qs[i], actif = qi > 0 && qi < 1, X = e.porteX; let x, z, ry = 0, porte = false, amp = 0, pas = 0;
      const lot = E.qs[i].lot, qa = E.qs[i].qa, xR = sx(i) + .4 + sin(t*.35+i*2)*1.1, ryR = cos(t*.35+i*2)*.5; /* xR : derrière le comptoir */
      e.caisses.forEach((c, n) => { const v = floor(n/lot), a = n >= tr*lot || qi <= 0 ? 0 : v < k || qi >= 1 ? 1 : v > k ? 0 : ss(r,0,.05); c.visible = present(a); c.position.copy(c.userData.but); c.rotation.set(0,c.userData.ry,0); });
      if (tr && actif) { const c = e.caisses[k*lot], bx = c.userData.but.x - .1, bz = 3.3;
        if (r < .5) { const u = ss(r,.02,.44); x = mix(X,bx,ss(u,.25,1)); z = mix(-1.4,bz,u); ry = Math.atan2(bx-X, 3.2)*ss(r,0,.06)*(1-ss(r,.4,.46)); porte = r < .48; amp = .6*ss(u,0,.06)*(1-ss(u,.94,1));
          const dep = ss(r,.42,.5); _p.set(x + sin(ry)*.5, lot > 1 ? .6 : .95, z + cos(ry)*.5);
          for (let n = 0; n < lot; n++) { const d = e.caisses[k*lot+n]; d.position.lerpVectors(cA3.set(_p.x, _p.y + n*.42, _p.z), d.userData.but, dep); d.position.y += sin(dep*PI)*.22; d.rotation.y = mix(ry,d.userData.ry,dep); } }
        else { const u = ss(r,.54,1); x = mix(bx,X,ss(u,0,.75)); z = mix(bz,-1.4,u); ry = PI + Math.atan2(X-bx,-4.7)*-1*(1-u) ; ry = mix(0, PI + .35, ss(r,.5,.6)); amp = .6*ss(u,0,.06)*(1-ss(u,.94,1)); if (k === tr-1) ry = mix(ry, PI*2, ss(r,.93,1)); else ry = mix(ry, PI*2, ss(r,.95,1)); } }
      else if (!tr && actif) { const u = ss(qi,0,.3); x = X + .3*u; z = mix(-1.4,1.5,u); amp = .5*ss(u,0,.08)*(1-ss(u,.9,1)); }
      else if (!tr && qi >= 1) { x = X + .3; z = 1.5; }
      else { const v = qi <= 0 ? ss(qa,-.16,0) : 1 - ss(qa,1,1.16), m = sin(PI*v); x = mix(xR,X,v); z = mix(-1.55,-1.4,v); ry = mix(ryR,0,v) + (qi <= 0 ? -1.3 : 1.3)*m; amp = mix(.15,.5,m)*(1-.99*ss(v,.9,1)); pas = t*3*(1-v) + (x - xR)*2.6; } /* du comptoir à la porte, et retour */
      if (!tr && qi >= 1 && h > 21) { const u = ss(h,21,21.35); z = mix(1.5,-1.4,u); ry = PI*ss(u,0,.2); amp = u < 1 ? .5 : 0; }
      e.p.position.set(x, amp > .3 ? abs(sin(z*2.6))*.04 : 0, z); e.p.rotation.set(0, ry, 0); marche(e.p, z*2.6 + pas, amp, porte);
      if (!tr && qi > .3 && h < 21.2) { const v = ss(qi,.3,.42)*(1-ss(h,20.95,21.1)); e.p.userData.bd.rotation.x *= 1-v; e.p.userData.bd.rotation.z = v*(2.5 + sin(t*5+i)*.28); e.p.userData.bd.position.x = mix(.255,.165,v); e.p.rotation.z = -v*sin(t*5+i)*.022; } /* salut de la main */
      e.p.visible = boutiques[i].ouv > .02 || actif;
      const sort = j2 ? ss(h,18.9,19.2) : ss(h,18.7,19.1); e.poub.visible = present(sort); e.couv.rotation.x = tr ? 1.9*ss(qi,.02,.16) : 0; });

    /* passants */
    const foule = 1.2*ss(h,7,9)*(1-ss(h,18.8,20.4))*(1-pl*.45) + .16*ss(h,20,21)*(1-ss(h,21.8,22.4));
    const ouvreParapluie = p => { p.par.visible = pl > .12; if (p.par.visible) { p.par.scale.setScalar(ss(pl,.1,.4)); p.g.userData.bd.rotation.x = -1.9; } };
    passants.forEach(p => { p.g.visible = present(ss(foule, p.seuil, p.seuil+.2)); if (!p.g.visible) return; const x = (((p.x0 + t*p.v) % 52) + 52) % 52; p.g.position.set(p.sens*(x-26), abs(sin(x*2.7))*.035, p.z); p.g.rotation.y = p.sens*PI/2; marche(p.g, x*2.7, .55); ouvreParapluie(p); });

    /* clients : ils entrent dans une boutique et ressortent avec un sac, ou repartent les mains vides */
    clients.forEach(c => { const u = t - c.t0, X = sx(c.i) - 1.85, vit = 1.45; let x, z, ry, a = ss(foule,.2,.5), amp = .55, d, tete = 0;
      const A = 6/vit, B = A + 3.1/vit, C = B + 1.7, D = C + 3.1/vit, F = D + 7/vit; /* arrive, entre, achète, sort, s'éloigne */
      if (c.vide) { const S0 = A - .9, S1 = S0 + 2.6; /* s'arrête devant la vitrine, secoue la tête, repart */
        const v = u < S0 ? u : u < S1 ? S0 : u - (S1 - S0); d = v*vit; x = X + 1.9 + c.cote*(6 - d); z = c.z; const face = ss(u,S0-.15,S0+.35)*(1-ss(u,S1-.35,S1+.15)); ry = -c.cote*PI/2; ry = mix(ry, c.cote > 0 ? -PI : PI, face); amp *= 1-face; tete = face*sin((u-S0)*7)*.32*ss(u,S0+.5,S0+.9)*(1-ss(u,S1-.9,S1-.5)); a *= ss(u,0,.7)*(1-ss(u,S1+4.4,S1+5.1)); }
      else if (u < A) { d = u*vit; x = X + c.cote*(6 - d); z = c.z; ry = -c.cote*PI/2; ry = mix(ry, c.cote > 0 ? -PI : PI, ss(u,A-.3,A+.0)); a *= ss(u,0,.7); }
      else if (u < B) { d = (u-A)*vit; x = X; z = c.z - d; ry = PI; a *= 1-ss(u,B-.35,B); }
      else if (u < C) { a = 0; x = X; z = -1; d = 0; ry = 0; }
      else if (u < D) { d = (u-C)*vit; x = X; z = c.z - 3.1 + d; ry = 0; a *= ss(u,C,C+.35); ry = mix(0, -c.cote*PI/2, ss(u,D-.3,D)); }
      else { d = (u-D)*vit; x = X - c.cote*d; z = c.z; ry = -c.cote*PI/2; a *= 1-ss(u,F-.7,F); }
      c.p.g.visible = present(a); if (!c.p.g.visible) return; c.sac.visible = !c.vide && u > B;
      c.p.g.position.set(x, abs(sin(d*2.7))*.035*amp/.55, z); c.p.g.rotation.y = ry + tete; marche(c.p.g, d*2.7, amp); ouvreParapluie(c.p); });

    /* oiseaux du matin */
    oiseaux.forEach((o, i) => { const u = t - o.t0, a = ss(h,6,6.2)*(1-ss(h,8.4,9)); o.g.visible = a > 0 && u > -8 && u < 14; if (!o.g.visible) return;
      o.g.position.set(-46 + u*5.4 + o.x, 15.5 + u*.55 + o.y + sin(t*.9+i)*.3, 6 + u*.95 + o.z); o.g.rotation.set(0, -.17, sin(t*.7+i)*.06); const f = sin(t*(8.5+i%3)+i*1.7)*mix(.75,.12,ss(sin(t*.8+i*2.1),.35,.8)) + .12; o.ailes[0].rotation.x = f; o.ailes[1].rotation.x = -f; });

    /* téléphérique : cinq bulles montent, cinq descendent */
    bulles.forEach(({ o, s, k }) => { const f = ((t*.035 + s*.5) % 1 + 1) % 1, u = s ? 1 - f : f, v = clamp(u + (k-2)*.062); o.position.lerpVectors(gareB, gareH, v); o.position.y -= sin(PI*v)*1.2; o.position.z += s ? 1.3 : -1.3; });

    /* fumée des cheminées, le matin et le soir */
    const fum = max(ss(h,6,6.6)*(1-ss(h,10.5,12.5)), ss(h,18.2,19.6)*(1-ss(h,22,22.7)))*.5;
    cB.copy(uC.hor.value).lerp(cA.set('#ffffff'),.62).multiplyScalar(1 - nuit*.72);
    fumees.forEach((m, n) => { const u = m.userData, f = ((t*u.v + u.d) % 1 + 1) % 1; m.visible = fum > .01; if (!m.visible) return; m.material.opacity = fum*ss(f,0,.1)*(1-f)**1.4; m.material.color.copy(cB); m.position.set(u.x + f*f*1.9 + sin(t*.8+n)*.12*f, u.y + .1 + f*3.6, u.z); m.scale.setScalar(.5 + f*2.2); });

    /* tram : il passe devant la caméra en début d'après-midi, et repasse à l'envers quand on rembobine */
    tram.position.x = mix(-50, 50, inv(h, 13.5, 17.3)); tram.visible = !j2 && h > 13.5 && h < 17.3;

    /* pluie */
    pluie.visible = pl > .02; pluie.material.opacity = pl*.5;
    if (pluie.visible) { for (let n = 0; n < nG; n++) { const g = g0[n], y = 20 - ((t*g[3] + g[1]*7) % 20), o = n*6; gP[o] = g[0]; gP[o+1] = y; gP[o+2] = g[2]; gP[o+3] = g[0]+.05; gP[o+4] = y+.5; gP[o+5] = g[2]; } pluieG.attributes.position.needsUpdate = true; }

    /* étiquettes */
    const et = b < 7.72 ? 1 : b < 8.52 ? 2 : 3, ap = i => ss(b,7.12+i*.05,7.3+i*.05)*(1-ss(b,9.25+i*.03,9.4+i*.03)), tour = x => abs(cos(PI*ss(x,0,1)));
    etiq.forEach((e, i) => { const v = ap(i), d1 = b - 7.72 - i*.03, d2 = b - 8.52 - i*.03, etL = d1 < 0 ? 1 : d2 < 0 ? 2 : 3; e.m.visible = v > .01; if (!e.m.visible) return; e.m.material.map = e.vues[etL-1];
      const f = tour(clamp(d1/.14+.5))*tour(clamp(d2/.14+.5)); e.m.scale.set(v*max(f,.02),v,1); e.m.position.y = 6.1 + (reduit ? 0 : sin(t*1.3+i)*.06); });

    if (vue) { for (const p of passants) p.g.visible = false; for (const c of clients) c.p.g.visible = false; }
    camera(b, dt);
    /* étoile filante de la fin (après la caméra : elle est placée par rapport à elle) */
    { const u = inv(b,10.42,10.505); filante.visible = u > 0 && u < 1; if (filante.visible) { filante.position.copy(cam.position).add(cA3.set(mix(-70,20,u), mix(150,116,u), -330)); filante.rotation.z = -.42; filante.scale.set(12 + 62*sin(PI*min(1,u*1.1)),5.5,1); filante.material.opacity = sin(PI*u); } }
    const devant = cam.position.z < AXE*2 - 5; mFace.visible = mFaceV.visible = halosFace.visible = devant; mVille.forEach(m => { m.visible = devant; });
    ciel.position.copy(cam.position);
    return E;
  }
  /* part de la vitrine encore pleine : ce qui reste le soir sort dans les caisses */
  function fraction(E, i) { const { h, j2, qs } = E, reste = j2 ? (SHOPS[i].trips2 ? .16 : .04) : .55; return h < 19.2 ? mix(1, reste, ss(h,7.4,18.8)) : reste*(1 - (qs[i].tr ? qs[i].qi : ss(h,20,21))); }

  /* Prépare tout avant le premier défilement (programmes graphiques, textures), pour qu'aucun objet
     ne provoque de blocage la première fois qu'il apparaît. */
  async function chauffe() {
    await pret; for (const e of etiq) e.vues.forEach(t => renderer.initTexture(t));
    const caches = []; scene.traverse(o => { caches.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    const v = vitrines.map(m => m.count); vitrines.forEach(m => { m.count = 1; }); renderer.shadowMap.needsUpdate = true;
    try { await Promise.race([renderer.compileAsync(scene, cam), new Promise(f => setTimeout(f, 6000))]); } catch {}
    renderer.render(scene, cam); const gl = renderer.getContext(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)); /* attend la fin du travail graphique */
    caches.forEach(([o, a, b]) => { o.visible = a; o.frustumCulled = b; }); vitrines.forEach((m, i) => { m.count = v[i]; }); soleilVu = -9;
  }

  return { T, scene, cam, mSol, refl, soleil, voute, W, DIRV, matiereCiel: uC, set lentille(v) { lentille = v; }, set vue(v) { vue = v; }, get mouille() { return mouille; }, get lampes() { return LA; }, rendu, taille, etat, chauffe, souris, renderer, logiciel, get niveau() { return niveau; },
    allege(n = 1) { if (niveau >= BUDGET.length - 1) return false; niveau = min(BUDGET.length - 1, niveau + n); taille(W.w, W.h); return true; } };
}
