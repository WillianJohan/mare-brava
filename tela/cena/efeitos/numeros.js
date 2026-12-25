// Números de dano: atlas de dígitos num canvas, uma instância por dígito, teto de números vivos.
import { THREE } from '../base.js';
import { criarLote } from './lote.js';

const TETO = 24;
const BRANCO = new THREE.Color('#ffffff');
const OURO = new THREE.Color('#ffc61a');
const LARANJA = new THREE.Color('#ff8a1c');

function atlas() {
  const tela = document.createElement('canvas');
  tela.width = 640;
  tela.height = 96;
  const c = tela.getContext('2d');
  c.font = '900 76px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 14;
  c.strokeStyle = '#1b1430';
  c.fillStyle = '#ffffff';
  for (let d = 0; d < 10; d++) {
    c.strokeText(String(d), d * 64 + 32, 52);
    c.fillText(String(d), d * 64 + 32, 52);
  }
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

export function criarNumeros(palco) {
  const material = new THREE.MeshBasicMaterial({ map: atlas(), transparent: true, depthTest: false, depthWrite: false, fog: false });
  material.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aDigito;\nattribute float aAlfa;\nvarying float vAlfa;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aDigito) * 0.1;\nvAlfa = aAlfa;');
    s.fragmentShader = 'varying float vAlfa;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= vAlfa;');
  };
  material.customProgramCacheKey = () => 'numeros';
  material.userData.temAlfa = true;
  const lote = criarLote(palco.cena, new THREE.PlaneGeometry(1, 1.5), material, TETO * 5, { alfa: true, ordem: 20, extra: ['aDigito', 1] });
  const vivos = Array.from({ length: TETO }, () => ({ vivo: false, x: 0, z: 0, valor: 0, critico: false, inimigo: '', idade: 0, pulo: 0 }));
  const lado = new THREE.Vector3();
  const digitos = new Int8Array(5);

  return {
    limpar() { for (const n of vivos) n.vivo = false; lote.limpar(); lote.fechar(); },
    somar(e) {
      let vago = null;
      let fraco = null;
      for (const n of vivos) {
        if (!n.vivo) { vago ??= n; continue; }
        // acertos seguidos no mesmo bicho viram um número só
        if (n.inimigo === e.inimigo && n.critico === !!e.critico && n.idade < 0.4 && Math.abs(n.x - e.x) < 2.4 && Math.abs(n.z - e.z) < 2.4) {
          n.valor += e.dano;
          n.x = e.x; n.z = e.z;
          n.idade = Math.min(n.idade, 0.08);
          return;
        }
        if (!fraco || n.valor < fraco.valor) fraco = n;
      }
      const n = vago ?? (e.critico || e.dano > fraco.valor ? fraco : null);
      if (!n) return;
      n.vivo = true; n.x = e.x; n.z = e.z; n.valor = e.dano; n.critico = !!e.critico; n.inimigo = e.inimigo; n.idade = 0;
      n.pulo = (Math.random() - 0.5) * 1.2;
    },
    atualizar(dt) {
      lote.limpar();
      const camera = palco.camera;
      lado.set(1, 0, 0).applyQuaternion(camera.quaternion);
      for (const n of vivos) {
        if (!n.vivo) continue;
        n.idade += dt;
        const vida = n.critico ? 0.9 : 0.7;
        if (n.idade > vida) { n.vivo = false; continue; }
        // o crítico nasce enorme, passa do ponto, assenta e pula mais alto
        const estouro = n.idade < 0.14 ? 1 + (1 - n.idade / 0.14) * (n.critico ? 1.3 : 0.6) : 1;
        const escala = (n.critico ? 1.7 : 1) * estouro;
        const alfa = Math.min(1, (vida - n.idade) * 5);
        const salto = n.critico ? Math.sin(Math.min(1, n.idade / 0.4) * Math.PI * 0.75) * 2 : 0;
        let v = Math.min(99999, Math.round(n.valor));
        let quantos = 0;
        do { digitos[quantos++] = v % 10; v = Math.floor(v / 10); } while (v > 0);
        const passo = 0.6 * escala;
        const y = 2.6 + n.idade * 2.2 + salto;
        for (let k = 0; k < quantos; k++) {
          const d = (k - (quantos - 1) / 2) * passo;
          const x = n.x + n.pulo * n.idade - lado.x * d;
          const i = lote.deFrente(camera, x, y - lado.y * d, n.z - lado.z * d, escala * 0.92, escala * 0.92, 0, n.critico ? (n.idade < 0.07 ? BRANCO : n.idade < 0.3 ? LARANJA : OURO) : BRANCO, alfa);
          lote.dados.array[i] = digitos[k];
        }
      }
      lote.fechar();
    },
  };
}
