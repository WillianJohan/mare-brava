// Motor das partículas: pool fixo, lotes, anéis no mar e os ingredientes que as receitas combinam.
import { THREE, toon, peca, juntar, alturaMar } from '../base.js';
import { MARCA, criarLote, criarMarcas } from './lote.js';
import { bola, caixa, cilindro, cone, coracao, estrela, gota, toro } from './formas.js';
import { criarFogo } from './fogo.js';
import { C } from './cores.js';
import { foco } from '../foco.js';

const TETO = 700;
export const PI = Math.PI;
export const TAU = PI * 2;
export const r = (a, b) => a + Math.random() * (b - a);

const branca = (g) => juntar([peca(g, '#ffffff')]);
// esqueleto de peixe: cabeça, espinha, costelas e rabo
function espinha() {
  const s = [peca(cilindro(0.07, 0.07, 1.5, 5), '#ffffff', { rz: PI / 2 }), peca(cone(0.32, 0.55, 4), '#ffffff', { x: 0.95, rz: -PI / 2, sz: 0.5 }), peca(cone(0.34, 0.45, 3), '#ffffff', { x: -0.9, rz: -PI / 2, sy: 1, sx: 0.3 })];
  for (let k = 0; k < 3; k++) s.push(peca(caixa(0.09, 0.08, 0.75 - k * 0.14), '#ffffff', { x: 0.35 - k * 0.4 }));
  return juntar(s);
}
const chapeu = () => juntar([
  peca(cilindro(0.95, 0.95, 0.12, 3), '#2b2236'),
  peca(cilindro(0.4, 0.55, 0.5, 7), '#2b2236', { y: 0.28 }),
  peca(toro(0.5, 0.08, 3, 8), '#d9342b', { y: 0.12, rx: PI / 2 }),
  peca(bola(0.16), '#ffffff', { x: 0.45, y: 0.3 }),
]);

