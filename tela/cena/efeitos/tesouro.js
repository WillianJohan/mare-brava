// A Ilha do Tesouro: X vermelho, baú gigante, bandeira pirata, facho dourado e o anel de captura no mar.
import { THREE, toon, peca, juntar, ONDAS } from '../base.js';
import { bola, caixa, cilindro, comBorda, toro } from './formas.js';

const TOPO = 1.2; // altura do chão da ilha do tesouro
const SOMA_ONDAS = ONDAS.map(([dx, dz, k, a, w]) => `y += ${a.toFixed(4)} * sin((${dx.toFixed(4)} * p.x + ${dz.toFixed(4)} * p.y) * ${k.toFixed(4)} + ${w.toFixed(4)} * uT);`).join('\n');

// tudo medido para uma ilha de raio 6
function geometriaTesouro() {
  const pecas = [];
  // o X que marca o lugar
  for (const g of [-1, 1]) {
    pecas.push(comBorda(juntar([peca(caixa(6.6, 0.2, 1.15), '#ee2b22', { y: TOPO + 0.12 + (g > 0 ? 0.02 : 0), z: 1.5, ry: g * 0.66 })]), 0.16, '#4a0d0a'));
  }
  // baú aberto, encostado atrás do X
  const bz = -2;
  const y = TOPO + 0.85;
  const bau = [
    peca(caixa(3.8, 1.7, 2.3), '#a4561f', { y, z: bz }),
    peca(caixa(4, 0.26, 2.5), '#ffcf3a', { y: y + 0.82, z: bz }),
    peca(caixa(4, 0.24, 2.5), '#ffcf3a', { y: y - 0.75, z: bz }),
    ...[-1.45, 1.45].map((x) => peca(caixa(0.32, 1.75, 2.45), '#ffcf3a', { x, y, z: bz })),
    peca(caixa(0.7, 0.75, 0.2), '#fff0a0', { y: y + 0.45, z: bz + 1.24 }),
    peca(caixa(0.18, 0.3, 0.05), '#4a2a1c', { y: y + 0.4, z: bz + 1.36 }),
  ];
  pecas.push(comBorda(juntar(bau), 0.11, '#2a1206'));
  // tampa jogada para trás
  const meia = new THREE.CylinderGeometry(1.15, 1.15, 3.8, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  const tampa = juntar([
    peca(meia, '#c46d27'),
    ...[-1.45, 1.45].map((x) => peca(toro(1.16, 0.14, 4, 10, Math.PI), '#ffcf3a', { x, ry: Math.PI / 2, rz: 0 })),
    peca(caixa(3.7, 0.12, 2.2), '#6e3113', { y: -0.04 }),
  ]).applyMatrix4(new THREE.Matrix4().makeRotationX(-1.95).setPosition(0, y + 1.9, bz - 1.45));
  pecas.push(comBorda(tampa, 0.11, '#2a1206'));
  // o ouro transbordando
  const monte = [peca(bola(1, 1), '#ffc21f', { y: y + 0.65, z: bz, sx: 1.75, sy: 0.8, sz: 1.02 })];
  const moeda = () => cilindro(0.36, 0.36, 0.13, 9);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt((i + 0.5) / 26);
    monte.push(peca(moeda(), i % 3 ? '#ffd83a' : '#fff08a', { x: Math.cos(a) * d * 1.6, y: y + 0.85 + (1 - d * d) * 0.65, z: bz + Math.sin(a) * d * 0.95, rx: Math.sin(i * 7) * 0.5, rz: Math.cos(i * 5) * 0.5 }));
  }
  for (const [x, z, n] of [[-2.7, -1, 4], [2.6, -0.8, 6], [3, 0.2, 2], [-2.2, -0.1, 2], [1.1, -0.3, 1], [-0.9, -0.4, 1]]) {
    for (let i = 0; i < n; i++) monte.push(peca(moeda(), i % 2 ? '#ffd83a' : '#ffb414', { x: x + Math.sin(i * 9) * 0.1, y: TOPO + 0.12 + i * 0.14, z, rz: Math.sin(i * 3) * 0.08 }));
  }
  monte.push(peca(new THREE.OctahedronGeometry(0.42, 0), '#ff3d6e', { x: -0.55, y: y + 1.65, z: bz + 0.2 }));
  monte.push(peca(new THREE.OctahedronGeometry(0.36, 0), '#35d6ff', { x: 0.75, y: y + 1.55, z: bz + 0.35 }));
  monte.push(peca(new THREE.OctahedronGeometry(0.32, 0), '#4dff8a', { x: 0.1, y: y + 1.5, z: bz + 0.75 }));
  pecas.push(juntar(monte));
  // mastro da bandeira
  pecas.push(comBorda(juntar([
    peca(cilindro(0.14, 0.2, 8, 6), '#7a4420', { x: -3.6, y: TOPO + 4, z: -2.2 }),
    peca(bola(0.32), '#ffd23a', { x: -3.6, y: TOPO + 8.15, z: -2.2 }),
  ]), 0.07, '#2a1206'));
  return juntar(pecas);
}

