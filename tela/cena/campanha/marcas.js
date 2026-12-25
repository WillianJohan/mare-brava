// Desenhos no mar para os perigos e os objetivos, todos numa chamada: um shader só, que acompanha as ondas.
import { THREE } from '../base.js';
import { criarLote } from '../efeitos/lote.js';
import { MAR_GLSL } from './comum.js';

export const DESENHO = { CORRENTE: 0, LODO: 1, QUENTE: 3, GELO: 4, ENCHE: 5, MIRA: 6, BALIZA: 7, ANEL: 8 };

const VERTICE = `
  attribute vec3 aCor; attribute float aAlfa; attribute vec4 aDados;
  uniform float uT;
  varying vec3 vCor; varying float vAlfa; varying vec4 vDados; varying vec2 vL;
  #include <fog_pars_vertex>
  ${MAR_GLSL}
  void main() {
    vCor = aCor; vAlfa = aAlfa; vDados = aDados; vL = position.xz * 2.0;
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    w.y += alturaMar(w.xz) + 0.2;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENTO = `
  uniform float uT;
  varying vec3 vCor; varying float vAlfa; varying vec4 vDados; varying vec2 vL;
  #include <fog_pars_fragment>
  void main() {
    int tipo = int(vDados.x + 0.5);
    float p = vDados.y, raio = vDados.z, semente = vDados.w;
    float r = length(vL);
    float ang = atan(vL.y, vL.x);
    float borda = (1.0 - r) * raio; // metros até a beirada
    vec3 cor = vCor; float a = 0.0;
    vec3 branco = vec3(0.95, 1.0, 1.0);
    if (tipo == 0) {
      // correnteza: faixa com setas de espuma correndo para +x; raio = meia largura, p = meio comprimento
      vec2 m = vec2(vL.x * p, vL.y * raio);
      borda = min(p - abs(m.x), raio - abs(m.y));
      float anda = fract((m.x + abs(m.y) * 0.8) / 3.4 - uT * 1.5);
      float fileira = 1.0 - step(0.78, abs(vL.y));
      float seta = step(anda, 0.26) * fileira * step(0.12, fract(m.y / 4.0 + 0.06));
      float fio = step(0.86, sin(m.y * 2.3 + sin(m.x * 0.5 - uT * 5.0)));
      a = 0.3 + fio * 0.18;
      cor = mix(cor, branco, seta);
      a = max(a, seta * 0.5); // clara o bastante para ler o rumo, sem gritar mais que os bichos
      if (borda < 0.45 && fract(m.x / 5.0 - uT * 0.8) < 0.6) { cor = branco; a = 0.8; }
      a *= smoothstep(0.0, 0.3, borda) * smoothstep(0.0, 7.0, p - abs(m.x));
    } else if (tipo == 1) {
      // lodo: mancha grossa de beirada acesa
      float bordo = 0.9 + 0.06 * sin(ang * 5.0 + semente) + 0.04 * sin(ang * 9.0 - uT + semente);
      if (r > bordo) discard;
      vec2 m = vL * raio;
      float b = sin(m.x * 1.6 + uT + sin(m.y)) + sin(m.y * 1.9 - uT * 0.8 + sin(m.x * 0.7));
      cor = vec3(0.09, 0.07, 0.02);
      if (b > 0.9) cor = vec3(0.2, 0.17, 0.02);
      if (b > 1.6) cor = vec3(0.42, 0.5, 0.03);
      a = 0.93;
      if (r > bordo - 0.6 / raio) { cor = vCor; a = 1.0; }
    } else if (tipo == 3) {
      // água fervendo
      float bordo = 0.92 + 0.08 * sin(ang * 8.0 + uT * 4.0);
      if (r > bordo) discard;
      vec2 m = vL * raio * 1.3;
      float b = sin(m.x * 2.0 + uT * 5.0) * sin(m.y * 2.0 - uT * 4.0);
      cor = mix(vec3(0.75, 0.1, 0.0), vec3(1.0, 0.6, 0.05), step(0.25, b));
      cor = mix(cor, vec3(1.0, 0.95, 0.5), step(0.7, b));
      a = 0.75;
      if (r > bordo - 0.4 / raio) { cor = vCor; a = 1.0; }
    } else if (tipo == 4) {
      // sombra da placa de gelo e o anel que avisa
      if (r > 1.0) discard;
      a = 0.3;
      if (borda < 0.4) { cor = branco; a = 0.9 * step(0.25, fract(ang * 3.0 + uT * 0.5)); }
    } else if (tipo == 5) {
      // ilha a dominar: trilho e arco que enche
      if (r > 1.0) discard;
      float volta = fract(atan(vL.x, -vL.y) / -6.28318 + 1.0);
      if (borda < 1.1) {
        float cheio = step(volta, p);
        cor = mix(vec3(0.02, 0.06, 0.16), vCor, cheio);
        a = mix(0.6, 1.0, cheio);
        if (borda < 0.22 || borda > 0.9) { cor = branco; a = 0.95; }
      } else {
        a = 0.1 + 0.1 * step(volta, p) + 0.06 * sin(uT * 3.0);
      }
    } else if (tipo == 6) {
      // mira no alvo caçado
      if (r > 1.0) discard;
      float g = fract(ang * 4.0 / 6.28318 + uT * 0.25);
      if (borda < 0.45 && g < 0.62) a = 1.0;
      else if (borda < 0.75 && g < 0.62) { a = 0.9; cor = vec3(0.1, 0.06, 0.02); }
      else if (r > 0.6 && abs(fract(ang * 4.0 / 6.28318 + 0.5) - 0.5) < 0.035) a = 1.0;
    } else if (tipo == 7) {
      // baliza: anéis que abrem
      if (r > 1.0) discard;
      float onda = fract(r * 2.0 - uT * 0.9);
      a = step(onda, 0.3) * (1.0 - r) * 1.6;
      if (r < 0.3) a = max(a, 0.35);
    } else {
      // anel simples; p = grossura em fração do raio
      if (r > 1.0 || r < 1.0 - p) discard;
      a = semente > 0.5 ? step(0.4, fract(ang * 5.0 + uT * 0.6)) : 1.0;
    }
    gl_FragColor = vec4(cor, a * vAlfa);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

export function criarDesenhos(cena, capacidade) {
  const plano = new THREE.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2);
  plano.deleteAttribute('uv');
  plano.deleteAttribute('normal');
  const uT = { value: 0 };
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT }, vertexShader: VERTICE, fragmentShader: FRAGMENTO });
  const lote = criarLote(cena, plano, material, capacidade, { alfa: true, ordem: 1, extra: ['aDados', 4] });
  lote.tempo = uT;
  lote.marca = (tipo, x, z, raio, cor, p = 0, rumo = 0, semente = 0, a = 1, meio = raio) => {
    const i = lote.por(x, 0, z, meio * 2, 1, raio * 2, -rumo, 0, 0, cor, a);
    if (i < 0) return;
    const d = lote.dados.array;
    d[i * 4] = tipo; d[i * 4 + 1] = p; d[i * 4 + 2] = raio; d[i * 4 + 3] = semente;
  };
  return lote;
}
