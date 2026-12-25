// Os navios: casco (cascos.js), módulos nos encaixes (pecas-modulos.js) e o jeito de se mexer.
import { THREE, alturaMar, boiar, contorno, juntar, peca, toon } from './base.js';
import { corDe, foco } from './foco.js';
import { mergeVertices } from '../../vendor/three/BufferGeometryUtils.js';
import { navioPorId } from '../../nucleo/dados/navios.js';
import { criarBoca } from './boca.js';
import { construirBarco } from './barcos/index.js';
import { construirCasco } from './cascos.js';
import { criarLanternas } from './lanternas.js';
import { baseVazia, cesto, construirModulo, plataforma } from './pecas-modulos.js';

const VAGAS = 16;
const COICE = 0.28;
const BAFOS = 24; // por navio
const NAVIOS = 4;
const LONGE = 80; // além disso o rival está fora da tela e não é desenhado
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const PULO = 0.6; // peça recém-instalada: 0,3 -> 1,35 -> 1
function pulo(u) {
  if (u < 0.55) return 0.3 + 1.05 * (1 - (1 - u / 0.55) ** 2);
  const v = (u - 0.55) / 0.45;
  return 1.35 - 0.35 * v * v * (3 - 2 * v);
}

const CABECA = `attribute float vaga;\nuniform vec4 uCoice[${VAGAS}];\nuniform vec3 uCentro[${VAGAS}];\n`;
const MEXE = 'int v = int(vaga + 0.5);\ntransformed = uCentro[v] + (transformed - uCentro[v]) * (1.0 + uCoice[v].w) + uCoice[v].xyz;';

function marcar(pecas, vaga) {
  for (const g of pecas) g.setAttribute('vaga', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(vaga), 1));
  return pecas;
}

