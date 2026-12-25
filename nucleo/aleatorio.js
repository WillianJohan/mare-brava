// Gerador com semente (mulberry32): a mesma semente repete a mesma partida nos testes.
export function criarAleatorio(semente) {
  let s = semente >>> 0;
  const proximo = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    proximo,
    entre: (a, b) => a + proximo() * (b - a),
    inteiro: (n) => Math.floor(proximo() * n),
    sortear(lista, n) {
      const resto = [...lista];
      const saida = [];
      while (saida.length < n && resto.length) saida.push(resto.splice(Math.floor(proximo() * resto.length), 1)[0]);
      return saida;
    },
  };
}
