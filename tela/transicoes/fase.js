// A caveira abocanha a tela; dentro dela, a faixa com o número, o nome, o objetivo e o barco atravessando.
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { fasePorId, mundoDaFase } from '../../nucleo/campanha/fases.js';
import { barcoDe, barcoGuardado } from './barcos.js';
import { OURO, PAPEL, TINTA, bandeirola, caveira, cheio, emLinhas, entrar, navio, ondas, pintar, poligono, quicar, raios, sair, temaDoMundo, texto, tranco, trecho, vaivem } from './pincel.js';

export function objetivoCurto(f) {
  const o = f?.objetivo;
  if (!o) return '';
  if (o.tipo === 'sobreviver') return `Aguente ${Math.floor(o.tempo / 60)}:${String(o.tempo % 60).padStart(2, '0')}!`;
  if (o.tipo === 'catar') return `Cate ${o.n} cargas!`;
  if (o.tipo === 'dominar') return `Tome ${o.n} ilhas!`;
  if (o.tipo === 'cacar') return `Cace ${o.n} alvos!`;
  return `Derrube o ${INIMIGOS[o.chefe]?.nome ?? 'chefe'}!`;
}

// meia boca: gengiva e dentões; `borda` é a linha onde nascem as pontas
function mandibula(g, w, h, borda, dente, cima) {
  const d = cima ? 1 : -1;
  const n = Math.max(4, Math.round(w / (dente * 1.1)));
  const passo = w / n;
  g.beginPath();
  g.moveTo(-20, cima ? -h : h * 2);
  g.lineTo(-20, borda - d * dente * 0.55);
  g.lineTo(w + 20, borda - d * dente * 0.55);
  g.lineTo(w + 20, cima ? -h : h * 2);
  g.closePath();
  pintar(g, TINTA);
  // as duas fileiras se encaixam
  const desloca = cima ? 0 : passo / 2;
  for (let x = -passo + desloca; x < w + passo; x += passo) poligono(g, [x + 3, borda - d * dente * 0.6, x + passo - 3, borda - d * dente * 0.6, x + passo / 2, borda + d * dente * 0.45], PAPEL, 5);
}

function franja(g, w, y, dente) {
  g.fillStyle = TINTA;
  g.fillRect(-20, y - dente * 0.3, w + 40, dente * 0.32);
  for (let x = 0; x < w; x += dente) poligono(g, [x + 3, y, x + dente - 3, y, x + dente / 2, y + dente * 0.8], PAPEL, 5);
}

export const fase = {
  dura: 2.2, meio: 0.46, abre: 1.78,
  titulo: (d) => (fasePorId(d.faseId) ? `${d.faseId} ${fasePorId(d.faseId).nome}` : ''),
  desenhar(g, t, { w, h, u }, dados) {
    const f = fasePorId(dados.faseId);
    const mundo = f?.mundo ?? 1;
    const tema = temaDoMundo(mundo);
    const dente = 74 * u;
    const meio = h / 2;
    if (t < this.meio) {
      const p = vaivem(trecho(t, 0.02, this.meio));
      const cima = -dente + p * (meio + dente * 1.1);
      const baixo = h + dente - p * (h - meio + dente * 1.1);
      mandibula(g, w, h, baixo, dente, false);
      mandibula(g, w, h, cima, dente, true);
      // a cabeça vem montada na mandíbula de cima e cresce enquanto morde
      const tam = (170 + 90 * p) * u * quicar(trecho(t, 0, 0.22));
      caveira(g, w / 2, Math.max(cima - tam * 0.36, tam * 0.3 * p), tam, 0.5 * (1 - p));
      return;
    }
    const abrindo = vaivem(trecho(t, this.abre, this.dura));
    const s = t - this.meio;
    g.save();
    // na saída o cartaz sobe como uma cortina, mostrando os dentes
    const barra = h + dente - abrindo * (h + dente * 2);
    if (abrindo > 0) {
      g.beginPath();
      g.rect(-40, -40, w + 80, Math.max(0, barra) + 40);
      g.clip();
    }
    g.translate(tranco(t, this.meio, 12 * u), tranco(t, this.meio, 9 * u));
    cheio(g, w, h, tema.fundo);
    const alto = h > w;
    const cy = alto ? h * 0.42 : h * 0.46;
    raios(g, w / 2, cy, Math.hypot(w, h), 14, s * 0.35, tema.raio);
    for (let k = 0; k < (alto ? 4 : 7); k++) {
      const n = alto ? 4 : 7;
      const desce = quicar(trecho(s, 0.1 + k * 0.05, 0.45 + k * 0.05));
      bandeirola(g, ((k + 0.5) / n) * w, -70 * u * (1 - desce) - 8 * u, (k % 2 ? 40 : 48) * u, k % 2 ? tema.faixa : tema.escuro, s, mundo);
    }
    // mar e o barco que atravessa
    const linha = h - (alto ? 120 : 62) * u;
    const barco = barcoDe(dados.navio ?? barcoGuardado());
    ondas(g, w, h, linha - 16 * u, 16 * u, 90 * u, s * 60 * u, tema.escuro, 4 * u);
    const bx = -110 * u + trecho(s, 0, 1.55) * (w + 220 * u);
    g.save();
    g.translate(bx, linha + Math.sin(s * 11) * 5 * u);
    g.rotate(Math.sin(s * 8) * 0.06);
    navio(g, 0, 0, (alto ? 150 : 120) * u, barco);
    g.restore();
    ondas(g, w, h, linha + 14 * u, 14 * u, 70 * u, -s * 90 * u, tema.mar, 4 * u);
    // a faixa torta com o número
    const chega = quicar(trecho(s, 0, 0.3));
    const fy = cy - (alto ? 92 : 76) * u;
    g.save();
    g.translate(w / 2 - (1 - chega) * w, fy);
    g.rotate(-0.07);
    poligono(g, [-w * 0.75, -40 * u, w * 0.75, -40 * u, w * 0.75, 40 * u, -w * 0.75, 40 * u], TINTA);
    poligono(g, [-w * 0.75, -32 * u, w * 0.75, -32 * u, w * 0.75, 32 * u, -w * 0.75, 32 * u], tema.faixa);
    texto(g, `FASE ${f ? `${f.mundo}-${f.numero}` : ''}`, 0, 0, 46 * u, { cor: '#fff', max: w * 0.8 });
    g.restore();
    const nome = emLinhas((f?.nome ?? '').toUpperCase(), alto ? 12 : 30);
    nome.forEach((linhaDoNome, k) => {
      const p = trecho(s, 0.18 + k * 0.1, 0.46 + k * 0.1);
      texto(g, linhaDoNome, w / 2, cy - (alto ? 4 : 2) * u + k * 54 * u, 52 * u, { cor: PAPEL, max: w * 0.92, escala: p ? 2.4 - 1.4 * quicar(p) : 0, giro: -0.03 });
    });
    const p = sair(trecho(s, 0.55, 0.8));
    const oy = cy + (alto ? 76 : 60) * u + (nome.length - 1) * 54 * u;
    texto(g, objetivoCurto(f), w / 2, oy + (1 - p) * h * 0.5, 30 * u, { cor: OURO, max: w * 0.92, escala: p ? 1 + Math.sin(s * 9) * 0.03 : 0 });
    g.restore();
    if (abrindo > 0) franja(g, w, barra, dente);
    // o nome do mundo some junto com o resto
    if (abrindo === 0 && alto) texto(g, mundoDaFase(dados.faseId ?? '1-1')?.nome ?? '', w / 2, h - 36 * u, 22 * u, { cor: '#fff', max: w * 0.9 });
  },
};