// um desenhador por navio: cada um tem os seus uniforms de coice e os seus materiais que piscam
function criarDesenho(palco, fumo) {
  // deslocamento e inchaço de cada peça, para o coice sem uma malha por módulo
  const uCoice = { value: Array.from({ length: VAGAS }, () => new THREE.Vector4()) };
  const uCentro = { value: Array.from({ length: VAGAS }, () => new THREE.Vector3()) };
  function comCoice(material, extra = '', id = 'coice') {
    material.onBeforeCompile = (s) => {
      s.uniforms.uCoice = uCoice;
      s.uniforms.uCentro = uCentro;
      s.vertexShader = CABECA + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${extra}\n${MEXE}`);
    };
    material.customProgramCacheKey = () => id;
    return material;
  }

  const grupo = new THREE.Group();
  const corpo = new THREE.Group();
  grupo.add(corpo);
  palco.cena.add(grupo);
  const lanternas = criarLanternas(corpo);

  const vento = { value: 0 };
  const relogio = { value: 0 };
  const matCasco = toon({ side: THREE.DoubleSide });
  const matPecas = comCoice(toon());
  const matLuz = new THREE.MeshBasicMaterial({ vertexColors: true });
  const matLuzPecas = comCoice(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const matBorda = comCoice(new THREE.MeshBasicMaterial({ color: '#1b1430', side: THREE.BackSide }), 'transformed += normalize(normal) * 0.045;', 'borda-coice');
  const matPano = toon({ side: THREE.DoubleSide });
  matPano.onBeforeCompile = (s) => {
    s.uniforms.uVento = vento;
    s.uniforms.uT = relogio;
    s.vertexShader = 'attribute vec3 sopro;\nattribute float onda;\nuniform float uVento;\nuniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      transformed += sopro * uVento;
      transformed.z += onda * sin(uT * 9.0 - position.x * 5.0 + position.y) * 0.2;
      transformed.y += onda * sin(uT * 7.0 - position.x * 4.0) * 0.06;`);
  };
  matPano.customProgramCacheKey = () => 'pano';

  const doNavio = [matCasco, matPecas, matPano];
  let casco = null; // malhas do casco atual
  let pecas = null; // malhas dos módulos
  let dados = null;
  let boca = null;
  let navio = null;
  let estagio = 0;
  const visto = []; // o que já está montado em cada encaixe
  const vagas = []; // { encaixe, lado, tempo, rumo }
  let escala = 1;
  let impulso = 0;
  let pisca = 0;
  let velAntes = 0;
  let empina = 0;
  let parado = true; // para o respingo de quem arranca
  let balde = 0;
  let tripulante; // quem e o que o casco da campanha está mostrando
  let reliquia;
  let fim = 0;
  let fundo = 0; // há quanto tempo está indo ao fundo, no duelo
  let espera = 0;
  let relogioPecas = 0;
  const pulos = {}; // por id de encaixe: quando começou; sobrevive à remontagem das peças

  function descartar(malhas) {
    for (const m of malhas ?? []) { corpo.remove(m); m.geometry.dispose(); }
  }
  const por = (malhas, m) => { m.frustumCulled = false; corpo.add(m); malhas.push(m); };

  function montarCasco(j) {
    descartar(casco);
    casco = [];
    estagio = j.estagio;
    tripulante = j.montagem?.tripulacao?.id;
    reliquia = j.montagem?.reliquia?.id;
    dados = construirBarco(navio, j.montagem) ?? construirCasco(navio, estagio);
    const solido = juntar(dados.solido);
    por(casco, new THREE.Mesh(solido, matCasco));
    por(casco, contorno(solido, 0.065));
    if (dados.luz.length) por(casco, new THREE.Mesh(juntar(dados.luz), matLuz));
    if (dados.pano.length) por(casco, new THREE.Mesh(juntar(dados.pano), matPano));
    lanternas.pendurar(dados.pendentes);
  }

  function mudou(j) {
    if (j.encaixes.length !== visto.length) return true;
    for (let i = 0; i < visto.length; i++) {
      const m = j.encaixes[i].modulo;
      const v = visto[i];
      if ((m?.id ?? '') !== v.id || (m?.nivel ?? 0) !== v.nivel || !!m?.evoluido !== v.evoluido) return true;
    }
    return false;
  }

  function montarModulos(j) {
    descartar(pecas);
    pecas = [];
    const solido = [];
    const luz = [];
    visto.length = 0;
    vagas.length = 0;
    // local vem na escala atual; a peça é montada na escala 1 e cresce com o casco
    const k = 1 / j.escala;
    j.encaixes.forEach((e, i) => {
      const m = e.modulo;
      visto.push({ id: m?.id ?? '', nivel: m?.nivel ?? 0, evoluido: !!m?.evoluido });
      const noMastro = e.tipo === 'mastro';
      const haste = noMastro ? dados.mastros[e.id] ?? dados.mastros.mastro : null;
      for (const lado of e.ambos ? [1, -1] : [0]) {
        const vaga = vagas.length;
        if (vaga >= VAGAS) return;
        const angulo = e.ambos ? (lado * Math.PI) / 2 : e.angulo;
        let x = e.local.x * k;
        let z = e.ambos ? (lado * 0.76 * navio.largura) / 2 : e.local.z * k;
        let y = dados.alturaEm(x, e.tipo) + 0.04;
        if (haste) { x = haste.x; z = 0; y = haste.topo; }
        else if (e.tipo === 'proa') y += 0.12;
        const tam = (noMastro ? 1 : 0.94) * (1 + ((m?.nivel ?? 1) - 1) * 0.065 + (m?.evoluido ? 0.08 : 0)) * (dados.porte ?? 1);
        const base = new THREE.Matrix4().makeTranslation(x, y, z);
        const lugar = base.clone().multiply(new THREE.Matrix4().makeRotationY(-angulo)).multiply(new THREE.Matrix4().makeScale(tam, tam, tam));
        const fosco = [];
        const aceso = [];
        if (noMastro) fosco.push(...cesto().map((g) => g.applyMatrix4(base)));
        if (m) {
          const modelo = construirModulo(m.id, m.evoluido);
          const pe = noMastro ? { solido: [], luz: [] } : plataforma(m.nivel, m.evoluido);
          if (noMastro && (m.evoluido || m.nivel >= 3)) {
            const cor = m.evoluido ? '#7ff7ff' : m.nivel >= 5 ? '#ffc933' : '#dfe8f5';
            (m.evoluido ? aceso : fosco).push(peca(new THREE.TorusGeometry(0.62, 0.065, 5, 14), cor, { y: 0.27, rx: Math.PI / 2 }).applyMatrix4(base));
          }
          fosco.push(...[...pe.solido, ...modelo.solido].map((g) => g.applyMatrix4(lugar)));
          aceso.push(...[...pe.luz, ...modelo.luz].map((g) => g.applyMatrix4(lugar)));
        } else if (dados.vazia) fosco.push(...dados.vazia(noMastro).map((g) => g.applyMatrix4(noMastro ? base : lugar)));
        else if (!noMastro) fosco.push(...baseVazia().map((g) => g.applyMatrix4(lugar)));
        solido.push(...marcar(fosco, vaga));
        luz.push(...marcar(aceso, vaga));
        uCentro.value[vaga].set(x, y, z);
        uCoice.value[vaga].set(0, 0, 0, 0);
        vagas.push({ encaixe: i, id: e.id, lado, tempo: 0, dx: 0, dz: 0 });
      }
    });
    if (solido.length) {
      const g = juntar(solido);
      por(pecas, new THREE.Mesh(g, matPecas));
      const lisa = new THREE.BufferGeometry();
      lisa.setAttribute('position', g.attributes.position.clone());
      lisa.setAttribute('vaga', g.attributes.vaga.clone());
      const unida = mergeVertices(lisa, 1e-3);
      unida.computeVertexNormals();
      lisa.dispose();
      por(pecas, new THREE.Mesh(unida, matBorda));
    }
    if (luz.length) por(pecas, new THREE.Mesh(juntar(luz), matLuzPecas));
  }

  // ponto do convés (coordenadas do casco) no mundo, sem a inclinação
  function soltar(j, x, y, z, tom, tam, dura) {
    const c = Math.cos(j.rumo);
    const s = Math.sin(j.rumo);
    fumo.bafo(j.x + (x * c - z * s) * escala, grupo.position.y + y * escala, j.z + (x * s + z * c) * escala, tom, tam * escala, dura);
  }

  // água para os lados: a canoa esvaziando o balde e o respingo de quem arranca
  function respingar(j, x, z, quantos, forca) {
    const c = Math.cos(j.rumo);
    const s = Math.sin(j.rumo);
    for (let k = 0; k < quantos; k++) {
      const px = x + (Math.random() - 0.5) * 0.5;
      const fora = (Math.sign(z) || (k % 2 ? 1 : -1)) * forca * (0.6 + Math.random() * 0.8);
      const lz = z || Math.sign(fora) * j.largura * 0.4;
      fumo.bafo(j.x + px * c - lz * s, grupo.position.y + 0.4, j.z + px * s + lz * c, 1, 0.45 + Math.random() * 0.35, 0.65, -s * fora, 2 + Math.random() * 2.5, c * fora);
    }
  }

  return {
    grupo,
    esconder() { grupo.visible = false; navio = null; },

    recomecar(j) {
      navio = navioPorId(j.navio);
      boca?.descartar();
      boca = criarBoca(corpo, navio);
      montarCasco(j);
      for (const id in pulos) delete pulos[id];
      montarModulos(j);
      escala = j.escala;
      impulso = pisca = velAntes = empina = fim = fundo = balde = 0;
      parado = true;
      grupo.visible = true;
      corpo.visible = true;
    },

    reagir(evento, j) {
      if (evento.tipo === 'dano-jogador') pisca = 0.4;
      else if (evento.tipo === 'evolucao') impulso += 1.6;
      else if (evento.tipo === 'engoliu') { boca?.morder(); impulso = Math.min(1.6, impulso + 0.9); }
      else if (evento.tipo === 'instalou') pulos[evento.encaixe] = relogioPecas;
      else if (evento.tipo === 'tiro') {
        const i = typeof evento.encaixe === 'number' ? evento.encaixe : j.encaixes.findIndex((e) => e.id === (evento.encaixe?.id ?? evento.encaixe));
        if (i < 0 || !j.encaixes[i]) return;
        const rel = (evento.rumo ?? j.rumo + j.encaixes[i].angulo) - j.rumo;
        for (const v of vagas) {
          if (v.encaixe !== i || (v.lado && Math.sin(rel) * v.lado < 0)) continue;
          v.tempo = COICE;
          v.dx = Math.cos(rel);
          v.dz = Math.sin(rel);
        }
      }
    },

    atualizar(mundo, j, dt, t) {
      if (!navio || navio.id !== j.navio) this.recomecar(j);
      if (j.estagio !== estagio || j.montagem?.tripulacao?.id !== tripulante || j.montagem?.reliquia?.id !== reliquia) {
        montarCasco(j);
        montarModulos(j);
      } else if (mudou(j)) montarModulos(j);

      // cresce com mola: passa um pouco do tamanho e volta
      impulso += (j.escala - escala) * 130 * dt;
      impulso *= Math.exp(-dt * 7);
      escala += impulso * dt;
      grupo.scale.setScalar(escala);
      boca.atualizar(mundo, j, dt);

      const aceleracao = dt > 0 ? (j.vel - velAntes) / dt : 0;
      velAntes = j.vel;
      empina += (limitar(aceleracao * 0.022, -0.09, 0.16) - empina) * Math.min(1, dt * 5);

      fim = mundo.estado === 'fim' && mundo.resultado !== 'vitoria' ? fim + dt : 0;
      fundo = mundo.duelo && j.afundado > 0 ? fundo + dt : 0;
      const afunda = fundo || (mundo.resultado === 'naufragio' ? fim : 0);
      const naufraga = afunda > 0;
      const jeito = dados.balanco;
      boiar(grupo, j.x, j.z, j.rumo, t, { meioComprimento: j.comprimento / 2, meiaLargura: j.largura / 2, forca: jeito?.forca ?? 0.7, afundar: afunda * afunda * 1.1 });
      const rapidez = limitar(j.vel / navio.velocidade, 0, 1.4);
      grupo.rotation.x -= j.curva * 0.22 * Math.min(1, rapidez);
      grupo.rotation.z += empina + rapidez * 0.025;
      if (jeito) {
        grupo.rotation.x += jeito.torto + Math.sin(t * jeito.ritmo) * jeito.rolo;
        grupo.rotation.z += Math.sin(t * jeito.ritmo * 0.7 + 1) * jeito.arfa;
        if (parado && rapidez > 0.3) respingar(j, j.comprimento * 0.3, 0, 14, 3.5);
        parado = rapidez < (parado ? 0.3 : 0.12);
        balde -= dt;
        if (dados.agua && balde <= 0 && grupo.visible) { balde = 1.7; respingar(j, dados.agua.x, dados.agua.z, 4, 1.6); }
      }
      if (naufraga) {
        grupo.rotation.y += afunda * afunda * 1.6;
        grupo.rotation.x += afunda * 0.45;
        grupo.rotation.z -= afunda * 0.3;
      }
      grupo.visible = !(fim > 0.12 && mundo.resultado === 'minas') && !(afunda > 2.2);
      if (mundo.duelo) {
        const perto = foco(mundo);
        if (Math.abs(j.x - perto.x) > LONGE || Math.abs(j.z - perto.z) > LONGE) grupo.visible = false;
      }

      // velas estufam com a velocidade e respiram
      vento.value = rapidez * 0.9 + Math.sin(t * 2.3) * 0.18;
      relogio.value = t;
      lanternas.balancar(t, j.curva * Math.min(1, rapidez));

      relogioPecas += dt;
      for (let n = 0; n < vagas.length; n++) {
        const v = vagas[n];
        v.tempo = Math.max(0, v.tempo - dt);
        const f = v.tempo / COICE;
        uCoice.value[n].set(-v.dx * f * f * 0.35, f * f * 0.08, -v.dz * f * f * 0.35, Math.sin(f * Math.PI) * 0.22);
        const u = (relogioPecas - (pulos[v.id] ?? -PULO)) / PULO;
        if (u < 1) uCoice.value[n].w += pulo(u) - 1;
      }

      // pisca ao apanhar e escurece quando está nas últimas
      pisca = Math.max(0, pisca - dt);
      const clarao = pisca > 0 && Math.floor(pisca * 14) % 2 === 1 ? 0.65 : 0;
      const vida = j.vidaMax ? j.vida / j.vidaMax : 1;
      const mal = vida < 0.35;
      for (const m of doNavio) {
        m.emissive.setScalar(clarao);
        m.color.setScalar(mal ? 0.55 + vida : 1);
      }

      espera -= dt;
      if (espera <= 0 && grupo.visible) {
        espera = mal ? 0.14 : 0.22;
        if (mal || naufraga) soltar(j, -(0.1 + Math.random() * 0.3) * navio.comprimento, 0.9, (Math.random() - 0.5) * navio.largura * 0.5, 0.12 + Math.random() * 0.12, 0.7, 1);
        else if (dados.chamine) soltar(j, dados.chamine.x, dados.chamine.y, dados.chamine.z ?? 0, 0.75, 0.6, 1.3);
      }
    },
  };
}

