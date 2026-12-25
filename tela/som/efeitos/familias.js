// De que é feito cada inimigo. O que não está na lista cai na família que o nome sugere.
const FAMILIAS = {
  piranha: 'peixe', tubarao: 'peixe', megalodonte: 'peixe', espada: 'peixe', baiacu: 'peixe', enguia: 'peixe', arraia: 'peixe',
  jacare: 'carne', sapo: 'gosma', dragonete: 'ave', pinguim: 'ave', dragao: 'monstro',
  caranguejo: 'casco', tartaruga: 'casco', reicaranguejo: 'casco',
  gaivota: 'ave', aguaviva: 'gosma', polvinho: 'gosma', kraken: 'gosma', tentaculo: 'gosma',
  bote: 'madeira', jangada: 'madeira', brulote: 'madeira', canhoneira: 'madeira', corsario: 'madeira', capitao: 'madeira', navio: 'madeira',
  sereia: 'canto', fantasma: 'fantasma', holandes: 'fantasma', leviata: 'monstro',
};
const PALPITES = [
  [/fantasm|espectr|alma/, 'fantasma'], [/caranguej|tartarug|lagost|siri|ostra|casco/, 'casco'], [/polv|agua|lula|gosm|medusa/, 'gosma'],
  [/bote|jang|navio|barco|canho|corsar|balsa|galea/, 'madeira'], [/gaivota|pelican|papag|ave|albatroz/, 'ave'], [/serei|trit/, 'canto'],
  [/peixe|arraia|raia|enguia|tubar|piranha|baiacu|espada|moreia/, 'peixe'],
];
export function familia(tipo = '') {
  return FAMILIAS[tipo] ?? PALPITES.find(([quando]) => quando.test(tipo))?.[1] ?? 'carne';
}
