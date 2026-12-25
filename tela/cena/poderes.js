// O que as cartas de poder mostram fora do casco e dos tiros: bolha, escudo, fúria, ralo, canoas, nuvem e espinhos.
import { canoasDe } from '../../nucleo/poderes.js';
import { THREE, toon, peca, juntar, alturaMar } from './base.js';
import { bola, caixa, cilindro, comBorda, cone, estrela, gota, sombrear, toro } from './efeitos/formas.js';
import { MARCA, criarLote, criarMarcas } from './efeitos/lote.js';
import { corDe, foco } from './foco.js';

const NAVIOS = 4;
const LONGE = 80;
const TAU = Math.PI * 2;
const RALO = [7, 9, 9, 11];
const SEM = {};
const cor = (c) => new THREE.Color(c);
const AZUL = cor('#1f7bff');
const AGUA = cor('#e9fdff');
const CIANO = cor('#6fe3ff');
const GELO = cor('#c8f4ff');
const BRANCO = cor('#ffffff');
const OURO = cor('#ffd23a');
const FURIA = cor('#ff3a1c');
const LARANJA = cor('#ff9a1c');
const SOMBRA = cor('#06283d');
const RALO_AGUA = cor('#35f0c0');

// a bolha do poder é quase só o aro: não esconde o navio e não se confunde com a da imunidade
function materialBolha() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 aCor; varying vec3 vCor; varying vec3 vN; varying vec3 vV;
      void main() {
        mat3 m = mat3(instanceMatrix);
        vec3 esc = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
        vN = normalMatrix * (m * (normal / esc));
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vV = -mv.xyz; vCor = aCor;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vCor; varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 n = normalize(vN);
        float f = 1.0 - abs(dot(n, normalize(vV)));
        float aro = smoothstep(0.42, 0.78, f);
        float brilho = smoothstep(0.93, 0.96, dot(n, normalize(vec3(-0.5, 0.55, 0.65))));
        vec3 c = mix(vCor, vec3(0.75, 0.95, 1.0), smoothstep(0.82, 0.95, f));
        gl_FragColor = vec4(mix(c, vec3(1.0), brilho), max(0.07 + aro * 0.75, brilho * 0.9));
        #include <colorspace_fragment>
      }`,
  });
}

export function criarPoderes(palco) {
  const { cena } = palco;
  const tempo = { value: 0 };
  const lote = (geo, n, material = toon(), opcoes) => criarLote(cena, geo, material, n, opcoes);
  const liso = () => new THREE.MeshBasicMaterial({ vertexColors: true });

  const bolhas = lote(new THREE.IcosahedronGeometry(1, 3), NAVIOS, materialBolha(), { ordem: 7 });
  // escudinhos dourados girando em volta: um por fatia de escudo
  const brasao = (k, fundo, alto, y = 0) => {
    const f = new THREE.Shape();
    f.moveTo(-0.55 * k, 0.6 * k);
    f.lineTo(0.55 * k, 0.6 * k);
    f.quadraticCurveTo(0.55 * k, -0.35 * k, 0, -0.75 * k);
    f.quadraticCurveTo(-0.55 * k, -0.35 * k, -0.55 * k, 0.6 * k);
    return new THREE.ExtrudeGeometry(f, { depth: alto, bevelEnabled: false, curveSegments: 4 }).translate(0, y, fundo);
  };
  // escudinhos girando em volta (brasão azul, para não parecer moeda): um por fatia de escudo
  const escudos = lote(comBorda(juntar([
    peca(brasao(1.15, -0.09, 0.18), '#ffd23a'),
    peca(brasao(0.82, 0.02, 0.14, 0.02), '#3f8cff'),
    peca(caixa(0.16, 0.7, 0.08), '#eaf4ff', { y: 0.05, z: 0.19 }),
    peca(caixa(0.5, 0.16, 0.08), '#eaf4ff', { y: 0.16, z: 0.19 }),
  ]), 0.08, '#14244a'), NAVIOS * 6);
  const canoas = lote(comBorda(juntar([
    peca(bola(1, 1), '#b86a2c', { sx: 1.35, sy: 0.42, sz: 0.55 }),
    peca(caixa(1.7, 0.1, 0.55), '#6e3d1c', { y: 0.36 }),
    peca(cone(0.3, 0.55, 6), '#e8a558', { x: 1.3, y: 0.12, rz: -Math.PI / 2 }),
    peca(cilindro(0.2, 0.27, 0.55, 7), '#ffe0b0', { x: -0.35, y: 0.65 }),
    peca(bola(0.27, 1), '#ffd2a0', { x: -0.35, y: 1.08 }),
    peca(cilindro(0.3, 0.3, 0.14, 8), '#d9342b', { x: -0.35, y: 1.3 }),
    peca(cilindro(0.17, 0.23, 0.95, 8), '#343048', { x: 0.55, y: 0.62, rz: -Math.PI / 2 }),
    peca(caixa(0.14, 0.08, 2.2), '#e8c088', { x: -0.3, y: 0.55 }),
  ]), 0.09, '#1b1430'), NAVIOS * 4);
  // de quem é a canoa, quando há mais gente
  const flamulas = lote(juntar([
    peca(cilindro(0.05, 0.05, 1.1, 5), '#e8e0d0', { y: 0.55 }),
    peca(caixa(0.7, 0.4, 0.08), '#ffffff', { x: -0.36, y: 0.9 }),
  ]), NAVIOS * 4, liso());
  const nuvens = lote(comBorda(sombrear(juntar([
    peca(bola(0.85, 1), '#b9b4dc'),
    peca(bola(0.62, 1), '#cbc7ea', { x: -0.85, y: -0.12 }),
    peca(bola(0.66, 1), '#cbc7ea', { x: 0.85, y: -0.1 }),
    peca(bola(0.55, 1), '#e2dffa', { x: 0.3, y: 0.55 }),
    peca(bola(0.5, 1), '#d6d2f2', { x: -0.4, y: 0.45 }),
    peca(bola(0.15, 1), '#1b1430', { x: -0.3, y: -0.02, z: 0.85 }),
    peca(bola(0.15, 1), '#1b1430', { x: 0.3, y: -0.02, z: 0.85 }),
  ])), 0.1, '#2c2350'), NAVIOS, liso());
  const centelhas = lote(juntar([
    peca(caixa(0.2, 0.62, 0.12), '#ffe23a', { x: 0.1, y: 0.25, rz: -0.55 }),
    peca(caixa(0.2, 0.62, 0.12), '#ffe23a', { x: -0.06, y: -0.2, rz: -0.55 }),
  ]), NAVIOS * 3, liso());
  const espinhos = lote(comBorda(juntar([peca(cone(0.2, 0.8, 5), '#e9edf7', { x: 0.3, rz: -Math.PI / 2 })]), 0.07, '#27304a'), NAVIOS * 20);
  const chamas = lote(gota('#ffffff'), NAVIOS * 10, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }), { ordem: 6 });
  const gotas = lote(juntar([peca(new THREE.OctahedronGeometry(1, 0), '#ffffff')]), 220, new THREE.MeshBasicMaterial({ vertexColors: true }));
  const faiscas = lote(juntar([peca(estrela(4, 0.3), '#ffffff')]), 80, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false }), { ordem: 9 });
  const marcas = criarMarcas(cena, tempo, 24, { levantar: 0.22, ordem: 2, gomos: 14 });
  const lotes = [bolhas, escudos, canoas, flamulas, nuvens, centelhas, espinhos, chamas, gotas, faiscas, marcas];

  const particulas = Array.from({ length: 200 }, () => ({ idade: 9, vida: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s: 0, estrela: false, cor: BRANCO }));
  const ondas = Array.from({ length: 8 }, () => ({ idade: 9, vida: 1, x: 0, z: 0, raio: 1, cor: BRANCO }));
  let proxima = 0;
  let proximaOnda = 0;

  function soltar(n, x, y, z, forca, sobe, g, s, vida, tinta, ehEstrela = false) {
    for (let i = 0; i < n; i++) {
      const p = particulas[proxima];
      proxima = (proxima + 1) % particulas.length;
      const a = (i / n) * TAU + Math.random() * 0.6;
      const v = forca * (0.5 + Math.random() * 0.5);
      p.x = x; p.y = y; p.z = z;
      p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = sobe * (0.4 + Math.random() * 0.8);
      p.g = g; p.s = s * (0.7 + Math.random() * 0.6); p.idade = 0; p.vida = vida * (0.7 + Math.random() * 0.5); p.cor = tinta; p.estrela = ehEstrela;
    }
  }
  function onda(x, z, raio, vida, tinta) {
    const o = ondas[proximaOnda];
    proximaOnda = (proximaOnda + 1) % ondas.length;
    o.x = x; o.z = z; o.raio = raio; o.vida = vida; o.cor = tinta; o.idade = 0;
  }

  function ralo(r, nivel, t) {
    const cheio = RALO[nivel - 1];
    // abre depressa e fecha no último instante
    const raio = cheio * Math.min(1, Math.max(0.15, (2.5 - r.resta) * 4), Math.max(0.15, r.resta * 3));
    marcas.marca(MARCA.REDEMOINHO, r.x, r.z, raio, raio, 0, 0, RALO_AGUA, 0.85);
    for (let k = 0; k < 18; k++) {
      const u = (t * 0.9 + k / 18) % 1;
      const d = raio * (1 - u * u * 0.9);
      const a = k * 2.4 + u * 5;
      const x = r.x + Math.cos(a) * d;
      const z = r.z + Math.sin(a) * d;
      const s = 0.34 * Math.sin(u * Math.PI) + 0.05;
      gotas.por(x, alturaMar(x, z, t) + 0.6, z, s * 2.2, s, s, -a - 1.9, 0, 0, k % 3 ? AGUA : CIANO);
    }
  }

  function navio(mundo, j, t) {
    const poderes = j.poderes || SEM;
    const s = j.pod || SEM;
    const perto = foco(mundo);
    // o ralo fica no mar onde nasceu, mesmo com o dono longe
    if (s.ralo && poderes.ralo) ralo(s.ralo, poderes.ralo, t);
    if (j.afundado > 0 || Math.abs(j.x - perto.x) > LONGE || Math.abs(j.z - perto.z) > LONGE) return;
    if (mundo.estado === 'fim' && mundo.resultado !== 'vitoria') return;
    const y = alturaMar(j.x, j.z, t);
    const comp = j.comprimento;
    const larg = j.largura;
    const esc = j.escala || 1;
    const c = Math.cos(j.rumo);
    const sn = Math.sin(j.rumo);

    if (poderes.bolha && !(s.bolha > 0)) {
      const r = 1 + Math.sin(t * 3 + j.id * 2) * 0.025;
      bolhas.por(j.x, y + 0.9 * esc, j.z, comp * 0.74 * r, comp * 0.56 / r, Math.max(larg * 1.35, comp * 0.54) * r, -j.rumo, 0, 0, AZUL);
    }
    if (s.escudo > 0) {
      const n = Math.max(1, Math.min(6, Math.ceil((s.escudo / ((j.vidaMax || 100) * 0.2)) * 6)));
      for (let k = 0; k < n; k++) {
        const a = -t * 1.6 + (k / n) * TAU;
        const x = j.x + Math.cos(a) * (comp * 0.5 + 0.9);
        const z = j.z + Math.sin(a) * (comp * 0.5 + 0.9);
        // viradas para a câmera, balançando
        escudos.por(x, y + 1.3 + Math.sin(t * 4 + k) * 0.18, z, 1, 1, 1, Math.sin(t * 2 + k) * 0.5, 0, -0.55);
      }
    }
    if (s.furioso > 0) {
      marcas.marca(MARCA.ANEL, j.x, j.z, comp * 0.95, comp * 0.95, 0, 0.2, FURIA, 0.85 + 0.15 * Math.sin(t * 14));
      for (let k = 0; k < 10; k++) {
        const lado = k % 2 ? 1 : -1;
        const fx = (Math.floor(k / 2) / 4 - 0.5) * comp * 0.8;
        const fz = lado * larg * 0.52;
        const u = (t * 2.2 + k * 0.37) % 1;
        const tam = esc * 0.65 * (1 - u * 0.6);
        chamas.por(j.x + fx * c - fz * sn, y + (0.8 + u * 1.5) * esc, j.z + fx * sn + fz * c, tam, tam * 1.3, tam, 0, 0, 0, k % 3 ? FURIA : LARANJA);
      }
    }
    if (poderes.espinho) {
      const n = 10 + poderes.espinho * 2;
      const tam = esc * (0.85 + poderes.espinho * 0.1);
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5) / n) * TAU;
        const fx = Math.cos(a) * comp * 0.44;
        const fz = Math.sin(a) * larg * 0.52;
        const fora = j.rumo + Math.atan2(Math.sin(a) * comp, Math.cos(a) * larg);
        espinhos.por(j.x + fx * c - fz * sn, y + 0.55 * esc, j.z + fx * sn + fz * c, tam, tam, tam, -fora);
      }
    }
    if (poderes.canoa) {
      for (const canoa of canoasDe(mundo, j)) {
        const cy = alturaMar(canoa.x, canoa.z, t);
        const balanco = Math.sin(t * 5 + canoa.x) * 0.07;
        canoas.por(canoa.x, cy + 0.3, canoa.z, 1, 1, 1, -canoa.rumo, balanco);
        if (mundo.duelo) flamulas.por(canoa.x - Math.cos(canoa.rumo), cy + 0.5, canoa.z - Math.sin(canoa.rumo), 1, 1, 1, -canoa.rumo, 0, 0, cor1.set(corDe(j.id)));
        marcas.marca(MARCA.ANEL, canoa.x, canoa.z, 1.7, 1.1, canoa.rumo, 0.22, AGUA, 0.55);
      }
    }
    if (poderes.nuvem) {
      const n = poderes.nuvem;
      // ao lado e atrás na tela, para não tapar o convés
      const x = j.x - comp * 0.55 - 1.2 + Math.sin(t * 1.1 + j.id) * 0.5;
      const z = j.z - 0.8 + Math.cos(t * 0.9 + j.id) * 0.4;
      const ny = y + 3.6 * esc + Math.sin(t * 2.4 + j.id) * 0.25;
      const tam = 0.72 + n * 0.1;
      nuvens.por(x, ny, z, tam, tam, tam);
      marcas.marca(MARCA.SOMBRA, x, z, tam * 1.3, tam * 0.8, 0, 0, SOMBRA, 0.2);
      const bolts = n >= 4 ? 3 : n >= 2 ? 2 : 1;
      for (let k = 0; k < bolts; k++) {
        if ((t * 1.7 + k * 0.31 + j.id * 0.13) % 1 > 0.4) continue;
        centelhas.por(x + (k - (bolts - 1) / 2) * 0.85 * tam, ny - 1.15 * tam, z + 0.5 * tam, tam, tam, tam);
      }
    }
  }
  const cor1 = new THREE.Color();

  return {
    atualizar(mundo, dt, t) {
      tempo.value = t;
      for (const l of lotes) l.limpar();
      for (const j of mundo.jogadores) navio(mundo, j, t);
      for (const p of particulas) {
        if (p.idade >= p.vida) continue;
        p.idade += dt;
        p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= p.g * dt;
        const u = Math.min(1, p.idade / p.vida);
        const s = p.s * (1 - u * u);
        if (p.estrela) faiscas.deFrente(palco.camera, p.x, p.y, p.z, s, s, u * 3, p.cor);
        else gotas.por(p.x, Math.max(0.1, p.y), p.z, s, s * 1.5, s, 0, 0, 0, p.cor);
      }
      for (const o of ondas) {
        if (o.idade >= o.vida) continue;
        o.idade += dt;
        const u = Math.min(1, o.idade / o.vida);
        const r = o.raio * (0.25 + 0.75 * (1 - (1 - u) ** 2));
        marcas.marca(MARCA.ANEL, o.x, o.z, r, r, 0, 0.25 * (1 - u) + 0.05, o.cor, 1 - u * u);
      }
      for (const l of lotes) l.fechar();
    },
    reagir(evento, mundo) {
      if (evento.tipo !== 'bolha-estourou' && evento.tipo !== 'instalou') return;
      const j = mundo.jogadores.find((o) => o.id === evento.quem) ?? mundo.jogador;
      if (evento.tipo === 'instalou') {
        const e = j.encaixes.find((o) => o.id === evento.encaixe);
        if (!e) return;
        const c = Math.cos(j.rumo);
        const s = Math.sin(j.rumo);
        const x = j.x + e.local.x * c - e.local.z * s;
        const z = j.z + e.local.x * s + e.local.z * c;
        const y = (e.tipo === 'mastro' ? 4.2 : 1.9) * (j.escala || 1);
        soltar(12, x, y, z, 5, 4, 9, 0.75, 0.7, OURO, true);
        soltar(6, x, y, z, 2.5, 5, 9, 0.5, 0.6, BRANCO, true);
        return;
      }
      const nivel = j.poderes?.bolha ?? 1;
      const x = evento.x ?? j.x;
      const z = evento.z ?? j.z;
      const r = j.comprimento * 0.7;
      const gelo = nivel >= 4;
      // nos níveis que empurram, o anel vai até onde o estouro pega
      onda(x, z, nivel >= 3 ? 9 : r * 1.4, 0.55, gelo ? GELO : CIANO);
      onda(x, z, r, 0.35, BRANCO);
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * TAU;
        soltar(1, x + Math.cos(a) * r, 1.2 + Math.random() * 1.5, z + Math.sin(a) * r, 1, 6, 20, 0.45, 0.8, k % 3 ? AGUA : gelo ? GELO : CIANO);
      }
      soltar(18, x, 1.5, z, 11, 5, 18, 0.5, 0.7, gelo ? GELO : CIANO);
    },
    recomecar() {
      for (const p of particulas) p.idade = p.vida;
      for (const o of ondas) o.idade = o.vida;
      for (const l of lotes) { l.limpar(); l.fechar(); }
    },
  };
}
