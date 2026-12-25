// A apresentação de um navio, igual no porto e na sala: o que ele faz, com que arma começa, os números e os encaixes.
import { CONFIG } from '../../nucleo/config.js';
import { furiaDe } from '../../nucleo/dados/furias.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { NAVIOS, armaValida, armasDe, navioPorId, vagaDaArma } from '../../nucleo/dados/navios.js';
import { casco } from './casco.js';
import { el } from './comum.js';

const maximo = (campo) => Math.max(...NAVIOS.map((n) => n[campo]));
const BARRAS = [['Velocidade', 'velocidade'], ['Vida', 'vida'], ['Manobra', 'giro'], ['Armadura', 'armadura']];

// o navio que está `passo` casas depois deste, dando a volta
export function vizinho(id, passo) {
  const i = Math.max(0, NAVIOS.findIndex((n) => n.id === id));
  return NAVIOS[(i + passo + NAVIOS.length) % NAVIOS.length].id;
}

// `mudar(passo)` troca o navio e `armar(arma)` a arma de largada; quem usa chama `mostrar` com o que ficou valendo
export function criarVitrine({ mudar, armar }) {
  const no = el('div', { class: 'ficha-navio' });
  let aberto = false; // a lista de armas fica no lugar dos números
  let atual = '';

  function mostrar(id, escolhida, extra = null) {
    if (id !== atual) aberto = false;
    atual = id;
    const n = navioPorId(id);
    const arma = moduloPorId(armaValida(n, escolhida));
    const vaga = vagaDaArma(n, arma.id);
    const vagas = n.estagios.flatMap((lista, estagio) => lista.map((v) => ({ ...v, estagio })));
    const altura = Math.round(innerHeight < 700 && innerHeight > innerWidth ? 118 : Math.min(150, Math.max(118, innerHeight * 0.17)));
    const abrir = () => { aberto = !aberto; mostrar(id, arma.id, extra); };
    const numeros = () => el('div', { class: 'detalhes' },
      el('div', { class: 'barrinhas' }, BARRAS.map(([rotulo, campo]) => {
        const cheio = el('i');
        cheio.style.width = `${Math.max(4, (n[campo] / maximo(campo)) * 100)}%`;
        return el('div', {}, el('span', {}, rotulo), el('div', { role: 'meter', 'aria-valuenow': n[campo], 'aria-label': rotulo }, cheio));
      })),
      casco({ largura: Math.round(altura * (0.42 + (n.largura / n.comprimento) * 0.45)), altura, bolinha: 23, cor: n.cor, vagas }, (v) => (
        el('span', { class: v.estagio ? 'depois' : 'ja', title: v.estagio ? `Abre no nível ${CONFIG.estagios[v.estagio - 1]}` : v.tipo }, v.id === vaga ? arma.icone : ''))));
    const arsenal = () => {
      const lista = el('div', { class: 'arsenal', role: 'group', 'aria-label': 'Arma inicial' }, armasDe(n).map((m) => (
        el('button', { type: 'button', class: `tipo-${m.encaixe}`, 'aria-label': m.nome, 'aria-pressed': String(m === arma), ao: () => armar(m.id) }, m.icone))));
      lista.style.minHeight = `${altura}px`;
      return lista;
    };
    no.replaceChildren(
      el('div', { class: 'seletor' },
        el('button', { type: 'button', class: 'redondo', 'aria-label': 'Navio anterior', ao: () => mudar(-1) }, '‹'),
        el('div', {}, el('h2', {}, n.nome), el('small', {}, `${n.icone} ${n.classe}`),
          el('div', { class: 'pontos' }, NAVIOS.map((m) => el('i', m === n ? { class: 'atual' } : {})))),
        el('button', { type: 'button', class: 'redondo', 'aria-label': 'Próximo navio', ao: () => mudar(1) }, '›')),
      el('p', { class: 'texto-navio' }, n.texto),
      el('p', { class: 'linha-furia' }, el('b', {}, `${furiaDe(id).icone} ${furiaDe(id).nome}`), ` ${furiaDe(id).texto}`),
      el('button', { type: 'button', class: `arma-inicial tipo-${arma.encaixe}`, 'aria-expanded': String(aberto), ao: abrir },
        el('span', { class: 'figura' }, arma.icone),
        el('span', { class: 'corpo' }, el('b', {}, arma.nome), el('span', {}, arma.texto)),
        el('em', {}, aberto ? 'Feito' : 'Trocar arma')),
      aberto ? arsenal() : numeros(),
      ...(extra ? [extra] : []));
  }
  return { no, mostrar };
}

// arrastar o dedo para o lado também troca de navio
export function arrastarTroca(no, mudar) {
  let inicio = null;
  no.addEventListener('pointerdown', (e) => { inicio = { x: e.clientX, y: e.clientY }; });
  no.addEventListener('pointerup', (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - inicio.y) * 1.5) mudar(dx < 0 ? 1 : -1);
    inicio = null;
  });
}
