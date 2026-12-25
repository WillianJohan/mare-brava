// A onda em anel do Rei Caranguejo: crista de água com base magenta, desenhada só no arco que machuca.
import { THREE, ONDAS } from '../base.js';
import { ANEL, raioDoAnel } from '../../../nucleo/chefes/anel.js';

const TETO = 3;
const GOMOS = 96;
const somaOndas = ONDAS.map(([dx, dz, k, a, w]) => `y += ${a.toFixed(4)} * sin((${dx.toFixed(4)} * p.x + ${dz.toFixed(4)} * p.y) * ${k.toFixed(4)} + ${w.toFixed(4)} * uT);`).join('\n');

// faixa de u (0..1 ao longo do arco) por v (-1 dentro .. 1 fora); o shader põe no lugar
function fita() {
  const pontos = [];
  const indices = [];
  const cortes = [-1, -0.62, 0, 0.62, 1];
  for (let a = 0; a <= GOMOS; a++) for (const v of cortes) pontos.push(a / GOMOS, 0, v);
  const n = cortes.length;
  for (let a = 0; a < GOMOS; a++) for (let c = 0; c < n - 1; c++) {
    const i = a * n + c;
    indices.push(i, i + 1, i + n, i + 1, i + n + 1, i + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
  g.setIndex(indices);
  return g;
}

export function criarAneis(cena, tempo) {
  const geometria = fita();
  const aneis = Array.from({ length: TETO }, () => {
    const u = { uT: tempo, uRaio: { value: 7 }, uDe: { value: 0 }, uArco: { value: 5 }, uAlto: { value: 0 }, uAlfa: { value: 1 } };
    const malha = new THREE.Mesh(geometria, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      vertexShader: `
        uniform float uT, uRaio, uDe, uArco, uAlto;
        varying vec2 vL; varying float vArco;
        float onda(vec2 p) { float y = 0.0; ${somaOndas} return y; }
        void main() {
          float ang = uDe + position.x * uArco;
          float v = position.z;
          float r = uRaio + v * ${(ANEL.faixa / 2).toFixed(2)};
          vec4 w = modelMatrix * vec4(cos(ang) * r, 0.0, sin(ang) * r, 1.0);
          float crista = abs(v) < 0.1 ? 1.0 : 0.0;
          w.y = onda(w.xz) + 0.3 + crista * uAlto * (0.85 + 0.15 * sin(ang * 23.0 + uT * 9.0));
          vL = vec2(ang * uRaio, v);
          vArco = min(position.x, 1.0 - position.x) * uArco * uRaio;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform float uT, uAlfa;
        varying vec2 vL; varying float vArco;
        void main() {
          float v = abs(vL.y);
          vec3 cor = vec3(1.0, 0.18, 0.53);
          float a = 0.82;
          // contorno claro nas bordas e nas pontas do vão
          if (v > 0.86 || vArco < 0.45) { cor = vec3(1.0, 0.86, 0.93); a = 0.98; }
          else if (v < 0.36 + 0.14 * sin(vL.x * 2.3 + uT * 8.0)) { cor = vec3(0.93, 1.0, 1.0); a = 0.95; }
          gl_FragColor = vec4(cor, a * uAlfa);
          #include <colorspace_fragment>
        }`,
    }));
    malha.frustumCulled = false;
    malha.renderOrder = 4;
    malha.visible = false;
    cena.add(malha);
    return { malha, u };
  });
  let n = 0;
  return {
    limpar() { n = 0; for (const a of aneis) a.malha.visible = false; },
    por(z) {
      if (n >= TETO) return;
      const { malha, u } = aneis[n++];
      malha.visible = true;
      malha.position.set(z.x, 0, z.z);
      u.uRaio.value = raioDoAnel(z);
      // ângulo no plano x/z, o mesmo de `rumo`
      u.uDe.value = z.rumo + z.largura / 2;
      u.uArco.value = Math.PI * 2 - z.largura;
      // parada, só a marca; depois a crista se levanta e morre no fim
      const some = Math.min(1, (z.duracao - z.idade) * 3);
      u.uAlto.value = 1.5 * Math.min(1, Math.max(0, z.idade - ANEL.parado * 0.7) * 4) * some;
      u.uAlfa.value = Math.min(1, z.idade * 8 + 0.2) * some;
    },
  };
}
