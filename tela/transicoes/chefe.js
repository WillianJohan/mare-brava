// ALERTA com o nome do chefe: curta e grossa.
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { OURO, TINTA, caveira, cheio, emLinhas, entrar, pintar, quicar, raios, sair, texto, tranco, trecho } from './pincel.js';

// faixa zebrada correndo
function zebra(g, w, y, alto, u, corre) {
  g.save();
  g.beginPath();
  g.rect(-20, y, w + 40, alto);
  pintar(g, OURO, 5 * u);
  g.clip();
  g.beginPath();
  const passo = 56 * u;
  for (let x = -passo * 2 + (((corre % passo) + passo) % passo); x < w + passo; x += passo) {
    g.moveTo(x, y + alto); g.lineTo(x + alto, y); g.lineTo(x + alto + passo / 2, y); g.lineTo(x + passo / 2, y + alto); g.closePath();
  }
  g.fillStyle = TINTA;
  g.fill();
  g.restore();
}

const nomeDo = (i) => INIMIGOS[typeof i === 'object' && i ? i.tipo : i]?.nome ?? 'O CHEFE';

export const chefe = {
  dura: 1.2, meio: 0.2, abre: 0.95,
  titulo: (d) => `ALERTA: ${nomeDo(d.inimigo)}`,
  desenhar(g, t, { w, h, u }, dados) {
    const fecha = sair(trecho(t, 0, this.meio));
    const abre = entrar(trecho(t, this.abre, this.dura));
    const meio = h / 2;
    const parte = (meio + 4) * fecha * (1 - abre);
    g.save();
    g.beginPath();
    g.rect(-2, -2, w + 4, parte + 2);
    g.rect(-2, h - parte, w + 4, parte + 2);
    g.clip();
    g.translate(tranco(t, this.meio, 12 * u, 0.3), tranco(t, this.meio, 8 * u, 0.3));
    cheio(g, w, h, '#8f1710');
    raios(g, w / 2, meio, Math.hypot(w, h), 16, t * 0.8, '#a92217');
    const alto = h > w;
    const s = t - 0.12;
    caveira(g, w / 2, meio - (alto ? 150 : 92) * u, (alto ? 150 : 86) * u * quicar(trecho(s, 0, 0.22)), 0.3 + Math.abs(Math.sin(t * 16)) * 0.5, '#ffd23f');
    const bate = trecho(s, 0.02, 0.18);
    if (bate > 0) texto(g, 'ALERTA!', w / 2, meio - (alto ? 16 : 12) * u, 82 * u, { cor: Math.floor(t * 8) % 2 ? '#fff' : OURO, max: w * 0.94, escala: 2.5 - 1.5 * entrar(bate), giro: -0.05 });
    emLinhas(nomeDo(dados.inimigo).toUpperCase(), alto ? 12 : 30).forEach((l, k) => {
      const p = sair(trecho(s, 0.14 + k * 0.06, 0.34 + k * 0.06));
      texto(g, l, w / 2 + (1 - p) * w, meio + ((alto ? 66 : 56) + k * 48) * u, 46 * u, { cor: '#fff', max: w * 0.92 });
    });
    zebra(g, w, 18 * u, 40 * u, u, t * 220 * u);
    zebra(g, w, h - 58 * u, 40 * u, u, -t * 220 * u);
    g.restore();
    if (parte > 1 && parte < meio) {
      g.fillStyle = TINTA;
      g.fillRect(0, parte - 4 * u, w, 8 * u);
      g.fillRect(0, h - parte - 4 * u, w, 8 * u);
    }
  },
};
