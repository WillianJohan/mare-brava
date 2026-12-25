// Lote instanciado sem alocação por quadro: enche com `por`, publica com `fechar`.
import { THREE, ONDAS } from '../base.js';

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _giro = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YZX');
const EIXO_Z = new THREE.Vector3(0, 0, 1);
const BRANCO = new THREE.Color('#ffffff');

export const acaso = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function comAlfa(material) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aAlfa;\nvarying float vAlfa;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlfa = aAlfa;');
    s.fragmentShader = 'varying float vAlfa;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= vAlfa;');
  };
  material.customProgramCacheKey = () => 'lote-alfa';
  return material;
}

export function criarLote(cena, geometria, material, capacidade, { alfa = false, ordem = 0, extra } = {}) {
  const geo = geometria.clone();
  const malha = new THREE.InstancedMesh(geo, material, capacidade);
  malha.frustumCulled = false;
  malha.renderOrder = ordem;
  malha.count = 0;
  malha.visible = false;
  const dinamico = (itens) => new THREE.InstancedBufferAttribute(new Float32Array(capacidade * itens), itens).setUsage(THREE.DynamicDrawUsage);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // material que não é ShaderMaterial usa a cor da instância do próprio three
  const cores = dinamico(3);
  if (material.isShaderMaterial) geo.setAttribute('aCor', cores);
  else malha.instanceColor = cores;
  let alfas = null;
  if (alfa) { alfas = dinamico(1); geo.setAttribute('aAlfa', alfas); if (!material.isShaderMaterial && !material.userData.temAlfa) comAlfa(material); }
  let dados = null;
  if (extra) { dados = dinamico(extra[1]); geo.setAttribute(extra[0], dados); }
  cena.add(malha);

  let n = 0;
  function gravar(cor, a) {
    _m.compose(_p, _q, _s).toArray(malha.instanceMatrix.array, n * 16);
    const c = cor || BRANCO;
    cores.array[n * 3] = c.r; cores.array[n * 3 + 1] = c.g; cores.array[n * 3 + 2] = c.b;
    if (alfas) alfas.array[n] = a;
    return n++;
  }
  return {
    malha, dados,
    get n() { return n; },
    limpar() { n = 0; },
    por(x, y, z, sx, sy, sz, ry = 0, rz = 0, rx = 0, cor = null, a = 1) {
      if (n >= capacidade) return -1;
      _p.set(x, y, z); _s.set(sx, sy, sz); _q.setFromEuler(_e.set(rx, ry, rz));
      return gravar(cor, a);
    },
    // de frente para a câmera
    deFrente(camera, x, y, z, sx, sy, giro, cor = null, a = 1) {
      if (n >= capacidade) return -1;
      _p.set(x, y, z); _s.set(sx, sy, 1); _q.copy(camera.quaternion).multiply(_giro.setFromAxisAngle(EIXO_Z, giro));
      return gravar(cor, a);
    },
    fechar() {
      malha.count = n;
      malha.visible = n > 0;
      if (!n) return;
      malha.instanceMatrix.needsUpdate = true;
      cores.needsUpdate = true;
      if (alfas) alfas.needsUpdate = true;
      if (dados) dados.needsUpdate = true;
    },
  };
}

// ---- marcas no mar: um shader só, que acompanha as ondas ----
export const MARCA = { AVISO: 0, FAIXA: 1, OLEO: 2, BRASA: 3, PERIGO: 4, REDEMOINHO: 5, ANEL: 6, SOMBRA: 7, GEADA: 8 };
const somaOndas = ONDAS.map(([dx, dz, k, a, w]) => `y += ${a.toFixed(4)} * sin((${dx.toFixed(4)} * p.x + ${dz.toFixed(4)} * p.y) * ${k.toFixed(4)} + ${w.toFixed(4)} * uT);`).join('\n');

