// Partículas e efeitos dos eventos. Pool fixo: nada é criado por quadro.
import { THREE, toon, peca, juntar, alturaMar } from './base.js';
import { MARCA, criarLote, criarMarcas } from './efeitos/lote.js';
import { bola, caixa, cilindro, coracao, estrela, gota } from './efeitos/formas.js';
import { criarNumeros } from './efeitos/numeros.js';
import { PESSOAIS, alheio, foco } from './foco.js';
import { navioDe } from '../../nucleo/frota.js';

const TETO = 700;
const PI = Math.PI;
const TAU = PI * 2;
const cor = (c) => new THREE.Color(c);
const C = Object.fromEntries(Object.entries({
  branco: '#ffffff', creme: '#fff3c4', amarelo: '#ffd42a', laranja: '#ff8a1c', vermelho: '#ee4520',
  fumaca: '#8d8598', fumacaEscura: '#514a60', fumacaClara: '#eef2f8', madeira: '#b5702f', madeiraEscura: '#6e3d1c', ferro: '#4d5268',
  agua: '#e9fdff', azul: '#35b6ff', azulEscuro: '#1667d9', ciano: '#8af4ff', gelo: '#c8f4ff', coracao: '#ff3540', verde: '#7dffa8', roxo: '#b98cff', rosa: '#ff9ac0', laranjaBicho: '#e8642c', verdeBicho: '#4f9a58', cinzaBicho: '#7b8aa0', brasa: '#5a1410', azulTubarao: '#5f87ad', ardosia: '#3b4a6b',
}).map(([k, v]) => [k, cor(v)]));
const OUROS = ['#ffcf2a', '#ffe566', '#ffab14'].map(cor);
const CONFETE = [C.amarelo, C.laranja, C.ciano, C.verde, C.roxo, C.branco];
const NAVIOS = new Set(['bote', 'brulote', 'canhoneira', 'holandes', 'jangada', 'corsario', 'capitao']);
const CARNE = { piranha: C.cinzaBicho, caranguejo: C.laranjaBicho, gaivota: C.fumacaClara, aguaviva: C.roxo, tartaruga: C.verdeBicho, sereia: C.verdeBicho, tentaculo: C.roxo, kraken: C.roxo, leviata: C.verdeBicho, tubarao: C.azulTubarao, megalodonte: C.ardosia };
const PIPOCOS = { canhao: 3, metralha: 3, morteiro: 3, sifao: 1, vigia: 2 }; // quanta fumaça cada arma solta

const r = (a, b) => a + Math.random() * (b - a);

