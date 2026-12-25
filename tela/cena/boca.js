// A bocarra da proa: aparece aberta quando há na frente um bicho que cabe nela e fecha na mordida.
import { cabeNaBoca, naProa } from '../../nucleo/boca.js';
import { THREE, contorno, juntar, peca, toon } from './base.js';

const VISTA = 7; // a que distância da proa ela se arma
const FECHA = 0.22;
const ABERTA = 0.75; // quanto cada metade gira, em radianos

// meia boca com a dobradiça em x = 0, para a frente; `lado` 1 é a de cima
function metade(cor, lado) {
  const casca = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = [
    peca(casca, cor, { x: 0.75, sy: lado > 0 ? 0.62 : 0.42, sz: 0.85, rx: lado > 0 ? 0 : Math.PI }),
    peca(new THREE.CylinderGeometry(0.92, 0.92, 0.06, 12), '#d8344a', { x: 0.75, sz: 0.85 }),
  ];
  for (let k = -3; k <= 3; k++) {
    const a = k * 0.42;
    p.push(peca(new THREE.ConeGeometry(0.15, 0.38, 4), '#fffbe8', { x: 0.75 + Math.cos(a) * 0.86, y: -lado * 0.17, z: Math.sin(a) * 0.73, rx: lado > 0 ? Math.PI : 0 }));
  }
  if (lado > 0) {
    for (const z of [-0.36, 0.36]) {
      p.push(peca(new THREE.IcosahedronGeometry(0.27, 1), '#ffffff', { x: 0.72, y: 0.62, z }));
      p.push(peca(new THREE.IcosahedronGeometry(0.14, 1), '#1b1430', { x: 0.9, y: 0.7, z }));
    }
  }
  const g = juntar(p);
  const m = new THREE.Mesh(g, toon({ side: THREE.DoubleSide }));
  m.add(contorno(g, 0.05));
  return m;
}

export function criarBoca(corpo, navio) {
  const grupo = new THREE.Group();
  const cima = metade(navio.cor, 1);
  const baixo = metade(navio.cor, -1);
  grupo.add(cima, baixo);
  grupo.position.set(navio.comprimento / 2 - 0.35, 0.55, 0);
  grupo.visible = false;
  corpo.add(grupo);
  const porte = navio.largura * 0.5;
  let tam = 0;
  let abre = 0;
  let mordida = 0; // segundos que faltam da mordida

  return {
    morder() { mordida = FECHA; tam = Math.max(tam, 0.9); },
    atualizar(mundo, j, dt) {
      mordida = Math.max(0, mordida - dt);
      const alcance = j.comprimento / 2 + VISTA;
      const presa = j.afundado > 0 ? false : mundo.inimigos.some((i) => Math.abs(i.x - j.x) < alcance && Math.abs(i.z - j.z) < alcance
        && !(i.submerso > 0.5) && cabeNaBoca(j, i) && naProa(j, i));
      const quer = presa || mordida > 0 ? 1 : 0;
      tam += (quer - tam) * Math.min(1, dt * (quer ? 14 : 7));
      abre += ((mordida > 0 ? 0 : quer) - abre) * Math.min(1, dt * (mordida > 0 ? 40 : 16));
      grupo.visible = tam > 0.05;
      if (!grupo.visible) return;
      grupo.scale.setScalar(porte * tam * (mordida > 0 ? 1.18 : 1));
      cima.rotation.z = abre * ABERTA;
      baixo.rotation.z = -abre * ABERTA * 0.6;
    },
    descartar() {
      corpo.remove(grupo);
      for (const m of [cima, baixo]) { m.geometry.dispose(); m.material.dispose(); m.children[0].geometry.dispose(); }
    },
  };
}
