// Índice espacial dos inimigos, refeito a cada passo: evita comparar todo projétil com todo inimigo.
const CELULA = 8;
const chave = (cx, cz) => (cx + 512) * 1024 + (cz + 512);

export function montarGrade(inimigos) {
  const celulas = new Map();
  let maiorRaio = 0;
  for (const i of inimigos) {
    if (i.vida <= 0) continue;
    if (i.raio > maiorRaio) maiorRaio = i.raio;
    const k = chave(Math.floor(i.x / CELULA), Math.floor(i.z / CELULA));
    const lista = celulas.get(k);
    if (lista) lista.push(i); else celulas.set(k, [i]);
  }
  return { celulas, maiorRaio };
}

// inimigos vivos cujo corpo encosta no círculo dado
export function inimigosEm(mundo, x, z, raio) {
  const saida = [];
  const { celulas, maiorRaio } = mundo.grade;
  const alcance = raio + maiorRaio;
  const x1 = Math.floor((x + alcance) / CELULA);
  const z1 = Math.floor((z + alcance) / CELULA);
  for (let cx = Math.floor((x - alcance) / CELULA); cx <= x1; cx++) {
    for (let cz = Math.floor((z - alcance) / CELULA); cz <= z1; cz++) {
      const lista = celulas.get(chave(cx, cz));
      if (!lista) continue;
      for (const i of lista) if (i.vida > 0 && Math.hypot(i.x - x, i.z - z) <= raio + i.raio) saida.push(i);
    }
  }
  return saida;
}
