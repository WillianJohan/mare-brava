// O painel do duelo: vidas, placar dos rivais, nome e vida em cima de cada um, faixa do meio e os avisos.
import { DUELO, escolhendo } from '../../nucleo/duelo.js';
import { corDe, ehCoop, foco, seguido } from '../cena/foco.js';
import { el } from './comum.js';

export const nomeDe = (mundo, id) => mundo.jogadores.find((j) => j.id === id)?.nome || 'Capitão';

// só toca no documento quando o valor muda
function escrever(no, valor) { if (no._texto !== valor) no.textContent = no._texto = valor; }
function mostrar(no, sim) { if (no.hidden === sim) no.hidden = !sim; }
function encher(no, parte) {
  const v = Math.round(Math.max(0, Math.min(1, parte)) * 100) / 100;
  if (no._parte !== v) no.style.transform = `scaleX(${(no._parte = v)})`;
}

function linha(classe, j) {
  const vida = el('i');
  const vidas = el('small');
  const no = el('div', { class: classe, hidden: true }, el('span', {}, el('b', {}, j.nome || 'Capitão'), vidas), el('div', { class: 'vidinha' }, vida));
  no.style.setProperty('--cor', corDe(j.id));
  return { no, vida, vidas };
}

export function criarHudDuelo(naTela = () => null) {
  const placar = el('div', { class: 'placar', hidden: true });
  const vidas = el('b', { class: 'vidas', hidden: true });
  const etiquetas = el('div', { class: 'etiquetas-mar' });
  const faixa = el('div', { id: 'faixa', role: 'status', hidden: true });
  const ponto = { x: 0, y: 0 };
  let linhas = []; // { id, placar, etiqueta }
  let mundoAtual = null;
  let fechando = false;

  function montar(mundo) {
    mundoAtual = mundo;
    fechando = false;
    linhas = (mundo.duelo ? mundo.jogadores : []).map((j) => ({ id: j.id, placar: linha('rival', j), etiqueta: linha('etiqueta', j) }));
    placar.replaceChildren(...linhas.map((l) => l.placar.no));
    etiquetas.replaceChildren(...linhas.map((l) => l.etiqueta.no));
    mostrar(placar, !!mundo.duelo);
    mostrar(vidas, !!mundo.duelo && !ehCoop(mundo));
    mostrar(faixa, false);
  }

  function atualizar(mundo, parada) {
    if (mundo !== mundoAtual) montar(mundo);
    if (!mundo.duelo) return;
    const eu = mundo.jogador;
    const olho = foco(mundo);
    const coop = ehCoop(mundo);
    escrever(vidas, `⛵ ${Math.max(0, eu.vidas)}`);
    for (const l of linhas) {
      const j = mundo.jogadores.find((o) => o.id === l.id);
      if (!j) continue;
      const rival = j !== eu;
      const parte = j.vidaMax ? j.vida / j.vidaMax : 0;
      mostrar(l.placar.no, rival);
      // no coop não há vidas: só se diz quem está no fundo
      escrever(l.placar.vidas, j.saiu ? '🏳️' : coop ? (j.afundado > 0 ? '💀' : '') : j.vidas > 0 ? `⛵${j.vidas}` : '💀');
      encher(l.placar.vida, j.afundado > 0 ? 0 : parte);
      // em cima do navio, só o que está à vista
      let visto = rival && j.afundado <= 0 && Math.abs(j.x - olho.x) < 60 && Math.abs(j.z - olho.z) < 75 && mundo.estado !== 'fim';
      if (visto) {
        const p = naTela(j.x, 5.5 * j.escala, j.z, ponto);
        visto = !!p && p.x > 20 && p.x < innerWidth - 20 && p.y > 20 && p.y < innerHeight - 10;
        if (visto) {
          // a etiqueta não sai pela lateral
          const x = Math.round(Math.max(52, Math.min(innerWidth - 52, p.x)));
          l.etiqueta.no.style.transform = `translate(${x}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
          encher(l.etiqueta.vida, parte);
        }
      }
      mostrar(l.etiqueta.no, visto);
    }
    let recado = '';
    // o mar parou por causa de outra pessoa: diz quem é
    const lista = eu.opcoes.length ? [] : escolhendo(mundo);
    const outros = lista.length ? `${lista.map((j) => j.nome || 'Capitão').join(' e ')} ${lista.length > 1 ? 'estão' : 'está'}` : '';
    if (mundo.estado !== 'fim') {
      if (parada) recado = `O capitão ${parada} saiu um instante…`;
      else if (outros) recado = `⏸ ${outros} escolhendo a carta…`;
      else if (coop) {
        recado = mundo.jogadores.filter((j) => !j.saiu && j.afundado > 0)
          .map((j) => `${j === eu ? 'Volta' : `${j.nome || 'Capitão'} volta`} em ${Math.ceil(j.afundado)}…`).join('\n');
      } else if (eu.vidas <= 0) recado = seguido() ? `Assistindo ${nomeDe(mundo, seguido())}` : '';
      else if (eu.afundado > 0) recado = `Volta em ${Math.ceil(eu.afundado)}…`;
    }
    mostrar(faixa, !!recado);
    escrever(faixa, recado);
    if (recado) faixa.classList.toggle('grande', !parada && !outros && (coop ? eu.afundado > 0 && !recado.includes('\n') : eu.vidas > 0));
  }

  return {
    placar, vidas, etiquetas, faixa, atualizar,
    reagir(e, mundo, avisar) {
      if (mundo !== mundoAtual) montar(mundo);
      const eu = mundo.jogador.id;
      if (e.tipo === 'afundou' && ehCoop(mundo)) {
        if (e.quem === eu) avisar('Você foi ao fundo', 'Já já você volta', 'perigo', 5, 3);
        else avisar(`${nomeDe(mundo, e.quem)} afundou!`, 'Aguente firme', 'perigo', 5, 3);
      } else if (e.tipo === 'afundou') {
        const nome = nomeDe(mundo, e.quem);
        if (e.quem === eu) {
          const causa = e.por ? `${nomeDe(mundo, e.por)} afundou você` : e.motivo === 'minas' ? 'As minas pegaram você' : 'Você foi ao fundo';
          avisar(causa, e.vidas > 0 ? `Restam ${e.vidas} ${e.vidas > 1 ? 'vidas' : 'vida'}` : 'Era a última vida', 'perigo', 5, 3);
        } else if (e.por === eu) avisar(`Você afundou o ${nome}!`, e.vidas > 0 ? '' : 'E ele não volta mais', 'ouro', 5, 3);
        else avisar(e.por ? `${nomeDe(mundo, e.por)} afundou ${nome}` : `${nome} foi ao fundo`, '', '', 3);
      } else if (e.tipo === 'saiu' && e.quem !== eu) avisar(`${nomeDe(mundo, e.quem)} abandonou o navio`, '', '', 4, 3);
    },
    vigiar(mundo, avisar) {
      if (ehCoop(mundo) || fechando || mundo.tempo < DUELO.encolhe[0] || mundo.estado === 'fim') return;
      fechando = true;
      avisar('O anel de minas está fechando!', 'Venha para o meio', 'perigo', 4, 3.5);
    },
    // o que dizer na barra do tesouro
    tesouro(mundo, t) {
      const eu = mundo.jogador;
      const estou = eu.afundado <= 0 && Math.hypot(eu.x - t.x, eu.z - t.z) <= t.raio;
      const parte = `${Math.floor(t.progresso * 100)}%`;
      const meu = t.quem === eu.id;
      let texto = `🏝️ Ilha do Tesouro · ${Math.max(0, Math.ceil(t.resta))} s`;
      if (t.disputa) texto = estou ? '⚔️ Disputa! Tire o rival do círculo' : '⚔️ Disputa pelo tesouro';
      else if (estou) texto = meu || !t.quem || !t.progresso ? `💰 Conquistando o tesouro ${parte}` : `💰 Desfazendo o de ${nomeDe(mundo, t.quem)} ${parte}`;
      else if (t.dentro && t.quem && !meu) texto = `⚠ ${nomeDe(mundo, t.quem)} no tesouro ${parte}`;
      return { texto, estou, cor: t.quem && !meu && t.progresso ? corDe(t.quem) : '' };
    },
  };
}
