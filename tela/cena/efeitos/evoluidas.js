// Cada arma evoluída bate do seu jeito. Os eventos de acerto não dizem a arma: guarda-se onde
// estavam os tiros evoluídos no quadro anterior e procura-se o que chegou ali.
import { C, TEMAS, TEMA_PADRAO, armaDoTiro } from './cores.js';
import { r } from './motor.js';

const TETO = 120;

export function criarEvoluidas(motor) {
  const tiros = Array.from({ length: TETO }, () => ({ x: 0, z: 0, rumo: 0, arma: '' }));
  let n = 0;
  let batidas = 0;

  const perto = (x, z, folga) => {
    let melhor = null;
    let menor = folga * folga;
    for (let i = 0; i < n; i++) {
      const d = (tiros[i].x - x) ** 2 + (tiros[i].z - z) ** 2;
      if (d < menor) { menor = d; melhor = tiros[i]; }
    }
    return melhor;
  };

  const IMPACTO = {
    // virote atravessa: lâminas de luz saindo para a frente e para os lados
    balista(x, z, rumo, c, m) {
      motor.faiscas(x, 1.6, z, c, 5, 30, 1.2, 0, rumo, 0.7);
      motor.faiscas(x, 1.6, z, m, 2, 22, 0.9, 0, rumo + Math.PI / 2, 0.2);
      motor.faiscas(x, 1.6, z, m, 2, 22, 0.9, 0, rumo - Math.PI / 2, 0.2);
      motor.anel(x, z, 0.5, 3.2, 0.32, c, 0.16, 0.95);
    },
    // garra: três riscos curvos que se fecham e bolhas roxas
    arpao(x, z, rumo, c, m) {
      motor.clarao(x, 1.8, z, c, 2);
      motor.anel(x, z, 3.6, 0.8, 0.35, c, 0.3, 0.95);
      for (let i = 0; i < 6; i++) {
        const p = motor.novo('luz', x + r(-1.2, 1.2), r(0.5, 2), z + r(-1.2, 1.2), i % 2 ? c : m, 0.15, r(0.35, 0.6), r(0.3, 0.55));
        p.vy = r(1.5, 4); p.alfa = 0.8; p.mole = 0.3;
      }
    },
    metralha(x, z, rumo, c, m) {
      motor.fogo(x, 1.3, z, c, 1.2, 0.24);
      motor.faiscas(x, 1.4, z, m, 3, 12, 0.5);
    },
    vigia(x, z, rumo, c, m) {
      for (let k = 0; k < 2; k++) {
        const s = motor.novo('estrela', x, 1.9, z, k ? m : c, k ? 1.4 : 2.8, 0.3, 0.2);
        s.rz = k ? Math.PI / 4 : 0;
      }
      motor.anel(x, z, 0.4, 3, 0.25, c, 0.14, 1);
      motor.faiscas(x, 1.6, z, m, 3, 34, 1.3, 0, rumo, 0.25);
    },
    arqueiros(x, z, rumo, c, m) {
      const s = motor.novo('estrela', x, 1.7, z, c, 1.5, 0.2, 0.18);
      s.rz = r(0, 1.5);
      motor.faiscas(x, 1.5, z, m, 3, 14, 0.55, 0, rumo + Math.PI, 1.8);
    },
    canhao(x, z, rumo, c, m) {
      motor.anel(x, z, 0.8, 4.6, 0.38, c, 0.14, 1);
      for (let i = 0; i < 7; i++) {
        const p = motor.novo('estrela', x, 1.5, z, i % 2 ? c : m, r(0.55, 0.95), 0.1, r(0.3, 0.55));
        const a = r(0, 6.28);
        p.vx = Math.cos(a) * r(6, 11); p.vz = Math.sin(a) * r(6, 11); p.vy = r(2, 7); p.arrasto = 3; p.g = 10; p.wz = 6;
      }
    },
    // meteoro: pedras em brasa e uma coluna de fogo
    morteiro(x, z, rumo, c, m) {
      const luz = motor.novo('coluna', x, 0, z, c, 1.6, 0.4, 0.4);
      luz.ey = 7; luz.alfa = 0.55;
      motor.pedacos('bola', x, 1.2, z, c, 6, 11, 0.38);
      motor.faiscas(x, 2, z, m, 10, 28, 1.1);
      motor.anel(x, z, 1, 6.5, 0.5, c, 0.1, 1);
    },
    sifao(x, z, rumo, c, m) {
      motor.anel(x, z, 0.8, 5, 0.45, c, 0.2, 1);
      motor.faiscas(x, 1.2, z, m, 8, 18, 0.8);
    },
    ancora(x, z, rumo, c, m) {
      motor.anel(x, z, 0.6, 3.6, 0.32, c, 0.22, 0.95);
      motor.faiscas(x, 1.4, z, m, 4, 18, 0.8);
      motor.respingo(x, z, 6, 7, 0.3);
    },
    // lascas de madeira dourada girando para os lados
    bumerangue(x, z, rumo, c, m) {
      motor.pedacos('papel', x, 1.6, z, c, 3, 9, 0.35);
      motor.anel(x, z, 0.6, 3.4, 0.26, m, 0.16, 0.9);
      motor.faiscas(x, 1.5, z, m, 3, 20, 0.7, 0, rumo + Math.PI / 2, 0.8);
    },
    // cravou: coluna de luz e choque rente à água
    tridente(x, z, rumo, c, m) {
      const luz = motor.novo('coluna', x, 0, z, c, 1.2, 0.3, 0.32);
      luz.ey = 6; luz.alfa = 0.6;
      motor.anel(x, z, 0.6, 5, 0.36, m, 0.14, 1);
      motor.faiscas(x, 1.4, z, m, 7, 24, 0.9);
      motor.respingo(x, z, 7, 7, 0.3);
    },
    coco(x, z, rumo, c, m) {
      motor.pedacos('bola', x, 1.4, z, c, 4, 9, 0.26);
      motor.anel(x, z, 0.4, 2.8, 0.24, m, 0.2, 0.9);
    },
    gaivotas(x, z, rumo, c) {
      motor.pedacos('papel', x, 1.8, z, c, 3, 6, 0.35);
      motor.pedacos('papel', x, 1.8, z, C.branco, 2, 5, 0.3);
    },
  };

  function bater(t) {
    if (!t || batidas >= (t.arma === 'canhao' ? 2 : 4) || motor.carga > 420) return;
    if (!IMPACTO[t.arma]) return;
    batidas++;
    const [c, m] = TEMAS[t.arma] ?? TEMA_PADRAO;
    IMPACTO[t.arma](t.x, t.z, t.rumo, c, m);
  }

  return {
    acerto(e) { bater(perto(e.x, e.z, 3.2)); },
    explosao(e) {
      const t = perto(e.x, e.z, 2.6);
      if (t && (t.arma === 'canhao' || t.arma === 'morteiro' || t.arma === 'sifao' || t.arma === 'tridente')) bater(t);
    },
    anotar(mundo) {
      n = 0;
      batidas = 0;
      for (const p of mundo.projeteis) {
        if (!p.evoluido || p.dono !== 'jogador' || n >= TETO) continue;
        const t = tiros[n++];
        // um pouco adiante: até o próximo passo ele anda
        t.x = p.arco ? p.arco.para.x : p.x + p.vx / 60;
        t.z = p.arco ? p.arco.para.z : p.z + p.vz / 60;
        t.rumo = Math.atan2(p.vz, p.vx);
        t.arma = armaDoTiro(p);
      }
    },
    recomecar() { n = 0; },
  };
}
