// Transições que tomam a tela toda, num canvas por cima de tudo. Cada uma é um arquivo com { dura, meio, abre, desenhar }:
// entre `meio` e `abre` o desenho cobre 100% da tela, e é aí que o jogo troca por baixo (noMeio).
import { barco } from './barco.js';
import { chefe } from './chefe.js';
import { derrota } from './derrota.js';
import { fase } from './fase.js';
import { mapa } from './mapa.js';
import { mundo } from './mundo.js';
import { reduzida } from './reduzida.js';
import { simples } from './simples.js';
import { criarPassagem } from './tempo.js';
import { vitoria } from './vitoria.js';

export const FICHAS = { fase, vitoria, derrota, mapa, mundo, barco, chefe, simples };

// o que encosta no navegador fica aqui; os testes trocam por um de mentira
export function telaDoNavegador() {
  let canvas = null;
  return {
    reduzido: () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    escondida: () => !!globalThis.document?.hidden,
    quadro: (fn) => requestAnimationFrame(fn),
    abrir(aoToque) {
      canvas = document.createElement('canvas');
      canvas.className = 'transicao';
      canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); aoToque(); });
      document.body.append(canvas);
      const g = canvas.getContext('2d');
      const medida = { w: 0, h: 0, u: 1 };
      return {
        g,
        medir() {
          const w = canvas.clientWidth || innerWidth;
          const h = canvas.clientHeight || innerHeight;
          const dpr = Math.min(2, devicePixelRatio || 1);
          if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
          }
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.clearRect(0, 0, w, h);
          medida.w = w;
          medida.h = h;
          // o desenho é feito para 390 de lado menor
          medida.u = Math.min(w, h) / 390;
          return medida;
        },
        fechar() { canvas.remove(); canvas = null; },
      };
    },
  };
}

export function criarTransicoes({ som, tela = telaDoNavegador() } = {}) {
  let atual = null;
  let fila = Promise.resolve();
  let naFila = 0;

  function rodar(tipo, dados, noMeio) {
    const inteira = FICHAS[tipo] ?? simples;
    const ficha = tela.reduzido() ? reduzida(inteira) : inteira;
    return new Promise((ok, erro) => {
      const passagem = criarPassagem(ficha, noMeio);
      let palco = null;
      let antes = null;
      const acabar = (falha = passagem.falha()) => {
        atual = null;
        palco?.fechar();
        if (falha) erro(falha); else ok();
      };
      // sem desenho não há o que cobrir: troca o jogo do mesmo jeito
      const desistir = (e) => {
        console.error(e);
        passagem.chamar();
        acabar();
      };
      // aba escondida não desenha quadro: o jogo não pode ficar esperando
      if (tela.escondida()) { passagem.chamar(); acabar(); return; }
      try {
        palco = tela.abrir(() => passagem.pular());
        atual = passagem;
        som?.tocar({ tipo: 'ui', nome: `transicao-${FICHAS[tipo] ? tipo : 'simples'}` });
      } catch (e) { desistir(e); return; }
      const cena = {};
      const quadro = (agora) => {
        const dt = antes === null ? 0 : Math.min(0.1, Math.max(0, agora - antes) / 1000);
        antes = agora;
        const { t, fim } = passagem.quadro(dt);
        if (fim) { acabar(); return; }
        try {
          const m = palco.medir();
          ficha.desenhar(palco.g, t, m, dados ?? {}, cena);
        } catch (e) { desistir(e); return; }
        tela.quadro(quadro);
      };
      tela.quadro(quadro);
    });
  }

  return {
    ativa: () => !!atual || naFila > 0,
    passar(tipo, dados, noMeio) {
      // pedido de dentro do noMeio, com a tela já tampada: troca ali mesmo (esperar a vez travaria as duas)
      if (atual?.esperandoMeio()) return Promise.resolve().then(noMeio);
      naFila++;
      const vez = fila.then(() => { naFila--; return rodar(tipo, dados, noMeio); });
      fila = vez.catch(() => {});
      return vez;
    },
  };
}
