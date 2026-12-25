// Convenção: plano x/z, y para cima. rumo 0 aponta para +x; o lado direito (estibordo) de quem olha para +x é +z.
export const VOLTA = Math.PI * 2;
export const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const distancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angulo = (de, para) => Math.atan2(para.z - de.z, para.x - de.x);
// diferença com sinal entre dois ângulos, de -PI a PI
export function diferenca(de, para) {
  let d = (para - de) % VOLTA;
  if (d > Math.PI) d -= VOLTA;
  if (d < -Math.PI) d += VOLTA;
  return d;
}
export const girar = (de, para, maximo) => de + limitar(diferenca(de, para), -maximo, maximo);
// ponto local do navio (x para a proa, z para estibordo) no mundo
export function noMundo(corpo, local) {
  const c = Math.cos(corpo.rumo);
  const s = Math.sin(corpo.rumo);
  return { x: corpo.x + local.x * c - local.z * s, z: corpo.z + local.x * s + local.z * c };
}