export function criarEfeitos(base) {
  // o que acontece só com um rival não sacode a minha tela
  let calado = false;
  const palco = { ...base, tremer: (forca) => { if (!calado) base.tremer(forca); } };
  const { cena } = palco;
  const tempo = { value: 0 };
  const liso = (opcoes) => new THREE.MeshBasicMaterial({ vertexColors: true, ...opcoes });
  const vidro = (opcoes) => liso({ transparent: true, depthWrite: false, ...opcoes });
  const lote = (geo, n, material, opcoes) => criarLote(cena, geo, material, n, opcoes);
  const branca = (g) => juntar([peca(g, '#ffffff')]);

  const lotes = {
    bolao: lote(branca(bola(1, 1)), 90, toon()),
    bola: lote(branca(bola(1, 0)), 500, toon()),
    luz: lote(branca(bola(1, 0)), 200, vidro(), { alfa: true, ordem: 5 }),
    gotinha: lote(branca(new THREE.OctahedronGeometry(1, 0)), 450, vidro(), { alfa: true, ordem: 5 }),
    lasca: lote(branca(caixa(1, 1, 1)), 250, toon()),
    estrela: lote(branca(estrela(4, 0.28)), 250, vidro(), { alfa: true, ordem: 8 }),
    estalo: lote(branca(estrela(8, 0.55)), 60, vidro(), { alfa: true, ordem: 7 }),
    papel: lote(branca(new THREE.PlaneGeometry(1, 0.6)), 200, liso({ side: THREE.DoubleSide })),
    cristal: lote(branca(new THREE.OctahedronGeometry(1, 0)), 120, toon({ emissive: '#2a6f8a' })),
    coracao: lote(branca(coracao(0.5)), 24, toon({ emissive: '#5a0008' })),
    chama: lote(gota('#ffffff'), 220, vidro(), { alfa: true, ordem: 6 }),
    coluna: lote(branca(cilindro(0.7, 1, 1, 10, true).translate(0, 0.5, 0)), 24, vidro({ side: THREE.DoubleSide }), { alfa: true, ordem: 6 }),
    raio: lote(branca(caixa(1, 1, 1)), 400, vidro(), { alfa: true, ordem: 9 }),
    moeda: lote(branca(cilindro(1, 1, 0.3, 8)), 140, toon({ emissive: '#7a4a00' })),
  };
  const marcas = criarMarcas(cena, tempo, 80, { levantar: 0.2, ordem: 3, gomos: 12 });
  const numeros = criarNumeros(palco);
  const listaLotes = [...Object.values(lotes), marcas];

  const pool = Array.from({ length: TETO }, () => ({ vivo: false, lote: null }));
  const aneis = Array.from({ length: 48 }, () => ({ vivo: false }));
  const raios = Array.from({ length: 16 }, () => ({ vivo: false, pontos: null, evoluido: false, idade: 0 }));
  let cursor = 0;
  let cursorAnel = 0;
  let cursorRaio = 0;
  // orçamento: o que já nasceu neste quadro; com muita coisa junta, o enfeite menor some primeiro
  let gasto = 0;
  let estalos = 0;

  function novo(nomeLote, x, y, z, c, s0, s1, vida) {
    const p = pool[cursor];
    cursor = (cursor + 1) % TETO;
    gasto++;
    p.vivo = true; p.lote = lotes[nomeLote]; p.tela = nomeLote === 'estrela' || nomeLote === 'estalo';
    p.x = x; p.y = y; p.z = z; p.vx = 0; p.vy = 0; p.vz = 0; p.g = 0; p.arrasto = 0;
    p.cor = c; p.depois = null; p.quando = 0; p.s0 = s0; p.s1 = s1; p.ex = 1; p.ey = 1; p.ez = 1;
    p.vida = vida; p.idade = 0; p.atraso = 0; p.alfa = 1; p.some = 0.35; p.mar = false;
    p.rx = 0; p.ry = 0; p.rz = 0; p.segue = false; p.wx = 0; p.wy = 0; p.wz = 0;
    return p;
  }
  function anel(x, z, r0, r1, vida, c, grossura, alfa, tipo = MARCA.ANEL, atraso = 0) {
    const a = aneis[cursorAnel];
    cursorAnel = (cursorAnel + 1) % aneis.length;
    a.vivo = true; a.x = x; a.z = z; a.r0 = r0; a.r1 = r1; a.vida = vida; a.idade = -atraso; a.cor = c; a.grossura = grossura; a.alfa = alfa; a.tipo = tipo;
  }
  const girar = (p, w) => { p.rx = r(0, TAU); p.ry = r(0, TAU); p.wx = r(-w, w); p.wz = r(-w, w); return p; };

  // ---- receitas ----
  function pedacos(nome, x, y, z, c, n, forca, tamanho, atraso = 0) {
    for (let i = 0; i < n; i++) {
      const a = r(0, TAU);
      const v = r(0.35, 1) * forca;
      const s = tamanho * r(0.6, 1.4);
      const p = girar(novo(nome, x, y, z, c, s, s * 0.8, r(0.7, 1.1)), 12);
      p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(4, 9) + forca * 0.2; p.g = 26; p.mar = true; p.atraso = atraso;
      if (nome === 'lasca') { p.ex = 2.2; p.ey = 0.5; }
      if (nome === 'papel') { p.g = 9; p.arrasto = 1.6; p.vida = r(1.2, 2); }
    }
  }
  function respingo(x, z, n, forca, tamanho, atraso = 0) {
    for (let i = 0; i < n; i++) {
      const a = r(0, TAU);
      const v = r(0.3, 1) * forca;
      const s = tamanho * r(0.6, 1.3);
      const p = novo('gotinha', x + Math.cos(a) * 0.4, 0.4, z + Math.sin(a) * 0.4, i % 3 ? C.agua : C.ciano, s, s * 0.3, r(0.45, 0.8));
      p.vx = Math.cos(a) * v * 0.6; p.vz = Math.sin(a) * v * 0.6; p.vy = r(0.6, 1.4) * forca; p.g = 24; p.ey = 1.8; p.alfa = 0.92; p.mar = true; p.atraso = atraso;
    }
  }
  function faiscas(x, y, z, c, n, forca, tamanho, atraso = 0) {
    for (let i = 0; i < n; i++) {
      const a = r(0, TAU);
      const v = r(0.4, 1) * forca;
      const p = novo('estrela', x, y, z, c, tamanho * r(0.7, 1.3), 0, r(0.3, 0.7));
      p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(-0.2, 1) * forca; p.arrasto = 3; p.g = 6; p.wz = r(-4, 4); p.atraso = atraso;
    }
  }
  function fumaca(x, y, z, c, n, espalha, tamanho, atraso = 0) {
    for (let i = 0; i < n; i++) {
      const p = novo('bola', x + r(-espalha, espalha), y + r(0, espalha * 0.6), z + r(-espalha, espalha), c, tamanho * r(0.5, 0.9), tamanho * r(1, 1.4), r(0.6, 1.1));
      p.vx = r(-1, 1); p.vz = r(-1, 1); p.vy = r(1.2, 3); p.arrasto = 1.5; p.atraso = atraso; p.some = 0.5;
    }
  }
  function explosao(x, z, raio, elemento, atraso = 0) {
    const R = Math.min(9, Math.max(1.4, raio));
    const gelo = elemento === 'gelo';
    const clarao = novo('luz', x, 1.2, z, gelo ? C.gelo : C.creme, R * 0.5, R * 0.95, 0.14);
    clarao.alfa = 0.85; clarao.atraso = atraso; clarao.some = 0.8;
    // estouro de canhão é miúdo e frequente; só os grandes ganham coluna e faíscas
    const miudo = R < 3;
    const apertado = miudo && gasto > 150;
    const n = apertado ? 2 : miudo ? 4 : Math.min(14, Math.round(4 + R * 1.5));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r(-0.3, 0.3);
      const d = i ? r(0.25, 0.65) * R : 0;
      const s = R * r(0.24, 0.38) * (i ? 1 : 1.35);
      const c = gelo ? (i % 2 ? C.gelo : C.azul) : [C.amarelo, C.laranja, C.vermelho][i % 3];
      const p = novo(R > 3 ? 'bolao' : 'bola', x + Math.cos(a) * d * 0.4, 0.9 + r(0, R * 0.25), z + Math.sin(a) * d * 0.4, c, s * 0.6, s * 1.25, r(0.55, 0.95));
      p.vx = Math.cos(a) * d * 3.4; p.vz = Math.sin(a) * d * 3.4; p.vy = r(1, 3); p.arrasto = 4.5; p.atraso = atraso; p.some = 0.5;
      // vira fumaça
      p.depois = gelo ? C.agua : i % 2 || R > 5 ? C.fumaca : C.fumacaEscura; p.quando = r(0.3, 0.45);
      p.rx = r(0, TAU); p.ry = r(0, TAU); p.wx = r(-2, 2);
    }
    anel(x, z, R * 0.4, R * 1.35, 0.45, C.agua, 0.28, 0.9, MARCA.ANEL, atraso);
    if (apertado) return;
    respingo(x, z, Math.min(18, Math.round(R * (miudo ? 2 : 4))), 6 + R, 0.28 + R * 0.04, atraso);
    if (miudo) return;
    const coluna = novo('coluna', x, -0.2, z, C.agua, R * 0.16, R * 0.34, 0.45);
    coluna.ey = 4.4; coluna.alfa = 0.55; coluna.atraso = atraso;
    faiscas(x, 1.4, z, gelo ? C.branco : C.creme, 4, R * 5, 0.6, atraso);
  }
  function grandeFinal(x, z, raio) {
    explosao(x, z, raio * 1.5);
    for (let i = 0; i < 7; i++) explosao(x + r(-raio, raio), z + r(-raio, raio), raio * r(0.55, 0.95), undefined, 0.15 + i * 0.16);
    pedacos('lasca', x, 1.5, z, C.madeira, 30, 13, 0.5);
    fumaca(x, 1.5, z, C.fumacaEscura, 10, raio, 1.8, 0.5);
    anel(x, z, 1, raio * 4, 0.9, C.agua, 0.12, 0.9, MARCA.ANEL, 0.2);
    faiscas(x, 3, z, C.amarelo, 16, 22, 1.3, 0.3);
  }
  function festa(x, z, grande) {
    const luz = novo('coluna', x, 0, z, C.amarelo, grande ? 2.2 : 1.6, grande ? 1.1 : 0.8, grande ? 1.2 : 0.8);
    luz.ey = grande ? 7 : 6; luz.alfa = 0.34; luz.segue = true;
    pedacos('papel', x, 3, z, C.amarelo, grande ? 14 : 6, 9, 0.45);
    for (const c of CONFETE) pedacos('papel', x, 3, z, c, grande ? 8 : 2, 8, 0.4);
    faiscas(x, 2.5, z, C.creme, grande ? 18 : 8, grande ? 14 : 9, grande ? 1.2 : 0.8);
    anel(x, z, 1, grande ? 13 : 7, 0.7, C.amarelo, grande ? 0.07 : 0.11, 0.85);
  }

  function morte(e) {
    const chefe = e.chefe;
    const porte = chefe ? 2.4 : e.elite ? 1.5 : 1;
    const R = Math.max(0.7, e.raio);
    if (gasto > 260 && !chefe && !e.elite) { fumaca(e.x, 0.8, e.z, C.fumacaClara, 2, 0.4, R * 0.7); return; }
    const poupa = gasto > 130 ? 0.4 : 1;
    const n = (q) => Math.max(1, Math.round(q * porte * poupa));
    const estalo = novo('estalo', e.x, 1.4, e.z, C.creme, R * 0.9, R * 1.5, 0.13);
    estalo.alfa = 0.8;
    if (e.congelado) {
      pedacos('cristal', e.x, 1, e.z, C.gelo, n(9), 9, R * 0.34);
      respingo(e.x, e.z, n(4), 6, 0.3);
    } else if (NAVIOS.has(e.inimigo)) {
      pedacos('lasca', e.x, 1, e.z, C.madeira, n(6), 9, R * 0.28);
      pedacos('lasca', e.x, 1, e.z, C.madeiraEscura, n(4), 7, R * 0.24);
      fumaca(e.x, 1, e.z, C.fumaca, n(4), R * 0.6, R * 0.65);
      respingo(e.x, e.z, n(6), 7, 0.32);
      if (e.inimigo === 'brulote') explosao(e.x, e.z, R * 2);
    } else {
      pedacos('bola', e.x, 0.9, e.z, CARNE[e.inimigo] ?? C.cinzaBicho, n(6), 8, R * 0.25);
      respingo(e.x, e.z, n(9), 7.5, R * 0.3);
      for (let i = 0; i < n(3); i++) {
        const p = novo('luz', e.x + r(-R, R), r(0.2, 0.8), e.z + r(-R, R), C.agua, R * 0.1, R * r(0.2, 0.34), r(0.4, 0.9));
        p.vy = r(1, 2.6); p.alfa = 0.6; p.atraso = r(0, 0.2);
      }
    }
    anel(e.x, e.z, R * 0.5, R * 2.4, 0.4, C.agua, 0.22, 0.75);
    if (e.elite) { faiscas(e.x, 2, e.z, C.amarelo, 12, 12, 1); explosao(e.x, e.z, R * 1.3); palco.tremer(0.5); }
    if (chefe) { grandeFinal(e.x, e.z, Math.min(7, R * 1.2)); palco.tremer(1.8); }
  }

  const REAGIR = {
    tiro(e, mundo) {
      const fumo = PIPOCOS[e.arma] ?? 0;
      const j = navioDe(mundo, e.quem);
      const y = 1.3 * (j.escala ?? 1);
      const dx = Math.cos(e.rumo);
      const dz = Math.sin(e.rumo);
      const clarao = novo('estalo', e.x + dx * 0.5, y, e.z + dz * 0.5, C.amarelo, fumo ? 1.1 : 0.55, fumo ? 1.5 : 0.7, 0.09);
      clarao.alfa = fumo ? 0.85 : 0.6;
      if (gasto > 160) return;
      for (let i = 0; i < fumo; i++) {
        const p = novo('luz', e.x + dx * i * 0.4, y, e.z + dz * i * 0.4, C.fumacaClara, 0.3, r(0.65, 0.95), r(0.35, 0.6));
        p.vx = dx * r(2, 6) + r(-1, 1) + j.vx * 0.6; p.vz = dz * r(2, 6) + r(-1, 1) + j.vz * 0.6; p.vy = r(0.4, 1.4); p.arrasto = 4; p.alfa = 0.6; p.some = 0.6;
      }
    },
    acerto(e) {
      numeros.somar(e);
      if (estalos >= 6 || gasto > 200) return;
      estalos++;
      const s = novo('estalo', e.x + r(-0.4, 0.4), 1.6, e.z + r(-0.4, 0.4), e.critico ? C.laranja : C.creme, e.critico ? 1.2 : 0.7, e.critico ? 1.8 : 1, 0.12);
      s.alfa = 0.85; s.rz = r(0, TAU);
      if (e.critico) faiscas(e.x, 1.6, e.z, C.amarelo, 3, 10, 0.5);
    },
    morte,
    // some para dentro da proa: respingo, migalhas puxadas para o navio e um estalo
    engoliu(e, mundo) {
      const j = navioDe(mundo, e.quem);
      const R = Math.max(0.7, e.raio);
      const s = novo('estalo', e.x, 1.5, e.z, C.creme, R * 1.1, R * 1.9, 0.14);
      s.alfa = 0.9;
      if (gasto > 260) return;
      respingo(e.x, e.z, Math.round(5 + R * 4), 6, R * 0.28);
      const c = NAVIOS.has(e.inimigo) ? C.madeira : CARNE[e.inimigo] ?? C.cinzaBicho;
      for (let i = 0; i < 5 + R * 3; i++) {
        const t = R * r(0.14, 0.26);
        const p = girar(novo(NAVIOS.has(e.inimigo) ? 'lasca' : 'bola', e.x + r(-R, R), r(0.6, 1.8), e.z + r(-R, R), c, t, t * 0.3, r(0.25, 0.45)), 12);
        p.vx = (j.x - p.x) * 1.8 + j.vx; p.vz = (j.z - p.z) * 1.8 + j.vz; p.vy = r(3, 6); p.g = 16;
      }
      anel(e.x, e.z, R * 0.5, R * 2, 0.35, C.agua, 0.2, 0.7);
    },
    explosao(e) {
      explosao(e.x, e.z, e.raio ?? 2.5, e.elemento);
      // bomba e afins: o anel mostra o alcance de verdade
      if (e.raio > 9) { anel(e.x, e.z, 2, e.raio, 0.55, C.creme, 0.16, 0.95); palco.tremer(1.2); }
      else if (e.raio >= 4) palco.tremer(0.2);
    },
    raio(e) {
      const q = raios[cursorRaio];
      cursorRaio = (cursorRaio + 1) % raios.length;
      q.vivo = true; q.pontos = e.pontos; q.evoluido = e.evoluido; q.idade = 0;
      for (let i = 1; i < e.pontos.length && gasto < 240; i++) faiscas(e.pontos[i].x, 1.6, e.pontos[i].z, C.ciano, 2, 7, 0.6);
    },
    nova(e) {
      const R = e.raio;
      anel(e.x, e.z, R * 0.2, R, 0.3, C.gelo, 0.2, 1);
      anel(e.x, e.z, R * 0.3, R, 0.8, C.ciano, 1, 0.55, MARCA.GEADA);
      const n = Math.min(30, Math.round(R * 2.2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + r(-0.1, 0.1);
        const d = R * r(0.75, 0.97);
        const s = r(0.35, 0.65);
        const p = novo('cristal', e.x + Math.cos(a) * d, 0.6, e.z + Math.sin(a) * d, i % 3 ? C.gelo : C.azul, s, s, r(0.6, 0.85));
        p.ey = 2.6; p.ry = -a; p.rz = -0.45; p.atraso = 0.2 * (d / R); p.some = 0.3;
      }
      faiscas(e.x, 1.5, e.z, C.branco, 8, R * 3, 0.6);
    },
    chama(e, mundo) {
      const j = navioDe(mundo, e.quem);
      const n = gasto > 200 ? 3 : 8;
      for (let i = 0; i < n; i++) {
        const a = e.rumo + r(-0.5, 0.5) * e.arco;
        const vida = r(0.24, 0.36);
        const v = e.alcance / vida;
        const u = i / n;
        const s = r(1.1, 1.7) * (e.evoluido ? 1.3 : 1);
        // cada língua já nasce adiantada no caminho, para o jato não ter buraco entre os pulsos
        const andou = u * 0.14;
        const p = novo('chama', e.x + Math.cos(a) * v * andou, 1.3, e.z + Math.sin(a) * v * andou, e.evoluido ? (i % 3 ? C.azul : C.ciano) : i % 3 ? C.laranja : C.amarelo, 0.6, s * 1.2, vida);
        p.vx = Math.cos(a) * v + j.vx; p.vz = Math.sin(a) * v + j.vz; p.ry = -a; p.rz = -PI / 2; p.ey = 1.5; p.alfa = 0.82; p.some = 0.5;
        p.depois = e.evoluido ? C.azulEscuro : C.vermelho; p.quando = 0.6;
        p.idade = andou;
      }
    },
    'dano-jogador'(e) {
      pedacos('lasca', e.x, 1.6, e.z, C.madeira, 8, 9, 0.3);
      pedacos('lasca', e.x, 1.6, e.z, C.madeiraEscura, 5, 8, 0.25);
      const s = novo('estalo', e.x, 2.4, e.z, C.branco, 1.6, 2.6, 0.14);
      s.alfa = 0.9;
      fumaca(e.x, 1.4, e.z, C.fumaca, 3, 0.8, 0.6);
      palco.tremer(0.6);
    },
    cura(e) {
      for (let i = 0; i < 6; i++) {
        const p = novo('coracao', e.x + r(-1.8, 1.8), r(1.5, 3), e.z + r(-1.2, 1.2), C.coracao, 0.2, r(0.45, 0.75), r(0.8, 1.2));
        p.vy = r(2, 4); p.atraso = i * 0.07; p.rx = -0.6; p.segue = true;
      }
      faiscas(e.x, 2, e.z, C.verde, 6, 6, 0.6);
    },
    coleta(e) {
      if (gasto > 120) return;
      const xp = e.item === 'xp';
      const c = xp ? (e.valor >= 40 ? C.amarelo : C.ciano) : C.creme;
      const s = novo('estrela', e.x, 1.4, e.z, c, xp ? 0.55 : 1.8, 0.1, xp ? 0.22 : 0.35);
      s.alfa = 0.8; s.wz = 6;
      if (!xp) faiscas(e.x, 1.4, e.z, c, 8, 10, 0.7);
    },
    nivel(e, mundo) { const j = navioDe(mundo, e.quem); festa(j.x, j.z, false); },
    estagio(e) { festa(e.x, e.z, true); respingo(e.x, e.z, 24, 11, 0.45); },
    evolucao(e) {
      festa(e.x, e.z, true);
      const luz = novo('coluna', e.x, 0, e.z, C.roxo, 3, 0.6, 1);
      luz.ey = 8; luz.alfa = 0.25; luz.segue = true;
    },
    relampago(e) {
      const R = Math.max(2, e.raio ?? 3);
      const s = novo('estalo', e.x, 1.6, e.z, C.creme, R * 0.6, R * 1.25, 0.2);
      s.alfa = 0.95;
      anel(e.x, e.z, R * 0.3, R * 1.3, 0.4, C.amarelo, 0.22, 1);
      anel(e.x, e.z, R * 0.4, R * 1.8, 0.7, C.agua, 0.14, 0.8, MARCA.ANEL, 0.08);
      faiscas(e.x, 1.6, e.z, C.amarelo, 10, 15, 1);
      respingo(e.x, e.z, 16, 9, 0.4);
      fumaca(e.x, 1, e.z, C.fumacaClara, 3, 1.2, 0.8, 0.12);
    },
    'onda-gigante'(e) {
      anel(e.x, e.z, 2, 16, 0.9, C.agua, 0.14, 0.85);
      respingo(e.x, e.z, 20, 10, 0.55);
    },
    'onda-surfada'(e, mundo) {
      const y = 6;
      const s = novo('estalo', e.x, y, e.z, C.creme, 2.5, 4.5, 0.22);
      s.alfa = 0.75; s.segue = true;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        const p = novo('estrela', e.x + Math.cos(a) * 3, y + r(-1, 2), e.z + Math.sin(a) * 3, i % 3 ? C.branco : C.amarelo, r(0.7, 1.3), 0.1, r(0.6, 1.1));
        p.vx = Math.cos(a) * 6 + navioDe(mundo, e.quem).vx * 0.5; p.vz = Math.sin(a) * 6 + navioDe(mundo, e.quem).vz * 0.5; p.vy = r(1, 6); p.arrasto = 2; p.wz = r(-5, 5); p.atraso = r(0, 0.2);
      }
      for (let i = 0; i < 26; i++) {
        const p = novo('luz', e.x + r(-3.5, 3.5), r(0.5, 3), e.z + r(-3.5, 3.5), C.agua, r(0.3, 0.5), r(0.8, 1.4), r(0.5, 1));
        p.vy = r(1, 5); p.g = 7; p.alfa = 0.7; p.atraso = r(0, 0.35);
      }
      respingo(e.x, e.z, 36, 13, 0.55);
      anel(e.x, e.z, 2, 11, 0.6, C.agua, 0.2, 0.95);
      anel(e.x, e.z, 2, 14, 0.8, C.ciano, 0.1, 0.85, MARCA.ANEL, 0.15);
    },
    'onda-bateu'(e) {
      const coluna = novo('coluna', e.x, -0.2, e.z, C.agua, 1.6, 3.2, 0.7);
      coluna.ey = 3.5; coluna.alfa = 0.6;
      respingo(e.x, e.z, 50, 14, 0.7);
      for (let i = 0; i < 14; i++) {
        const p = novo('bola', e.x + r(-3, 3), r(1, 4), e.z + r(-3, 3), C.agua, r(0.5, 0.9), r(1, 1.7), r(0.5, 0.9));
        p.vy = r(2, 8); p.g = 18; p.some = 0.5;
      }
      pedacos('lasca', e.x, 2, e.z, C.madeira, 10, 10, 0.35);
      anel(e.x, e.z, 1, 10, 0.55, C.agua, 0.3, 0.95);
      palco.tremer(1.5);
    },
    'tesouro-surgiu'(e) {
      anel(e.x, e.z, 2, 20, 1.1, C.amarelo, 0.1, 0.95);
      anel(e.x, e.z, 2, 20, 1.1, C.amarelo, 0.1, 0.8, MARCA.ANEL, 0.35);
      for (let i = 0; i < 20; i++) {
        const p = novo('estrela', e.x + r(-5, 5), r(2, 9), e.z + r(-5, 5), i % 2 ? C.amarelo : C.creme, r(0.7, 1.4), 0.1, r(0.6, 1.2));
        p.vy = r(1, 4); p.atraso = r(0, 0.8); p.wz = r(-4, 4);
      }
    },
    'tesouro-conquistado'(e) {
      for (let i = 0; i < 110; i++) {
        const a = r(0, TAU);
        const v = r(2, 13);
        const s = r(0.35, 0.65);
        const p = girar(novo('moeda', e.x, 4, e.z, OUROS[i % 3], s, s, r(1.3, 2.3)), 11);
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(8, 21); p.g = 22; p.mar = true; p.atraso = r(0, 0.45); p.some = 0.2;
      }
      for (const c of CONFETE) pedacos('papel', e.x, 6, e.z, c, 16, 13, 0.6);
      faiscas(e.x, 5, e.z, C.amarelo, 24, 20, 1.5);
      const s = novo('estalo', e.x, 5, e.z, C.creme, 2.5, 5, 0.18);
      s.alfa = 0.85;
      anel(e.x, e.z, 2, (e.raio ?? 14) * 1.4, 0.9, C.amarelo, 0.14, 1);
      palco.tremer(0.8);
    },
    'tesouro-perdido'(e) {
      respingo(e.x, e.z, 40, 9, 0.5, 0.3);
      for (let i = 0; i < 18; i++) {
        const p = novo('luz', e.x + r(-5, 5), 0.6, e.z + r(-5, 5), C.agua, 0.2, r(0.5, 1.1), r(0.5, 0.9));
        p.vy = r(0.5, 2); p.alfa = 0.65; p.atraso = r(0, 1.3);
      }
      fumaca(e.x, 2, e.z, C.fumaca, 8, 3, 1.4);
    },
    afundou(e, mundo) {
      grandeFinal(e.x, e.z, 3.5);
      pedacos('lasca', e.x, 2, e.z, C.madeiraEscura, 20, 11, 0.45);
      const perto = 1 - Math.hypot(e.x - foco(mundo).x, e.z - foco(mundo).z) / 60;
      if (perto > 0) base.tremer(2.2 * perto);
    },
    voltou(e) {
      respingo(e.x, e.z, 30, 10, 0.4);
      anel(e.x, e.z, 2, 10, 0.7, C.ciano, 0.2, 0.9);
      faiscas(e.x, 3, e.z, C.creme, 10, 10, 0.8);
    },
    fim(e, mundo) {
      // no duelo os fogos são de quem venceu; o naufrágio já teve a sua explosão
      if (e.resultado === 'duelo') { const j = navioDe(mundo, e.vencedor ?? mundo.duelo.vencedor); e = { ...e, resultado: 'vitoria', x: j.x, z: j.z }; }
      if (e.resultado !== 'vitoria') { grandeFinal(e.x, e.z, 5); palco.tremer(2.2); return; }
      for (let i = 0; i < 10; i++) {
        const x = e.x + r(-14, 14);
        const z = e.z + r(-11, 7);
        const y = r(5, 10);
        const c = CONFETE[i % (CONFETE.length - 1)];
        const t = i * 0.28;
        const clarao = novo('luz', x, y, z, c, 0.5, 2, 0.18);
        clarao.atraso = t; clarao.alfa = 0.7;
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * TAU;
          const v = k % 2 ? 11 : 7;
          const p = novo('estrela', x, y, z, k % 3 ? c : C.branco, 0.9, 0.15, r(0.8, 1.2));
          p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v * 0.7; p.vy = Math.sin(a * 3) * 3 + 2; p.arrasto = 2.2; p.g = 5; p.atraso = t;
        }
      }
    },
  };

  const proas = [0, 0, 0, 0];
  const popas = [0, 0, 0, 0];
  function esteira(j, dt, n) {
    let proa = proas[n];
    let popa = popas[n];
    const vel = Math.hypot(j.vx, j.vz);
    if (vel < 3) return;
    const c = Math.cos(j.rumo);
    const s = Math.sin(j.rumo);
    const comp = j.comprimento ?? 5;
    const larg = j.largura ?? 2;
    proa += dt * vel * 2.2;
    for (; proa >= 1; proa--) {
      const lado = Math.random() < 0.5 ? -1 : 1;
      const lx = comp * r(0.3, 0.46);
      const lz = lado * larg * 0.42;
      const p = novo('gotinha', j.x + c * lx - s * lz, 0.5, j.z + s * lx + c * lz, C.agua, r(0.14, 0.3), 0.05, r(0.3, 0.55));
      const fora = r(1.5, 4) * lado;
      p.vx = -s * fora + j.vx * 0.45; p.vz = c * fora + j.vz * 0.45; p.vy = r(1.5, 3.5) * Math.min(1.4, vel / 10); p.g = 16; p.alfa = 0.8; p.mar = true;
    }
    popa += dt * vel * 0.8;
    for (; popa >= 1; popa--) {
      const lx = -comp * 0.55;
      const lz = r(-0.35, 0.35) * larg;
      const p = novo('luz', j.x + c * lx - s * lz, 0.2, j.z + s * lx + c * lz, C.agua, r(0.25, 0.45), r(0.6, 0.9), r(0.4, 0.7));
      p.ey = 0.4; p.alfa = 0.45; p.some = 0.8; p.mar = true;
    }
    proas[n] = proa;
    popas[n] = popa;
  }

  function particulas(mundo, dt, t) {
    const camera = palco.camera;
    const j = foco(mundo);
    for (const p of pool) {
      if (!p.vivo) continue;
      if (p.atraso > 0) { p.atraso -= dt; continue; }
      p.idade += dt;
      if (p.idade >= p.vida) { p.vivo = false; p.segue = false; continue; }
      const freia = Math.exp(-p.arrasto * dt);
      p.vx *= freia; p.vz *= freia; p.vy = p.vy * freia - p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.segue) { p.x += j.vx * dt; p.z += j.vz * dt; }
      if (p.mar && p.vy < 0 && p.y < alturaMar(p.x, p.z, t)) { p.vivo = false; continue; }
      p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
      const u = p.idade / p.vida;
      // cresce de estalo e encolhe no fim (quem usa alfa também apaga)
      let s = p.s0 + (p.s1 - p.s0) * (1 - (1 - u) * (1 - u));
      const fim = u > 1 - p.some ? (1 - u) / p.some : 1;
      let a = p.alfa;
      if (p.lote === lotes.luz || p.lote === lotes.coluna || p.lote === lotes.chama) a *= fim;
      else s *= 0.25 + 0.75 * fim;
      const c = p.depois && u > p.quando ? p.depois : p.cor;
      if (p.tela) p.lote.deFrente(camera, p.x, p.y, p.z, s * p.ex, s * p.ey, p.rz, c, a * Math.min(1, fim * 1.5));
      else p.lote.por(p.x, p.y, p.z, s * p.ex, s * p.ey, s * p.ez, p.ry, p.rz, p.rx, c, a);
    }
  }

  function relampagos(dt, t) {
    for (const q of raios) {
      if (!q.vivo) continue;
      q.idade += dt;
      if (q.idade > 0.24) { q.vivo = false; continue; }
      if (q.idade > 0.11 && q.idade < 0.15) continue; // piscada
      const grosso = (q.evoluido ? 1.45 : 1) * (1 - q.idade * 2);
      const passo = Math.floor(t * 30);
      for (let i = 1; i < q.pontos.length; i++) {
        const de = q.pontos[i - 1];
        const para = q.pontos[i];
        const dx = para.x - de.x;
        const dz = para.z - de.z;
        const comp = Math.hypot(dx, dz) || 1;
        const n = Math.max(3, Math.min(7, Math.round(comp / 1.8)));
        let ax = de.x; let ay = 1.8; let az = de.z;
        for (let k = 1; k <= n; k++) {
          const u = k / n;
          const semente = Math.sin((passo + i * 17 + k * 5) * 91.7) * 43758.5;
          const j = k < n ? (semente - Math.floor(semente) - 0.5) * 2 + (k % 2 ? 0.55 : -0.55) : 0;
          const bx = de.x + dx * u - (dz / comp) * j;
          const bz = de.z + dz * u + (dx / comp) * j;
          const by = 1.8 + (k < n ? Math.abs(j) * 0.4 : 0);
          const h = Math.hypot(bx - ax, bz - az);
          const l = Math.hypot(h, by - ay);
          const ry = -Math.atan2(bz - az, bx - ax);
          const rz = Math.atan2(by - ay, h);
          const x = (ax + bx) / 2; const y = (ay + by) / 2; const z = (az + bz) / 2;
          lotes.raio.por(x, y, z, l + 0.3 * grosso, 0.62 * grosso, 0.62 * grosso, ry, rz, 0, C.azul, 0.6);
          lotes.raio.por(x, y + 0.3 * grosso, z, l + 0.1, 0.24 * grosso, 0.24 * grosso, ry, rz, 0, C.branco, 1);
          ax = bx; ay = by; az = bz;
        }
      }
    }
  }

  function circulos(dt) {
    for (const a of aneis) {
      if (!a.vivo) continue;
      a.idade += dt;
      if (a.idade < 0) continue;
      if (a.idade >= a.vida) { a.vivo = false; continue; }
      const u = a.idade / a.vida;
      const raio = a.r0 + (a.r1 - a.r0) * (1 - (1 - u) ** 3);
      marcas.marca(a.tipo, a.x, a.z, raio, raio, 0, a.tipo === MARCA.ANEL ? a.grossura * (1 - u * 0.7) : 0, a.cor, a.alfa * Math.min(1, (1 - u) * 2));
    }
  }

  return {
    atualizar(mundo, dt, t) {
      tempo.value = t;
      for (const l of listaLotes) l.limpar();
      const eu = foco(mundo);
      mundo.jogadores.forEach((j, n) => { if (j === eu || (j.afundado <= 0 && Math.abs(j.x - eu.x) < 60 && Math.abs(j.z - eu.z) < 60)) esteira(j, dt, n); });
      particulas(mundo, dt, t);
      relampagos(dt, t);
      circulos(dt);
      for (const l of listaLotes) l.fechar();
      numeros.atualizar(dt);
      gasto = 0;
      estalos = 0;
    },
    reagir(evento, mundo) {
      calado = PESSOAIS.has(evento.tipo) && alheio(evento, mundo);
      // pérolas e corações do rival não interessam a ninguém
      if (!calado || (evento.tipo !== 'coleta' && evento.tipo !== 'cura')) REAGIR[evento.tipo]?.(evento, mundo);
      calado = false;
    },
    recomecar() {
      for (const p of pool) { p.vivo = false; p.segue = false; }
      for (const a of aneis) a.vivo = false;
      for (const q of raios) q.vivo = false;
      for (const l of listaLotes) { l.limpar(); l.fechar(); }
      numeros.limpar();
    },
  };
}
