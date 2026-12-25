// Tudo que aparece por cima do mar durante a partida. Só toca no documento quando o valor muda.
import { maiorPresa } from '../../nucleo/boca.js';
import { CONFIG } from '../../nucleo/config.js';
import { ROTEIRO } from '../../nucleo/dados/roteiro.js';
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { NIVEL_FINAL, formaDe } from '../../nucleo/dados/arvores.js';
import { xpParaSubir } from '../../nucleo/progresso.js';
import { LUGAR, cascoDoNavio } from './carga.js';
import { el, relogio } from './comum.js';
import { criarBotaoFuria } from './furia.js';
import { DUELO } from '../../nucleo/duelo.js';
import { PESSOAIS, alheio, corDe, ehCoop, foco } from '../cena/foco.js';
import { criarHudDuelo, nomeDe } from './duelo.js';

// o versus tem relógio, marcos e tesouro próprios; o coop segue os do solo
const versus = (mundo) => !!mundo.duelo && !ehCoop(mundo);
// horários do roteiro, como no GDD
const MARCOS = [...ROTEIRO.elites.map((e) => [e.t, 'elite']), ...ROTEIRO.chefes.map((c) => [c.t, 'chefe'])];

export function criarPainel(acoes) {
  const raiz = document.getElementById('painel');
  const vida = el('i');
  const textoVida = el('span');
  const barraVida = el('div', { class: 'barra vida' }, vida, textoVida);
  const xp = el('i');
  const nivel = el('b', { class: 'selo' });
  const tempo = el('b');
  const corrido = el('i');
  const marcos = MARCOS.map(([s, tipo]) => {
    const m = el('em', { class: `marco ${tipo}` }, tipo === 'chefe' ? '☠' : '');
    m.style.left = `${Math.min(100, (s / CONFIG.partida.duracao) * 100)}%`;
    return m;
  });
  const marcosDuelo = [...DUELO.chefes.map((c) => [c.t, 'chefe']), ...DUELO.encolhe.map((t) => [t, 'mina'])].sort((a, b) => a[0] - b[0]);
  const pontosDuelo = marcosDuelo.map(([s, tipo]) => {
    const m = el('em', { class: `marco ${tipo}` }, tipo === 'chefe' ? '☠' : '');
    m.style.left = `${Math.min(100, (s / DUELO.encolhe[1]) * 100)}%`;
    return m;
  });
  const duelo = criarHudDuelo(acoes.naTela);
  const furia = criarBotaoFuria(() => acoes.furia());
  const abates = el('b');
  const botaoSom = el('button', { type: 'button', class: 'redondo', ao: () => { acoes.som.alternar(); somMudou(); botaoSom.blur(); } });
  const botaoPausa = el('button', { type: 'button', class: 'redondo pausa', 'aria-label': 'Pausar', ao: () => { botaoPausa.blur(); acoes.pausar(); } });
  const encaixes = el('div', { class: 'encaixes' });
  const chefeNome = el('span');
  const chefeVida = el('i');
  const chefe = el('div', { class: 'barra chefe', hidden: true }, chefeVida, chefeNome);
  const aviso = el('div', { id: 'aviso', role: 'status' });
  // onda gigante: ocupa o lugar do aviso enquanto vem
  const ondaSeta = el('i', { 'aria-hidden': 'true' }, '➤');
  const ondaDica = el('small');
  const onda = el('div', { id: 'onda', role: 'alert', hidden: true }, ondaSeta, el('span', {}, el('b', {}, 'Onda gigante!'), ondaDica));
  const tesouroCheio = el('i');
  const tesouroTexto = el('span');
  const tesouro = el('div', { id: 'tesouro', class: 'barra', hidden: true }, tesouroCheio, tesouroTexto);
  const avisos = el('div', { class: 'avisos' }, onda, aviso, tesouro);
  const minas = el('div', { id: 'minas', hidden: true }, el('b', {}, 'MINAS! Volte!'));
  const vinhetaMinas = el('div', { class: 'vinheta minas' });
  const vinhetaDano = el('div', { class: 'vinheta dano' });
  const vinhetaFraco = el('div', { class: 'vinheta fraco', hidden: true });
  const manche = el('i');
  const direcional = el('div', { id: 'direcional', hidden: true }, manche);
  const setas = [0, 1, 2, 3, 4, 5].map(() => {
    const ponta = el('i');
    const icone = el('b');
    return { no: el('div', { class: 'seta', hidden: true }, ponta, icone), ponta, icone };
  });
  const carga = el('div', { class: 'carga' }, encaixes);
  const hud = el('div', { class: 'hud' },
    el('div', { class: 'barras' }, barraVida, el('div', { class: 'linha-xp' }, nivel, el('div', { class: 'barra xp' }, xp))),
    el('div', { class: 'botoes' }, botaoSom, botaoPausa),
    el('div', { class: 'tempo' }, tempo, el('div', { class: 'trilho' }, corrido, marcos)),
    el('div', { class: 'abates' }, duelo.vidas, '💀 ', abates),
    carga, duelo.placar,
    chefe, avisos);
  raiz.replaceChildren(vinhetaMinas, vinhetaFraco, vinhetaDano, duelo.etiquetas, hud, duelo.faixa, minas, ...setas.map((s) => s.no), direcional, ...furia.nos);
  raiz.hidden = true;

  function somMudou() {
    const sim = acoes.som.ligado();
    botaoSom.textContent = sim ? '🔊' : '🔇';
    botaoSom.setAttribute('aria-label', sim ? 'Desligar o som' : 'Ligar o som');
  }
  somMudou();

  const escrito = new Map();
  const mudou = (chave, valor) => {
    if (escrito.get(chave) === valor) return false;
    escrito.set(chave, valor);
    return true;
  };
  const texto = (no, valor) => { if (mudou(no, valor)) no.textContent = valor; };
  const encher = (no, parte) => {
    const v = Math.round(Math.max(0, Math.min(1, parte)) * 500) / 500;
    if (mudou(no, v)) no.style.transform = `scaleX(${v})`;
  };
  const esconder = (no, sim) => { if (mudou(no, sim)) no.hidden = sim; };

  let mundoAtual = null;
  let resta = 0; // segundos que o aviso ainda fica
  let peso = 0;
  let atual = null; // o aviso na tela, para poder voltar
  let guardado = null; // aviso importante interrompido pelo retorno da onda
  let ultimoDano = -1;
  let contouDaBoca = null;
  let climaAntes = '';
  const ondasResolvidas = new Set();

  function avisar(titulo, detalhe = '', classe = '', prioridade = 1, duracao = 2.6) {
    if (resta > 0 && prioridade < peso) return;
    peso = prioridade;
    resta = duracao;
    atual = [titulo, detalhe, classe, prioridade, duracao];
    aviso.replaceChildren(el('b', {}, titulo), detalhe ? el('small', {}, detalhe) : '');
    aviso.className = `visivel ${classe}`;
  }

  function encaixar(j) {
    const chave = `${j.navio}${j.encaixes.map((e) => `${e.id}:${e.modulo?.id}:${e.modulo?.nivel}:${e.modulo?.evoluido}:${e.modulo?.ramo}`).join()}`;
    if (mudou('carga', chave)) encaixes.replaceChildren(cascoDoNavio(j, { altura: innerHeight < 500 ? 96 : 112, bolinha: 25 }));
  }

  const vista = { x: 0, y: 0 };
  function apontar(mundo) {
    const alvos = [];
    for (const c of mundo.inimigos) if (c.chefe || c.premio) alvos.push({ p: c, icone: c.chefe ? '☠️' : '🎯', tipo: 'chefe' });
    const olho = foco(mundo);
    if (mundo.duelo) {
      const icone = ehCoop(mundo) ? '🤝' : '⚔️';
      for (const r of mundo.jogadores) if (r !== mundo.jogador && r !== olho && r.afundado <= 0) alvos.push({ p: r, icone, tipo: 'rival', cor: corDe(r.id) });
    }
    if (mundo.tesouro?.estado === 'ativa') alvos.push({ p: mundo.tesouro, icone: '💰', tipo: 'tesouro' });
    for (const item of mundo.coletaveis) if (item.tipo === 'bau' && alvos.length < setas.length) alvos.push({ p: item, icone: '🎁', tipo: 'bau' });
    const largura = innerWidth;
    const altura = innerHeight;
    // fim dos números, sem contar os avisos; deitado, a coluna da carga não conta
    const deitado = altura <= 500 && largura > altura;
    const fileira = chefe.hidden ? tempo.parentNode : chefe;
    const topo = hud.offsetTop + (deitado ? fileira.offsetTop + fileira.offsetHeight + 9 : avisos.offsetTop);
    const postas = [];
    // o que passa por cima das setas: a que cairia atrás vai para o lado
    const caixa = (no, pai) => ({ e: hud.offsetLeft + (pai?.offsetLeft ?? 0) + no.offsetLeft, c: hud.offsetTop + (pai?.offsetTop ?? 0) + no.offsetTop, l: no.offsetWidth, a: no.offsetHeight });
    const caixas = [onda, aviso, tesouro].filter((no) => !no.hidden && no.offsetWidth && (no !== aviso || no.classList.contains('visivel'))).map((no) => caixa(no, avisos));
    if (deitado) caixas.unshift(caixa(encaixes));
    const b = furia.botao;
    if (!b.hidden) caixas.push({ e: b.offsetLeft, c: b.offsetTop, l: b.offsetWidth, a: b.offsetHeight });
    setas.forEach((seta, k) => {
      const alvo = alvos[k];
      const n = alvo && acoes.naVista(alvo.p.x, alvo.p.z, vista);
      const fora = !!n && (Math.abs(n.x) > 0.96 || Math.abs(n.y) > 0.96);
      esconder(seta.no, !fora);
      if (!fora) return;
      const vx = (n.x * largura) / 2;
      const vy = (-n.y * altura) / 2;
      // a borda de cima fica logo abaixo dos números
      const limiteY = vy < 0 ? Math.max(40, altura / 2 - topo - 24) : altura / 2 - 44;
      const escala = Math.min(1, (largura / 2 - 32) / (Math.abs(vx) || 1), limiteY / (Math.abs(vy) || 1));
      let x = Math.round(largura / 2 + vx * escala);
      let y = Math.round(altura / 2 + vy * escala);
      for (const q of caixas) {
        if (x < q.e - 24 || x > q.e + q.l + 24 || y < q.c - 24 || y > q.c + q.a + 24) continue;
        const lado = x < largura / 2 ? q.e - 26 : q.e + q.l + 26;
        if (lado >= 24 && lado <= largura - 24) x = Math.round(lado);
        else y = Math.round(q.c + q.a + 26 > altura - 24 ? q.c - 26 : q.c + q.a + 26);
      }
      // duas setas na mesma direção não se cobrem
      while (postas.some((p) => Math.abs(p.x - x) < 44 && Math.abs(p.y - y) < 44)) y += 46;
      postas.push({ x, y });
      seta.no.style.transform = `translate(${x}px, ${y}px)`;
      seta.ponta.style.transform = `rotate(${Math.atan2(vy, vx).toFixed(2)}rad)`;
      if (mudou(seta.icone, alvo.icone)) seta.icone.textContent = alvo.icone;
      if (seta.no.dataset.tipo !== alvo.tipo) seta.no.dataset.tipo = alvo.tipo;
      if (alvo.cor && mudou(seta.ponta, alvo.cor)) seta.no.style.setProperty('--cor', alvo.cor);
    });
  }

  // a onda que ainda pode pegar o navio: parada crescendo, ou vindo e sem ter passado
  function ondaVindo(mundo) {
    if (mundo.estado === 'fim') return null;
    const j = mundo.jogador;
    return (mundo.ondas ?? []).find((o) => {
      if (ondasResolvidas.has(o.id)) return false;
      const fx = Math.cos(o.rumo);
      const fz = Math.sin(o.rumo);
      const dx = j.x - o.x;
      const dz = j.z - o.z;
      const falta = dx * fx + dz * fz;
      return falta > -2 && falta < 110 && Math.abs(dz * fx - dx * fz) < o.comprimento / 2 + 8;
    });
  }

  function vigiarMar(mundo) {
    const o = ondaVindo(mundo);
    esconder(onda, !o);
    if (mudou('com-onda', !!o)) avisos.classList.toggle('com-onda', !!o);
    if (o) {
      // a câmera não gira: +x é a direita e +z é para baixo; a seta aponta de onde a onda vem
      const de = o.rumo + Math.PI;
      ondaSeta.style.transform = `rotate(${de.toFixed(2)}rad)`;
      // proa ou popa até 40 graus passa por cima
      const alinhado = Math.abs(Math.cos(mundo.jogador.rumo - o.rumo)) >= Math.cos((40 * Math.PI) / 180);
      if (mudou('alinhado', alinhado)) onda.classList.toggle('alinhado', alinhado);
      texto(ondaDica, alinhado ? 'Isso! Segure o rumo' : 'Vire a proa para ela');
    }

    const clima = mundo.clima?.tipo ?? '';
    if (clima !== climaAntes) {
      if (clima === 'tempestade') avisar('Tempestade!', 'Fuja dos círculos: cai raio', 'chuva', 2);
      else if (clima === 'chuva' && !mundo.fase && climaAntes !== 'tempestade') avisar('Começou a chover', 'Lá vem água, marujo', 'chuva', 1);
      climaAntes = clima;
    }

    const t = mundo.estado !== 'fim' && mundo.tesouro?.estado === 'ativa' ? mundo.tesouro : null;
    esconder(tesouro, !t);
    if (!t) return;
    const disputado = versus(mundo) ? duelo.tesouro(mundo, t) : null;
    const dentro = disputado ? disputado.estou : !!t.dentro;
    if (mudou('dentro', dentro)) tesouro.classList.toggle('dentro', dentro);
    if (mudou('cor-tesouro', disputado?.cor ?? '')) tesouroCheio.style.background = disputado?.cor ?? '';
    encher(tesouroCheio, t.progresso);
    texto(tesouroTexto, disputado ? disputado.texto : t.dentro ? `💰 Conquistando o tesouro ${Math.floor(t.progresso * 100)}%` : `🏝️ Ilha do Tesouro · ${Math.max(0, Math.ceil(t.resta))} s`);
  }

  function recomecar(mundo) {
    mundoAtual = mundo;
    resta = 0;
    furia.recomecar();
    guardado = null;
    ultimoDano = -1;
    climaAntes = '';
    ondasResolvidas.clear();
    aviso.className = '';
    somMudou();
    escrito.delete('marcos');
    corrido.parentNode.replaceChildren(corrido, ...(versus(mundo) ? pontosDuelo : marcos));
    botaoPausa.classList.toggle('menu', !!mundo.duelo);
    botaoPausa.setAttribute('aria-label', mundo.duelo ? 'Menu' : 'Pausar');
    hud.classList.toggle('no-duelo', !!mundo.duelo);
  }

  return {
    mostrar(sim) { raiz.hidden = !sim; },
    somMudou,
    atualizar(mundo, dt, dedo, parado, parada) {
      if (mundo !== mundoAtual) recomecar(mundo);
      esconder(direcional, !dedo);
      if (dedo) {
        direcional.style.transform = `translate(${dedo.origem.x}px, ${dedo.origem.y}px)`;
        const dx = dedo.atual.x - dedo.origem.x;
        const dy = dedo.atual.y - dedo.origem.y;
        const f = Math.min(1, dedo.alcance / (Math.hypot(dx, dy) || 1));
        manche.style.transform = `translate(${dx * f}px, ${dy * f}px)`;
      }
      if (raiz.hidden) return;
      const j = mundo.jogador;
      const parte = j.vida / j.vidaMax;
      encher(vida, parte);
      texto(textoVida, `❤ ${Math.ceil(Math.max(0, j.vida))} / ${j.vidaMax}`);
      const fraco = parte < 0.3 && mundo.estado !== 'fim';
      if (mudou('fraco', fraco)) barraVida.classList.toggle('critica', fraco);
      esconder(vinhetaFraco, !fraco);
      encher(xp, mundo.xp / xpParaSubir(mundo.config, mundo.nivel));
      texto(nivel, String(mundo.nivel));
      texto(tempo, relogio(mundo.tempo));
      encher(corrido, mundo.tempo / (versus(mundo) ? DUELO.encolhe[1] : mundo.config.partida.duracao));
      const passados = (versus(mundo) ? marcosDuelo : MARCOS).filter(([s]) => mundo.tempo >= s).length;
      if (mudou('marcos', passados)) (versus(mundo) ? pontosDuelo : marcos).forEach((m, i) => m.classList.toggle('passado', i < passados));
      texto(abates, String(mundo.abates));
      encaixar(j);
      furia.atualizar(mundo, parado ? 0 : dt);
      // com dois chefes, a barra é do mais próximo
      let c = null;
      for (const i of mundo.inimigos) if (i.chefe && (!c || Math.hypot(i.x - j.x, i.z - j.z) < Math.hypot(c.x - j.x, c.z - j.z))) c = i;
      esconder(chefe, !c);
      if (c) {
        texto(chefeNome, `☠ ${INIMIGOS[c.tipo].nome}`);
        encher(chefeVida, c.vida / c.vidaMax);
      }
      const perigo = mundo.estado === 'fim' ? 0 : Math.round(mundo.perigoMinas * 10) / 10;
      if (mudou('perigo', perigo)) vinhetaMinas.style.opacity = perigo ? 0.35 + perigo * 0.65 : 0;
      esconder(minas, !perigo);
      duelo.atualizar(mundo, parada);
      if (mundo.duelo) duelo.vigiar(mundo, avisar);
      vigiarMar(mundo);
      if (contouDaBoca !== mundo && mundo.tempo > 5) {
        contouDaBoca = mundo;
        if (mundo.tempo < 20) avisar('Vá de proa! 😋', 'Seu navio engole os bichos pequenos', 'ouro', 1, 3.4);
      }
      apontar(mundo);
      // debaixo do alerta de onda o aviso espera a vez
      if (!parado && onda.hidden && resta > 0 && (resta -= dt) <= 0) {
        aviso.className = '';
        if (guardado) avisar(...guardado);
        guardado = null;
      }
    },
    reagir(e, mundo) {
      if (mundo.duelo) {
        if (PESSOAIS.has(e.tipo) && alheio(e, mundo)) return;
        duelo.reagir(e, mundo, avisar);
        const quem = versus(mundo) && e.tipo === 'tesouro-conquistado' ? mundo.tesouro?.quem : 0;
        if (quem && quem !== mundo.jogador.id) return avisar(`${nomeDe(mundo, quem)} levou o tesouro`, 'Vá atrás do saque', 'perigo', 3);
      }
      furia.reagir(e, mundo);
      const nome = () => INIMIGOS[e.inimigo]?.nome ?? 'Inimigo';
      if (e.tipo === 'onda') avisar(e.texto);
      else if (e.tipo === 'elite-chegou') avisar('Elite à vista!', nome(), 'perigo', 2);
      else if (e.tipo === 'chefe-chegou') avisar(`${nome()}!`, e.final ? 'O último chefe! Afunde e vença' : 'O chefe chegou', 'perigo', 4);
      else if (e.tipo === 'chefe-morto') avisar(`${nome()} afundou!`, '', 'ouro', 3);
      else if (e.tipo === 'mare') avisar(ROTEIRO.mares[e.mare].nome, ROTEIRO.mares[e.mare].texto, e.mare === 'frenesi' ? 'perigo' : 'ouro', 3, 3);
      else if (e.tipo === 'mare-fugiu') avisar('O marcado fugiu!', '', '', 2);
      else if (e.tipo === 'instalou') { if (e.nova && !alheio(e, mundo)) avisar(`${moduloPorId(e.id).nome} ${LUGAR[moduloPorId(e.id).encaixe]}!`, '', 'ouro', 2, 1.8); }
      else if (e.tipo === 'evolucao') avisar(formaDe({ id: e.id, ramo: e.ramo, evoluido: !e.ramo || e.nivel === NIVEL_FINAL }).nome, e.ramo && e.nivel < NIVEL_FINAL ? 'A arma mudou!' : 'Arma evoluída!', 'ouro', 3);
      else if (e.tipo === 'coral') avisar('O coral segurou!', '', 'ouro', 2, 1.8);
      else if (e.tipo === 'tesouro-surgiu') avisar('Ilha do Tesouro à vista!', 'Siga a seta e fique no círculo', 'ouro', 3, 3);
      else if (e.tipo === 'tesouro-conquistado') avisar('Tesouro conquistado!', 'Os cofres estão cheios, capitão', 'ouro', 3);
      else if (e.tipo === 'tesouro-perdido') avisar('O tesouro se foi', 'A maré levou o ouro', '', 2);
      else if (e.tipo === 'onda-surfada' || e.tipo === 'onda-bateu') {
        for (const o of mundo.ondas ?? []) {
          if (Math.abs((mundo.jogador.x - o.x) * Math.cos(o.rumo) + (mundo.jogador.z - o.z) * Math.sin(o.rumo)) < 10) ondasResolvidas.add(o.id);
        }
        // o retorno é do que acabou de acontecer: passa na frente, e o que era importante volta depois
        if (resta > 0 && peso >= 2) guardado = atual;
        resta = 0;
        if (e.tipo === 'onda-surfada') avisar('Surfou! 🏄', '', 'mar', 1, 1.4);
        else avisar('A onda pegou de lado!', '', 'perigo', 2, 1.6);
      } else if (e.tipo === 'estagio') avisar('Seu navio cresceu!', `De proa, já engole até ${maiorPresa(mundo.jogador)?.nome.toLowerCase() ?? 'peixinho'}`, 'ouro', 3, 3.4);
      else if (e.tipo === 'dano-jogador' && (mundo !== mundoAtual || mundo.tempo - ultimoDano > 0.3)) {
        ultimoDano = mundo.tempo;
        const forte = Math.min(1, 0.45 + (e.dano / mundo.jogador.vidaMax) * 4);
        vinhetaDano.animate([{ opacity: forte }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
      }
    },
  };
}
