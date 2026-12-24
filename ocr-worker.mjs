/* Digital Notepad – Handschrift-Erkennung auf dem Gerät (deutsches Zeilenmodell de-htr-web v2 mit Wörterbuch). Es werden keine Daten verschickt. */
import * as ort from './ocr-ort.mjs';
const CHARS = Array.from('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZäöüÄÖÜß0123456789 .,;:!?"\'()[]{}<>-–—_/\\@#%&*+=|€§°²³→←↑↓×÷');
const C = CHARS.length + 1, IDX = new Map(CHARS.map((c,i) => [c, i+1]));
const H = 64, STRIDE = 4;
let session = null, lex = null, loading = null;

/* Wörterbuch, nach Häufigkeit sortiert */
function makeLexicon(words){
  const rank = new Map(), byLen = [];
  const add = (w, r) => { if(rank.has(w)){ if(r < rank.get(w)) rank.set(w, r); return; } rank.set(w, r); (byLen[w.length] = byLen[w.length] || []).push(w); };
  words.forEach((w,i) => { if(w) add(w, i+1); });
  const common = w => (rank.get(w) || 1e9) < 20000;
  const known = w => rank.has(w), compound = w => {
    for(let i=4; i<=w.length-4; i++){ const a = w.slice(0,i); if(common(w.slice(i)) && (common(a) || (a.endsWith('s') && common(a.slice(0,-1))))) return true; }   // zusammengesetzte Wörter
    return false;
  };
  const dist = (a, b, max) => {
    let p = new Uint8Array(b.length+1), q = new Uint8Array(b.length+1); for(let j=0;j<=b.length;j++) p[j] = j;
    for(let i=1;i<=a.length;i++){ q[0] = i; let lo = i; for(let j=1;j<=b.length;j++){ const v = Math.min(p[j]+1, q[j-1]+1, p[j-1]+(a[i-1]===b[j-1]?0:1)); q[j] = v; if(v<lo) lo = v; } if(lo>max) return max+1; [p,q] = [q,p]; }
    return p[b.length];
  };
  // schneller Vorfilter: welche Buchstaben kommen vor
  const mask = w => { let m = 0; for(let i=0;i<w.length;i++){ const c = w.charCodeAt(i); m |= 1 << (c>96 && c<123 ? c-97 : 26+c%5); } return m; };
  const bits = v => { v -= (v>>>1)&0x55555555; v = (v&0x33333333)+((v>>>2)&0x33333333); return (((v+(v>>>4))&0x0f0f0f0f)*0x01010101)>>>24; };
  const masks = new Map(), cache = new Map();
  const near = w => {
    if(cache.has(w)) return cache.get(w);
    const mw = mask(w);
    const max = w.length<4 ? 1 : w.length<11 ? 2 : 3, out = [];
    for(let L=Math.max(2,w.length-max); L<=w.length+max; L++) for(const c of byLen[L]||[]){ let mc = masks.get(c); if(mc===undefined) masks.set(c, mc = mask(c)); if(bits(mw & ~mc)>max || bits(mc & ~mw)>max) continue; const d = dist(w,c,max); if(d<=max) out.push([c,d,rank.get(c)]); }
    const best = out.sort((a,b) => (a[1]*4+Math.log(a[2]))-(b[1]*4+Math.log(b[2]))).slice(0,60);
    if(cache.size>2000) cache.clear(); cache.set(w, best); return best;
  };
  return {known, compound, near, rank, add};
}
/* Wahrscheinlichkeit, dass der Abschnitt t0..t1 genau diesen Text zeigt (CTC, Vorwärtsrechnung) */
function ctc(lp, t0, t1, text){
  const l = []; for(const ch of text){ const i = IDX.get(ch); if(!i) return -Infinity; l.push(i); }
  const S = 2*l.length+1; let a = new Float64Array(S).fill(-Infinity), b = new Float64Array(S);
  const add = (x,y) => x===-Infinity ? y : y===-Infinity ? x : x>y ? x+Math.log1p(Math.exp(y-x)) : y+Math.log1p(Math.exp(x-y));
  a[0] = lp[t0*C]; if(S>1) a[1] = lp[t0*C+l[0]];
  for(let t=t0+1;t<t1;t++){
    for(let s=0;s<S;s++){
      let v = a[s]; if(s>0) v = add(v, a[s-1]);
      if(s>1 && s%2 && l[(s-1)/2]!==l[(s-3)/2]) v = add(v, a[s-2]);
      b[s] = v + lp[t*C + (s%2 ? l[(s-1)/2] : 0)];
    }
    [a,b] = [b,a];
  }
  return S>1 ? add(a[S-1], a[S-2]) : a[0];
}
/* Für die Suche: pro Zeitschritt die 6 wahrscheinlichsten Zeichen mit Abstand zum besten (1/16 Schritte) */
function sparse(lp, T){
  const K = 6, o = new Uint8Array(T*K*2), id = new Int32Array(K), v = new Float32Array(K);
  for(let t=0;t<T;t++){
    v.fill(-Infinity);
    for(let c=0;c<C;c++){ const x = lp[t*C+c]; if(x<=v[K-1]) continue; let i = K-1; while(i>0 && v[i-1]<x){ v[i] = v[i-1]; id[i] = id[i-1]; i--; } v[i] = x; id[i] = c; }
    for(let i=0;i<K;i++){ o[(t*K+i)*2] = id[i]; o[(t*K+i)*2+1] = Math.min(255, Math.round((v[0]-v[i])*16)); }
  }
  return o;
}
function read(logits, T, opt){
  const lp = new Float32Array(T*C);
  for(let t=0;t<T;t++){ let m = -Infinity; for(let c=0;c<C;c++) m = Math.max(m, logits[t*C+c]); let z = 0; for(let c=0;c<C;c++) z += Math.exp(logits[t*C+c]-m); const n = m+Math.log(z); for(let c=0;c<C;c++) lp[t*C+c] = logits[t*C+c]-n; }
  const post = opt.post ? sparse(lp, T) : undefined;
  const seq = []; let prev = 0;
  for(let t=0;t<T;t++){ let k = 0; for(let c=1;c<C;c++) if(lp[t*C+c]>lp[t*C+k]) k = c; if(k && k!==prev) seq.push({ch:CHARS[k-1], t}); prev = k; }
  const raw = seq.map(x=>x.ch).join('');
  if(!opt.dict) return {raw, text:raw, post};
  let out = '', i = 0;
  while(i<seq.length){
    if(!/[A-Za-zÄÖÜäöüß]/.test(seq[i].ch)){ out += seq[i].ch; i++; continue; }
    let j = i; while(j<seq.length && /[A-Za-zÄÖÜäöüß]/.test(seq[j].ch)) j++;
    const w = seq.slice(i,j).map(x=>x.ch).join(''), low = w.toLowerCase().replace(/ß/g,'ss');
    let best = w;
    if(w.length>=opt.min && !(w.length>1 && w===w.toUpperCase()) && !lex.known(low)){
      const t0 = i ? Math.ceil((seq[i-1].t+seq[i].t)/2) : 0, t1 = j<seq.length ? Math.floor((seq[j-1].t+seq[j].t)/2)+1 : T;
      let top = ctc(lp,t0,t1,w) - (lex.compound(low) ? opt.oov*opt.comp : opt.oov);
      for(let q=2;q<=w.length-2;q++){   // vergessener Zwischenraum
        const ra = lex.rank.get(w.slice(0,q).toLowerCase().replace(/ß/g,'ss')), rb = lex.rank.get(w.slice(q).toLowerCase().replace(/ß/g,'ss')); if(!(ra<20000 && rb<20000) || (q<3 && ra>400) || (w.length-q<3 && rb>400)) continue;
        const f = w.slice(0,q)+' '+w.slice(q), v = ctc(lp,t0,t1,f) - opt.lm*.5*(Math.log(ra+20)+Math.log(rb+20)) - opt.split; if(v>top){ top = v; best = f; }
      }
      for(const [c,,r] of lex.near(low)){
        const forms = [c, c[0].toUpperCase()+c.slice(1)]; if(c.includes('ss')) forms.push(c.replace('ss','ß'), forms[1].replace(/ss/,'ß'));
        for(const f of forms){ const v = ctc(lp,t0,t1,f) - opt.lm*Math.log(r+20); if(v>top){ top = v; best = f; } }
      }
    }
    out += best; i = j;
  }
  return {raw, text:out, post};
}
async function load(){
  if(session) return;
  loading = loading || (async () => {
    ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = {mjs:new URL('./ocr-ort-wasm.mjs', import.meta.url).href, wasm:new URL('./ocr-ort.wasm', import.meta.url).href};
    const get = async f => { const r = await fetch(new URL(f, import.meta.url)); if(!r.ok) throw new Error('DATEI ' + f.slice(2)); return r; };
    const [m, w] = await Promise.all([get('./ocr-modell.onnx').then(r=>r.arrayBuffer()), get('./ocr-woerter.txt').then(r=>r.text())]);
    lex = makeLexicon(w.split('\n'));
    session = await ort.InferenceSession.create(m, {executionProviders:['wasm'], graphOptimizationLevel:'all'});
  })();
  try { await loading; } catch(e){ loading = null; throw e; }
}
const OPT = {dict:true, min:2, oov:9, lm:.6, comp:.6, split:-1};
onmessage = async e => {
  const {id, lines, extra, opt} = e.data;
  try {
    await load(); (extra||[]).forEach(w => lex.add(w, 300));
    const res = [];
    for(const {data, width} of lines||[]){
      const o = await session.run({image:new ort.Tensor('float32', data, [1,1,H,width])});
      res.push(read(o.logits.data, Math.min(Math.ceil(width/STRIDE), o.logits.dims[1]), {...OPT, ...opt}));
      postMessage({id, progress:res.length});
    }
    postMessage({id, res});
  } catch(err){ postMessage({id, error:String(err && err.message || err)}); }
};
