// As lanternas penduradas do navio: balançam no gancho e, quando escurece, ganham um halo quente.
import { THREE, juntar, peca } from './base.js';
import { hora } from './hora.js';

const MAXIMO = 12;

// raio 1, pendurada pelo gancho na origem
function geometria() {
  return juntar([
    peca(new THREE.BoxGeometry(0.16, 0.6, 0.16), '#3d2638', { y: -0.3 }),
    peca(new THREE.CylinderGeometry(0.6, 0.85, 0.45, 6), '#3d2638', { y: -0.75 }),
    peca(new THREE.IcosahedronGeometry(1, 1), '#ffffff', { y: -1.9, sy: 1.15 }),
    peca(new THREE.CylinderGeometry(0.6, 0.4, 0.4, 6), '#3d2638', { y: -3.05 }),
  ]);
}

export function criarLanternas(corpo) {
  const lanternas = new THREE.InstancedMesh(geometria(), new THREE.MeshBasicMaterial({ vertexColors: true }), MAXIMO);
  const forca = { value: 0 };
  // bola macia: forte no meio, some na borda, de qualquer lado que se olhe
  const halos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uForca: forca },
    vertexShader: `
      varying float vA;
      void main() {
        vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
        vA = pow(max(dot(n, -normalize(p.xyz)), 0.0), 3.0);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float uForca; varying float vA;
      void main() {
        gl_FragColor = vec4(1.0, 0.55, 0.14, vA * uForca);
        #include <colorspace_fragment>
      }`,
  }), MAXIMO);
  for (const m of [lanternas, halos]) { m.frustumCulled = false; m.count = 0; corpo.add(m); }
  lanternas.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  halos.renderOrder = 8;

  const boneco = new THREE.Object3D();
  const cor = new THREE.Color();
  let pontos = [];

  return {
    pendurar(novos) {
      pontos = novos.slice(0, MAXIMO);
      lanternas.count = halos.count = pontos.length;
      pontos.forEach((p, i) => {
        lanternas.setColorAt(i, cor.set(p.cor));
        boneco.position.set(p.x, p.y - p.r * 1.9, p.z);
        boneco.rotation.set(0, 0, 0);
        boneco.scale.setScalar(p.r * 4.6);
        boneco.updateMatrix();
        halos.setMatrixAt(i, boneco.matrix);
      });
      if (lanternas.instanceColor) lanternas.instanceColor.needsUpdate = true;
      halos.instanceMatrix.needsUpdate = true;
    },
    balancar(t, curva) {
      for (let i = 0; i < pontos.length; i++) {
        const p = pontos[i];
        boneco.position.set(p.x, p.y, p.z);
        boneco.rotation.set(Math.sin(t * 2.1 + i * 1.7) * 0.17 + curva * 0.5, 0, Math.sin(t * 1.6 + i * 2.6) * 0.14);
        boneco.scale.setScalar(p.r);
        boneco.updateMatrix();
        lanternas.setMatrixAt(i, boneco.matrix);
      }
      lanternas.instanceMatrix.needsUpdate = true;
      halos.visible = hora.noite > 0.03;
      forca.value = hora.noite * (0.62 + 0.05 * Math.sin(t * 9));
    },
  };
}
