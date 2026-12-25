// Enfeites vivos: gaivotas (nas ilhas e em bandos ao longe), peixes e golfinhos pulando. Nada disso é do jogo,
// por isso não tem contorno nem cor de perigo.
import { THREE, toon, juntar, alturaMar } from './base.js';
import { p } from './ilhas.js';
import { hora } from './hora.js';

// na campanha as aves têm a cor do mundo (araras, corvos, dragõezinhos) e brejo e lava não têm golfinho
const PENAS = { '': '#ffffff', praia: '#ffffff', floresta: '#ffd23a', pantano: '#7a7860', dragao: '#ff6a45', gelo: '#ffffff' };

const VOLTA = Math.PI * 2;
const PEIXES = 7;
const GOLFINHOS = 3;
const AVES = 30;

function geometriaGaivota() {
  const g = new THREE.BufferGeometry();
  const asa = (l) => [0.35, 0, 0, -0.25, 0, 0, -0.1, 0.45, l * 0.9, -0.1, 0.45, l * 0.9, -0.25, 0, 0, -0.45, 0.35, l * 1.8];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...asa(1), ...asa(-1)], 3));
  g.computeVertexNormals();
  return juntar([p(g, '#ffffff'), p(new THREE.OctahedronGeometry(0.3), '#fff1d0', { sx: 2.2, sy: 0.7, sz: 0.7 }), p(new THREE.ConeGeometry(0.1, 0.35, 4), '#ffa630', { x: 0.82, rz: -Math.PI / 2 })]);
}

const geometriaPeixe = () => juntar([
  p(new THREE.OctahedronGeometry(0.5), '#dff6ff', { sx: 1.8, sy: 0.75, sz: 0.45 }),
  p(new THREE.ConeGeometry(0.35, 0.5, 4), '#ffc53d', { x: -1.05, rz: -Math.PI / 2, sz: 0.3 }),
  p(new THREE.ConeGeometry(0.2, 0.4, 3), '#ffc53d', { y: 0.42, sz: 0.3 }),
]);

// golfinho claro e redondo, barriga branca: não se confunde com tubarão
const geometriaGolfinho = () => juntar([
  p(new THREE.IcosahedronGeometry(0.6, 1), '#9fd6ee', { sx: 2.4, sy: 0.85, sz: 0.8 }),
  p(new THREE.IcosahedronGeometry(0.5, 1), '#f4fdff', { x: 0.15, y: -0.2, sx: 2.3, sy: 0.6, sz: 0.75 }),
  p(new THREE.ConeGeometry(0.18, 0.75, 6), '#9fd6ee', { x: 1.6, y: -0.05, rz: -Math.PI / 2 }),
  p(new THREE.ConeGeometry(0.3, 0.6, 4), '#7fc0dd', { x: -0.1, y: 0.6, rz: 0.55, sz: 0.25 }),
  p(new THREE.ConeGeometry(0.45, 0.6, 4), '#7fc0dd', { x: -1.55, rz: Math.PI / 2, sx: 0.8, sy: 0.6, sz: 1.5 }),
  p(new THREE.IcosahedronGeometry(0.09, 0), '#24405c', { x: 1.02, y: 0.12, z: 0.37 }),
  p(new THREE.IcosahedronGeometry(0.09, 0), '#24405c', { x: 1.02, y: 0.12, z: -0.37 }),
]);

