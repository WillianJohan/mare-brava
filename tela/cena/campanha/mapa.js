// O tabuleiro como um mundinho de brinquedo: trilha, bandeiras e estrelas, a casa da vez, portais, o estaleiro,
// barquinhos, enfeites nas margens e a neblina que fecha o que ainda não abriu. As casas são ilhas (ilhas.js).
import { CASAS, ONDE_COMECA, casaDaVez, casaPerto, ALCANCE, casaAberta } from '../../../nucleo/campanha/tabuleiro.js';
import { fasePorId } from '../../../nucleo/campanha/fases.js';
import { THREE, toon, juntar, peca, alturaMar } from '../base.js';
import { acaso, p } from '../ilhas.js';
import { foco } from '../foco.js';
import { hora } from '../hora.js';
import { DIVISAS } from './temas.js';
import { DESENHO } from './marcas.js';
import { fechar, geometriaFacho, instancias, materialFacho, por, MAR_GLSL } from './comum.js';
import { seta } from './pontos.js';
import { sinalDoProgresso } from './sinal.js';
import { comBorda } from '../efeitos/formas.js';
import { enfeitesDoTabuleiro } from './margens.js';

const VOLTA = Math.PI * 2;
const PASSO_PONTO = 2.3;
const cor = (c) => new THREE.Color(c);
const ABERTO = cor('#ffffff');
const FUTURO = cor('#56688c');
const AMARELO = cor('#ffe14a');
const VERDE = cor('#6dff9a');
const CINZA = cor('#4a4f6e');
const BRANCO = cor('#ffffff');
const BANDEIRA = cor('#ff4a3d');
const CHEFES = new Set(CASAS.map((c) => c.id).filter((id) => fasePorId(id).objetivo.tipo === 'chefe'));
export const ESTALEIRO = { x: -17, z: -15 };

// a curva que passa por todas as casas, em pontinhos
function trilha() {
  const nos = [ONDE_COMECA, ...CASAS];
  const no = (i) => nos[Math.max(0, Math.min(nos.length - 1, i))];
  const saida = [];
  let resto = 0;
  for (let i = 0; i < nos.length - 1; i++) {
    const [a, b, c, d] = [no(i - 1), no(i), no(i + 1), no(i + 2)];
    let ax = b.x;
    let az = b.z;
    for (let k = 1; k <= 40; k++) {
      const u = k / 40;
      const f = (v0, v1, v2, v3) => 0.5 * (2 * v1 + (v2 - v0) * u + (2 * v0 - 5 * v1 + 4 * v2 - v3) * u * u + (3 * v1 - v0 - 3 * v2 + v3) * u * u * u);
      const x = f(a.x, b.x, c.x, d.x);
      const z = f(a.z, b.z, c.z, d.z);
      resto += Math.hypot(x - ax, z - az);
      ax = x;
      az = z;
      if (resto < PASSO_PONTO) continue;
      resto = 0;
      if (CASAS.some((o) => Math.hypot(o.x - x, o.z - z) < o.raio + 1.6)) continue;
      // o destino é a casa em que este trecho chega
      saida.push({ x, z, casa: i });
    }
  }
  return saida;
}

