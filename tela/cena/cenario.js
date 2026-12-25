// Ilhas (modeladas em ilhas.js), anel de minas, boias de aviso, luzes e fumaça das ilhas.
import { THREE, toon, juntar, contorno, alturaMar } from './base.js';
import { criarFauna } from './fauna.js';
import { hora } from './hora.js';
import { criarIlha, criarIlhaTesouro, p } from './ilhas.js';
import { criarTesouro } from './efeitos/tesouro.js';
import { ehCoop, foco } from './foco.js';
import { criarCampanha, criarIlhaCampanha, sinalDoProgresso } from './campanha/index.js';
import { DUELO } from '../../nucleo/duelo.js';

const VOLTA = Math.PI * 2;

function geometriaMina() {
  const pecas = [p(new THREE.IcosahedronGeometry(1, 1), '#3d3560')];
  const eixos = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7]];
  for (const [x, y, z] of eixos) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize());
    const haste = new THREE.ConeGeometry(0.26, 0.7, 5, 1, true);
    haste.translate(0, 1.22, 0);
    haste.applyQuaternion(q);
    pecas.push(p(haste, '#b9b4d6'));
  }
  pecas.push(p(new THREE.CylinderGeometry(1.02, 1.02, 0.26, 10, 1, true), '#ff2e88', { y: 0.05 }));
  pecas.push(p(new THREE.CylinderGeometry(0.3, 0.4, 0.45, 6), '#b9b4d6', { y: 1.05 }));
  return juntar(pecas);
}

function geometriaBoia() {
  return juntar([
    p(new THREE.CylinderGeometry(0.9, 0.75, 0.6, 8), '#ff2e88', { y: 0.15 }),
    p(new THREE.CylinderGeometry(0.58, 0.8, 0.55, 8), '#fff6e6', { y: 0.7 }),
    p(new THREE.CylinderGeometry(0.3, 0.55, 0.65, 8), '#ff2e88', { y: 1.3 }),
    p(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 4), '#33304a', { y: 2.1 }),
    p(new THREE.ConeGeometry(0.42, 1, 3), '#ffd23f', { x: 0.45, y: 2.45, rz: -Math.PI / 2, sz: 0.25 }),
  ]);
}

