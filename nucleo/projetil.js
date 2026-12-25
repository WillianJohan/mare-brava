// Fábricas de projétil e zona, para todos nascerem com os mesmos campos.
// projétil tipos — jogador: bala, virote, arpao, chumbo, flecha, jarro, granada, ancora, ave, estilhaco, tridente, leme, coco, meteoro, espectro | inimigo: bala-inimiga, nota
export function criarProjetil(mundo, campos) {
  const p = {
    id: mundo.novoId(), tipo: 'bala', dono: 'jogador', autor: mundo.jogador.id, x: 0, z: 0, vx: 0, vz: 0, rumo: 0, raio: 0.35, dano: 1, vida: 2, idade: 0,
    perfura: 0, area: 0, empurrao: 0, elemento: undefined, duracao: 0, evoluido: false,
    arco: null, // tiro por cima: { de: {x,z}, para: {x,z}, t: 0..1, altura }
    orbita: null, // preso ao navio: { modulo, indice }
    ...campos,
  };
  mundo.projeteis.push(p);
  return p;
}
// zona tipos — jogador: fogo, oleo, barril, mina, tridente | inimigo: choque (dói), redemoinho (puxa),
// aviso (marca no mar que ao fim da duração fere quem estiver dentro; forma 'circulo' ou 'faixa' com rumo/comprimento/largura)
export function criarZona(mundo, campos) {
  const z = {
    id: mundo.novoId(), tipo: 'fogo', dono: 'jogador', autor: mundo.jogador.id, x: 0, z: 0, raio: 3, dano: 1, idade: 0, duracao: 3, pulso: 0,
    forma: 'circulo', rumo: 0, comprimento: 0, largura: 0, evoluido: false, acabou: false, ...campos,
  };
  mundo.zonas.push(z);
  return z;
}
