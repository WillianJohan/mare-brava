// Vários navios no mesmo mar. As regras sempre olham `mundo.jogador`: aqui se troca de quem é a vez.
export const vivos = (mundo) => (mundo.duelo ? mundo.jogadores.filter((j) => j.afundado <= 0) : [mundo.jogador]);

// roda `fazer` como se `j` fosse o único navio; o que ele causou sai com o nome dele em `quem`
export function comNavio(mundo, j, fazer) {
  if (!mundo.duelo) return fazer(j);
  const antes = mundo.jogador;
  const desde = mundo.eventos.length;
  mundo.jogador = j;
  const saida = fazer(j);
  mundo.jogador = antes;
  for (let k = desde; k < mundo.eventos.length; k++) mundo.eventos[k].quem ??= j.id;
  return saida;
}

export function cadaNavio(mundo, fazer) {
  for (const j of vivos(mundo)) {
    if (mundo.estado === 'fim') return;
    if (j.afundado <= 0) comNavio(mundo, j, fazer);
  }
}

export const navioDe = (mundo, id) => mundo.jogadores.find((j) => j.id === id) ?? mundo.jogador;

// quem o inimigo persegue: o mais perto; chefe só larga a presa por outra bem mais perto
export function mirar(mundo, i) {
  if (!mundo.duelo) return;
  let melhor = null;
  let menor = Infinity;
  for (const j of vivos(mundo)) {
    const d = Math.hypot(j.x - i.x, j.z - i.z) - (i.chefe && i.presa === j.id ? 12 : 0);
    if (d < menor) { menor = d; melhor = j; }
  }
  if (!melhor) return;
  i.presa = melhor.id;
  mundo.jogador = melhor;
}

// um navio por vez: o roteiro reparte entre eles o que nasce e o que cai do céu
export function revezar(mundo) {
  if (!mundo.duelo) return;
  const lista = vivos(mundo);
  if (lista.length) mundo.jogador = lista[(mundo.duelo.vez = (mundo.duelo.vez + 1) % lista.length)];
}
