// muda quando o progresso muda: aí o tabuleiro se redesenha. Sem alocar, que é chamado a cada quadro
export function sinalDoProgresso(mundo) {
  let n = 0;
  for (const id in mundo.fase?.progresso) n += 11 + mundo.fase.progresso[id];
  return n;
}