// o facho do farol: dois leques de luz que giram, mais fracos na ponta
function geometriaFacho() {
  const pos = [];
  const cores = [];
  for (const l of [1, -1]) {
    pos.push(0, 0, 0, l * 13, -2.5, l * 2.1, l * 13, -2.5, -l * 2.1);
    cores.push(1, 0.85, 0.45, 0, 0, 0, 0, 0, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  return g;
}

export function criarCenario(palco) {
  const vento = { value: 0 };
  const material = toon();
  material.onBeforeCompile = (s) => {
    s.uniforms.uT = vento;
    s.vertexShader = `attribute float balanco;\nuniform float uT;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 origem = modelMatrix[3].xyz;
      float fase = uT * 1.8 + origem.x * 0.13 + (position.x + position.z) * 0.22;
      transformed.x += sin(fase) * balanco * 0.32;
      transformed.z += cos(fase * 0.8) * balanco * 0.2;
      transformed.y += sin(fase * 1.7) * balanco * 0.1;`);
  };
  material.customProgramCacheKey = () => 'ilha';

  const instancias = (geometria, mat, n) => {
    const m = new THREE.InstancedMesh(geometria, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    palco.cena.add(m);
    return m;
  };
  const gMina = geometriaMina();
  const casca = contorno(new THREE.IcosahedronGeometry(1, 1), 0.14);
  const MINAS = 130;
  const minas = instancias(gMina, toon(), MINAS);
  const cascas = instancias(casca.geometry, casca.material, MINAS);
  const luzes = instancias(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), MINAS);
  const apagada = new THREE.Color('#8a1650');
  const acesa = new THREE.Color('#ff5a7a');
  for (let i = 0; i < MINAS; i++) luzes.setColorAt(i, apagada);
  const boias = instancias(geometriaBoia(), toon(), 30);
  const fauna = criarFauna(palco);
  const luzFarol = instancias(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe96b' }), 15);
  const facho = instancias(geometriaFacho(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), 4);
  facho.renderOrder = 8;
  const brasas = instancias(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), 30);
  const tinta = new THREE.Color();
  for (let i = 0; i < 30; i++) brasas.setColorAt(i, tinta);
  const fumaca = instancias(new THREE.IcosahedronGeometry(1, 1), toon({ vertexColors: false, color: '#e4d9e6', emissive: '#4a3f52' }), 24);

  const boneco = new THREE.Object3D();
  boneco.rotation.order = 'YZX';
  function por(malha, i, x, y, z, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, rx = 0) {
    boneco.position.set(x, y, z);
    boneco.rotation.set(rx, ry, rz);
    boneco.scale.set(sx, sy, sz);
    boneco.updateMatrix();
    malha.setMatrixAt(i, boneco.matrix);
  }
  function fechar(malha, n) {
    malha.count = n;
    malha.instanceMatrix.needsUpdate = true;
  }

  let ilhas = [];
  let desenhado = null;
  let sinal = 0;
  const campanha = criarCampanha(palco);

  const tesouro = criarTesouro(palco);
  // a ilha marcada troca de geometria enquanto durar a caçada
  let marcada = null;
  let normal = null;
  function desmarcar() {
    if (!marcada) return;
    marcada.malha.geometry.dispose();
    marcada.malha.geometry = normal;
    marcada.limpa = false;
    marcada = normal = null;
  }
  function cacada(mundo, dt, t) {
    const em = tesouro.atualizar(mundo, dt, t);
    const dado = mundo.tesouro;
    if (em && dado?.estado === 'ativa') {
      if (marcada && marcada.x === dado.x && marcada.z === dado.z) return;
      desmarcar();
      marcada = ilhas.find((i) => i.x === dado.x && i.z === dado.z) ?? null;
      if (!marcada) return;
      normal = marcada.malha.geometry;
      marcada.malha.geometry = criarIlhaTesouro(marcada);
      marcada.limpa = true;
    } else if (!em) desmarcar();
  }

  function recomecar(mundo) {
    desmarcar();
    tesouro.recomecar();
    campanha.recomecar();
    for (const i of ilhas) { palco.cena.remove(i.malha); i.malha.geometry.dispose(); }
    ilhas = mundo.ilhas.map((ilha, indice) => {
      const { geometria, extra } = mundo.fase ? criarIlhaCampanha(mundo, ilha, indice) : criarIlha(ilha, indice);
      const malha = new THREE.Mesh(geometria, material);
      malha.position.set(ilha.x, 0, ilha.z);
      palco.cena.add(malha);
      return { ...ilha, ...extra, malha };
    });
    desenhado = mundo;
    sinal = sinalDoProgresso(mundo);
    fauna.recomecar();
  }

  // só as peças do anel que estão perto do navio
  function anel(mundo, raio, espaco, giro, alcance, maximo, desde, cada) {
    const j = foco(mundo);
    let total = Math.floor((VOLTA * raio) / espaco);
    let resto = 1; // tamanho das peças ímpares
    if (mundo.duelo && !ehCoop(mundo)) {
      // o anel fechando: a quantidade só muda pela metade, para as peças não saltarem de lugar
      let cheio = Math.floor((VOLTA * DUELO.raio) / espaco / 8) * 8;
      while (VOLTA * raio < cheio * espaco * 0.5) cheio /= 2;
      total = cheio;
      resto = Math.min(1, Math.max(0, (VOLTA * raio) / (cheio * espaco) * 2 - 1));
    }
    const passoA = VOLTA / total;
    if (Math.hypot(j.x, j.z) < raio - alcance) return desde;
    const meio = Math.round((Math.atan2(j.z, j.x) - giro * passoA) / passoA);
    const lado = Math.min(Math.floor(total / 2) - 1, Math.ceil(alcance / espaco) + 1);
    let n = desde;
    for (let k = meio - lado; k <= meio + lado && n < maximo; k++) {
      const a = (k + giro) * passoA;
      const x = Math.cos(a) * raio;
      const z = Math.sin(a) * raio;
      if ((x - j.x) ** 2 + (z - j.z) ** 2 > alcance * alcance) continue;
      const indice = ((k % total) + total) % total;
      tamanho = indice % 2 ? resto : 1;
      if (tamanho > 0.05) cada(n++, x, z, indice, a);
    }
    return n;
  }

  let relogio = 0;
  let tamanho = 1;
  function mina(i, x, z, k) {
    const y = alturaMar(x, z, relogio) + 0.3 + Math.sin(relogio * 2.1 + k * 1.7) * 0.12;
    const rz = Math.sin(relogio * 1.3 + k) * 0.14;
    const rx = Math.cos(relogio * 1.1 + k * 2.3) * 0.14;
    const s = 1.15 * tamanho;
    por(minas, i, x, y, z, k, rz, s, s, s, rx);
    cascas.setMatrixAt(i, boneco.matrix);
    // as luzes correm pelo anel
    const acende = Math.sin(relogio * 6 - k * 0.8) > 0.35;
    luzes.setColorAt(i, acende ? acesa : apagada);
    por(luzes, i, x, y + 1.65 * tamanho, z, 0, 0, (acende ? 1.3 : 0.85) * tamanho);
  }
  function boia(i, x, z, k) {
    por(boias, i, x, alturaMar(x, z, relogio) - 0.05, z, k, Math.sin(relogio * 1.7 + k) * 0.18, tamanho, tamanho, tamanho, Math.cos(relogio * 1.4 + k) * 0.12);
  }

  function atualizar(mundo, dt, t) {
    if (mundo !== desenhado || sinal !== sinalDoProgresso(mundo)) recomecar(mundo);
    relogio = t;
    vento.value = t;
    const j = foco(mundo);
    const { raio } = mundo.config.mapa;

    let n = anel(mundo, raio + 1, 5.4, 0, 80, MINAS, 0, mina);
    n = anel(mundo, raio + 5.6, 5.4, 0.5, 80, MINAS, n, mina);
    fechar(minas, n);
    fechar(cascas, n);
    fechar(luzes, n);
    luzes.instanceColor.needsUpdate = true;
    fechar(boias, anel(mundo, raio - 21, 14, 0, 80, 30, 0, boia));

    let farois = 0;
    let puffs = 0;
    let acesas = 0;
    let fachos = 0;
    facho.material.opacity = 0.42 * hora.noite;
    for (const ilha of ilhas) {
      const d2 = (ilha.x - j.x) ** 2 + (ilha.z - j.z) ** 2;
      if (ilha.luz && !ilha.limpa) {
        por(luzFarol, farois++, ilha.x, ilha.luz.y, ilha.z, 0, 0, ilha.luz.s * (1 + 0.18 * Math.sin(t * 4)));
        if (hora.noite > 0.05 && fachos < 4) por(facho, fachos++, ilha.x, ilha.luz.y, ilha.z, t * 0.7 + ilha.forma);
      }
      if (d2 > 120 * 120) continue;
      const b = ilha.brasa;
      // janela e cristal só brilham quando escurece; a lava, sempre
      if (b && !ilha.limpa && acesas < 30 && (b.fraca || hora.noite > 0.05)) {
        brasas.setColorAt(acesas, tinta.set(b.cor));
        const s = b.s * (1 + 0.12 * Math.sin(t * 3 + ilha.forma));
        por(brasas, acesas++, ilha.x + b.x, b.y, ilha.z + b.z, 0, 0, s, s * b.sy, s);
      }
      if (ilha.fumaca && !ilha.limpa && puffs <= 20) {
        for (let k = 0; k < 4; k++) {
          const f = (t * 0.22 + k / 4) % 1;
          const s = ilha.fumaca.s * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.06)) * (0.55 + f * 0.55);
          por(fumaca, puffs++, ilha.x + f * f * 3.4 + Math.sin(k * 7 + t) * 0.2, ilha.fumaca.y + f * 4.5, ilha.z - f * 1.2, k + f, f, s);
        }
      }
    }
    fechar(luzFarol, farois);
    fechar(facho, fachos);
    fechar(brasas, acesas);
    brasas.instanceColor.needsUpdate = true;
    fechar(fumaca, puffs);
    fauna.atualizar(mundo, ilhas, j, t);

    campanha.atualizar(mundo, t);
    cacada(mundo, dt, t);
  }

  return { atualizar, reagir(e) { if (e.tipo === 'tesouro-conquistado') tesouro.vencer(); }, recomecar };
}