// uma só nuvem de fumaça para todos os navios
function criarFumaca(palco) {
  // fumaça do casco avariado e das chaminés, solta no mundo
  const fumaca = new THREE.InstancedMesh(juntar([peca(new THREE.IcosahedronGeometry(0.34, 0), '#ffffff')]), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6 }), BAFOS * NAVIOS);
  fumaca.frustumCulled = false;
  const bafos = Array.from({ length: BAFOS * NAVIOS }, () => ({ x: 0, y: -9, z: 0, idade: 9, dura: 1, tam: 1, vx: 0.3, vy: 1.5, vz: 0, queda: 0 }));
  const falso = new THREE.Object3D();
  const cinza = new THREE.Color();
  for (let i = 0; i < BAFOS * NAVIOS; i++) fumaca.setColorAt(i, cinza);
  palco.cena.add(fumaca);

  let proximo = 0;
  let total = BAFOS;

  return {
    // com vy é gota d'água: voa e cai; sem, é fumaça que sobe
    bafo(x, y, z, tom, tam, dura, vx, vy, vz) {
      const i = proximo % total;
      const b = bafos[i];
      proximo = i + 1;
      b.x = x + (Math.random() - 0.5) * 0.3;
      b.y = y;
      b.z = z + (Math.random() - 0.5) * 0.3;
      b.idade = 0;
      b.dura = dura;
      b.tam = tam;
      b.queda = vy === undefined ? 0 : 11;
      b.vx = vx ?? 0.3;
      b.vy = vy ?? 1.5;
      b.vz = vz ?? 0;
      fumaca.setColorAt(i, cinza.setScalar(tom));
      fumaca.instanceColor.needsUpdate = true;
    },
    recomecar(navios) {
      total = BAFOS * navios;
      fumaca.count = total;
      for (const b of bafos) b.idade = 9;
    },
    animar(dt) {
      for (let i = 0; i < total; i++) {
        const b = bafos[i];
        b.idade += dt;
        const u = b.idade / b.dura;
        if (u >= 1) falso.scale.setScalar(0);
        else {
          b.vy -= dt * b.queda;
          b.x += dt * b.vx;
          b.y += dt * b.vy;
          b.z += dt * b.vz;
          falso.position.set(b.x, b.y, b.z);
          falso.scale.setScalar(b.tam * Math.sin(Math.PI * (0.15 + u * 0.85)) * (0.6 + u));
          falso.rotation.set(i + u, i * 2, 0);
        }
        falso.updateMatrix();
        fumaca.setMatrixAt(i, falso.matrix);
      }
      fumaca.instanceMatrix.needsUpdate = true;
    },
  };
}

