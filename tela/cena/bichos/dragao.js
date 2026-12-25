// Dragão do Vulcão: couro de obsidiana, barriga em brasa e asas roxas. Peças em "raios do chefe", frente em +x.
// Só lê `acao`, `aviso` e `salto`, que viajam na rede. A queda é desenhada depois que ele some do mundo.
import { THREE, alturaMar } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, triangulos, material, lote, por, enviar, compor, tinta, manchar } from './pecas.js';
import { afundado, criarEnfeites } from './entrada.js';

const lados = [-1, 1];
const COURO = '#3d2a5e', ESCURO = '#241640', BARRIGA = '#ffb62e', BRASA = '#ffdf45', CHIFRE = '#fff0c2', MEMBRANA = '#c0309a', OSSO = '#4a2670', PONTA = '#160c24';
const QUEDA = 3.2;
const PORTE = 0.84; // o desenho é um pouco menor que o alcance das asas pediria, para caber na tela em pé

function tronco() {
  const p = [
    P(esfera(0.62, 12, 9), COURO, { y: 0.1, sx: 1.25, sy: 0.82, sz: 0.95 }),
    P(esfera(0.48, 10, 7), COURO, { x: 0.45, y: 0.2 }),
    P(esfera(0.46, 10, 6), BARRIGA, { x: 0.32, y: -0.02, sx: 1.4, sy: 0.72, sz: 1.02 }, { brilho: 0.45 }),
  ];
  // placas da barriga e rachaduras de lava
  for (let k = 0; k < 4; k++) p.push(P(caixa(0.07, 0.06, 0.66 - k * 0.07), '#c96a10', { x: 0.82 - k * 0.24, y: -0.22 - Math.min(k, 2) * 0.03, rz: 0.3 - k * 0.1 }, { brilho: 0.3 }));
  for (const s of lados) {
    for (const [x, z, giro, n] of [[0.05, 0.5, 0.6, 0.34], [-0.4, 0.44, -0.5, 0.3], [0.42, 0.36, -0.3, 0.2]]) {
      const y = 0.1 + 0.5 * Math.sqrt(Math.max(0.1, 1 - (x / 0.78) ** 2 - (z / 0.6) ** 2));
      p.push(P(caixa(n, 0.04, 0.045), BRASA, { x, y, z: s * z, ry: s * giro, rx: s * 0.6 }, { brilho: 0.9 }));
    }
    // patas recolhidas com garras
    for (const [x, t] of [[0.42, 1], [-0.45, 1.2]]) {
      p.push(P(esfera(0.22 * t, 8, 6), COURO, { x, y: -0.12, z: s * 0.52, sx: 1.1 }));
      p.push(P(cilindro(0.09, 0.13, 0.34, 6), ESCURO, { x: x + 0.14, y: -0.3, z: s * 0.6, rz: 0.7 }));
      for (let k = -1; k <= 1; k++) p.push(P(cone(0.04, 0.17, 4), CHIFRE, { x: x + 0.34, y: -0.4, z: s * 0.6 + k * 0.08, rz: -1.9 }));
    }
  }
  for (let k = 0; k < 5; k++) p.push(P(cone(0.11, 0.36 - Math.abs(k - 1.5) * 0.04, 4), BRASA, { x: 0.45 - k * 0.27, y: 0.66 - Math.abs(k - 1.5) * 0.045, rz: 0.55, sz: 0.4 }, { brilho: 0.55 }));
  return manchar(unir(p), 0.14);
}

