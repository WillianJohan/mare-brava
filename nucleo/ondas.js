// O mar é uma conta só, usada aqui (barcos boiando) e no shader da água. Mudou aqui, muda nos dois.
// cada onda: [direção x, direção z, frequência no espaço, altura, velocidade]
export const ONDAS = [
  [0.95, 0.31, 0.16, 0.42, 1.1],
  [-0.45, 0.89, 0.27, 0.24, 1.5],
  [0.7, -0.71, 0.55, 0.1, 2.2],
];
export function alturaMar(x, z, t) {
  let y = 0;
  for (const [dx, dz, k, a, w] of ONDAS) y += a * Math.sin((dx * x + dz * z) * k + w * t);
  return y;
}
