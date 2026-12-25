// Desenha mundo.inimigos: um lote por tipo, mais sombra, coroa, aura, gelo e barra de vida. A morte é dos efeitos.
import { THREE, alturaMar, elevacao } from './base.js';
import { MODELOS } from './bichos/comuns.js';
import { estrelaTonta, vultoArraia } from './bichos/novos.js';
import { criarChefes, nascer } from './bichos/chefes.js';
import { P, unir, cone, cilindro, bola, material, lote, por, enviar, compor, tinta } from './bichos/pecas.js';

const MAX = 230;
const MAX_ELITE = 8;

function texturaDisco(anel) {
  const n = 32;
  const d = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    const a = anel ? Math.max(0, 1 - Math.abs(r - 0.74) / 0.24) + Math.max(0, 0.35 * (1 - r)) : (1 - r) / 0.4;
    d[(y * n + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
  }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// disco deitado sobre o mar, com cor por instância
function discos(cena, max, textura, opcoes, ordem) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...opcoes });
  const malha = new THREE.InstancedMesh(g, m, max);
  malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
  malha.frustumCulled = false;
  malha.renderOrder = ordem;
  malha.count = 0;
  cena.add(malha);
  return malha;
}

function barrasDeVida(cena, max) {
  const g = new THREE.PlaneGeometry(1, 1);
  const vida = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  g.setAttribute('aVida', vida);
  const m = new THREE.ShaderMaterial({
    depthTest: false,
    transparent: true,
    vertexShader: `attribute float aVida; varying vec2 vUv; varying float vVida;
void main() { vUv = uv; vVida = aVida; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vVida;
void main() {
  bool borda = vUv.x < 0.04 || vUv.x > 0.96 || vUv.y < 0.18 || vUv.y > 0.82;
  vec3 c = borda || (vUv.x - 0.04) / 0.92 > vVida ? vec3(0.09, 0.06, 0.16) : vec3(1.0, 0.23, 0.2) + (vUv.y > 0.55 ? 0.2 : 0.0);
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  const malha = new THREE.InstancedMesh(g, m, max);
  malha.frustumCulled = false;
  malha.renderOrder = 10;
  malha.count = 0;
  cena.add(malha);
  return { malha, vida };
}

function coroa() {
  const p = [P(cilindro(0.5, 0.42, 0.3, 10, true), '#ffc421', {}, { brilho: 0.4 }), P(cilindro(0.42, 0.5, 0.3, 10, true), '#d99400', {}, { brilho: 0.3 })];
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2;
    p.push(P(cone(0.16, 0.42, 4), '#ffd84a', { x: Math.cos(a) * 0.45, y: 0.33, z: Math.sin(a) * 0.45 }, { brilho: 0.45 }));
    p.push(P(bola(0.085), '#fff7c0', { x: Math.cos(a) * 0.45, y: 0.58, z: Math.sin(a) * 0.45 }, { brilho: 0.8 }));
  }
  return unir(p);
}
function cristais() {
  const p = [];
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + 0.6;
    p.push(P(new THREE.OctahedronGeometry(0.36), k % 2 ? '#dff8ff' : '#8fdcff', { x: Math.cos(a) * 0.85, y: 0.55 + (k % 2) * 0.3, z: Math.sin(a) * 0.85, sy: 2, rx: Math.sin(a) * 0.6, rz: -Math.cos(a) * 0.6 }, { brilho: 0.4 }));
  }
  return unir(p);
}

// silhueta de tubarão deitada no mar, frente em +x, raio 1
function vulto() {
  const meia = [[1.6, 0], [1.3, 0.42], [0.7, 0.66], [0.25, 0.62], [-0.45, 1.3], [-0.3, 0.55], [-1.1, 0.24], [-1.9, 0.75], [-1.65, 0]];
  const volta = [...meia, ...meia.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  return new THREE.ShapeGeometry(new THREE.Shape(volta.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(-Math.PI / 2);
}
// espuma em V atrás da barbatana
function esteira() {
  const v = [];
  const tri = (ax, az, bx, bz, cx, cz) => {
    const volta = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    v.push(ax, 0, az, ...(volta < 0 ? [bx, 0, bz, cx, 0, cz] : [cx, 0, cz, bx, 0, bz]));
  };
  for (const s of [-1, 1]) {
    tri(0.25, 0, -0.5, s * 0.16, -0.35, s * 0.42);
    tri(-0.75, s * 0.42, -1.6, s * 0.7, -1.45, s * 0.98);
    tri(-1.9, s * 0.85, -2.8, s * 1.15, -2.6, s * 1.42);
    for (const [x, z, r] of [[-0.2, 0.55, 0.11], [-1.15, 0.45, 0.09], [-2.15, 0.6, 0.12], [-3.1, 1.6, 0.1]]) tri(x + r, s * z, x - r, s * (z + r), x - r, s * (z - r));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}
function deitados(cena, geometria, opcoes, ordem) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, ...opcoes });
  const malha = new THREE.InstancedMesh(geometria, m, 48);
  malha.frustumCulled = false;
  malha.renderOrder = ordem;
  malha.count = 0;
  cena.add(malha);
  return malha;
}

export function criarBichos(palco) {
  const { cena, camera } = palco;
  const mat = material();
  const lotes = {};
  for (const [tipo, m] of Object.entries(MODELOS)) {
    const geo = m.criar();
    const l = lote(cena, geo, m.opacidade ? material({ transparent: true, opacity: m.opacidade }) : mat, m.max ?? MAX, m.linha ?? (m.contorno ? 0.08 : 0));
    // contorno só para os elites: outro lote, só com as cascas
    l.elite = m.contorno || m.linha ? null : lote(cena, geo.clone(), mat, MAX_ELITE, 0.06);
    if (l.elite) l.elite.malha.visible = false;
    lotes[tipo] = l;
  }
  const chefes = criarChefes(cena);
  const coroas = lote(cena, coroa(), mat, MAX_ELITE);
  const gelos = lote(cena, cristais(), material({ transparent: true, opacity: 0.8 }), MAX);
  const sombras = discos(cena, MAX + 60, texturaDisco(false), { color: '#04233d', opacity: 0.36 }, 1);
  const auras = discos(cena, MAX_ELITE + 4, texturaDisco(true), { opacity: 0.85 }, 2);
  const barras = barrasDeVida(cena, 60);
  // marca d'água de quem nada por baixo: vulto escuro e esteira de espuma
  const vultos = deitados(cena, vulto(), { color: '#0a2c4a', opacity: 0.5 }, 1);
  const esteiras = deitados(cena, esteira(), { color: '#f4ffff', opacity: 0.85 }, 2);
  const matriz = new THREE.Matrix4();
  const cor = new THREE.Color();
  const branco = new THREE.Color(1, 1, 1);
  const arraias = deitados(cena, vultoArraia(), { color: '#0a1c4a', opacity: 0.6 }, 1);
  const estrelas = lote(cena, estrelaTonta(), mat, 24);
  const pose = { y: 0, arfa: 0, rola: 0, sy: 1, lado: 1, bate: 0, esconde: '' };
  let relogio = 0;

  function disco(malha, x, z, rx, rz, giro, r, g, b) {
    const i = malha.count;
    if (i >= malha.instanceMatrix.count) return;
    // inclina junto com a onda para não entrar nela
    const h = alturaMar(x, z, relogio);
    const ix = (alturaMar(x + 1, z, relogio) - alturaMar(x - 1, z, relogio)) / 2;
    const iz = (alturaMar(x, z + 1, relogio) - alturaMar(x, z - 1, relogio)) / 2;
    compor(matriz, x, h + 0.12, z, giro, rx, 1, rz);
    const e = matriz.elements;
    e[1] = ix * e[0] + iz * e[2];
    e[9] = ix * e[8] + iz * e[10];
    matriz.toArray(malha.instanceMatrix.array, i * 16);
    const c = malha.instanceColor.array;
    c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b;
    malha.count = i + 1;
  }
  // a sombra enfraquece encolhendo; a cor é a mesma para todas
  const sombra = (x, z, rx, rz, giro, forca) => disco(sombras, x, z, rx * forca, rz * forca, giro, 1, 1, 1);
  const aura = (x, z, rx, rz, giro, r, g, b) => disco(auras, x, z, rx, rz, giro, r, g, b);

  function assentar(malha, x, z, giro, e1, alto) {
    const i = malha.count;
    if (i >= malha.instanceMatrix.count) return;
    const h = alturaMar(x, z, relogio);
    const ix = (alturaMar(x + 2, z, relogio) - alturaMar(x - 2, z, relogio)) / 4;
    const iz = (alturaMar(x, z + 2, relogio) - alturaMar(x, z - 2, relogio)) / 4;
    compor(matriz, x, h + alto, z, giro, e1, 1, e1);
    const e = matriz.elements;
    e[1] = ix * e[0] + iz * e[2];
    e[9] = ix * e[8] + iz * e[10];
    matriz.toArray(malha.instanceMatrix.array, i * 16);
    malha.count = i + 1;
    malha.instanceMatrix.needsUpdate = true;
  }
  // forca 0..1 encolhe junto com a saída da água; `escuro` desenha também a silhueta
  function rastro(x, z, giro, R, forca, escuro = true) {
    if (forca <= 0.05) return;
    assentar(esteiras, x, z, giro, R * (0.55 + forca * 0.45), 0.22);
    if (escuro) assentar(vultos, x, z, giro, R * forca, 0.16);
  }

  function enviarDiscos(d) {
    if (!d.count) return;
    d.instanceMatrix.needsUpdate = true;
    d.instanceColor.needsUpdate = true;
  }

  function barra(x, y, z, largura, fracao) {
    const i = barras.malha.count;
    if (i >= barras.vida.count) return;
    matriz.makeRotationFromQuaternion(camera.quaternion);
    const e = matriz.elements;
    e[0] *= largura; e[1] *= largura; e[2] *= largura;
    e[4] *= 0.32; e[5] *= 0.32; e[6] *= 0.32;
    matriz.setPosition(x, y, z);
    matriz.toArray(barras.malha.instanceMatrix.array, i * 16);
    barras.vida.array[i] = Math.max(0, fracao);
    barras.malha.count = i + 1;
  }

  function zerar() {
    for (const tipo in lotes) {
      const l = lotes[tipo];
      l.malha.count = 0;
      if (l.casca) l.casca.count = 0;
      if (l.elite) { l.elite.malha.count = 0; l.elite.casca.count = 0; }
    }
    for (const tipo in chefes) chefes[tipo].zerar();
    coroas.malha.count = gelos.malha.count = estrelas.malha.count = arraias.count = 0;
    sombras.count = auras.count = barras.malha.count = vultos.count = esteiras.count = 0;
  }

  function comum(i, m, l, t) {
    const n = nascer(i);
    const R = i.raio * n * (1 + i.aviso * 0.18);
    const congelado = i.gelo > 0;
    const fase = congelado ? i.id : t * m.ritmo + i.id * 1.7;
    const onda = Math.sin(fase);
    const treme = i.aviso > 0 ? Math.sin(t * 55 + i.id) * i.aviso * 0.14 * i.raio : 0;
    const x = i.x + treme, z = i.z - treme * 0.6;
    let y = alturaMar(i.x, i.z, t) + elevacao(i.x, i.z);
    let arfa = 0, rola = 0, sy = R, lado = R, giro = -i.rumo;
    if (m.voa) {
      y = m.voa + y * 0.3 + Math.sin(fase * 0.3) * 0.35;
      rola = Math.sin(fase * 0.23) * 0.2;
    } else if (m.navio) {
      arfa = Math.sin(t * 2.1 + i.id) * 0.07;
      rola = Math.sin(t * 1.7 + i.id * 2) * 0.1;
    } else if (m.pulsa) {
      const p = Math.sin(fase);
      sy = R * (1 + p * m.pulsa);
      lado = R * (1 - p * m.pulsa * 0.6);
      y += p * 0.15;
    } else {
      y += Math.abs(Math.sin(fase * 0.5)) * (m.pulo ?? 0.08) * i.raio;
      arfa = m.pulo ? Math.cos(fase * 0.5) * m.pulo * 0.35 : Math.sin(fase) * 0.03;
      rola = (m.ginga ?? 0.05) * Math.sin(fase * 0.5);
    }
    // tubarão: salta de boca aberta no bote; rondando, só a barbatana
    const bote = m.nada && i.acao === 'bote';
    if (bote) { y += i.raio * 0.5; arfa = 0.38 + Math.sin(t * 9 + i.id) * 0.06; rola = Math.sin(t * 13 + i.id) * 0.12; }
    if (m.nada && !bote) rastro(i.x, i.z, giro, R, Math.min(1, i.submerso * 3));
    if (i.tipo === 'tentaculo') {
      // recua e dá o bote na direção do rumo
      arfa = i.aviso * 0.45;
      rola = 0;
    }
    // quem vai para o fundo da tela ergue a cara, senão a câmera só vê as costas
    if (!m.voa && !m.contorno) arfa += Math.max(0, -Math.sin(i.rumo)) * (m.navio ? 0.18 : 0.38);
    pose.y = y; pose.arfa = arfa; pose.rola = rola; pose.sy = sy; pose.lado = lado; pose.bate = onda; pose.esconde = '';
    m.pose?.(i, t, pose);
    ({ y, arfa, rola, sy, lado } = pose);
    // por baixo d'água ou sumido: fica só a marca no mar
    if (pose.esconde === 'vulto') { assentar(arraias, i.x, i.z, giro, R, 0.16); rastro(i.x, i.z, giro, R, 0.7, false); }
    if (pose.esconde === 'some') aura(i.x, i.z, i.raio * (1.5 + Math.sin(t * 6 + i.id) * 0.2), i.raio * (1.5 + Math.sin(t * 6 + i.id) * 0.2), 0, 0.2, 1, 0.65);
    if (pose.esconde) return;
    if (i.acao !== 'salto') y -= i.submerso * i.raio * (m.fundo ?? (m.contorno ? 4.2 : 2.4));
    compor(matriz, x, y, z, giro, lado, sy, lado, arfa, rola);
    tinta(cor, i, t);
    por(l, matriz, cor, pose.bate);
    const elite = i.elite && l.elite;
    if (elite && l.elite.malha.count < MAX_ELITE) por(l.elite, matriz, cor, pose.bate);
    if (i.acao === 'tonto') {
      compor(matriz, x, y + m.alto * R + 0.2, z, t * 6, i.raio);
      por(estrelas, matriz, branco);
    }
    // o "tronco" ainda faz marola: quem olha direito desconfia
    if (i.acao === 'tronco') { const r = i.raio * (1.9 + ((t * 0.5 + i.id * 0.37) % 1) * 0.9); aura(i.x, i.z, r, r * 0.8, giro, 0.25, 0.68, 0.82); }
    const alto = y + m.alto * R;
    const nobre = i.elite || m.nobre;
    if (nobre) {
      compor(matriz, x, alto + 0.45 + Math.sin(t * 3 + i.id) * 0.12, z, t * 1.4, i.raio * 0.62 * n);
      por(coroas, matriz, i.piscar > 0 ? cor : branco);
      if (i.submerso < 0.8) {
        const p = 1 + Math.sin(t * 5 + i.id) * 0.08;
        aura(i.x, i.z, i.raio * 1.9 * p, i.raio * 1.9 * p, 0, 1, 0.66, 0.05);
      }
    }
    if (congelado) {
      compor(matriz, x, y, z, i.id, i.raio * n);
      por(gelos, matriz, branco);
    }
    if (nobre || (m.barra && i.vida < i.vidaMax * 0.7)) {
      barra(i.x, alto + (nobre ? i.raio * 0.62 + 0.9 : 0.5), i.z, Math.max(1.8, i.raio * 1.5), i.vida / i.vidaMax);
    }
    if (i.submerso < 0.9) {
      const s = i.raio * n * (m.voa ? 0.75 : 1);
      sombra(i.x, i.z, m.sombra[0] * s, m.sombra[1] * s, giro, 1);
    }
  }

  return {
    atualizar(mundo, dt, t) {
      relogio = t;
      zerar();
      const lista = mundo.inimigos;
      for (let k = 0; k < lista.length; k++) {
        const i = lista[k];
        if (i.vida <= 0 || i.fora) continue;
        const m = MODELOS[i.tipo];
        if (m) comum(i, m, lotes[i.tipo], t);
        else {
          const c = chefes[i.tipo];
          if (c) c.desenhar(i, mundo.jogador, t, sombra, aura, rastro, nascer);
        }
      }
      for (const tipo in chefes) chefes[tipo].depois?.(t, sombra, aura);
      for (const tipo in lotes) {
        const l = lotes[tipo];
        enviar(l);
        if (l.elite) enviar(l.elite);
      }
      enviar(coroas);
      enviar(gelos);
      enviar(estrelas);
      enviarDiscos(sombras);
      enviarDiscos(auras);
      if (barras.malha.count) { barras.malha.instanceMatrix.needsUpdate = true; barras.vida.needsUpdate = true; }
    },
    reagir() {},
    recomecar() { zerar(); chefes.leviata.esquecer(); chefes.dragao.esquecer(); },
  };
}