// pano preto com caveira e ossos; o pé do mastro é a origem
function geometriaBandeira() {
  const pecas = [peca(caixa(3.8, 2.5, 0.1), '#1d1830', { x: 1.95 })];
  for (const g of [-1, 1]) {
    pecas.push(peca(caixa(2.5, 0.24, 0.1), '#f6f2dd', { x: 1.95, y: -0.3, z: 0.08, rz: g * 0.5 }));
    for (const l of [-1, 1]) pecas.push(peca(bola(0.19), '#f6f2dd', { x: 1.95 + l * 1.12 * Math.cos(0.5), y: -0.3 + g * l * 1.12 * Math.sin(0.5), z: 0.08 }));
  }
  pecas.push(peca(bola(0.62, 1), '#f6f2dd', { x: 1.95, y: 0.34, z: 0.14, sz: 0.4 }));
  pecas.push(peca(caixa(0.6, 0.36, 0.2), '#f6f2dd', { x: 1.95, y: -0.18, z: 0.18 }));
  for (const l of [-1, 1]) pecas.push(peca(bola(0.17), '#1d1830', { x: 1.95 + l * 0.24, y: 0.34, z: 0.38 }));
  pecas.push(peca(caixa(3.9, 0.16, 0.14), '#ee2b22', { x: 1.95, y: 1.24 }));
  pecas.push(peca(caixa(3.9, 0.16, 0.14), '#ee2b22', { x: 1.95, y: -1.24 }));
  return juntar(pecas);
}

function geometriaFacho() {
  const OURO = new THREE.Color('#ffd23a');
  const g = new THREE.CylinderGeometry(2.6, 1.4, 1, 14, 3, true).translate(0, 0.5, 0).toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  const tom = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) tom.set([OURO.r, OURO.g, OURO.b, 0.55 * (1 - p.getY(i)) ** 1.3], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(tom, 4));
  return g;
}

