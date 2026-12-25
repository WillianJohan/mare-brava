// O que cada tiro deixa para trás. Tudo sai do estado do projétil: nada a guardar entre quadros.
import { THREE, peca, juntar, alturaMar } from '../base.js';
import { criarLote } from './lote.js';
import { bola, caixa, estrela, gota } from './formas.js';
import { C, TEMAS } from './cores.js';

const PI = Math.PI;
const acaso = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };

export function criarRastros(cena, camera) {
  const vidro = (opcoes) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, ...opcoes });
  const lote = (geo, n, ordem) => criarLote(cena, peca(geo, '#ffffff'), vidro({ side: THREE.DoubleSide, forceSinglePass: true }), n, { alfa: true, ordem });
  // fita deitada que sai do tiro e afina para trás: larga em x = 0, ponta em x = -1
  const forma = new THREE.BufferGeometry();
  forma.setAttribute('position', new THREE.Float32BufferAttribute([0.18, 0, 0, 0, 0, 0.5, -1, 0, 0, 0.18, 0, 0, -1, 0, 0, 0, 0, -0.5], 3));
  forma.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const fitas = lote(forma, 700, 3);
  const fios = lote(caixa(1, 1, 1), 300, 3);
  const bolas = lote(bola(1, 1), 260, 4);
  const linguas = criarLote(cena, juntar([peca(gota('#ffffff'), '#ffffff')]), vidro(), 140, { alfa: true, ordem: 4 });
  const brilhos = lote(estrela(4, 0.24), 160, 8);
  const lotes = [fitas, fios, bolas, linguas, brilhos];

  const fita = (x, y, z, rumo, comprimento, largura, c, a) => fitas.por(x, y, z, comprimento, 1, largura, -rumo, 0, 0, c, a);
  const ponto = (x, y, z, s, c, a) => bolas.por(x, y, z, s, s, s, 0, 0, 0, c, a);
  const brilho = (x, y, z, s, giro, c, a = 1) => brilhos.deFrente(camera, x, y, z, s, s, giro, c, a);
  // duas camadas: a capa colorida e o miolo claro
  function cauda(x, y, z, rumo, comprimento, largura, capa, miolo, a = 0.75) {
    fita(x, y, z, rumo, comprimento, largura, capa, a);
    fita(x, y + 0.05, z, rumo, comprimento * 0.6, largura * 0.45, miolo, 0.95);
  }
  // fiapo de vento ao lado do tiro
  function vento(x, y, z, rumo, recuo, lado, comprimento, grosso, c, a) {
    const cr = Math.cos(rumo);
    const sr = Math.sin(rumo);
    fios.por(x - cr * recuo - sr * lado, y, z - sr * recuo + cr * lado, comprimento, grosso, grosso, -rumo, 0, 0, c, a);
  }
  // corda bamba do arpão até quem atirou
  function corda(j, x, y, z, t, c) {
    const x0 = j.x;
    const z0 = j.z;
    const y0 = alturaMar(x0, z0, t) + 1.3 * (j.escala ?? 1);
    const d = Math.hypot(x - x0, z - z0);
    const lado = Math.min(0.9, d * 0.04);
    const nx = -(z - z0) / (d || 1);
    const nz = (x - x0) / (d || 1);
    let ax = x0; let ay = y0; let az = z0;
    for (let k = 1; k <= 8; k++) {
      const u = k / 8;
      const onda = Math.sin(u * PI * 3 - t * 18) * lado * Math.sin(u * PI);
      const bx = x0 + (x - x0) * u + nx * onda;
      const bz = z0 + (z - z0) * u + nz * onda;
      const by = y0 + (y - y0) * u - Math.sin(u * PI) * 0.6;
      const h = Math.hypot(bx - ax, bz - az);
      fios.por((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, Math.hypot(h, by - ay) + 0.08, 0.13, 0.13, -Math.atan2(bz - az, bx - ax), Math.atan2(by - ay, h), 0, c, 1);
      ax = bx; ay = by; az = bz;
    }
  }

  // o tiro em arco deixa fumaça (ou fogo) onde já passou
  function pavio(p, t, c, miolo, n, grosso, fogo) {
    const { de, para, altura = 6 } = p.arco;
    for (let k = 1; k <= n; k++) {
      const u = p.arco.t - k * 0.045;
      if (u <= 0) break;
      const x = de.x + (para.x - de.x) * u;
      const z = de.z + (para.z - de.z) * u;
      const y = alturaMar(x, z, t) + 1.2 + altura * 4 * u * (1 - u);
      const f = k / (n + 1);
      if (fogo) ponto(x, y + Math.sin(t * 30 + k) * 0.1, z, grosso * (1 - f * 0.75), k < 3 ? miolo : c, 0.9 - f * 0.6);
      else ponto(x, y + f * 0.6, z, grosso * (0.5 + f), c, 0.5 * (1 - f));
    }
  }

  return {
    lotes,
    // projétil do jogador já posicionado em x, y, z
    desenhar(p, x, y, z, rumo, vel, navio, t) {
      const ev = p.evoluido;
      const g = Math.max(1, (p.raio || 0.35) / 0.35);
      const ate = (comprimento) => Math.min(comprimento, 0.3 + p.idade * vel);
      const fase = t * 14 + p.id;
      switch (p.tipo) {
        case 'bala': {
          const [c, m] = TEMAS.canhao;
          if (!ev) { cauda(x, y, z, rumo, ate(2.4), 0.75 * g, C.laranja, C.creme, 0.6); break; }
          cauda(x, y, z, rumo, ate(5), 1.5 * g, c, m, 0.9);
          ponto(x, y, z, 0.8 * g, c, 0.38);
          brilho(x - Math.cos(rumo) * 1.6, y + 0.2, z - Math.sin(rumo) * 1.6, 0.55 + 0.25 * Math.sin(fase), fase * 0.4, m);
          break;
        }
        case 'virote': {
          const [c, m] = ev ? TEMAS.balista : [C.creme, C.branco];
          cauda(x, y, z, rumo, ate(ev ? 6.5 : 3.6), (ev ? 1.1 : 0.45) * g, c, m, ev ? 0.85 : 0.6);
          if (vel < 2) break;
          // riscos de vento enrolando
          for (let k = 0; k < (ev ? 4 : 2); k++) {
            const lado = Math.sin(fase * 1.3 + k * PI * (ev ? 0.5 : 1)) * (ev ? 0.95 : 0.55);
            vento(x, y + Math.cos(fase * 1.3 + k * PI) * 0.3, z, rumo, 0.8 + k * 0.5, lado, ate(1.6), 0.09, ev ? m : C.branco, 0.75);
          }
          if (ev) { ponto(x + Math.cos(rumo) * 1.2, y, z + Math.sin(rumo) * 1.2, 0.6, c, 0.45); brilho(x + Math.cos(rumo) * 1.4, y + 0.3, z + Math.sin(rumo) * 1.4, 1.2, t * 8, m); }
          break;
        }
        case 'arpao': {
          const [c, m] = ev ? TEMAS.arpao : [C.creme, C.branco];
          corda(navio, x - Math.cos(rumo) * 1.2, y, z - Math.sin(rumo) * 1.2, t, ev ? c : C.madeira);
          cauda(x, y, z, rumo, ate(ev ? 4.5 : 2), (ev ? 1.3 : 0.4) * g, c, m, ev ? 0.85 : 0.5);
          if (ev) {
            ponto(x, y, z, 0.85, c, 0.4);
            // bolhas girando em volta da garra
            for (let k = 0; k < 3; k++) ponto(x + Math.cos(fase + k * 2.1) * 0.9, y + Math.sin(fase + k * 2.1) * 0.5, z + Math.sin(fase + k * 2.1) * 0.9, 0.2, m, 0.85);
          }
          break;
        }
        case 'flecha': {
          const [c, m] = ev ? TEMAS.arqueiros : [C.creme, C.branco];
          cauda(x, y, z, rumo, ate(ev ? 3.8 : 2), (ev ? 0.7 : 0.26) * g, c, m, ev ? 0.85 : 0.65);
          if (ev && p.id % 2) brilho(x, y + 0.2, z, 0.6 + 0.2 * Math.sin(fase), fase * 0.3, m);
          break;
        }
        case 'chumbo': {
          const vigia = vel > 45;
          const [c, m] = ev ? TEMAS[vigia ? 'vigia' : 'metralha'] : [C.laranja, C.creme];
          if (vigia) {
            cauda(x, y, z, rumo, ate(ev ? 9 : 4.5), (ev ? 1.1 : 0.4) * g, c, m, ev ? 0.95 : 0.6);
            if (ev) { brilho(x, y + 0.2, z, 1.3, fase * 0.2, m); ponto(x, y, z, 0.55, c, 0.45); }
          } else if (ev) {
            // brasa: língua de fogo deitada contra o voo
            linguas.por(x - Math.cos(rumo) * 0.3, y, z - Math.sin(rumo) * 0.3, 0.6, 1.1 + 0.4 * Math.sin(fase * 3), 0.6, -rumo, PI / 2, 0, c, 0.9);
            ponto(x, y, z, 0.3, m, 0.95);
            fita(x, y, z, rumo, ate(2), 0.5, C.vermelho, 0.55);
          } else cauda(x, y, z, rumo, ate(1.1), 0.34 * g, c, m, 0.7);
          break;
        }
        case 'leme': case 'coco': case 'tridente': {
          const leme = p.tipo === 'leme';
          const [c, m] = ev ? TEMAS[leme ? 'bumerangue' : p.tipo] : p.tipo === 'tridente' ? [C.ciano, C.branco] : [C.creme, C.branco];
          cauda(x, y, z, rumo, ate(ev ? 4.6 : 2.6), leme ? p.raio * 0.7 : (p.tipo === 'coco' ? 0.5 : 0.45) * (ev ? 1.6 : 1) * g, c, m, ev ? 0.85 : 0.55);
          if (ev) brilho(x, y + 0.4, z, 0.9 + 0.3 * Math.sin(fase), fase * 0.3, m);
          break;
        }
        case 'espectro': cauda(x, y, z, rumo, ate(2.6), 0.7, C.azul, C.gelo, 0.8); break;
        case 'granada': {
          if (!p.arco) break;
          if (ev) { pavio(p, t, C.vermelho, TEMAS.morteiro[1], 9, 0.9, true); ponto(x, y, z, 1.25, TEMAS.morteiro[0], 0.42); }
          else {
            pavio(p, t, C.fumaca, C.fumaca, 5, 0.3, false);
            brilho(x, y + 1.05, z, 0.45 + 0.3 * acaso(Math.floor(t * 20) + p.id), t * 9, C.amarelo);
          }
          break;
        }
        case 'jarro': {
          if (!p.arco) break;
          pavio(p, t, ev ? TEMAS.sifao[0] : C.laranja, ev ? TEMAS.sifao[1] : C.amarelo, ev ? 8 : 5, ev ? 0.65 : 0.42, true);
          linguas.por(x, y + 1.3, z, 0.8, 0.9 + 0.3 * Math.sin(fase * 2), 0.8, 0, Math.sin(fase) * 0.35, 0, ev ? TEMAS.sifao[0] : C.laranja, 0.95);
          break;
        }
        case 'estilhaco': cauda(x, y, z, rumo, ate(1.8), 0.4, C.ciano, C.branco, 0.65); ponto(x, y, z, 0.3, C.gelo, 0.5); break;
        case 'ancora': {
          // o arco que a âncora acabou de varrer
          const raio = Math.hypot(x - navio.x, z - navio.z);
          const a = Math.atan2(z - navio.z, x - navio.x);
          const [c, m] = ev ? TEMAS.ancora : [C.agua, C.branco];
          for (let k = 1; k <= 7; k++) {
            const b = a - k * 0.14;
            fios.por(navio.x + Math.cos(b) * raio, y, navio.z + Math.sin(b) * raio, raio * 0.15, 0.1, (ev ? 1.1 : 0.6) * (1 - k / 8), -(b + PI / 2), 0, 0, k < 3 ? m : c, (ev ? 0.75 : 0.5) * (1 - k / 8));
          }
          if (ev) ponto(x, y, z, 1.5, c, 0.3);
          break;
        }
        case 'ave': {
          if (ev) {
            fita(x, y + 1.2, z, rumo, 2.6, 1, TEMAS.gaivotas[0], 0.5);
            brilho(x - Math.cos(rumo) * 1.8, y + 1.4, z - Math.sin(rumo) * 1.8, 0.5 + 0.2 * Math.sin(fase), fase * 0.3, TEMAS.gaivotas[1]);
          } else for (const lado of [-0.8, 0.8]) vento(x, y + 1.2, z, rumo, 1.3, lado, 1.1, 0.06, C.branco, 0.55);
          break;
        }
        default: cauda(x, y, z, rumo, ate(1.8), 0.6 * g, ev ? C.amarelo : C.ouro, C.creme, 0.65);
      }
    },
  };
}