// pescoço e cabeça; a origem é a base do pescoço
function cabeca() {
  const p = [];
  for (let k = 0; k < 3; k++) {
    const x = 0.1 + k * 0.23, y = 0.1 + k * 0.2;
    p.push(P(esfera(0.3 - k * 0.025, 9, 6), COURO, { x, y }));
    p.push(P(esfera(0.22 - k * 0.02, 8, 5), BARRIGA, { x: x + 0.1, y: y - 0.1 }, { brilho: 0.45 }));
    p.push(P(cone(0.08, 0.24, 4), BRASA, { x: x - 0.18, y: y + 0.24, rz: 0.9, sz: 0.45 }, { brilho: 0.55 }));
  }
  p.push(
    P(esfera(0.36, 11, 8), COURO, { x: 0.86, y: 0.7, sz: 1.08 }),
    // focinho
    P(esfera(0.24, 10, 6), COURO, { x: 1.24, y: 0.66, sx: 1.5, sy: 0.7, sz: 1.05 }),
    P(caixa(0.5, 0.05, 0.3), '#ff5a1a', { x: 1.2, y: 0.53 }, { brilho: 0.8 }),
  );
  for (const s of lados) {
    // olhos acesos sob a sobrancelha brava
    p.push(P(esfera(0.135, 9, 6), '#eaff3a', { x: 1.0, y: 0.85, z: s * 0.23 }, { brilho: 0.85 }));
    p.push(P(caixa(0.05, 0.13, 0.04), PONTA, { x: 1.11, y: 0.88, z: s * 0.25 }));
    p.push(P(caixa(0.2, 0.08, 0.3), ESCURO, { x: 1.0, y: 0.98, z: s * 0.23, rx: -s * 0.42, ry: -s * 0.45 }));
    // chifres para trás
    p.push(P(cone(0.11, 0.62, 6), CHIFRE, { x: 0.52, y: 1.02, z: s * 0.26, rz: 1.2, rx: s * 0.45 }, { brilho: 0.2 }));
    p.push(P(cone(0.065, 0.32, 5), CHIFRE, { x: 0.62, y: 0.68, z: s * 0.42, rz: 1.6, rx: s * 0.9 }, { brilho: 0.2 }));
    p.push(P(bola(0.05), BRASA, { x: 1.56, y: 0.74, z: s * 0.11 }, { brilho: 1 }));
    for (let k = 0; k < 4; k++) p.push(P(cone(0.035, 0.13, 4), CHIFRE, { x: 1.1 + k * 0.13, y: 0.49, z: s * (0.19 - k * 0.012), rx: Math.PI }, { brilho: 0.2 }));
  }
  return manchar(unir(p), 0.12);
}
// queixo; a origem é a dobradiça
function queixo() {
  const p = [
    P(esfera(0.22, 9, 6), BARRIGA, { x: 0.28, y: -0.06, sx: 1.6, sy: 0.45, sz: 1.0 }, { brilho: 0.4 }),
    P(caixa(0.44, 0.03, 0.24), '#e0302a', { x: 0.28, y: 0.02 }, { brilho: 0.6 }),
  ];
  for (const s of lados) for (let k = 0; k < 3; k++) p.push(P(cone(0.032, 0.11, 4), CHIFRE, { x: 0.3 + k * 0.13, y: 0.07, z: s * (0.16 - k * 0.012) }, { brilho: 0.2 }));
  return unir(p);
}

// membrana com espessura (o contorno precisa de volume): leque a partir do primeiro ponto, espelhada pelo lado s
export function chapa(pontos, s, meia, cor, opcoes) {
  const pts = pontos.map(([x, z]) => [x, s * z]);
  // no sentido em que a face de cima olha para cima, dos dois lados
  const area = pts.reduce((n, [x, z], k) => { const [bx, bz] = pts[(k + 1) % pts.length]; return n + x * bz - bx * z; }, 0);
  if (area > 0) pts.splice(1, pts.length - 1, ...pts.slice(1).reverse());
  const v = [];
  const em = ([x, z], y) => [x, y, z];
  pts.forEach((a, k) => {
    const b = pts[(k + 1) % pts.length];
    if (k > 0 && k < pts.length - 1) v.push(...em(pts[0], meia), ...em(a, meia), ...em(b, meia), ...em(pts[0], -meia), ...em(b, -meia), ...em(a, -meia));
    v.push(...em(a, meia), ...em(a, -meia), ...em(b, -meia), ...em(a, meia), ...em(b, -meia), ...em(b, meia));
  });
  return P(triangulos(v), cor, {}, opcoes);
}

