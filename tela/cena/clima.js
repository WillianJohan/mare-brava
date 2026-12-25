// O tempo: chuva, tempestade com raios, e a onda gigante.
import { foco } from './foco.js';
import { THREE, toon, peca, juntar, alturaMar, definirRelevo, ONDAS } from './base.js';
import { criarLote } from './efeitos/lote.js';

// o mar lê daqui o quanto o céu está fechado
export const ceu = { chuva: 0, tormenta: 0, clarao: 0 };

const TAU = Math.PI * 2;
const cor = (c) => new THREE.Color(c);
const SOL = { fundo: cor('#8fdcf0'), ceu: cor('#ffffff'), chao: cor('#3b7fa8'), sol: cor('#fff0cf'), hemi: 1.6, forca: 2.4 };
const CHUVA = { fundo: cor('#6f93ab'), ceu: cor('#cfe0f0'), chao: cor('#35607f'), sol: cor('#dbe6f2'), hemi: 1.45, forca: 1.5 };
const TORMENTA = { fundo: cor('#252e4d'), ceu: cor('#9aa4d4'), chao: cor('#1f2d52'), sol: cor('#9facea'), hemi: 1.2, forca: 0.8 };

const SOMA_ONDAS = ONDAS.map(([dx, dz, k, a, w]) => `y += ${a.toFixed(4)} * sin((${dx.toFixed(4)} * p.x + ${dz.toFixed(4)} * p.y) * ${k.toFixed(4)} + ${w.toFixed(4)} * uT);`).join('\n');
const MAR_GLSL = `float alturaMar(vec2 p) { float y = 0.0; ${SOMA_ONDAS} return y; }`;