export function materialMarcas(tempo, levantar) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: tempo },
    vertexShader: `
      attribute vec3 aCor; attribute float aAlfa; attribute vec4 aDados;
      uniform float uT;
      varying vec3 vCor; varying float vAlfa; varying vec4 vDados; varying vec2 vL;
      #include <fog_pars_vertex>
      float onda(vec2 p) { float y = 0.0; ${somaOndas} return y; }
      void main() {
        vCor = aCor; vAlfa = aAlfa; vDados = aDados; vL = position.xz * 2.0;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        w.y += onda(w.xz) + ${levantar.toFixed(3)};
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uT;
      varying vec3 vCor; varying float vAlfa; varying vec4 vDados; varying vec2 vL;
      #include <fog_pars_fragment>
      float pisca_fundo(float p, float t) { return step(0.78, p) * step(0.5, fract(t * 7.0)) * 0.14; }
      void main() {
        int tipo = int(vDados.x + 0.5);
        float p = vDados.y;
        vec2 meio = vDados.zw;
        vec2 m = vL * meio;
        float r = length(vL);
        float ang = atan(vL.y, vL.x);
        float raio = meio.x;
        vec3 cor = vCor; float a = 0.0;
        vec3 claro = vec3(1.0, 0.82, 0.9);
        if (tipo <= 1) {
          float dentro, borda, frente, listra;
          if (tipo == 0) {
            if (r > 1.0) discard;
            dentro = (1.0 - r) * raio;
            frente = (p - r) * raio;
            listra = step(0.5, fract(r * raio * 0.45 - uT * 1.2));
          } else {
            dentro = min(meio.x - abs(m.x), meio.y - abs(m.y));
            float u = vL.x * 0.5 + 0.5;
            frente = (p - u) * meio.x * 2.0;
            listra = step(0.5, fract((m.x - abs(m.y)) * 0.3 - uT * 1.8));
          }
          borda = 1.0 - step(0.55, dentro);
          float cheio = step(0.0, frente);
          a = 0.24 + listra * 0.1 + cheio * 0.48 + pisca_fundo(p, uT);
          if (tipo == 1 && meio.y > 3.0) a *= 0.5; // faixa larga: enche a tela, não pode tampar o navio
          float risco = cheio * (1.0 - step(0.4, frente));
          a = max(a, risco * 0.95);
          cor = mix(cor, claro, risco);
          float pisca = step(0.001, pisca_fundo(p, uT));
          if (borda > 0.5) { a = 0.98; cor = mix(cor, claro, max(pisca * 0.45, step(dentro, 0.16))); }
        } else if (tipo == 2) {
          float bordo = 0.86 + 0.09 * sin(ang * 3.0 + p * 20.0) + 0.05 * sin(ang * 7.0 - uT + p * 9.0);
          if (r > bordo) discard;
          a = 0.88;
          float b = sin(m.x * 1.7 + uT * 1.3 + p * 7.0) + sin(m.y * 2.1 - uT) + sin((m.x + m.y) * 1.1 + uT * 0.6);
          if (b > 2.0) cor = mix(cor, vec3(0.10, 0.42, 0.55), 0.7);
          if (b > 2.6) cor = vec3(0.6, 0.45, 0.85);
          if (r > bordo - 0.09) cor = vec3(0.09, 0.05, 0.17);
          if (length(vL - vec2(-0.3, -0.34)) < 0.13) cor = vec3(0.8, 0.85, 1.0);
        } else if (tipo == 3) {
          float bordo = 0.9 + 0.1 * sin(ang * 6.0 + uT * 5.0 + p * 30.0);
          if (r > bordo) discard;
          a = 0.66 + 0.1 * sin(uT * 9.0 + p * 40.0);
          if (r < bordo * 0.62) cor = mix(cor, vec3(1.0, 0.75, 0.12), 0.7);
        } else if (tipo == 4) {
          if (r > 1.0) discard;
          a = 0.3 + 0.12 * step(0.5, fract(uT * 6.0));
          if ((1.0 - r) * raio < 0.4) { a = 0.95; cor = mix(cor, claro, step(0.6, fract(ang * 2.5 + uT * 3.0))); }
        } else if (tipo == 5) {
          if (r > 1.0) discard;
          float braco = fract(ang * 3.0 / 6.28318 + r * 1.7 + uT * 0.9);
          cor = mix(vec3(0.0, 0.05, 0.17), vec3(0.02, 0.27, 0.45), r);
          a = 0.82;
          if (braco < 0.3 && r > 0.14) { cor = vec3(0.72, 0.95, 1.0); a = 0.85 * (1.0 - r * 0.45); }
          if (r > 0.84) a *= (1.0 - r) / 0.16;
          if ((1.0 - r) * raio < 0.35 && fract(ang * 16.0 / 6.28318 - uT) < 0.6) { cor = vCor; a = 0.95; }
        } else if (tipo == 6) {
          float grosso = max(0.02, p);
          if (r > 1.0 || r < 1.0 - grosso) discard;
          a = 1.0;
        } else if (tipo == 7) {
          if (r > 1.0) discard;
          a = 1.0;
        } else {
          float bordo = 0.93 + 0.07 * sin(ang * 14.0);
          if (r > bordo) discard;
          a = 0.35 + 0.65 * smoothstep(0.55, 1.0, r);
        }
        gl_FragColor = vec4(cor, a * vAlfa);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

export function criarMarcas(cena, tempo, capacidade, { levantar = 0.16, ordem = 1, gomos = 10 } = {}) {
  const plano = new THREE.PlaneGeometry(1, 1, gomos, gomos).rotateX(-Math.PI / 2);
  plano.deleteAttribute('uv');
  plano.deleteAttribute('normal');
  const lote = criarLote(cena, plano, materialMarcas(tempo, levantar), capacidade, { alfa: true, ordem, extra: ['aDados', 4] });
  // meioX/meioZ em metros; p é o progresso, a semente ou a grossura, conforme o tipo
  lote.marca = (tipo, x, z, meioX, meioZ, rumo, p, cor, a = 1) => {
    const i = lote.por(x, 0, z, meioX * 2, 1, meioZ * 2, -rumo, 0, 0, cor, a);
    if (i < 0) return;
    const d = lote.dados.array;
    d[i * 4] = tipo; d[i * 4 + 1] = p; d[i * 4 + 2] = meioX; d[i * 4 + 3] = meioZ;
  };
  return lote;
}
