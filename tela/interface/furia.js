// O botão da Fúria, no canto de baixo: enche o anel, pulsa quando pronto e solta no primeiro encostar do dedo.
import { furiaDe } from '../../nucleo/dados/furias.js';
import { guardar, ler } from '../memoria.js';
import { el } from './comum.js';

export function criarBotaoFuria(soltar) {
  const icone = el('b');
  const botao = el('button', { type: 'button', id: 'furia', 'aria-label': 'Soltar a Fúria' }, icone, el('small', {}, 'FÚRIA'));
  const dica = el('p', { id: 'furia-dica', role: 'status', hidden: true }, 'Toque para soltar a Fúria!');
  const vinheta = el('div', { class: 'vinheta furia' });
  // no toque, sem esperar o `click`: com outro dedo pilotando o iPhone não o dá
  botao.addEventListener('pointerdown', (e) => { e.preventDefault(); soltar(); });
  botao.addEventListener('click', (e) => { if (e.detail === 0) soltar(); botao.blur(); });
  let navio = '';
  let carga = -1;
  let pronta = null;
  let resta = 0;

  return {
    nos: [vinheta, botao, dica],
    botao,
    recomecar() { carga = -1; pronta = null; resta = 0; dica.hidden = true; },
    atualizar(mundo, dt) {
      const j = mundo.jogador;
      const f = j.furia;
      if (navio !== j.furiaDe) {
        navio = j.furiaDe;
        icone.textContent = furiaDe(navio)?.icone ?? '';
      }
      const sumir = !j.furiaDe || mundo.estado === 'fim' || j.afundado > 0;
      if (botao.hidden !== sumir) botao.hidden = sumir;
      const agora = f.t >= 0 ? 0 : Math.floor(f.carga * 100);
      if (agora !== carga) {
        carga = agora;
        botao.style.setProperty('--carga', `${agora}%`);
      }
      const cheia = f.carga >= 1 && f.t < 0;
      if (cheia !== pronta) {
        pronta = cheia;
        botao.classList.toggle('pronta', cheia);
        botao.setAttribute('aria-disabled', String(!cheia));
      }
      if (resta > 0 && ((resta -= dt) <= 0 || !cheia)) resta = 0;
      const calada = sumir || !resta;
      if (dica.hidden !== calada) dica.hidden = calada;
    },
    reagir(e, mundo) {
      if (e.quem && e.quem !== mundo.jogador.id) return;
      // a dica vale até a pessoa soltar a primeira
      if (e.tipo === 'furia-pronta' && !ler('furia', false)) resta = 6;
      else if (e.tipo === 'furia') {
        guardar('furia', true);
        resta = 0;
        vinheta.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
      }
    },
  };
}
