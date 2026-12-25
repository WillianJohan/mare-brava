// Bola de fogo de desenho: uma bola embolotada que se rasga por ruído até sumir. Uma chamada de desenho só.
import { THREE } from '../base.js';
import { criarLote } from './lote.js';

export function criarFogo(cena, capacidade) {
  const material = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexShader: `
      attribute vec3 aCor; attribute vec2 aDados;
      varying vec3 vCor; varying vec3 vP; varying vec2 vDados;
      #include <fog_pars_vertex>
      void main() {
        vCor = aCor; vDados = aDados; vP = position;
        vec3 q = position * 3.0 + aDados.y;
        float g = sin(q.x + aDados.x * 3.0) * sin(q.y * 1.3) * sin(q.z * 1.1 + aDados.x * 2.0);
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position * (1.0 + 0.32 * g), 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vCor; varying vec3 vP; varying vec2 vDados;
      #include <fog_pars_fragment>
      void main() {
        float k = vDados.x;
        vec3 q = vP * 2.7 + vDados.y;
        float n = 0.5 + (sin(q.x + 1.7 * sin(q.y * 0.8)) + sin(q.y * 1.1 + 1.5 * sin(q.z * 1.3)) + sin(q.z + 1.9 * sin(q.x * 0.7))) / 6.0;
        float corte = k * 1.15 - 0.2;
        if (n < corte) discard;
        float calor = n - k * 0.9 + vP.y * 0.22;
        vec3 c = vCor * vec3(0.82, 0.5, 0.55);
        if (calor > 0.02) c = vCor;
        if (calor > 0.34) c = mix(vCor, vec3(1.0, 0.95, 0.6), 0.65);
        if (n - corte < 0.07) c = mix(vCor, vec3(1.0, 0.9, 0.45), 0.8);
        if (k < 0.12) c = mix(c, vec3(1.0, 0.98, 0.82), 1.0 - k * 7.0);
        // luz de desenho: o lado de baixo escurece e a bola ganha volume
        if (vP.y + vP.z * 0.5 - vP.x * 0.3 < -0.15) c *= vec3(0.86, 0.72, 0.8);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  return criarLote(cena, new THREE.IcosahedronGeometry(1, 2), material, capacidade, { extra: ['aDados', 2] });
}
