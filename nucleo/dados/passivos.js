// Melhorias do navio inteiro. `aplicar` recebe os atributos e o nível (1 a 5).
export const PASSIVOS = [
  { id: 'polvora', nome: 'Pólvora seca', icone: '🧂', texto: '+10% de dano por nível.', aplicar: (a, n) => { a.dano += 0.1 * n; } },
  { id: 'velas', nome: 'Velas novas', icone: '🌬️', texto: '+8% de velocidade por nível.', aplicar: (a, n) => { a.velocidade += 0.08 * n; } },
  { id: 'casco', nome: 'Casco reforçado', icone: '🪵', texto: '+15% de vida e mais armadura.', aplicar: (a, n) => { a.vida += 0.15 * n; a.armadura += n; } },
  { id: 'ima', nome: 'Ímã do capitão', icone: '🧲', texto: 'Puxa os tesouros de mais longe.', aplicar: (a, n) => { a.coleta += 0.4 * n; } },
  { id: 'carpinteiro', nome: 'Carpinteiro', icone: '🔨', texto: 'Conserta o casco aos poucos.', aplicar: (a, n) => { a.regeneracao += 0.45 * n; } },
  { id: 'luneta', nome: 'Luneta', icone: '🧿', texto: '+10% de alcance e de velocidade dos tiros.', aplicar: (a, n) => { a.alcance += 0.1 * n; } },
  { id: 'amuleto', nome: 'Amuleto do mar', icone: '🔮', texto: 'Armas recarregam 7% mais rápido.', aplicar: (a, n) => { a.recarga *= 1 - 0.07 * n; } },
  { id: 'rum', nome: 'Rum da sorte', icone: '🍾', texto: '+6% de chance de dano dobrado.', aplicar: (a, n) => { a.critico += 0.06 * n; } },
  { id: 'mapa', nome: 'Mapa do tesouro', icone: '🗺️', texto: '+10% de experiência.', aplicar: (a, n) => { a.experiencia += 0.1 * n; } },
  { id: 'leme', nome: 'Leme de carvalho', icone: '☸️', texto: 'O navio vira bem mais rápido.', aplicar: (a, n) => { a.giro += 0.14 * n; } },
];
export const passivoPorId = (id) => PASSIVOS.find((p) => p.id === id);