// com amigos: um anel da cor de cada um no mar e uma bolha em quem não pode ser ferido
function criarMarcasDeNavio(palco) {
  const instancias = (geometria, opacity) => {
    const m = new THREE.InstancedMesh(geometria, new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }), NAVIOS);
    m.frustumCulled = false;
    m.visible = false;
    m.setColorAt(0, new THREE.Color());
    palco.cena.add(m);
    return m;
  };
  const aneis = instancias(new THREE.RingGeometry(0.84, 1, 40).rotateX(-Math.PI / 2), 0.85);
  const bolhas = instancias(new THREE.IcosahedronGeometry(1, 2), 0.24);
  const falso = new THREE.Object3D();
  const cor = new THREE.Color();
  const branco = new THREE.Color('#bff6ff');
  let n = 0;
  let b = 0;
  const por = (malha, i, x, y, z, sx, sy, sz, ry, tinta) => {
    falso.position.set(x, y, z);
    falso.rotation.set(0, ry, 0);
    falso.scale.set(sx, sy, sz);
    falso.updateMatrix();
    malha.setMatrixAt(i, falso.matrix);
    malha.setColorAt(i, tinta);
  };
  const fechar = (malha, quantos) => {
    malha.count = quantos;
    malha.visible = quantos > 0;
    malha.instanceMatrix.needsUpdate = true;
    malha.instanceColor.needsUpdate = true;
  };
  return {
    limpar() { n = b = 0; },
    marcar(j, t, anel) {
      const y = alturaMar(j.x, j.z, t);
      const r = j.comprimento * 0.68;
      if (anel) por(aneis, n++, j.x, y + 0.45, j.z, r, 1, r, 0, cor.set(corDe(j.id)));
      if (j.protegido > 0) {
        const s = 1 + Math.sin(t * 5 + j.id) * 0.03;
        por(bolhas, b++, j.x, y + 0.8, j.z, j.comprimento * 0.66 * s, j.comprimento * 0.5 * s, Math.max(j.largura * 1.2, j.comprimento * 0.45) * s, -j.rumo, branco);
      }
    },
    fechar() { fechar(aneis, n); fechar(bolhas, b); },
  };
}

export function criarNavio(palco) {
  const fumo = criarFumaca(palco);
  const marcas = criarMarcasDeNavio(palco);
  const desenhos = []; // um por id de navio; criados quando aparecem e reaproveitados
  const de = (j) => (desenhos[j.id - 1] ??= criarDesenho(palco, fumo));

  return {
    recomecar(mundo) {
      for (const d of desenhos) d?.esconder();
      for (const j of mundo.jogadores) de(j).recomecar(j);
      fumo.recomecar(mundo.jogadores.length);
      marcas.limpar();
      marcas.fechar();
    },
    reagir(evento, mundo) {
      const j = mundo.jogadores.find((o) => o.id === evento.quem) ?? mundo.jogador;
      de(j).reagir(evento, j);
    },
    atualizar(mundo, dt, t) {
      marcas.limpar();
      for (const j of mundo.jogadores) {
        const d = de(j);
        d.atualizar(mundo, j, dt, t);
        if (d.grupo.visible && j.afundado <= 0) marcas.marcar(j, t, !!mundo.duelo);
      }
      marcas.fechar();
      fumo.animar(dt);
    },
  };
}