// asa do lado s (+1 direita); a origem é o ombro. Membrana recortada entre os dedos.
function asa(s) {
  const no = (x, z, y = 0) => [x, y, s * z];
  const cotovelo = [0.42, 0.85], punho = [0.3, 1.45];
  const borda = [punho, [0.15, 2.55], [-0.28, 1.95], [-0.68, 2.2], [-0.82, 1.55], [-1.22, 1.5], [-0.95, 0.9], [-1.05, 0.45], [-0.45, 0.12]];
  const p = [chapa([cotovelo, ...borda, [0.12, 0.05]], s, 0.035, MEMBRANA, { brilho: 0.25 })];
  const osso = ([ax, az], [bx, bz], r) => P(cilindro(r * 0.55, r, Math.hypot(bx - ax, bz - az), 6), OSSO, { x: (ax + bx) / 2, y: 0.05, z: (s * (az + bz)) / 2, rz: Math.PI / 2, ry: Math.atan2(s * (bz - az), ax - bx) });
  p.push(osso([0.05, 0], cotovelo, 0.13), osso(cotovelo, punho, 0.1));
  for (const dedo of [borda[1], borda[3], borda[5]]) p.push(osso(punho, dedo, 0.055));
  p.push(P(cone(0.08, 0.3, 5), CHIFRE, { x: 0.5, y: 0.03, z: s * 1.5, rz: -Math.PI / 2 }, { brilho: 0.2 }));
  for (const [x, z] of [borda[1], borda[3], borda[5]]) p.push(P(bola(0.06), BRASA, { x, y: 0.02, z: s * z }, { brilho: 0.8 }));
  return unir(p).scale(0.9, 1, 0.86);
}

// gomo do rabo, raio 1
function gomo() {
  return manchar(unir([
    P(esfera(1, 8, 6), COURO, { sx: 1.35 }),
    P(esfera(0.75, 7, 4), BARRIGA, { y: -0.45, sx: 1.4, sy: 0.6 }, { brilho: 0.35 }),
    P(cone(0.4, 1.1, 4), BRASA, { y: 1.1, rz: 0.55, sz: 0.4 }, { brilho: 0.55 }),
  ]), 0.14);
}
function ferrao() {
  return unir([
    P(cone(0.6, 1.4, 6), COURO, { rz: Math.PI / 2 }),
    P(new THREE.OctahedronGeometry(1), BRASA, { x: -0.95, sx: 1.2, sy: 0.3, sz: 0.85 }, { brilho: 0.75 }),
  ]);
}

const suave = (f) => { const x = Math.min(1, Math.max(0, f)); return x * x * (3 - 2 * x); };
const mistura = (a, b, f) => a + (b - a) * f;