// ---- chuva: riscos numa caixa que anda com a câmera, tudo calculado na placa de vídeo ----
function criarChuva(cena, uT) {
  const GOTAS = 900;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const sementes = new Float32Array(GOTAS * 4);
  for (let i = 0; i < sementes.length; i++) sementes[i] = Math.random();
  g.setAttribute('semente', new THREE.InstancedBufferAttribute(sementes, 4));
  const u = { uT, uFoco: { value: new THREE.Vector2() }, uForca: { value: 0 }, uVento: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 semente;
      uniform float uT, uVento; uniform vec2 uFoco;
      varying float vAlto; varying float vA;
      const vec3 CAIXA = vec3(64.0, 22.0, 76.0);
      void main() {
        float queda = 38.0 + semente.w * 14.0;
        float y = mod(semente.y * CAIXA.y - uT * queda, CAIXA.y);
        vec2 p = vec2(semente.x, semente.z) * CAIXA.xz + vec2(uT * uVento * 0.6, 0.0);
        p = mod(p - uFoco, CAIXA.xz) - CAIXA.xz * 0.5 + uFoco;
        float comp = 1.7 + semente.w * 1.3;
        vec3 eixo = normalize(vec3(uVento / queda * 1.6, 1.0, 0.0));
        vec3 base = vec3(p.x, y, p.y) + eixo * position.y * comp;
        base.x += position.x * 0.15;
        vAlto = position.y;
        vA = smoothstep(0.0, 3.0, y);
        gl_Position = projectionMatrix * viewMatrix * vec4(base, 1.0);
      }`,
    fragmentShader: `
      uniform float uForca;
      varying float vAlto; varying float vA;
      void main() {
        gl_FragColor = vec4(0.82, 0.92, 1.0, (1.0 - vAlto * 0.7) * 0.62 * vA * uForca);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 12;
  m.visible = false;
  cena.add(m);
  return { malha: m, geo: g, u, GOTAS };
}

// ---- onda gigante ----
// perfil da parede: [para a frente, altura], em múltiplos da altura da onda
const PERFIL = [[-2.3, -0.1], [-1.55, 0.13], [-0.95, 0.43], [-0.48, 0.76], [-0.08, 0.99], [0.35, 1.07], [0.75, 0.99], [1.04, 0.76], [0.84, 0.75], [1.0, 0.46], [1.45, 0.17], [1.95, -0.1]];
const FATIAS = 72;

function geometriaParede() {
  const n = PERFIL.length;
  const pos = [];
  const k = [];
  const ind = [];
  for (let i = 0; i <= FATIAS; i++) {
    const s = (i / FATIAS) * 2 - 1;
    PERFIL.forEach(([u, y], j) => { pos.push(u, y, s); k.push(j); });
  }
  for (let i = 0; i < FATIAS; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      ind.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1));
  g.setIndex(ind);
  return g;
}

function materialParede(uT, uLuz) {
  return new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide, transparent: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT, uLuz, uAlt: { value: 5 }, uMeia: { value: 35 } },
    vertexShader: `
      attribute float k;
      uniform float uT, uAlt, uMeia;
      varying float vK; varying vec2 vS;
      #include <fog_pars_vertex>
      ${MAR_GLSL}
      void main() {
        float s = position.z;
        float ponta = smoothstep(1.0, 0.74, abs(s));
        float m = s * uMeia;
        float h = uAlt * ponta * (1.0 + 0.09 * sin(m * 0.42 + uT * 2.6) + 0.05 * sin(m * 1.15 - uT * 4.1));
        vec3 l = vec3(position.x * uAlt * (0.45 + 0.55 * ponta) - uAlt * 0.6 * s * s, position.y * h, m);
        if (k > 5.5 && k < 8.5) l.x += sin(m * 0.8 + uT * 3.0) * 0.07 * uAlt * ponta;
        vec4 w = modelMatrix * vec4(l, 1.0);
        w.y += alturaMar(w.xz);
        vK = k; vS = vec2(m, position.y);
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uT, uLuz;
      varying float vK; varying vec2 vS;
      #include <fog_pars_fragment>
      float corte(float l, float v) { float f = fwidth(v) * 0.7 + 0.001; return smoothstep(l - f, l + f, v); }
      void main() {
        float m = vS.x;
        float dente = sin(m * 1.9 + uT * 2.0) * 0.28 + sin(m * 0.73 - uT * 3.1) * 0.34 + sin(m * 4.3) * 0.12;
        vec3 fundo = vec3(0.01, 0.13, 0.42), meio = vec3(0.02, 0.36, 0.66), claro = vec3(0.07, 0.68, 0.72), espuma = vec3(0.93, 1.0, 0.99);
        vec3 cor;
        if (vK < 7.6) {
          // costas: degraus do escuro (pé) ao turquesa (alto), com veios que seguem a subida
          float t = vK + dente * 0.3;
          cor = mix(vec3(0.0, 0.05, 0.22), fundo, corte(0.55, t));
          cor = mix(cor, meio, corte(1.7, t));
          cor = mix(cor, claro, corte(2.9, t));
          cor = mix(cor, vec3(0.35, 0.92, 0.82), corte(3.8, t));
          float veio = fract(m * 0.2 + sin(vK * 1.1 + m * 0.11) * 0.45);
          cor = mix(cor, mix(cor, espuma, 0.4), corte(0.9, veio) * corte(0.8, t) * (1.0 - corte(3.8, t)));
          float filete = 1.0 - corte(0.11, abs(t - 2.3 - sin(m * 0.5 + uT * 1.7) * 0.35));
          cor = mix(cor, espuma, filete * 0.75);
          cor = mix(cor, espuma, corte(4.55, vK + dente * 0.8));
        } else {
          // face: lisa e escura, com riscos de água subindo
          cor = mix(meio, fundo, corte(9.1, vK + dente * 0.35));
          float risco = fract(m * 0.42 + sin(m * 0.2) * 1.5);
          float corre = fract(vK * 0.33 + uT * 1.4 + sin(floor(m * 0.42) * 12.9));
          cor = mix(cor, claro, corte(0.8, risco) * corte(0.45, corre));
          cor = mix(cor, espuma, 1.0 - corte(8.45, vK + dente * 0.55));
          cor = mix(cor, espuma, corte(10.25, vK + dente * 0.6));
        }
        cor *= uLuz;
        gl_FragColor = vec4(cor, 0.95);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// sombra, faixa de aviso e as setas no mar, mostrando para onde a onda vai
function materialFaixa(uT) {
  return new THREE.ShaderMaterial({
    fog: true, transparent: true, depthWrite: false,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT,
      uAlt: { value: 5 }, uMeia: { value: 35 }, uAte: { value: 30 }, uAviso: { value: 0 }, uAlfa: { value: 1 },
    },
    vertexShader: `
      uniform float uT, uAlt, uMeia, uAte;
      varying vec2 vL;
      #include <fog_pars_vertex>
      ${MAR_GLSL}
      void main() {
        float s = position.z * 2.0;
        float u = mix(-uAlt * 2.6, uAte, position.x + 0.5);
        vec4 w = modelMatrix * vec4(u - uAlt * 0.6 * s * s, 0.0, s * uMeia, 1.0);
        w.y += alturaMar(w.xz) + 0.12;
        vL = vec2(u, s * uMeia);
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uT, uAlt, uMeia, uAte, uAviso, uAlfa;
      varying vec2 vL;
      #include <fog_pars_fragment>
      float corte(float l, float v) { float f = fwidth(v) * 0.7 + 0.001; return smoothstep(l - f, l + f, v); }
      // seta grossa apontando para +u
      float seta(vec2 p, float fase, float grosso) {
        float lado = abs(mod(p.y, 11.0) - 5.5);
        float q = fract((p.x + lado * 0.85 - fase) / 8.5) * 8.5;
        return corte(0.0, q) * (1.0 - corte(grosso, q)) * (1.0 - corte(2.5, lado));
      }
      void main() {
        float u = vL.x;
        float borda = uMeia - abs(vL.y);
        float ponta = smoothstep(0.0, uMeia * 0.14, borda);
        float frente = smoothstep(uAlt * 1.1, uAlt * 1.7, u) * (1.0 - smoothstep(uAte - 9.0, uAte, u));
        // sombra da parede
        float sombra = smoothstep(-uAlt * 2.6, -uAlt * 1.4, u) * (1.0 - smoothstep(uAlt * 1.4, uAlt * 2.8, u));
        vec3 cor = vec3(0.005, 0.03, 0.15);
        float a = sombra * 0.5;
        float pulsa = 0.5 + 0.5 * sin(uT * 9.0);
        float banda = uAviso * frente;
        if (banda > 0.01) {
          cor = mix(cor, vec3(0.75, 0.93, 1.0), banda);
          a = max(a, banda * (0.16 + 0.12 * pulsa));
          float risca = corte(0.5, fract((vL.y + u) * 0.16));
          a += banda * risca * 0.07;
        }
        float passo = uT * 11.0;
        float fora = seta(vec2(u + 0.3, vL.y), passo, 1.9);
        float dentro = seta(vec2(u, vL.y), passo, 1.3);
        float fio = max(fora, dentro) * frente;
        cor = mix(cor, mix(vec3(0.01, 0.1, 0.32), vec3(1.0), dentro), fio);
        a = max(a, fio * (0.62 + 0.33 * uAviso * pulsa));
        // linha da largada e as laterais da faixa
        float linha = (1.0 - corte(0.7, abs(u - uAlt * 1.3))) + (1.0 - corte(0.5, borda)) * frente;
        float l = clamp(linha, 0.0, 1.0) * uAviso;
        cor = mix(cor, vec3(1.0, 0.07, 0.25), l);
        a = max(a, l * (0.6 + 0.4 * pulsa));
        gl_FragColor = vec4(cor, a * ponta * uAlfa);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

export function criarClima(palco) {
  const { cena, camera } = palco;
  const semPisca = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const hemi = cena.children.find((o) => o.isHemisphereLight);
  const sol = cena.children.find((o) => o.isDirectionalLight);
  const uT = { value: 0 };
  const uLuz = { value: 1 };
  const chuva = criarChuva(cena, uT);

  // nuvens: cachos escuros passando no alto da tela
  const bolha = new THREE.IcosahedronGeometry(1, 1);
  const cacho = juntar([
    peca(bolha.clone(), '#ffffff', { sx: 3.4, sy: 1.5, sz: 2.2 }),
    peca(bolha.clone(), '#ffffff', { x: -3.2, y: -0.3, sx: 2.3, sy: 1.1, sz: 1.7 }),
    peca(bolha.clone(), '#ffffff', { x: 3.3, y: -0.2, sx: 2.5, sy: 1.2, sz: 1.8 }),
    peca(bolha.clone(), '#dfe4f5', { x: 0.9, y: 0.9, sx: 2.1, sy: 1.4, sz: 1.6 }),
  ]);
  const materialNuvem = toon({ color: '#66719c', emissive: '#1c2244', transparent: true, opacity: 0, depthWrite: false });
  const nuvens = criarLote(cena, cacho, materialNuvem, 6, { ordem: 11 });

  // o raio: pedaços grossos em ziguezague
  const barra = new THREE.BoxGeometry(1, 1, 1);
  const faiscaGeo = juntar([peca(barra.clone(), '#ffffff')]);
  const relampagos = criarLote(cena, faiscaGeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 140, { ordem: 10 });
  const AMARELO = cor('#ffe23a');
  const BRANCO = cor('#ffffff');
  const CONTORNO = cor('#4a2ea0');
  const raios = Array.from({ length: 4 }, () => ({ idade: 9, x: 0, z: 0, semente: 0 }));
  let proximoRaio = 0;

  // ondas: três vagas bastam
  const parede = geometriaParede();
  const plano = new THREE.PlaneGeometry(1, 1, 24, 40).rotateX(-Math.PI / 2);
  const vagas = Array.from({ length: 3 }, () => {
    const corpo = new THREE.Mesh(parede, materialParede(uT, uLuz));
    const faixa = new THREE.Mesh(plano, materialFaixa(uT));
    for (const m of [corpo, faixa]) { m.frustumCulled = false; m.visible = false; cena.add(m); }
    corpo.renderOrder = 2;
    faixa.renderOrder = 0;
    return { corpo, faixa, id: null, x: 0, z: 0, dx: 1, dz: 0, rumo: 0, meia: 35, alt: 5, h: 0, velocidade: 0, aviso: 0, avisoTotal: 0, idade: 0, some: 0, viva: false };
  });
  const puff = juntar([peca(new THREE.IcosahedronGeometry(1, 1), '#ffffff')]);
  const espumas = criarLote(cena, puff, toon({ emissive: '#5b7f8c' }), 190, { ordem: 3 });
  const borrifos = criarLote(cena, juntar([peca(new THREE.OctahedronGeometry(1, 0), '#ffffff')]), new THREE.MeshBasicMaterial({ vertexColors: true }), 150, { ordem: 3 });
  const AGUA = cor('#c9f6ff');
  const acaso = (n) => { const v = Math.sin(n * 91.73) * 43758.5453; return v - Math.floor(v); };

  // altura que a parede soma ao mar em (x, z)
  const suave = (a, b, v) => { const f = Math.min(1, Math.max(0, (v - a) / (b - a))); return f * f * (3 - 2 * f); };
  definirRelevo((x, z) => {
    let y = 0;
    for (const o of vagas) {
      if (!o.viva) continue;
      const rx = x - o.x;
      const rz = z - o.z;
      const s = (-rx * o.dz + rz * o.dx) / o.meia;
      if (s <= -1 || s >= 1) continue;
      const u = (rx * o.dx + rz * o.dz + o.alt * 0.6 * s * s) / o.alt;
      if (u <= -2.3 || u >= 2.1) continue;
      const perfil = u < 0.2 ? suave(-2.3, 0.2, u) : 1 - suave(0.2, 2.1, u);
      y = Math.max(y, perfil * o.h * 1.15 * suave(1, 0.74, Math.abs(s)));
    }
    return y;
  });

  function vagaDe(id) {
    let livre = null;
    for (const o of vagas) {
      if (o.id === id) return o;
      if (o.id === null || (!livre && o.some > 0)) livre = o;
    }
    if (livre) { livre.id = id; livre.avisoTotal = 0; livre.some = 0; livre.idade = 0; }
    return livre;
  }

  function ondas(mundo, dt, t) {
    const lista = mundo.ondas;
    for (const o of vagas) o.viva = false;
    if (lista) {
      for (const onda of lista) {
        const o = vagaDe(onda.id);
        if (!o) continue;
        o.viva = true; o.some = 0;
        o.x = onda.x; o.z = onda.z; o.rumo = onda.rumo; o.dx = Math.cos(onda.rumo); o.dz = Math.sin(onda.rumo);
        o.meia = onda.comprimento / 2; o.alt = onda.altura; o.velocidade = onda.velocidade; o.aviso = onda.aviso; o.idade = onda.idade;
        o.avisoTotal = Math.max(o.avisoTotal, onda.aviso);
        const cresce = o.aviso > 0 ? 1 - 0.8 * (o.aviso / o.avisoTotal) : 1;
        o.h = o.alt * cresce * suave(0, 0.5, o.idade + 0.08);
      }
    }
    espumas.limpar();
    borrifos.limpar();
    for (let n = 0; n < vagas.length; n++) {
      const o = vagas[n];
      if (o.id !== null && !o.viva) {
        // foi embora: desmancha andando
        o.some += dt;
        o.x += o.dx * o.velocidade * dt; o.z += o.dz * o.velocidade * dt;
        o.h *= Math.exp(-dt * 4);
        if (o.some > 0.9) o.id = null;
      }
      const tem = o.id !== null;
      o.corpo.visible = o.faixa.visible = tem;
      if (!tem) continue;
      for (const m of [o.corpo, o.faixa]) { m.position.set(o.x, 0, o.z); m.rotation.y = -o.rumo; }
      const c = o.corpo.material.uniforms;
      c.uAlt.value = o.h; c.uMeia.value = o.meia;
      const f = o.faixa.material.uniforms;
      f.uAlt.value = o.alt; f.uMeia.value = o.meia;
      f.uAviso.value = o.aviso > 0 ? 1 : 0;
      f.uAte.value = o.alt + (o.aviso > 0 ? 38 : 26);
      f.uAlfa.value = Math.max(0, 1 - o.some * 1.5) * Math.min(1, o.idade * 4 + 0.3);

      const e = o.alt / 5;
      const k = o.h / o.alt; // o quanto já cresceu
      const por = (lote, u, s, y, raio, sy, tinta) => {
        const ponta = suave(1, 0.74, Math.abs(s));
        if (ponta < 0.05) return;
        const frente = u * o.alt * (0.45 + 0.55 * ponta) - o.alt * 0.6 * s * s;
        const x = o.x + o.dx * frente - o.dz * s * o.meia;
        const z = o.z + o.dz * frente + o.dx * s * o.meia;
        const r = raio * (0.35 + 0.65 * ponta) * k;
        lote.por(x, alturaMar(x, z, t) + y * o.h * ponta, z, r, r * sy, r, -o.rumo + s * 9, 0, 0, tinta);
      };
      const cristas = Math.min(54, Math.round((o.meia * 2) / 1.2));
      for (let i = 0; i < cristas; i++) {
        const s = ((i + 0.5) / cristas) * 1.92 - 0.96;
        const a = acaso(i + n * 57);
        const pula = Math.sin(t * (5 + a * 3) + i * 2.1);
        // lábio enrolado, cocuruto e a espuma revolta ao pé
        const b = acaso(i * 7 + 3);
        por(espumas, 0.86 + b * 0.22, s + (a - 0.5) * 0.02, 0.86 + pula * 0.05, (0.2 + a * a * 0.75) * e, 0.8, null);
        if (b > 0.45) por(espumas, -0.1 + a * 0.8, s + (b - 0.7) * 0.05, 1.02 + pula * 0.03, (0.18 + (1 - a) * 0.4) * e, 0.6, null);
        if (i % 2 === 0) por(espumas, 1.65 + b * 0.75 + pula * 0.1, s + (a - 0.5) * 0.04, 0.03, (0.25 + a * a * 0.85) * e, 0.5, null);
      }
      for (let i = 0; i < 46; i++) {
        const a = acaso(i * 3 + n);
        const f = (t * (0.9 + a * 0.5) + acaso(i + 11)) % 1;
        const s = acaso(i + 29 + n) * 1.8 - 0.9;
        // saltam da crista e caem na frente
        por(borrifos, 1.0 + f * (0.7 + a), s, 0.85 + Math.sin(f * Math.PI) * 0.45 - f * f * 0.85, (0.26 - f * 0.14) * e, 1.7, a > 0.6 ? BRANCO : AGUA);
      }
    }
    espumas.fechar();
    borrifos.fechar();
  }

  function raio(q, t, calmo) {
    const forte = calmo || q.idade < 0.14 || q.idade > 0.19;
    if (!forte) return;
    const gordo = q.idade < 0.25 ? 1 : Math.max(0, 1 - (q.idade - 0.25) / 0.2);
    const passo = calmo ? 0 : Math.floor(q.idade * 14);
    const chao = alturaMar(q.x, q.z, t);
    const trecho = (ax, ay, az, bx, by, bz, largo) => {
      const h = Math.hypot(bx - ax, bz - az);
      const l = Math.hypot(h, by - ay);
      const ry = -Math.atan2(bz - az, bx - ax);
      const rz = Math.atan2(by - ay, h);
      const x = (ax + bx) / 2; const y = (ay + by) / 2; const z = (az + bz) / 2;
      // três camadas, cada uma um passo mais perto da câmera: contorno, amarelo, miolo branco
      relampagos.por(x, y, z - 0.35, l + largo * 0.9, largo * 1.75, 0.2, ry, rz, 0, CONTORNO);
      relampagos.por(x, y, z, l + largo * 0.55, largo, 0.2, ry, rz, 0, AMARELO);
      relampagos.por(x, y, z + 0.35, l + largo * 0.2, largo * 0.38, 0.2, ry, rz, 0, BRANCO);
    };
    const N = 7;
    let ax = q.x; let ay = chao + 0.2; let az = q.z;
    for (let k = 1; k <= N; k++) {
      const u = k / N;
      const lado = (k % 2 ? 1 : -1) * (1.1 + acaso(q.semente + k + passo * 13) * 1.5) * (k < N ? 1 : 0.3);
      const bx = q.x + lado + u * u * 3;
      const by = chao + u * 30;
      const bz = q.z - u * 4;
      trecho(ax, ay, az, bx, by, bz, (0.55 + u * 1.15) * gordo);
      if (k === 3 || k === 5) {
        const d = k === 3 ? 1 : -1;
        trecho(bx, by, bz, bx + d * 3.2, by - 1.4, bz, 0.55 * gordo);
        trecho(bx + d * 3.2, by - 1.4, bz, bx + d * 4, by - 4.6, bz, 0.35 * gordo);
      }
      ax = bx; ay = by; az = bz;
    }
  }

  const misturar = (alvo, chave, a, b) => alvo.copy(SOL[chave]).lerp(CHUVA[chave], a).lerp(TORMENTA[chave], b);
  let aplicado = false;

  function atualizar(mundo, dt, t) {
    uT.value = t;
    const tipo = mundo.clima?.tipo;
    const forca = tipo ? Math.min(1, Math.max(0, mundo.clima.forca)) : 0;
    const passo = 1 - Math.exp(-dt * 3);
    ceu.chuva += ((tipo ? forca : 0) - ceu.chuva) * passo;
    ceu.tormenta += ((tipo === 'tempestade' ? forca : 0) - ceu.tormenta) * passo;
    if (ceu.chuva < 0.004) ceu.chuva = 0;
    if (ceu.tormenta < 0.004) ceu.tormenta = 0;
    const a = ceu.chuva;
    const b = ceu.tormenta;

    const calmo = semPisca?.matches;
    ceu.clarao = 0;
    relampagos.limpar();
    for (const q of raios) {
      if (q.idade > 0.45) continue;
      q.idade += dt;
      raio(q, t, calmo);
      // um pulso só, curto
      if (!calmo) ceu.clarao = Math.max(ceu.clarao, Math.max(0, 1 - q.idade / 0.16) * 0.8);
    }
    relampagos.fechar();

    // mexe no céu e nas luzes só quando há tempo fechado (e uma última vez para voltar ao sol)
    if (a || b || ceu.clarao || aplicado) {
      aplicado = !!(a || b || ceu.clarao);
      misturar(cena.fog.color, 'fundo', a, b);
      cena.background.copy(cena.fog.color);
      misturar(hemi.color, 'ceu', a, b);
      misturar(hemi.groundColor, 'chao', a, b);
      misturar(sol.color, 'sol', a, b);
      const entre = (chave) => (SOL[chave] + (CHUVA[chave] - SOL[chave]) * a) * (1 - b) + TORMENTA[chave] * b;
      hemi.intensity = entre('hemi') + ceu.clarao * 1.6;
      sol.intensity = entre('forca') + ceu.clarao * 1.2;
      uLuz.value = 1 - 0.12 * a - 0.32 * b;
    }

    chuva.malha.visible = a > 0.02;
    if (chuva.malha.visible) {
      chuva.geo.instanceCount = Math.round(chuva.GOTAS * Math.min(1, a * (0.55 + 0.45 * (b / Math.max(a, 0.001)))));
      chuva.u.uForca.value = Math.min(1, a * 1.3);
      chuva.u.uVento.value = 5 + b * 13;
      chuva.u.uFoco.value.set(foco(mundo).x, foco(mundo).z);
    }

    nuvens.limpar();
    if (b > 0.02) {
      materialNuvem.opacity = 0.82 * b;
      // presas ao alto da tela: nunca cobrem o navio
      const largo = 30 * camera.aspect + 12;
      // borda de cima da imagem, na altura das nuvens
      const alto = camera.position.z - (camera.position.y - 17) / 0.78;
      for (let i = 0; i < 6; i++) {
        const x = ((((i * 0.381 + t * (0.011 + (i % 3) * 0.004)) % 1) + 1) % 1) * largo * 2 - largo;
        const s = 0.8 + acaso(i + 3) * 0.55;
        nuvens.por(foco(mundo).x + x, 17 + (i % 3) * 1.6, alto + 2.5 - (i % 2) * 4, s, s, s, i * 1.3);
      }
    }
    nuvens.fechar();

    ondas(mundo, dt, t);
  }

  return {
    atualizar,
    reagir(e) {
      if (e.tipo !== 'relampago') return;
      const q = raios[proximoRaio];
      proximoRaio = (proximoRaio + 1) % raios.length;
      q.x = e.x; q.z = e.z; q.idade = 0; q.semente = Math.random() * 100;
      if (!semPisca?.matches && !e.manso) palco.tremer(0.5);
    },
    recomecar() {
      for (const o of vagas) { o.id = null; o.viva = false; o.some = 0; o.corpo.visible = o.faixa.visible = false; }
      for (const q of raios) q.idade = 9;
      ceu.chuva = ceu.tormenta = ceu.clarao = 0;
      aplicado = true;
      for (const l of [espumas, borrifos, nuvens, relampagos]) { l.limpar(); l.fechar(); }
      chuva.malha.visible = false;
    },
  };
}