const estrela = () => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * VOLTA + Math.PI / 2;
    const r = i % 2 ? 0.46 : 1;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return juntar([peca(new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }), '#ffffff', { z: -0.18 })]);
};
const contornoEstrela = () => {
  const g = estrela();
  const c = g.attributes.color;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, 0.05, 0.02, 0.07);
  return g.scale(1.3, 1.3, 0.6).translate(0, 0, -0.2);
};
const ponto = () => juntar([
  peca(new THREE.CircleGeometry(0.74, 10), '#14244a', { rx: -Math.PI / 2 }),
  peca(new THREE.CircleGeometry(0.48, 10), '#ffffff', { rx: -Math.PI / 2, y: 0.05 }),
]);
const bandeira = () => juntar([
  peca(new THREE.CylinderGeometry(0.14, 0.17, 6, 5), '#3a2416', { y: 3 }),
  peca(new THREE.SphereGeometry(0.3, 6, 4), '#ffb000', { y: 6.1 }),
  peca(new THREE.BoxGeometry(2.2, 0.72, 0.12), '#ffffff', { x: 1.2, y: 5.45 }),
  peca(new THREE.BoxGeometry(1.5, 0.66, 0.12), '#ffffff', { x: 0.85, y: 4.8 }),
]);
const barquinho = () => juntar([
  peca(new THREE.CylinderGeometry(0.55, 0.3, 2, 6), '#c9573a', { rz: Math.PI / 2, y: 0.25, sz: 0.9 }),
  peca(new THREE.ConeGeometry(0.55, 0.8, 6), '#c9573a', { x: 1.35, y: 0.25, rz: -Math.PI / 2, sz: 0.9 }),
  peca(new THREE.BoxGeometry(1.7, 0.14, 0.8), '#f4d59a', { y: 0.62 }),
  peca(new THREE.CylinderGeometry(0.06, 0.06, 2, 4), '#4a3040', { y: 1.6 }),
  peca(new THREE.ConeGeometry(0.85, 1.7, 3), '#fff6e6', { x: -0.05, y: 1.75, sz: 0.14 }),
]);

// o portal de cada mundo novo: um arco com a cara de lá
const PORTAIS = [
  { pilar: '#7a5030', arco: '#46ad48', topo: '#6cc246', luz: '#e8ff8a' },
  { pilar: '#4c4034', arco: '#7f8f3a', topo: '#a35cb0', luz: '#e8f58c' },
  { pilar: '#3a2b3c', arco: '#f4ecd2', topo: '#ff7a2a', luz: '#ffae2b' },
  { pilar: '#6fa8e8', arco: '#cfeaff', topo: '#ffffff', luz: '#8affe0' },
];
function portais() {
  const pecas = [];
  DIVISAS.forEach((x, k) => {
    const { pilar, arco, topo, luz } = PORTAIS[k];
    const a = CASAS[k * 5 + 4];
    const b = CASAS[k * 5 + 5];
    const z = (a.z + b.z) / 2;
    const base = pecas.length;
    const meio = 6;
    for (const l of [-1, 1]) {
      pecas.push(p(new THREE.CylinderGeometry(2, 2.4, 1.6, 7), '#8f93a8', { z: l * meio, y: 0.2 }));
      pecas.push(p(new THREE.CylinderGeometry(0.85, 1.25, 7, 6), pilar, { z: l * meio, y: 4.2 }));
      pecas.push(p(new THREE.ConeGeometry(1.3, 2, 6), topo, { z: l * meio, y: 9 }));
      pecas.push(p(new THREE.IcosahedronGeometry(0.62, 0), luz, { x: 0.3, z: l * meio, y: 10.5 }));
    }
    // o arco é uma peça só; o que muda é o que cresce nele
    pecas.push(p(new THREE.TorusGeometry(meio, k === 3 ? 0.55 : 0.7, 5, 18, Math.PI), k === 0 ? pilar : arco, { y: 7, ry: Math.PI / 2, sy: 0.65 }));
    const r = acaso(k + 40);
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * Math.PI;
      const z = Math.cos(t) * meio;
      const y = 7 + Math.sin(t) * meio * 0.65;
      if (k === 0) {
        pecas.push(p(new THREE.IcosahedronGeometry(1, 1), i % 3 ? arco : topo, { x: r(-0.6, 0.6), y: y + r(0, 0.6), z: z + r(-0.4, 0.4), s: r(0.6, 1.25), sy: r(0.45, 0.8), ry: r(0, 3) }, 0.15));
        if (i % 2) pecas.push(p(new THREE.CylinderGeometry(0.09, 0.05, 2.6, 4), topo, { y: y - 1.6, z }, 0.3));
      } else if (k === 1) {
        if (i % 2 === 0) continue;
        const desce = r(0.7, 1.8);
        pecas.push(p(new THREE.CylinderGeometry(0.05, 0.05, desce, 4), pilar, { y: y - desce / 2, z }, 0.15));
        pecas.push(p(new THREE.BoxGeometry(0.75, 0.9, 0.75), luz, { y: y - desce - 0.4, z, ry: 0.7 }, 0.2));
        pecas.push(p(new THREE.ConeGeometry(0.7, 0.5, 4), topo, { y: y - desce + 0.25, z, ry: 0.7 + Math.PI / 4 }, 0.2));
      } else if (i > 0 && i < 14) {
        const gelo = k === 3;
        const alto = gelo ? r(1.2, 3) : 1.8;
        pecas.push(p(new THREE.ConeGeometry(gelo ? 0.55 : 0.4, alto, 5), i % 2 ? topo : gelo ? luz : arco, { y: y + Math.sin(t) * alto * 0.5, z: z + Math.cos(t) * alto * 0.5, rx: Math.PI / 2 - t }));
      }
    }
    // virado um pouco para a câmera, senão só se vê o perfil
    const m = new THREE.Matrix4().makeRotationY(0.9).setPosition(x, 0, z);
    for (let i = base; i < pecas.length; i++) pecas[i].applyMatrix4(m);
  });
  return juntar(pecas);
}