export function criarMotor(palco, cena) {
  const tempo = { value: 0 };
  const liso = (opcoes) => new THREE.MeshBasicMaterial({ vertexColors: true, ...opcoes });
  const vidro = (opcoes) => liso({ transparent: true, depthWrite: false, ...opcoes });
  const lote = (geo, n, material, opcoes) => criarLote(cena, geo, material, n, opcoes);

  const lotes = {
    bola: lote(branca(bola(1, 0)), 320, toon()),
    luz: lote(branca(bola(1, 1)), 240, vidro(), { alfa: true, ordem: 5 }),
    gotinha: lote(branca(new THREE.OctahedronGeometry(1, 0)), 450, vidro(), { alfa: true, ordem: 5 }),
    lasca: lote(branca(caixa(1, 1, 1)), 240, toon()),
    risco: lote(branca(new THREE.OctahedronGeometry(1, 0)), 260, vidro(), { alfa: true, ordem: 8 }),
    estrela: lote(branca(estrela(4, 0.24)), 250, vidro(), { alfa: true, ordem: 8 }),
    estalo: lote(branca(estrela(9, 0.42)), 50, vidro(), { alfa: true, ordem: 7 }),
    papel: lote(branca(new THREE.PlaneGeometry(1, 0.6)), 200, liso({ side: THREE.DoubleSide })),
    cristal: lote(branca(new THREE.OctahedronGeometry(1, 0)), 120, toon({ emissive: '#2a6f8a' })),
    coracao: lote(branca(coracao(0.5)), 24, toon({ emissive: '#5a0008' })),
    cruz: lote(juntar([peca(caixa(1, 0.34, 0.2), '#ffffff'), peca(caixa(0.34, 1, 0.2), '#ffffff')]), 40, vidro(), { alfa: true, ordem: 8 }),
    chama: lote(gota('#ffffff'), 220, vidro(), { alfa: true, ordem: 6 }),
    coluna: lote(branca(cilindro(0.7, 1, 1, 10, true).translate(0, 0.5, 0)), 24, vidro({ side: THREE.DoubleSide, forceSinglePass: true }), { alfa: true, ordem: 6 }),
    raio: lote(branca(caixa(1, 1, 1)), 500, vidro(), { alfa: true, ordem: 9 }),
    moeda: lote(branca(cilindro(1, 1, 0.3, 8)), 140, toon({ emissive: '#7a4a00' })),
    espinha: lote(espinha(), 24, toon({ emissive: '#3a3428' })),
    casco: lote(branca(new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, PI / 2)), 40, toon({ side: THREE.DoubleSide })),
    chapeu: lote(chapeu(), 10, toon()),
    fogo: criarFogo(cena, 110),
  };
  const marcas = criarMarcas(cena, tempo, 80, { levantar: 0.2, ordem: 3, gomos: 12 });
  const listaLotes = [...Object.values(lotes), marcas];

  const pool = Array.from({ length: TETO }, () => ({ vivo: false, lote: null }));
  const aneis = Array.from({ length: 56 }, () => ({ vivo: false }));
  let cursor = 0;
  let cursorAnel = 0;
  let parada = 0;
  let espera = 0;
  let ultima = 0;

  const motor = {
    lotes, marcas,
    // orçamento: o que está vivo mais o que nasceu neste quadro; com muita coisa junta, o enfeite menor some primeiro
    carga: 0,
    novo(nomeLote, x, y, z, c, s0, s1, vida) {
      const p = pool[cursor];
      cursor = (cursor + 1) % TETO;
      motor.carga++;
      p.vivo = true; p.lote = lotes[nomeLote]; p.tela = nomeLote === 'estrela' || nomeLote === 'estalo' || nomeLote === 'cruz';
      p.apaga = nomeLote === 'luz' || nomeLote === 'coluna' || nomeLote === 'chama';
      p.x = x; p.y = y; p.z = z; p.vx = 0; p.vy = 0; p.vz = 0; p.g = 0; p.arrasto = 0;
      p.cor = c; p.depois = null; p.quando = 0; p.s0 = s0; p.s1 = s1; p.ex = 1; p.ey = 1; p.ez = 1;
      p.vida = vida; p.idade = 0; p.atraso = 0; p.alfa = 1; p.some = 0.35; p.mar = false;
      p.rx = 0; p.ry = 0; p.rz = 0; p.segue = false; p.wx = 0; p.wy = 0; p.wz = 0; p.mole = 0; p.semente = Math.random() * 40;
      return p;
    },
    anel(x, z, r0, r1, vida, c, grossura, alfa, tipo = MARCA.ANEL, atraso = 0) {
      const a = aneis[cursorAnel];
      cursorAnel = (cursorAnel + 1) % aneis.length;
      a.vivo = true; a.x = x; a.z = z; a.r0 = r0; a.r1 = r1; a.vida = vida; a.idade = -atraso; a.cor = c; a.grossura = grossura; a.alfa = alfa; a.tipo = tipo;
    },
    girar(p, w) { p.rx = r(0, TAU); p.ry = r(0, TAU); p.wx = r(-w, w); p.wz = r(-w, w); return p; },

    // micro-parada só da imagem: os efeitos seguram o quadro do impacto; o jogo não para
    // devolve falso se segurou há pouco e este golpe não é maior
    parar(s) {
      if (espera > 0 && s <= ultima) return false;
      parada = ultima = s;
      espera = 0.45;
      return true;
    },

    // o quadro do impacto: bola branca e estrela, que somem em poucos quadros
    clarao(x, y, z, c, raio, atraso = 0, vida = 0.07) {
      const a = motor.novo('luz', x, y, z, C.branco, raio * 0.3, raio * 0.48, vida * 0.8);
      a.alfa = 0.9; a.atraso = atraso; a.some = 0.5;
      const e = motor.novo('estalo', x, y + 0.2, z, c, raio * 0.65, raio * 0.95, vida);
      e.alfa = 0.9; e.atraso = atraso; e.rz = r(0, TAU);
    },
    pedacos(nome, x, y, z, c, n, forca, tamanho, atraso = 0) {
      for (let i = 0; i < n; i++) {
        const a = r(0, TAU);
        const v = r(0.35, 1) * forca;
        const s = tamanho * r(0.6, 1.4);
        const p = motor.girar(motor.novo(nome, x, y, z, c, s, s * 0.8, r(0.6, 1)), 12);
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(4, 9) + forca * 0.2; p.g = 26; p.mar = true; p.atraso = atraso;
        if (nome === 'lasca') { p.ex = 2.2; p.ey = 0.5; }
        if (nome === 'papel') { p.g = 9; p.arrasto = 1.6; p.vida = r(1.1, 1.8); }
      }
    },
    respingo(x, z, n, forca, tamanho, atraso = 0) {
      for (let i = 0; i < n; i++) {
        const a = r(0, TAU);
        const v = r(0.3, 1) * forca;
        const s = tamanho * r(0.6, 1.3);
        const p = motor.novo('gotinha', x + Math.cos(a) * 0.4, 0.4, z + Math.sin(a) * 0.4, i % 3 ? C.agua : C.ciano, s, s * 0.3, r(0.4, 0.7));
        p.vx = Math.cos(a) * v * 0.6; p.vz = Math.sin(a) * v * 0.6; p.vy = r(0.6, 1.4) * forca; p.g = 24; p.ey = 1.8; p.alfa = 0.9; p.mar = true; p.atraso = atraso;
      }
    },
    // faíscas em risco: se esticam no sentido em que voam. `rumo` e `arco` fazem um leque
    faiscas(x, y, z, c, n, forca, tamanho, atraso = 0, rumo = 0, arco = TAU) {
      for (let i = 0; i < n; i++) {
        const a = arco === TAU ? (i / n) * TAU + r(-0.4, 0.4) : rumo + r(-0.5, 0.5) * arco;
        const v = r(0.5, 1) * forca;
        const p = motor.novo('risco', x, y, z, c, tamanho * r(0.7, 1.2), tamanho * 0.3, r(0.16, 0.34));
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(-0.1, 0.6) * forca; p.arrasto = 5; p.g = 14; p.atraso = atraso;
        p.ey = 0.14; p.ez = 0.14; p.ex = 1.5;
      }
    },
    // pouca, clara e rápida: não pode tapar ninguém
    fumaca(x, y, z, c, n, espalha, tamanho, atraso = 0) {
      for (let i = 0; i < n; i++) {
        const p = motor.novo('luz', x + r(-espalha, espalha), y + r(0, espalha * 0.6), z + r(-espalha, espalha), c, tamanho * r(0.4, 0.7), tamanho * r(0.9, 1.2), r(0.3, 0.48));
        p.vx = r(-1.5, 1.5); p.vz = r(-1.5, 1.5); p.vy = r(2, 4); p.arrasto = 2; p.atraso = atraso; p.some = 0.85; p.alfa = 0.34;
      }
    },
    // gomos de fogo que se abrem e se rasgam
    fogo(x, y, z, c, tamanho, vida, atraso = 0) {
      const p = motor.novo('fogo', x, y, z, c, tamanho * 0.55, tamanho, vida);
      p.atraso = atraso; p.ry = r(0, TAU); p.rx = r(0, TAU);
      return p;
    },

    atualizar(mundo, dt, t) {
      tempo.value = t;
      const camera = palco.camera;
      const j = foco(mundo);
      espera -= dt;
      const passo = parada > 0 ? dt * 0.06 : dt;
      parada -= dt;
      let vivos = 0;
      for (const p of pool) {
        if (!p.vivo) continue;
        vivos++;
        if (p.atraso > 0) { p.atraso -= passo; continue; }
        p.idade += passo;
        if (p.idade >= p.vida) { p.vivo = false; p.segue = false; continue; }
        const freia = p.arrasto ? Math.exp(-p.arrasto * passo) : 1;
        p.vx *= freia; p.vz *= freia; p.vy = p.vy * freia - p.g * passo;
        p.x += p.vx * passo; p.y += p.vy * passo; p.z += p.vz * passo;
        if (p.segue) { p.x += j.vx * passo; p.z += j.vz * passo; }
        if (p.mar && p.vy < 0 && p.y < alturaMar(p.x, p.z, t)) { p.vivo = false; continue; }
        p.rx += p.wx * passo; p.ry += p.wy * passo; p.rz += p.wz * passo;
        const u = p.idade / p.vida;
        // cresce de estalo e encolhe no fim (quem usa alfa também apaga)
        let s = p.s0 + (p.s1 - p.s0) * (1 - (1 - u) * (1 - u));
        const fim = u > 1 - p.some ? (1 - u) / p.some : 1;
        let a = p.alfa;
        if (p.lote === lotes.fogo) {
          const i = p.lote.por(p.x, p.y, p.z, s, s * 0.9, s, p.ry, 0, p.rx, p.cor);
          if (i >= 0) { p.lote.dados.array[i * 2] = u * u * 0.8 + u * 0.2; p.lote.dados.array[i * 2 + 1] = p.semente; }
          continue;
        }
        if (p.apaga) a *= fim;
        else s *= 0.25 + 0.75 * fim;
        const c = p.depois && u > p.quando ? p.depois : p.cor;
        if (p.lote === lotes.risco) {
          const h = Math.hypot(p.vx, p.vz);
          const v = Math.hypot(h, p.vy);
          p.lote.por(p.x, p.y, p.z, s * p.ex * Math.min(1.8, 0.4 + v * 0.07), s * p.ey, s * p.ez, -Math.atan2(p.vz, p.vx), Math.atan2(p.vy, h), 0, c, a * Math.min(1, fim * 1.5));
        } else if (p.tela) p.lote.deFrente(camera, p.x, p.y, p.z, s * p.ex, s * p.ey, p.rz, c, a * Math.min(1, fim * 1.5));
        else {
          // gelatina treme: estica de um lado e encolhe do outro
          const m = p.mole ? Math.sin(p.idade * 24 + p.semente) * p.mole : 0;
          p.lote.por(p.x, p.y, p.z, s * p.ex * (1 + m), s * p.ey * (1 - m), s * p.ez * (1 + m), p.ry, p.rz, p.rx, c, a);
        }
      }
      motor.carga = vivos;
      for (const a of aneis) {
        if (!a.vivo) continue;
        a.idade += passo;
        if (a.idade < 0) continue;
        if (a.idade >= a.vida) { a.vivo = false; continue; }
        const u = a.idade / a.vida;
        const raio = a.r0 + (a.r1 - a.r0) * (1 - (1 - u) ** 3);
        marcas.marca(a.tipo, a.x, a.z, raio, raio, 0, a.tipo === MARCA.ANEL ? a.grossura * (1 - u * 0.7) : 0, a.cor, a.alfa * Math.min(1, (1 - u) * 2));
      }
    },
    limpar() { for (const l of listaLotes) l.limpar(); },
    fechar() { for (const l of listaLotes) l.fechar(); },
    recomecar() {
      for (const p of pool) { p.vivo = false; p.segue = false; }
      for (const a of aneis) a.vivo = false;
      motor.carga = 0;
      parada = 0;
      espera = 0;
      motor.limpar();
      motor.fechar();
    },
  };
  return motor;
}
