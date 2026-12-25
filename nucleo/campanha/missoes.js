// As três missões de cada fase. Valem para o time.
export const abrirMissoes = (mundo) => mundo.fase.dados.missoes.map(([tipo, valor, parte]) => ({ tipo, valor, parte, feito: 0, situacao: 'aberta' }));

function marcar(mundo, m, indice, situacao) {
  if (m.situacao !== 'aberta') return;
  m.situacao = situacao;
  mundo.eventos.push({ tipo: 'missao', indice, situacao });
}

// quanto já foi; `vida` mostra a menor vida que alguém do time teve (%), `tempo` os segundos gastos
const CONTA = {
  abates: (mundo) => mundo.jogadores.reduce((s, j) => s + j.abates, 0),
  engolir: (mundo, m, novos) => m.feito + novos.filter((e) => e.tipo === 'engoliu').length,
  elite: (mundo, m, novos) => m.feito + novos.filter((e) => e.tipo === 'morte' && e.elite).length,
  moedas: (mundo) => mundo.moedas,
  tempo: (mundo) => Math.floor(mundo.tempo),
  vida: (mundo, m) => Math.min(m.feito || 100, ...mundo.jogadores.filter((j) => !j.saiu).map((j) => Math.round((100 * Math.max(0, j.vida)) / j.vidaMax))),
  ilesa(mundo, m, novos, memoria) {
    if (novos.some((e) => e.tipo === 'dano-jogador')) memoria.ferido = mundo.tempo;
    return Math.max(m.feito, Math.floor(mundo.tempo - memoria.ferido));
  },
  furia(mundo, m, novos, memoria) {
    let feito = m.feito;
    for (const j of mundo.jogadores) {
      const solta = j.furia.t >= 0;
      if (solta && !memoria.soltando.has(j.id)) { memoria.soltando.add(j.id); feito++; }
      if (!solta) memoria.soltando.delete(j.id);
    }
    return feito;
  },
};

// as moedas boiando chegam durante a comemoração: ainda valem
export function conferirMoedas(mundo) {
  mundo.missoes.forEach((m, k) => {
    if (m.tipo !== 'moedas' || m.situacao !== 'aberta') return;
    m.feito = mundo.moedas;
    if (m.feito >= m.valor) marcar(mundo, m, k, 'cumprida');
  });
}

// `novos`: os eventos deste passo; `venceu`: o objetivo acabou de ser cumprido
export function passoMissoes(mundo, novos, venceu) {
  const memoria = (mundo.roteiro.missoes ??= { ferido: 0, soltando: new Set() });
  mundo.missoes.forEach((m, k) => {
    if (m.situacao !== 'aberta') return;
    m.feito = CONTA[m.tipo](mundo, m, novos, memoria);
    if (m.tipo === 'vida') {
      if (m.feito < m.valor) marcar(mundo, m, k, 'perdida');
      else if (venceu) marcar(mundo, m, k, 'cumprida');
    } else if (m.tipo === 'tempo') {
      if (mundo.tempo >= m.valor) marcar(mundo, m, k, 'perdida');
      else if (venceu) marcar(mundo, m, k, 'cumprida');
    } else if (m.feito >= m.valor) marcar(mundo, m, k, 'cumprida');
  });
}