function estaleiro() {
  const pc = [];
  const tabua = (x, z, l, f, y = 1) => pc.push(p(new THREE.BoxGeometry(l, 0.3, f), '#b5763c', { x, y, z }));
  tabua(0, 0, 13, 6);
  for (let x = -6; x <= 6; x += 1.5) tabua(x, 0, 0.12, 6.1, 1.14);
  tabua(4, 5, 3, 5);
  for (const x of [-6, -2, 2, 6]) for (const z of [-2.7, 2.7]) pc.push(p(new THREE.CylinderGeometry(0.35, 0.35, 2.6, 6), '#6b3b24', { x, y: 0.1, z }));
  for (const z of [6.8, 3.6]) for (const x of [2.8, 5.2]) pc.push(p(new THREE.CylinderGeometry(0.28, 0.28, 2.4, 6), '#6b3b24', { x, y: 0.1, z }));
  // barracão de telhado vermelho
  pc.push(p(new THREE.BoxGeometry(4.2, 3, 3.4), '#f0d9a8', { x: -4, y: 2.6, z: -1 }));
  pc.push(p(new THREE.ConeGeometry(3.6, 2, 4), '#e8503a', { x: -4, y: 5.1, z: -1, ry: Math.PI / 4 }));
  pc.push(p(new THREE.BoxGeometry(1.4, 1.9, 0.2), '#5d3820', { x: -4.6, y: 2, z: 0.75 }));
  pc.push(p(new THREE.BoxGeometry(0.9, 0.9, 0.2), '#ffe36b', { x: -2.9, y: 2.9, z: 0.75 }));
  pc.push(p(new THREE.BoxGeometry(0.7, 2, 0.7), '#8f93a8', { x: -5.3, y: 5.4, z: -1.6 }));
  // um casco pela metade no berço
  pc.push(p(new THREE.BoxGeometry(5.4, 0.3, 0.4), '#7a4a2b', { x: 1.6, y: 1.8, z: -0.4 }));
  for (let i = 0; i < 6; i++) pc.push(p(new THREE.TorusGeometry(1.5 - Math.abs(i - 2.5) * 0.18, 0.15, 4, 8, Math.PI), '#e9a23f', { x: -0.4 + i * 0.8, y: 3.1, z: -0.4, ry: Math.PI / 2, rz: Math.PI }));
  for (const l of [-1, 1]) pc.push(p(new THREE.BoxGeometry(3, 0.9, 0.18), '#c98a4b', { x: 0.8, y: 2.3, z: -0.4 + l * 1.15, rx: -l * 0.5 }));
  for (const [x, z] of [[5.6, -2], [5, -0.9], [4.4, 5.6]]) pc.push(p(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 8), '#a8622f', { x, y: 1.7, z }));
  // torre do guindaste
  pc.push(p(new THREE.CylinderGeometry(0.34, 0.55, 7.4, 6), '#ffb618', { x: 4.6, y: 4.8, z: 1.8 }));
  for (let i = 0; i < 4; i++) pc.push(p(new THREE.BoxGeometry(1.1, 0.18, 1.1), '#33304a', { x: 4.6, y: 2 + i * 1.8, z: 1.8, ry: 0.78, s: 1 - i * 0.1 }));
  return juntar(pc);
}
// o braço: gira no alto da torre, com a caixa pendurada
const braco = () => juntar([
  peca(new THREE.BoxGeometry(8.4, 0.45, 0.45), '#ffb618', { x: 2.4 }),
  peca(new THREE.BoxGeometry(1.5, 1, 1), '#33304a', { x: -2.2, y: -0.2 }),
  peca(new THREE.ConeGeometry(0.55, 0.9, 4), '#e8503a', { y: 0.65 }),
  peca(new THREE.CylinderGeometry(0.05, 0.05, 3, 4), '#33304a', { x: 6, y: -1.6 }),
  peca(new THREE.BoxGeometry(1.4, 1.1, 1.4), '#c98a4b', { x: 6, y: -3.6 }),
  peca(new THREE.BoxGeometry(1.5, 0.2, 1.5), '#7a4a26', { x: 6, y: -3.4 }),
]);

