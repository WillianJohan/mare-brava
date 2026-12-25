// O ar de cada mundo: folhas caindo, vaga-lumes, brasas subindo, neve. Uma chamada só, tudo calculado na placa.
import { THREE } from '../base.js';
import { foco } from '../foco.js';
import { hora } from '../hora.js';

const GRAOS = 150;
// cor, cor 2, tamanho, queda (negativa sobe), balanço, pisca, achatado
const AR = {
  mata: { cor: new THREE.Color('#b6e84a'), outra: new THREE.Color('#ffcf4a'), tam: 0.34, queda: 1.6, balanco: 1.6, pisca: 0, achata: 0.5 },
  brejo: { cor: new THREE.Color('#f4ff7a'), outra: new THREE.Color('#c8ff6a'), tam: 0.2, queda: 0.12, balanco: 2.2, pisca: 1, achata: 1 },
  brasa: { cor: new THREE.Color('#ff8a1c'), outra: new THREE.Color('#ffe066'), tam: 0.2, queda: -2.6, balanco: 0.9, pisca: 0.5, achata: 1 },
  gelo: { cor: new THREE.Color('#ffffff'), outra: new THREE.Color('#dff0ff'), tam: 0.19, queda: 2.4, balanco: 1.1, pisca: 0, achata: 1 },
};

export function criarAr(cena) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const sementes = new Float32Array(GRAOS * 4);
  for (let i = 0; i < sementes.length; i++) sementes[i] = Math.random();
  g.setAttribute('semente', new THREE.InstancedBufferAttribute(sementes, 4));
  g.instanceCount = GRAOS;
  const u = { uT: { value: 0 }, uFoco: { value: new THREE.Vector2() }, uCor: { value: new THREE.Color() }, uOutra: { value: new THREE.Color() }, uTam: { value: 0 }, uQueda: { value: 0 }, uBalanco: { value: 0 }, uPisca: { value: 0 }, uAchata: { value: 1 }, uForca: { value: 0 } };
  const malha = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 semente;
      uniform float uT, uTam, uQueda, uBalanco, uPisca, uAchata; uniform vec2 uFoco;
      varying vec2 vL; varying float vA, vQual;
      const vec3 CAIXA = vec3(60.0, 14.0, 76.0);
      void main() {
        float passo = 0.6 + semente.w * 0.8;
        float y = mod(semente.y * CAIXA.y - uT * uQueda * passo, CAIXA.y);
        vec2 p = semente.xz * CAIXA.xz + vec2(sin(uT * passo + semente.y * 40.0), cos(uT * passo * 0.8 + semente.x * 30.0)) * uBalanco;
        p = mod(p - uFoco, CAIXA.xz) - CAIXA.xz * 0.5 + uFoco;
        vec4 mv = viewMatrix * vec4(p.x, y + 0.3, p.y, 1.0);
        float giro = uT * (semente.x - 0.5) * 5.0 + semente.z * 6.0;
        vec2 l = vec2(position.x, position.y * mix(1.0, uAchata * (0.4 + abs(sin(uT * 2.0 + semente.w * 9.0))), step(uAchata, 0.9)));
        mv.xy += mat2(cos(giro), sin(giro), -sin(giro), cos(giro)) * l * uTam * (0.7 + semente.x * 0.7) * (1.0 + uPisca * 0.8);
        vL = position.xy;
        vQual = semente.w;
        vA = smoothstep(0.0, 1.5, y) * smoothstep(CAIXA.y, CAIXA.y - 3.0, y) * mix(1.0, 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uT * (1.5 + semente.x * 2.0) + semente.z * 30.0), 3.0), uPisca);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uCor, uOutra; uniform float uForca, uPisca;
      varying vec2 vL; varying float vA, vQual;
      void main() {
        float r = length(vL);
        if (r > 1.0) discard;
        float a = mix(1.0 - smoothstep(0.7, 1.0, r), (1.0 - r) * (1.0 - r) + (1.0 - step(0.34, r)) * 0.6, step(0.3, uPisca));
        gl_FragColor = vec4(mix(uCor, uOutra, step(0.6, vQual)), a * vA * uForca);
        #include <colorspace_fragment>
      }`,
  }));
  malha.frustumCulled = false;
  malha.renderOrder = 11;
  malha.visible = false;
  cena.add(malha);

  return {
    atualizar(mundo, t) {
      let tipo = null;
      let forca = 0;
      for (const k in AR) if (mundo.fase && hora[k] > forca) { tipo = AR[k]; forca = hora[k]; }
      malha.visible = !!tipo;
      if (!tipo) return;
      const j = foco(mundo);
      u.uT.value = t;
      u.uFoco.value.set(j.x, j.z - 6);
      u.uCor.value.copy(tipo.cor);
      u.uOutra.value.copy(tipo.outra);
      u.uTam.value = tipo.tam;
      u.uQueda.value = tipo.queda;
      u.uBalanco.value = tipo.balanco;
      u.uPisca.value = tipo.pisca;
      u.uAchata.value = tipo.achata;
      // no tabuleiro um mundo se desfaz no outro: some antes de trocar
      u.uForca.value = Math.min(1, Math.max(0, forca * 2 - 1)) * 0.9;
    },
    recomecar() { malha.visible = false; },
  };
}