export function criarFauna(palco) {
  const instancias = (geometria, mat, n) => {
    const m = new THREE.InstancedMesh(geometria, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    palco.cena.add(m);
    return m;
  };
  const gaivotas = instancias(geometriaGaivota(), toon({ side: THREE.DoubleSide }), AVES);
  const peixes = instancias(geometriaPeixe(), toon(), PEIXES);
  const golfinhos = instancias(geometriaGolfinho(), toon(), GOLFINHOS);
  // anel de espuma onde eles saem e onde caem
  const respingos = instancias(new THREE.RingGeometry(0.72, 1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e9fcff', transparent: true, opacity: 0.55, depthWrite: false }), (PEIXES + GOLFINHOS) * 2);
  respingos.renderOrder = 1;

  const novo = () => ({ inicio: -9, x: 0, z: 0, a: 0 });
  let penas = '';
  const salto = Array.from({ length: PEIXES }, novo);
  const bando = novo(); // os golfinhos pulam juntos, um atrás do outro

  const boneco = new THREE.Object3D();
  boneco.rotation.order = 'YZX';
  function por(malha, x, y, z, ry, rz, sx, sy = sx, sz = sx) {
    boneco.position.set(x, y, z);
    boneco.rotation.set(0, ry, rz);
    boneco.scale.set(sx, sy, sz);
    boneco.updateMatrix();
    malha.setMatrixAt(malha.count++, boneco.matrix);
  }

  // próximo pulo daqui a pouco, longe do navio e da terra
  function sortear(s, t, ilhas, j, raio, perto, alem, espera, sorteio) {
    const a = Math.random() * VOLTA;
    const d = perto + Math.random() * alem;
    s.x = j.x + Math.cos(a) * d;
    s.z = j.z + Math.sin(a) * d;
    s.a = Math.random() * VOLTA;
    const seco = ilhas.some((i) => (i.x - s.x) ** 2 + (i.z - s.z) ** 2 < (i.raio + 8) ** 2);
    s.inicio = t + espera + Math.random() * sorteio + (seco || Math.hypot(s.x, s.z) > raio - 20 ? 9 : 0);
  }

  // um pulo em arco: f de 0 a 1
  function pulo(malha, s, f, t, avanco, altura, tam, lado) {
    const c = Math.cos(s.a);
    const n = Math.sin(s.a);
    if (f >= 0 && f <= 1) {
      const d = (f - 0.5) * avanco;
      const x = s.x + c * d - n * lado;
      const z = s.z + n * d + c * lado;
      por(malha, x, alturaMar(x, z, t) - 0.45 + Math.sin(f * Math.PI) * altura, z, -s.a, Math.cos(f * Math.PI) * 1.05, tam);
    }
    for (const [quando, ponta] of [[0, -0.5], [0.92, 0.5]]) {
      const u = (f - quando) * 2.2;
      if (u < 0 || u > 1) continue;
      const x = s.x + c * avanco * ponta - n * lado;
      const z = s.z + n * avanco * ponta + c * lado;
      por(respingos, x, alturaMar(x, z, t) + 0.12, z, 0, 0, tam * (0.4 + u * 1.6) * (1 - u * u * 0.6), 1, tam * (0.4 + u * 1.6) * (1 - u * u * 0.6));
    }
  }

  function ave(t, x, y, z, rumo, fase, tam) {
    // planam a maior parte do tempo e batem asa em rajadas
    const asa = Math.sin(t * 0.9 + fase * 1.5) > 0.2 ? Math.sin(t * 7 + fase) : 0.35;
    por(gaivotas, x, y, z, rumo, 0, tam, tam * asa * 1.5, tam);
  }

  return {
    recomecar() {
      for (const s of salto) s.inicio = -9;
      bando.inicio = -9;
    },
    atualizar(mundo, ilhas, j, t) {
      const { raio } = mundo.config.mapa;
      gaivotas.count = peixes.count = golfinhos.count = respingos.count = 0;
      if (penas !== hora.tema) gaivotas.material.color.set(PENAS[(penas = hora.tema) || '']);
      const semGolfinho = hora.tema === 'pantano' || hora.tema === 'dragao';

      for (const ilha of ilhas) {
        if (gaivotas.count > 9 || (ilha.x - j.x) ** 2 + (ilha.z - j.z) ** 2 > 70 * 70) continue;
        for (let k = 0; k < 3; k++) {
          const a = t * 0.42 * (k % 2 ? 1 : 0.8) + k * 2.2 + ilha.forma;
          const r = ilha.raio * 0.9 + k * 1.4;
          ave(t, ilha.x + Math.cos(a) * r, 9.5 + k * 1.3 + Math.sin(t + k) * 0.5, ilha.z + Math.sin(a) * r, -a - Math.PI / 2, k * 2 + ilha.forma, 0.62);
        }
      }
      // dois bandos em V atravessando lá no fundo da tela
      for (let b = 0; b < 2; b++) {
        const vai = b ? -1 : 1;
        const f = (t * (0.016 + b * 0.005) + b * 0.47) % 1;
        const cx = j.x + (f - 0.5) * 110 * vai;
        const cz = j.z - 30 + b * 17 + Math.sin(t * 0.11 + b * 3) * 5;
        for (let k = 0; k < 7 - b * 2; k++) {
          const fila = Math.ceil(k / 2);
          const lado = k % 2 ? 1 : -1;
          ave(t, cx - vai * fila * 1.1, 8 + Math.sin(t * 1.3 + k) * 0.25, cz + lado * fila * 0.8, vai > 0 ? 0 : Math.PI, k * 0.9 + b, 0.34);
        }
      }
      gaivotas.instanceMatrix.needsUpdate = true;

      for (const s of salto) {
        const f = (t - s.inicio) / 0.95;
        if (f > 1.4) sortear(s, t, ilhas, j, raio, 11, 18, 0.6, 5);
        else if (f >= 0) pulo(peixes, s, f, t, 3.4, 2.2, 0.85, 0);
      }
      const passou = t - bando.inicio;
      if (semGolfinho) bando.inicio = -9;
      else if (passou > 4) sortear(bando, t, ilhas, j, raio, 19, 9, 7, 14);
      else if (passou >= 0) {
        for (let k = 0; k < GOLFINHOS; k++) {
          const f = ((passou - k * 0.28) % 1.6) / 1.15;
          if (passou - k * 0.28 >= 0 && passou < 3.2 + k * 0.28) pulo(golfinhos, bando, f, t, 6, 2.6, 0.95 - k * 0.1, (k - 1) * 2.2);
        }
      }
      for (const m of [peixes, golfinhos, respingos]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