// nuvens baixas e fofas fechando o caminho
function nevoeiro(cena) {
  const N = 110;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const r = acaso(91);
  const onde = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    // ralas na beirada, fechadas mais adiante
    const fundo = i < 26;
    onde.set([fundo ? -1 + r(0, 9) : 13 + r(0, 62), ((i * 0.618) % 1) * 130 - 72, fundo ? r(2, 3.4) : r(5.5, 9.5), r(0, 1)], i * 4);
  }
  g.setAttribute('onde', new THREE.InstancedBufferAttribute(onde, 4));
  g.instanceCount = N;
  const u = { uT: { value: 0 }, uLimite: { value: 0 }, uCor: { value: new THREE.Color() }, uTopo: { value: new THREE.Color() } };
  const malha = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 onde; uniform float uT, uLimite;
      varying vec2 vL; varying float vS, vDentro;
      ${MAR_GLSL}
      void main() {
        float s = onde.z;
        vec3 c = vec3(uLimite + onde.x + sin(uT * 0.22 + onde.w * 20.0) * 2.0, s * 0.55 + sin(uT * 0.5 + onde.w * 40.0) * 0.4, onde.y + sin(uT * 0.13 + onde.w * 9.0) * 3.0);
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * s * vec2(1.25, 0.85);
        vL = position.xy;
        vS = onde.w;
        vDentro = smoothstep(1.0, 17.0, onde.x);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uCor, uTopo; uniform float uT;
      varying vec2 vL; varying float vS, vDentro;
      void main() {
        float a = atan(vL.y, vL.x);
        float r = length(vL) * (1.0 + 0.09 * sin(a * 5.0 + vS * 30.0 + uT * 0.4) + 0.05 * sin(a * 9.0 - vS * 17.0));
        if (r > 1.0) discard;
        vec3 cor = mix(uCor, uTopo, 0.12 + 0.5 * smoothstep(-0.4, 0.8, vL.y + 0.2 * sin(vL.x * 4.0 + vS * 9.0)));
        cor = mix(cor, uCor * 0.82, smoothstep(-0.1, -0.9, vL.y) * 0.7);
        gl_FragColor = vec4(cor, (1.0 - smoothstep(0.55, 1.0, r)) * mix(0.42, 0.95, vDentro));
        #include <colorspace_fragment>
      }`,
  }));
  malha.frustumCulled = false;
  malha.renderOrder = 10;
  malha.visible = false;
  cena.add(malha);
  return { malha, u };
}

export function criarTabuleiro(cena, desenhos) {
  const basico = () => new THREE.MeshBasicMaterial({ vertexColors: true });
  const pontos = instancias(cena, ponto(), basico(), 90);
  const bandeiras = instancias(cena, bandeira(), toon({ emissive: '#2a0a04' }), 26);
  const estrelas = instancias(cena, estrela(), basico(), 78);
  const fundos = instancias(cena, contornoEstrela(), basico(), 78);
  const indica = instancias(cena, comBorda(seta('#ffe14a', '#e8503a'), 0.2, '#1b1430'), basico(), 1);
  const baliza = instancias(cena, geometriaFacho('#fff2a0', 1.3), materialFacho(), 1, 6);
  const barcos = instancias(cena, barquinho(), toon(), 8);
  const puffs = instancias(cena, new THREE.IcosahedronGeometry(1, 1), toon({ vertexColors: false, color: '#f0eaf2', emissive: '#4a4452' }), 6);
  pontos.setColorAt(0, ABERTO);
  estrelas.setColorAt(0, ABERTO);
  bandeiras.setColorAt(0, ABERTO);
  const todas = [pontos, bandeiras, estrelas, fundos, indica, baliza, barcos, puffs];

  const nevoa = nevoeiro(cena);
  const material = toon();
  const fixos = new THREE.Group();
  const arcos = new THREE.Mesh(portais(), material);
  const oficina = new THREE.Mesh(estaleiro(), material);
  oficina.position.set(ESTALEIRO.x, 0, ESTALEIRO.z);
  const guindaste = new THREE.Mesh(braco(), toon());
  guindaste.position.set(ESTALEIRO.x + 4.6, 8.7, ESTALEIRO.z + 1.8);
  fixos.add(arcos, oficina, guindaste, ...enfeitesDoTabuleiro(material));
  fixos.visible = false;
  cena.add(fixos);

  const passos = trilha();
  let vez = null;
  let sinal = -1;

  function esconder() {
    fixos.visible = nevoa.malha.visible = false;
    for (const m of todas) { m.count = 0; fechar(m); }
  }

  return {
    recomecar() { vez = null; esconder(); },
    atualizar(mundo, t) {
      if (mundo.fase?.id !== 'mapa') { if (fixos.visible) esconder(); return; }
      const { progresso, limite } = mundo.fase;
      const j = foco(mundo);
      // só se procura de novo quando o progresso muda
      if (sinal !== sinalDoProgresso(mundo) || !vez) { sinal = sinalDoProgresso(mundo); vez = casaDaVez(progresso); }
      const vencido = vez.id in progresso; // tudo vencido
      fixos.visible = nevoa.malha.visible = true;
      for (const m of todas) m.count = 0;

      // a trilha: branca até a casa da vez, com uma luz correndo pelo último trecho
      const ate = CASAS.indexOf(vez);
      let passo = 0;
      for (let i = 0; i < passos.length; i++) {
        const q = passos[i];
        if (Math.abs(q.x - j.x - 8) > 34 || Math.abs(q.z - j.z) > 60) continue;
        const aberto = q.casa <= ate;
        const corre = aberto && q.casa === ate && !vencido ? Math.max(0, Math.sin(i * 0.7 - t * 6)) : 0;
        const s = aberto ? 0.9 + corre * 0.55 : 0.6;
        por(pontos, q.x, alturaMar(q.x, q.z, t) + 0.14, q.z, 0, s, 1, s, 0, aberto ? (corre > 0.5 ? AMARELO : ABERTO) : FUTURO);
        passo++;
      }

      for (let k = 0; k < CASAS.length; k++) {
        const c = CASAS[k];
        if (Math.abs(c.x - j.x) > 70) continue;
        const nota = progresso[c.id];
        if (nota === undefined) continue;
        por(bandeiras, c.x - c.raio * 0.72, 0.9, c.z + c.raio * 0.68, Math.sin(t * 2.4 + k) * 0.22, 1, 1, 1, 0, CHEFES.has(c.id) ? AMARELO : BANDEIRA);
        // as três estrelas na frente da ilha
        for (let e = 0; e < 3; e++) {
          const meio = e === 1;
          const x = c.x + (e - 1) * 2.2;
          const z = c.z + c.raio + (meio ? 2.1 : 1.6);
          const y = (meio ? 2.6 : 2.2) + Math.sin(t * 2 + k + e) * 0.14;
          const s = meio ? 1.15 : 0.95;
          por(estrelas, x, y, z, 0, e < nota ? s : s * 0.82, e < nota ? s : s * 0.82, s, 0, e < nota ? AMARELO : CINZA);
          por(fundos, x, y, z, 0, e < nota ? s : s * 0.82, e < nota ? s : s * 0.82, s);
        }
      }

      if (!vencido) {
        const pulo = Math.abs(Math.sin(t * 3.2));
        const y = 10.5 + pulo * 1.6;
        const aperta = 1 + (1 - pulo) * 0.12;
        por(indica, vez.x, y, vez.z + 1, Math.sin(t * 1.4) * 0.35, 1.7 * aperta, 1.7 / aperta, 1.7);
        por(baliza, vez.x, 0.2, vez.z, t * 0.4, vez.raio * 0.72, 7.5, vez.raio * 0.72);
        for (let k = 0; k < 2; k++) {
          const f = (t * 0.55 + k / 2) % 1;
          desenhos.marca(DESENHO.ANEL, vez.x, vez.z, vez.raio + 1 + f * 4.5, AMARELO, 0.16 * (1 - f) + 0.03, 0, 0, (1 - f * f) * 0.8);
        }
      }
      // encostou: o anel fecha em volta, convidando a entrar
      const perto = casaPerto(j);
      if (perto && casaAberta(progresso, perto.id)) {
        const r = perto.raio + ALCANCE;
        desenhos.marca(DESENHO.ANEL, perto.x, perto.z, r, VERDE, 0.55 / r, 0, 1, 0.9);
      }

      // barquinhos passeando em volta de umas casas
      for (let k = 1; k < CASAS.length && barcos.count < barcos.instanceMatrix.count; k += 3) {
        const c = CASAS[k];
        if (Math.abs(c.x - j.x) > 60 || c.x > limite) continue;
        const a = t * 0.17 * (k % 2 ? 1 : -1) + k;
        const r = c.raio + 5.5;
        const x = c.x + Math.cos(a) * r;
        const z = c.z + Math.sin(a) * r * 0.8;
        por(barcos, x, alturaMar(x, z, t) - 0.05, z, -a - (k % 2 ? 1 : -1) * Math.PI / 2, 1, 1, 1, Math.sin(t * 2 + k) * 0.08);
      }
      // a chaminé do estaleiro
      for (let k = 0; k < 4; k++) {
        const f = (t * 0.25 + k / 4) % 1;
        const s = 0.8 * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.06));
        por(puffs, ESTALEIRO.x - 5.3 + f * f * 2.4, 6.6 + f * 3.5, ESTALEIRO.z - 1.6 - f, k + f, s);
      }
      guindaste.rotation.y = Math.sin(t * 0.35) * 0.9 - 0.5;

      for (const m of todas) fechar(m);
      nevoa.u.uT.value = t;
      nevoa.u.uLimite.value = limite;
      nevoa.u.uCor.value.copy(hora.fundo);
      nevoa.u.uTopo.value.copy(hora.ceu);
    },
  };
}