export function criarDragao(cena) {
  const mat = material();
  const corpo = lote(cena, tronco(), mat, 1, 0.022);
  const testa = lote(cena, cabeca(), mat, 1, 0.022);
  const boca = lote(cena, queixo(), mat, 1, 0.02);
  const asas = lados.map((s) => lote(cena, asa(s), mat, 1, 0.022));
  const GOMOS = 7;
  const rabo = lote(cena, gomo(), mat, GOMOS, 0.14);
  const ponta = lote(cena, ferrao(), mat, 1, 0.12);
  // faíscas, vento das asas e a água da queda
  const poeira = lote(cena, unir([P(bola(1), '#ffffff', {}, { brilho: 0.8 })]), mat, 70);
  const enfeites = criarEnfeites(cena);
  const lotes = [corpo, testa, boca, ...asas, rabo, ponta, poeira];
  const base = new THREE.Matrix4(), junta = new THREE.Matrix4(), m = new THREE.Matrix4();
  const cor = new THREE.Color(), pintura = new THREE.Color(), brasa = new THREE.Color();
  // a pose persegue o alvo, para nenhuma troca de golpe dar solavanco
  const pose = { alto: 0.55, arfa: 0, pescoco: 0, boca: 0, bater: 0.45, ritmo: 4.5, abre: 0.06, fecha: 0.15 };
  const alvo = { ...pose };
  const ultimo = { id: -1, x: 0, z: 0, rumo: 0, raio: 0, alto: 0 };
  let acao = '', desde = 0, fase = 0, antes = 0, caiu = -1, visto = false;

  function assentar(x, y, z, rumo, R, p, rola, giro) {
    compor(base, x, y, z, -rumo + giro, R, R, R, p.arfa, rola);
    por(corpo, base, pintura);
    const bate = Math.sin(fase);
    lados.forEach((s, k) => {
      // ry dobra para trás, rx bate
      compor(m, 0.22, 0.42, s * 0.36, -s * p.fecha, 1, 1, 1, 0, -s * (p.abre + bate * p.bater));
      m.premultiply(base);
      por(asas[k], m, pintura);
    });
    compor(junta, 0.55, 0.22, 0, 0, 1, 1, 1, p.pescoco);
    junta.premultiply(base);
    por(testa, junta, pintura);
    compor(m, 0.92, 0.52, 0, 0, 1, 1, 1, -p.boca);
    m.premultiply(junta);
    por(boca, m, pintura);
  }

  // o rabo segue em gomos, serpenteando
  function caudar(t, p, mole) {
    let x = -0.66, y = 0.08;
    for (let k = 0; k <= GOMOS; k++) {
      const f = k / GOMOS;
      const g = 0.3 * (1 - f * 0.72);
      const z = Math.sin(t * 3 - k * 0.7) * 0.34 * f * mole;
      x -= k ? g * 1.25 : 0;
      y += (Math.sin(t * 2.2 - k * 0.6) * 0.05 - 0.03) * mole;
      const ry = -Math.cos(t * 3 - k * 0.7) * 0.5 * f * mole;
      if (k < GOMOS) compor(m, x, y, z, ry, g, g, g);
      else compor(m, x - 0.06, y, z, ry, 0.2);
      m.premultiply(base);
      por(k < GOMOS ? rabo : ponta, m, pintura);
    }
  }

  function grao(x, y, z, s, c, giro = 0, alongado = 1) {
    compor(m, x, y, z, giro, s, s * alongado, s);
    por(poeira, m, c);
  }

  function zerar() { for (const l of lotes) { l.malha.count = 0; if (l.casca) l.casca.count = 0; } enfeites.zerar(); visto = false; }

  return {
    zerar,
    esquecer() { ultimo.id = -1; caiu = -1; },
    desenhar(i, jogador, t, sombra, aura, rastro, nascer) {
      if (i.acao !== acao) { acao = i.acao; desde = t; }
      const dt = Math.min(0.1, Math.max(0, t - antes));
      antes = t;
      visto = true; caiu = -1;
      const R = i.raio * PORTE * nascer(i);
      const a = Math.min(1, i.aviso);
      const ferido = i.vida < i.vidaMax / 2;
      const sobe = afundado(i);
      const ha = t - desde;

      alvo.alto = 0.62; alvo.arfa = 0.04; alvo.pescoco = 0; alvo.boca = 0.06; alvo.bater = 0.42; alvo.ritmo = ferido ? 7 : 5.5; alvo.abre = 0.12; alvo.fecha = 0.12;
      if (acao === 'mirando') Object.assign(alvo, { alto: 1.15, arfa: 0.28, pescoco: 0.25, boca: 0.2 + a * 0.4, bater: 0.3, ritmo: 11, abre: 0.5 });
      else if (acao === 'rasante') Object.assign(alvo, { alto: 0.8, arfa: -0.12, pescoco: -0.3, boca: 0.75, bater: 0.14, ritmo: 14, abre: 0.05, fecha: 0.3 });
      else if (acao === 'cansado') Object.assign(alvo, { alto: 0.12, arfa: 0, pescoco: -0.45 + Math.sin(t * 7) * 0.07, boca: 0.35 + Math.sin(t * 7) * 0.15, bater: 0.04, ritmo: 3, abre: -0.12, fecha: 0.6 });
      else if (acao === 'pousando') Object.assign(alvo, { alto: mistura(1.1, 0.14, suave(a)), arfa: 0.3, pescoco: 0, boca: 0.1, bater: 0.7, ritmo: 11, abre: 0.4 });
      else if (acao === 'batendo') Object.assign(alvo, { alto: 0.2, arfa: 0.24, pescoco: -0.12, boca: 0.3, bater: 0.95, ritmo: 8, abre: 0.3, fecha: -0.05 });
      else if (acao === 'decolando') Object.assign(alvo, { alto: 0.9, bater: 0.8, ritmo: 11 });
      else if (acao === 'rugindo') Object.assign(alvo, { alto: 0.3, arfa: 0.32, pescoco: 0.65, boca: 0.3 + a * 0.55, bater: 0.12, ritmo: 16, abre: 0.3 + a * 0.45 });
      else if (acao === 'brasas') Object.assign(alvo, { alto: 0.3, arfa: 0.2, pescoco: ha < 0.6 ? 0.7 : 0.25, boca: ha < 0.6 ? 0.85 : 0.2, bater: 0.15, ritmo: 6, abre: 0.6 });
      else if (acao === 'furia') Object.assign(alvo, { alto: 0.75, arfa: 0.35, pescoco: 0.6, boca: 0.9, bater: 0.35, ritmo: 20, abre: 0.7, fecha: -0.1 });
      // chegada: sobe do fundo com as asas fechadas e as abre num rugido
      if (i.idade < 2) Object.assign(alvo, { pescoco: 0.55, boca: i.idade > 1 ? 0.85 : 0.1, fecha: i.idade > 0.9 ? -0.1 : 1.1, abre: i.idade > 0.9 ? 0.75 : 0.2, bater: i.idade > 1.2 ? 0.3 : 0 });
      const k = i.gelo > 0 ? 0 : 1 - Math.exp(-dt * 9);
      for (const c in pose) pose[c] += (alvo[c] - pose[c]) * k;
      fase += dt * pose.ritmo * (i.gelo > 0 ? 0.2 : 1);

      tinta(cor, i, t);
      pintura.copy(cor);
      // enfurecido, o couro esquenta
      if (ferido && i.piscar <= 0 && !(i.fogo > 0)) pintura.r *= 1.28 + Math.sin(t * 6) * 0.1;
      const treme = Math.sin(t * 61) * (acao === 'furia' ? 0.05 : acao === 'rugindo' || acao === 'mirando' ? a * 0.025 : 0) * R;
      const bob = Math.sin(fase) * pose.bater * -0.07 + Math.sin(t * 1.7) * 0.03;
      const arco = acao === 'rasante' ? Math.sin(Math.PI * i.salto) * -0.25 : 0;
      const alto = (pose.alto + bob + arco) * R - sobe * R * 3;
      const y = alturaMar(i.x, i.z, t) * 0.6 + alto;
      // de costas para a câmera, empina para a cara continuar à vista
      const empina = Math.max(0, -Math.sin(i.rumo)) * 0.2;
      pose.arfa += empina;
      assentar(i.x + treme, y, i.z - treme * 0.6, i.rumo, R, pose, Math.sin(t * 1.3) * 0.04, 0);
      caudar(t, pose, 1);
      pose.arfa -= empina;

      // o fogo que se junta na goela antes do golpe
      if (acao === 'mirando' || acao === 'rugindo') enfeites.lume(junta, 1.55, 0.62, 0, 0.26, a, t);

      if (acao === 'batendo' || acao === 'pousando') {
        // anéis de vento saindo dele: dá para ver até onde o sopro das asas chega
        if (acao === 'batendo') for (let n = 0; n < 3; n++) {
          const f = (ha * 0.9 + n / 3) % 1;
          aura(i.x, i.z, R * 1.2 + f * 21, R * 1.2 + f * 21, 0, 1.2 - f, 1.3 - f * 0.8, 1.3 - f * 0.6);
          for (let q = 0; q < 8; q++) {
            const ang = (q / 8) * Math.PI * 2 + n * 0.5, d = R * 1.3 + f * 19;
            const x = i.x + Math.cos(ang) * d, z = i.z + Math.sin(ang) * d;
            brasa.setRGB(1, 1, 1);
            compor(m, x, alturaMar(x, z, t) + 0.5, z, -ang + Math.PI / 2, 1.5 * (1 - f), 0.12, 0.2);
            por(poeira, m, brasa);
          }
        }
      }
      // brasas soltas: poucas sempre, muitas enfurecido
      const n = i.idade < 2.2 ? 30 : ferido ? 16 : 6;
      for (let q = 0; q < n; q++) {
        const u = (t * (0.45 + (q % 5) * 0.09) + q * 0.137) % 1;
        const ang = q * 2.39996, d = R * (0.35 + (q % 4) * 0.22) * (i.idade < 2.2 ? 1.5 : 1);
        brasa.setRGB(1, q % 3 ? 0.5 : 0.82, 0.08);
        grao(i.x + Math.cos(ang) * d, y - R * 0.3 + u * R * (i.idade < 2.2 ? 3 : 1.6), i.z + Math.sin(ang) * d, R * 0.045 * (1 - u), brasa, ang, 1.8);
      }

      ultimo.id = i.id; ultimo.x = i.x; ultimo.z = i.z; ultimo.rumo = i.rumo; ultimo.raio = i.raio * PORTE; ultimo.alto = pose.alto;
      for (const l of lotes) enviar(l);
      enfeites.enviar();
      enfeites.chegada(i, t);
      sombra(i.x, i.z, R * 1.6, R * 1.25, -i.rumo, (1 - sobe) * (1 - Math.min(0.5, pose.alto * 0.3)));
      if (pose.alto < 0.3 || acao === 'rasante') rastro(i.x, i.z, -i.rumo, R * 1.1, 0.8, false);
    },
    // chamado depois de todos os vivos: se ele sumiu do mundo, cai rodopiando, espirra e afunda
    depois(t, sombra, aura) {
      if (visto || ultimo.id < 0) return;
      if (caiu < 0) { caiu = t; antes = t; }
      const s = t - caiu;
      if (s > QUEDA) { ultimo.id = -1; return; }
      const { x, z, raio: R } = ultimo;
      const agua = alturaMar(x, z, t);
      const tombo = suave((s - 0.4) / 0.9), funde = suave((s - 1.9) / 1.3);
      // um último pulo, o mergulho de costas e o adeus
      const alto = s < 0.4 ? ultimo.alto + Math.sin((s / 0.4) * Math.PI / 2) * 0.9 : mistura(ultimo.alto + 0.9, 0.05, tombo);
      pintura.setRGB(1, 1, 1);
      if (s < 0.5 && Math.sin(s * 40) > 0) pintura.setRGB(8, 8, 8);
      fase += 0.25 * (1 - tombo);
      const p = { arfa: 0.25 - tombo * 0.3, pescoco: mistura(0.75, -0.55, tombo), boca: 0.8 - funde * 0.6, bater: 0.6 * (1 - tombo), abre: mistura(0.8, -0.05, tombo), fecha: tombo * 0.25 };
      const y = agua + alto * R - funde * R * 1.8;
      const giro = tombo * 2.4;
      assentar(x, y, z, ultimo.rumo, R * (1 - funde * 0.2), p, tombo * 0.75, giro);
      caudar(t, p, 1 - tombo * 0.7);
      // o baque na água
      const b = s - 1.25;
      if (b > 0) {
        for (let q = 0; q < 46; q++) {
          const tau = b - (q % 5) * 0.07;
          if (tau <= 0) continue;
          const ang = q * 2.39996, v = R * (2.2 + (q % 5) * 0.6);
          const h = v * tau - R * 3.4 * tau * tau;
          if (h < -0.3) continue;
          const d = R * (1 + (q % 4) * 0.25 + tau * 1.2);
          brasa.setRGB(q % 3 ? 0.85 : 1, q % 3 ? 0.97 : 0.55, q % 3 ? 1 : 0.15);
          grao(x + Math.cos(ang) * d, agua + h, z + Math.sin(ang) * d, R * (0.05 + (q % 3) * 0.02), brasa, ang, 2.4);
        }
        const r = R * (1 + b * 3.2);
        if (b < 1.4) aura(x, z, r, r, 0, 1.4 - b, 1.3 - b * 0.7, 1.2 - b * 0.5);
      }
      for (const l of lotes) enviar(l);
      sombra(x, z, R * 1.6, R * 1.25, -ultimo.rumo, 1 - funde);
    },
  };
}