function materialAnel(uT) {
  return new THREE.ShaderMaterial({
    fog: true, transparent: true, depthWrite: false,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT, uRaio: { value: 14 }, uP: { value: 0 }, uDentro: { value: 0 }, uAlfa: { value: 1 } },
    vertexShader: `
      uniform float uT, uRaio;
      varying vec2 vL;
      #include <fog_pars_vertex>
      float onda(vec2 p) { float y = 0.0; ${SOMA_ONDAS} return y; }
      void main() {
        vL = position.xz * (uRaio + 1.2);
        vec4 w = modelMatrix * vec4(vL.x, 0.0, vL.y, 1.0);
        w.y += onda(w.xz) + 0.14;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uT, uRaio, uP, uDentro, uAlfa;
      varying vec2 vL;
      #include <fog_pars_fragment>
      float corte(float l, float v) { float f = fwidth(v) * 0.7 + 0.001; return smoothstep(l - f, l + f, v); }
      void main() {
        float r = length(vL);
        float d = r - uRaio;
        // volta a partir do topo da tela, no sentido do relógio
        float volta = fract(atan(vL.x, -vL.y) / 6.28318);
        float pulsa = uDentro * (0.5 + 0.5 * sin(uT * 8.0));
        vec3 ouro = vec3(1.0, 0.6, 0.01), claro = vec3(1.0, 0.92, 0.35), escuro = vec3(0.12, 0.04, 0.0);
        float cheio = step(volta, uP);
        float trilho = corte(-1.1 - pulsa * 0.3, d) * (1.0 - corte(0.15 + pulsa * 0.3, d));
        float beira = corte(-1.4 - pulsa * 0.3, d) * (1.0 - corte(0.45 + pulsa * 0.3, d));
        float traco = corte(0.45, fract(volta * 40.0 - uT * (0.35 + uDentro)));
        vec3 cor = escuro;
        float a = beira * 0.85;
        vec3 miolo = mix(mix(escuro, ouro, traco * 0.85), mix(ouro, claro, pulsa), cheio);
        cor = mix(cor, miolo, trilho);
        a = max(a, trilho * mix(0.55 + 0.35 * traco, 1.0, cheio));
        // ponta do arco
        float ang = uP * 6.28318;
        float bolinha = 1.0 - corte(1.2, length(vL - vec2(sin(ang), -cos(ang)) * (uRaio - 0.5)));
        bolinha *= step(0.002, uP);
        cor = mix(cor, vec3(1.0), bolinha);
        a = max(a, bolinha);
        // área de dentro: véu dourado e ondas caminhando para o centro
        float dentro = 1.0 - corte(-1.4, d);
        float eco = corte(0.88, fract(r * 0.17 + uT * 0.7));
        float veu = dentro * (0.04 + 0.1 * pulsa + eco * (0.08 + 0.14 * uDentro) * smoothstep(uRaio * 0.35, uRaio, r));
        if (veu > a) { cor = claro; a = veu; }
        if (a < 0.01) discard;
        gl_FragColor = vec4(cor, a * uAlfa);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

export function criarTesouro(palco) {
  const { cena } = palco;
  const uT = { value: 0 };
  const grupo = new THREE.Group();
  const itens = new THREE.Mesh(geometriaTesouro(), toon({ emissive: '#2a1c08' }));
  const bandeira = new THREE.Mesh(geometriaBandeira(), toon({ emissive: '#14101c' }));
  bandeira.position.set(-3.5, TOPO + 6.6, -2.2);
  grupo.add(itens, bandeira);
  const facho = new THREE.Mesh(geometriaFacho(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
  facho.renderOrder = 7;
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.001, 1, 96, 14).rotateX(-Math.PI / 2), materialAnel(uT));
  anel.renderOrder = 0;
  anel.frustumCulled = false;
  const pecas = [grupo, facho, anel];
  for (const p of pecas) { p.visible = false; cena.add(p); }

  let ativo = false;
  let surge = 0;
  let saindo = -1; // segundos desde o fim
  let ganhou = false;
  let x = 0;
  let z = 0;
  let escala = 1;
  let progresso = 0;

  const elastico = (f) => 1 + 2.4 * (f - 1) ** 3 + 1.4 * (f - 1) ** 2;

  return {
    // devolve a ilha que está usando a roupa de tesouro (ou null)
    atualizar(mundo, dt, t) {
      uT.value = t;
      const dado = mundo.tesouro;
      const vale = dado?.estado === 'ativa';
      if (vale) {
        if (!ativo || saindo >= 0 || dado.x !== x || dado.z !== z) { surge = 0; ganhou = false; }
        ativo = true; saindo = -1;
        x = dado.x; z = dado.z;
        escala = Math.min(1.5, Math.max(0.75, (dado.ilha?.raio ?? 6) / 6));
        progresso = dado.progresso;
        anel.material.uniforms.uRaio.value = dado.raio;
        anel.material.uniforms.uDentro.value = dado.dentro ? 1 : 0;
      } else if (ativo && saindo < 0) {
        saindo = 0;
        ganhou ||= dado?.estado === 'conquistada';
        anel.material.uniforms.uDentro.value = 0;
      }
      if (!ativo) return false;
      surge = Math.min(1, surge + dt * 1.6);
      if (saindo >= 0) {
        saindo += dt;
        if (saindo > 2) { ativo = false; for (const p of pecas) p.visible = false; return false; }
      }
      const fim = Math.max(0, saindo);
      const afunda = ganhou ? 0 : fim * fim * 3.5;
      const some = ganhou ? Math.max(0, 1 - Math.max(0, fim - 1.3) / 0.7) : 1;
      grupo.visible = facho.visible = anel.visible = true;
      grupo.position.set(x, TOPO * (1 - escala) - afunda, z);
      const s = escala * elastico(surge) * (0.001 + 0.999 * some);
      grupo.scale.setScalar(s);
      grupo.rotation.z = ganhou ? 0 : Math.min(0.25, fim * 0.2);
      bandeira.rotation.y = Math.sin(t * 3.4) * 0.22;
      bandeira.scale.y = 1 + Math.sin(t * 6.8) * 0.04;
      facho.position.set(x, TOPO + 1.8 - afunda, z - 2 * escala);
      const largo = (ganhou ? 1 + fim * 1.6 : 1) * escala * (1 + 0.08 * Math.sin(t * 5));
      const apaga = Math.max(0, 1 - fim / (ganhou ? 1.4 : 0.8));
      facho.scale.set(largo * apaga + 0.001, 30 * surge, largo * apaga + 0.001);
      facho.rotation.y = t * 0.5;
      anel.position.set(x, 0, z);
      anel.material.uniforms.uP.value = ganhou ? 1 : progresso;
      anel.material.uniforms.uAlfa.value = Math.min(1, surge * 2) * apaga;
      return true;
    },
    vencer() { ganhou = true; },
    recomecar() {
      ativo = false; saindo = -1; surge = 0; ganhou = false;
      for (const p of pecas) p.visible = false;
    },
  };
}
