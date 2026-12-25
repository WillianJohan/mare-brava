// Palco 3D: renderizador, luzes, câmera e o jeito único de fazer peças cartunescas.
import * as THREE from '../../vendor/three/three.module.js';
import { mergeGeometries, mergeVertices } from '../../vendor/three/BufferGeometryUtils.js';
import { aplicar, criarCamera, projetar } from './camera.js';
import { ABERTURA } from './enquadre.js';
import { ONDAS, alturaMar } from '../../nucleo/ondas.js';

export { THREE, ONDAS, alturaMar };

const semMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const tons = new THREE.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, THREE.RedFormat);
tons.minFilter = tons.magFilter = THREE.NearestFilter;
tons.needsUpdate = true;

// material padrão: a cor vem dos vértices (e da instância, em InstancedMesh)
export const toon = (opcoes = {}) => new THREE.MeshToonMaterial({ gradientMap: tons, vertexColors: true, ...opcoes });

// pinta uma geometria com uma cor só; devolve ela mesma, para encadear
export function pintar(geometria, cor) {
  const g = geometria.index ? geometria.toNonIndexed() : geometria;
  g.deleteAttribute('uv');
  const c = new THREE.Color(cor);
  const n = g.attributes.position.count;
  const cores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return g;
}
// peça pintada e posicionada: peca(new BoxGeometry(..), '#fff', {x,y,z,rx,ry,rz,sx,sy,sz})
export function peca(geometria, cor, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  return pintar(geometria, cor).applyMatrix4(m);
}
// junta peças pintadas numa geometria só (uma chamada de desenho); facetada, para o ar low-poly
export function juntar(pecas) {
  const g = mergeGeometries(pecas);
  g.computeVertexNormals();
  return g;
}

// casca escura em volta da peça: o contorno de desenho animado. Use só em jogador, elites e chefes.
const materiaisContorno = new Map();
export function contorno(geometria, espessura = 0.07, cor = '#1b1430') {
  const lisa = geometria.clone();
  for (const nome of Object.keys(lisa.attributes)) if (nome !== 'position') lisa.deleteAttribute(nome);
  const g = mergeVertices(lisa, 1e-3);
  g.computeVertexNormals();
  const id = `${espessura}${cor}`;
  if (!materiaisContorno.has(id)) {
    const m = new THREE.MeshBasicMaterial({ color: cor, side: THREE.BackSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${espessura.toFixed(3)};`); };
    m.customProgramCacheKey = () => id;
    materiaisContorno.set(id, m);
  }
  return new THREE.Mesh(g, materiaisContorno.get(id));
}

// relevo extra por cima do mar (a onda gigante); quem boia sobe junto
let relevo = null;
export function definirRelevo(f) { relevo = f; }
export const elevacao = (x, z) => (relevo ? relevo(x, z) : 0);
const agua = (x, z, t) => alturaMar(x, z, t) + elevacao(x, z);

// põe um objeto boiando: altura e inclinação pela mesma conta do shader do mar
export function boiar(objeto, x, z, rumo, t, { meioComprimento = 1.5, meiaLargura = 0.8, forca = 1, afundar = 0 } = {}) {
  const c = Math.cos(rumo);
  const s = Math.sin(rumo);
  const frente = agua(x + c * meioComprimento, z + s * meioComprimento, t);
  const tras = agua(x - c * meioComprimento, z - s * meioComprimento, t);
  const direita = agua(x - s * meiaLargura, z + c * meiaLargura, t);
  const esquerda = agua(x + s * meiaLargura, z - c * meiaLargura, t);
  objeto.position.set(x, (frente + tras + direita + esquerda) / 4 - afundar, z);
  objeto.rotation.order = 'YZX';
  objeto.rotation.set(Math.atan2(esquerda - direita, meiaLargura * 2) * -forca, -rumo, Math.atan2(frente - tras, meioComprimento * 2) * forca);
}

export function criarPalco(canvas) {
  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog('#8fdcf0', 90, 210);
  cena.background = new THREE.Color('#8fdcf0');
  const camera = new THREE.PerspectiveCamera(ABERTURA, 1, 1, 400);
  cena.add(new THREE.HemisphereLight('#ffffff', '#3b7fa8', 1.6));
  const sol = new THREE.DirectionalLight('#fff0cf', 2.4);
  sol.position.set(-30, 60, 25);
  cena.add(sol);

  const olho = criarCamera({ calmo: () => !!semMovimento?.matches });
  let densidade = Math.min(devicePixelRatio || 1, 1.75);
  let lentos = 0;

  function ajustar() {
    const { clientWidth: l, clientHeight: a } = canvas;
    if (!l || !a) return;
    renderizador.setPixelRatio(densidade);
    renderizador.setSize(l, a, false);
    camera.aspect = l / a;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(ajustar).observe(canvas);
  ajustar();

  return {
    THREE, renderizador, cena, camera, alturaMar,
    tremer: olho.tremer,
    // porto = tela inicial: câmera baixa e perto, girando em volta do navio
    modoPorto: olho.modoPorto,
    // joga o navio para cima na tela (parte da altura): cartas do duelo abertas embaixo
    erguer: olho.erguer,
    // reação da câmera por nome (cena/camera.js): palco.reagir('furia', { forca, dir })
    reagir: olho.reagir,
    evento: olho.evento,
    enquadrar(mundo, dt) { aplicar(olho.atualizar(mundo, dt, camera.aspect), camera, cena, canvas); },
    // ponto do mar em -1..1 da tela, mesmo fora dela
    naVista: (x, z, saida) => projetar(olho.pose, x, z, saida),
    // aparelho que não acompanha perde resolução aos poucos, nunca fluidez
    medir(dt) {
      lentos = dt > 1 / 42 ? lentos + 1 : Math.max(0, lentos - 0.5);
      if (lentos > 60 && densidade > 0.8) { densidade = Math.max(0.8, densidade - 0.25); lentos = 0; ajustar(); }
    },
    desenhar() { renderizador.render(cena, camera); },
    // ponto do mundo em pixels da tela, para textos em HTML
    naTela(x, y, z, saida = { x: 0, y: 0 }) {
      const v = naTela.set(x, y, z).project(camera);
      saida.x = (v.x + 1) / 2 * canvas.clientWidth;
      saida.y = (1 - v.y) / 2 * canvas.clientHeight;
      return saida;
    },
  };
}
const naTela = new THREE.Vector3();
