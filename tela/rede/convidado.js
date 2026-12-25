// O mundo de quem entrou na sala: mostra os outros um pouco atrasados (para interpolar) e prevê o próprio navio.
import { segurarNoTabuleiro } from '../../nucleo/campanha/tabuleiro.js';
import { escolhendo, lemeDe } from '../../nucleo/duelo.js';
import { passoJogador } from '../../nucleo/jogador.js';
import { VOLTA, diferenca } from '../../nucleo/geometria.js';
import { criarReceptor } from './retrato.js';

export const ATRASO = 0.12;
const CORTE = 8; // erro, em metros, que já não se corrige suave
const FILA = 30;

export function criarConvidado(mundo, eu) {
  const receptor = criarReceptor(mundo, eu);
  const j = mundo.jogadores.find((o) => o.id === eu);
  const fila = [];
  let relogio = 0; // tempo que este aparelho já jogou
  let desvio = null; // relógio do anfitrião menos o daqui
  let mostrado = 0;
  let historia = []; // por onde o navio previsto andou
  const envios = new Map(); // número do direcional -> quando saiu
  const sobra = { x: 0, z: 0, rumo: 0, vx: 0, vz: 0 }; // correção ainda por aplicar
  let loteFeito = -1;
  let lote = 0;

  // passoJogador sem minas: quem decide dano e naufrágio é o anfitrião
  const falso = { jogador: j, ilhas: mundo.ilhas, get perigos() { return mundo.perigos; }, config: { jogador: mundo.config.jogador, mapa: { raio: Infinity, avisoMinas: 1 } }, perigoMinas: 0 };

  function cortar(d) {
    for (const c of ['x', 'z', 'rumo', 'vel', 'vx', 'vz', 'curva']) j[c] = d[c];
    for (const c in sobra) sobra[c] = 0;
    historia = [];
  }

  // o retrato mostra o navio como ele estava aqui em `quando`; a diferença é o que corrigir
  function corrigir(d, [n, ha]) {
    const saiu = envios.get(n);
    if (saiu === undefined) return;
    const quando = saiu + ha;
    for (const k of envios.keys()) if (k < n) envios.delete(k);
    const depois = historia.findIndex((h) => h.l >= quando);
    if (depois < 0 || (depois === 0 && historia[0].l > quando + 0.05)) return;
    const b = historia[depois];
    const a = historia[Math.max(0, depois - 1)];
    const k = b.l > a.l ? Math.max(0, Math.min(1, (quando - a.l) / (b.l - a.l))) : 1;
    const era = (c) => a[c] + (b[c] - a[c]) * k;
    const erro = { x: d.x - era('x'), z: d.z - era('z') };
    if (Math.hypot(erro.x, erro.z) > CORTE) { cortar(d); return; }
    const parte = 0.25;
    const novo = { x: erro.x * parte, z: erro.z * parte, rumo: diferenca(b.rumo, d.rumo) * parte, vx: (d.vx - era('vx')) * parte, vz: (d.vz - era('vz')) * parte };
    // a história já conta como corrigida, para o mesmo erro não entrar duas vezes
    for (const h of historia) for (const c in novo) h[c] += novo[c];
    for (const c in novo) sobra[c] += novo[c];
  }

  function aplicar(q) {
    const afundado = j.afundado > 0;
    const opcoes = j.opcoes;
    const eventos = receptor.aplicar(q);
    const d = q.navios.get(eu);
    // voltou ao mar (ou acabou de afundar): vai direto para onde o anfitrião diz
    if (d && (d.afundado > 0 || afundado)) cortar(d);
    if (q.r.l <= loteFeito) j.opcoes = [];
    else if (q.r.o) { j.opcoes = q.r.o; lote = q.r.l; } else j.opcoes = opcoes;
    mundo.eventos.push(...eventos);
    if (mundo.eventos.length > 300) mundo.eventos.splice(0, mundo.eventos.length - 300);
  }

  return {
    get lote() { return lote; },
    // o direcional de número `n` acabou de ser mandado
    enviou(n) {
      envios.set(n, relogio);
      if (envios.size > 120) envios.delete(envios.keys().next().value);
    },
    receber(r) {
      const q = receptor.preparar(r);
      const amostra = r.s - relogio;
      if (desvio === null || Math.abs(amostra - desvio) > 0.5) desvio = amostra;
      else desvio += (amostra - desvio) * (amostra > desvio ? 0.2 : 0.03);
      const d = q.navios.get(eu);
      if (d) {
        j.vento = d.vento;
        j.lento = d.lento;
        if (r.a && !(d.afundado > 0) && !(j.afundado > 0)) corrigir(d, r.a);
      }
      fila.push(q);
      // aba parada por um tempo: os retratos entram em ordem mesmo sem o relógio andar
      while (fila.length > FILA) aplicar(fila.shift());
    },
    passo(entrada, dt) {
      relogio += dt;
      if (desvio === null) return;
      mostrado = Math.max(Math.min(mostrado + dt, relogio + desvio - ATRASO + 0.05), relogio + desvio - ATRASO);
      while (fila.length && fila[0].s <= mostrado) aplicar(fila.shift());
      if (!receptor.base || mundo.estado === 'fim') return;

      // alguém com as cartas abertas: o mar está parado lá, então aqui também
      const parado = escolhendo(mundo).length > 0;
      if (j.afundado <= 0 && !j.saiu) {
        if (!parado) passoJogador(falso, lemeDe(j, entrada), dt);
        if (mundo.fase?.id === 'mapa') segurarNoTabuleiro(j, mundo.fase.limite);
        const f = Math.min(1, dt * 10);
        for (const c in sobra) {
          const parte = sobra[c] * f;
          j[c] += parte;
          sobra[c] -= parte;
        }
        j.rumo = ((((j.rumo + Math.PI) % VOLTA) + VOLTA) % VOLTA) - Math.PI;
        historia.push({ l: relogio, x: j.x + sobra.x, z: j.z + sobra.z, rumo: j.rumo + sobra.rumo, vx: j.vx + sobra.vx, vz: j.vz + sobra.vz });
        if (historia.length > 180) historia.shift();
        const { raio, avisoMinas } = mundo.config.mapa;
        j.perigoMinas = Math.max(0, Math.min(1, (Math.hypot(j.x, j.z) + j.largura / 2 - (raio - avisoMinas)) / avisoMinas));
      }
      if (j.opcoes.length) j.prazo = Math.max(0, j.prazo - dt);

      if (!parado) receptor.avancar(dt);
      const prox = fila[0];
      if (prox) receptor.interpolar(prox, Math.max(0, Math.min(1, (mostrado - receptor.base.s) / (prox.s - receptor.base.s || 1))));
      else mundo.tempo = receptor.base.r.t + (parado ? 0 : 1) * Math.min(0.1, Math.max(0, mostrado - receptor.base.s));
    },
    // limpa as cartas na hora; devolve o lote para o anfitrião conferir
    escolheu() {
      loteFeito = lote;
      j.opcoes = [];
      return lote;
    },
  };
}
