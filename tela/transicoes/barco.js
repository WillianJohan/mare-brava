// O barco velho some numa nuvem de marteladas, sobra a silhueta, um clarão, e o novo sai com o nome carimbado.
import { barcoDe } from './barcos.js';
import { OURO, PAPEL, TINTA, caixa, cheio, circulo, emLinhas, entrar, estrela, furo, navio, nuvem, ondas, quicar, raios, sair, texto, tranco, trecho } from './pincel.js';

const BATIDAS = [['TOC!', -0.62, -0.75, 0.04], ['PÁ!', 0.6, -0.5, 0.2], ['TUM!', -0.55, 0.3, 0.36], ['TEC!', 0.55, 0.36, 0.52]];

export const barco = {
  dura: 2.2, meio: 0.34, abre: 1.86,
  titulo: (d) => barcoDe(d.para).nome,
  desenhar(g, t, { w, h, u }, dados) {
    const de = barcoDe(dados.de);
    const para = barcoDe(dados.para);
    const cx = w / 2;
    const cy = h * (h > w ? 0.47 : 0.56);
    const longe = Math.hypot(w, h);
    const tam = Math.min(230 * u, w * 0.7, h * 0.4);
    const s = t - this.meio;
    if (t < this.meio) {
      circulo(g, cx, cy, sair(trecho(t, 0, this.meio)) * longe, TINTA);
      circulo(g, cx, cy, sair(trecho(t, 0.08, this.meio)) * longe, '#3d2a6e');
      return;
    }
    const abrindo = entrar(trecho(t, this.abre, this.dura));
    g.save();
    if (abrindo > 0) {
      g.beginPath();
      g.rect(-2, -2, w + 4, h + 4);
      g.arc(cx, cy, abrindo * longe * 0.62, 0, Math.PI * 2, true);
      g.clip('evenodd');
    }
    const CLARAO = 1.02; // segundos depois de cobrir
    const revelado = s >= CLARAO;
    cheio(g, w, h, revelado ? '#2fb8d8' : '#3d2a6e');
    raios(g, cx, cy, longe, 14, s * (revelado ? 0.7 : 0.25), revelado ? '#57cfe6' : '#4a3483');
    ondas(g, w, h, cy + tam * 0.13, 12 * u, 90 * u, s * 40 * u, revelado ? '#1c8fb8' : '#2a1c52', 4 * u);
    g.translate(tranco(s, 0.04, 8 * u) + tranco(s, 0.2, 8 * u) + tranco(s, 0.36, 8 * u) + tranco(s, 0.52, 8 * u), tranco(s, CLARAO, 12 * u));
    if (s < 0.3) navio(g, cx, cy, tam * (1 - trecho(s, 0.2, 0.3) * 0.3), de);
    if (s >= 0.12 && s < 0.76) {
      const p = quicar(trecho(s, 0.12, 0.3));
      for (let k = 0; k < 3; k++) nuvem(g, cx + Math.sin(s * 23 + k * 2) * 40 * u + (k - 1) * 55 * u, cy - 50 * u + Math.cos(s * 19 + k) * 26 * u, (k === 1 ? 100 : 74) * u * p, s * (6 + k * 2));
      for (let k = 0; k < 6; k++) {
        const a = s * 9 + k;
        estrela(g, cx + Math.cos(a) * 130 * u, cy - 50 * u + Math.sin(a * 1.4) * 90 * u, (10 + (k % 3) * 6) * u, OURO, a, 3 * u);
      }
      // o martelo batendo
      g.save();
      g.translate(cx + 70 * u, cy - 110 * u);
      g.rotate(-0.9 + Math.abs(Math.sin(s * 20)) * 1.2);
      caixa(g, -8 * u, -70 * u, 16 * u, 90 * u, 7 * u, '#b9813f', 4 * u);
      caixa(g, -34 * u, -98 * u, 68 * u, 36 * u, 9 * u, '#c9d2da', 4 * u);
      g.restore();
    }
    for (const [palavra, x, y, quando] of BATIDAS) {
      const p = trecho(s, quando, quando + 0.18);
      if (p > 0 && s < quando + 0.3) texto(g, palavra, cx + x * 190 * u, cy - 60 * u + y * 170 * u, 46 * u, { cor: OURO, giro: x * 0.3, escala: quicar(p) });
    }
    if (s >= 0.76 && !revelado) {
      // a silhueta cresce tremendo de suspense
      const p = quicar(trecho(s, 0.76, 0.94));
      navio(g, cx + Math.sin(s * 70) * 3 * u, cy, tam * p, { nivel: para.nivel, silhueta: TINTA });
      texto(g, '?', cx, Math.max(50 * u, cy - tam * 0.85), 90 * u, { cor: PAPEL, escala: p });
    }
    if (revelado) {
      const p = quicar(trecho(s, CLARAO, CLARAO + 0.3));
      navio(g, cx, cy + Math.sin(s * 6) * 3 * u, tam * (0.75 + 0.25 * p), para);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + s;
        const d = tam * 0.5 + sair(trecho(s, CLARAO, CLARAO + 0.4)) * 40 * u;
        estrela(g, cx + Math.cos(a) * d * 1.1, cy - tam * 0.3 + Math.sin(a) * d, (9 + (k % 2) * 7) * u, '#fff', s * 4, 3 * u, 4, 0.3);
      }
      texto(g, 'BARCO NOVO!', cx, Math.max(34 * u, cy - tam * 0.9 - 40 * u), 46 * u, { cor: OURO, max: w * 0.94, escala: p });
      // o carimbo do nome
      const bate = trecho(s, CLARAO + 0.16, CLARAO + 0.32);
      if (bate > 0) {
        const linhas = emLinhas(para.nome.toUpperCase(), h > w ? 12 : 30);
        const alto = (30 + linhas.length * 42) * u;
        const y = cy + tam * 0.13 + 34 * u + alto / 2;
        g.save();
        g.translate(cx, Math.min(y, h - alto / 2 - 12 * u));
        g.rotate(-0.06);
        const k = 2.6 - 1.6 * entrar(bate);
        g.scale(k, k);
        caixa(g, -Math.min(w * 0.46, 180 * u), -alto / 2, Math.min(w * 0.92, 360 * u), alto, 14 * u, PAPEL, 5 * u);
        caixa(g, -Math.min(w * 0.43, 169 * u), -alto / 2 + 8 * u, Math.min(w * 0.86, 338 * u), alto - 16 * u, 9 * u, null, 2 * u);
        linhas.forEach((l, i) => texto(g, l, 0, (i - (linhas.length - 1) / 2) * 42 * u, 36 * u, { cor: '#c8321c', linha: 3 * u, max: Math.min(w * 0.82, 320 * u) }));
        g.restore();
      }
    }
    g.restore();
    const clarao = 1 - trecho(s, CLARAO, CLARAO + 0.16);
    if (s >= CLARAO - 0.03 && clarao > 0) { g.globalAlpha = clarao; cheio(g, w, h, '#fff'); g.globalAlpha = 1; }
    if (abrindo > 0) furo(g, w, h, cx, cy, abrindo * longe * 0.62, '#0000');
  },
};
