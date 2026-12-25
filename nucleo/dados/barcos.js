// Os barcos da campanha, do pior ao melhor. Mesma forma dos navios da sobrevivência, com todos os encaixes abertos desde
// o começo: aqui o casco cresce comprando o próximo barco, não subindo de nível.
// passivos: que lugares sem arma o barco tem (tripulação, relíquia e Fúria).
const PI = Math.PI;
const proa = { id: 'proa', tipo: 'proa', x: 0.78, z: 0, angulo: 0 };
const popa = { id: 'popa', tipo: 'popa', x: -0.8, z: 0, angulo: PI };
const bordos = { id: 'bordos', tipo: 'lateral', x: 0, z: 0, angulo: PI / 2, ambos: true };
const bombordo = { id: 'bombordo', tipo: 'lateral', x: 0, z: -0.8, angulo: -PI / 2 };
const estibordo = { id: 'estibordo', tipo: 'lateral', x: 0, z: 0.8, angulo: PI / 2 };
const mastro = { id: 'mastro', tipo: 'mastro', x: 0.2, z: 0, angulo: 0 };
const mastro2 = { id: 'mastro2', tipo: 'mastro', x: -0.38, z: 0, angulo: 0 };

export const BARCOS = [
  { id: 'barco1', nivel: 1, nome: 'Canoa Cansada', classe: 'Canoa', icone: '🛶', preco: 0, texto: 'Range, vaza e reclama. Mas boia. Quase sempre.',
    velocidade: 10, giro: 3, vida: 90, armadura: 0, comprimento: 3.4, largura: 1.3, cor: '#a9743f', vela: '#d9c7a0',
    estagios: [[bordos]], passivos: {} },
  { id: 'barco2', nivel: 2, nome: 'Bote Remendado', classe: 'Bote', icone: '🚣', preco: 130, texto: 'Três remendos, dois remos e um ego enorme.',
    velocidade: 10.6, giro: 3, vida: 120, armadura: 0, comprimento: 4, largura: 1.7, cor: '#c98a4a', vela: '#f0dfb8',
    estagios: [[proa, bordos]], passivos: { tripulacao: true } },
  { id: 'barco3', nivel: 3, nome: 'Barcaça Rabugenta', classe: 'Barcaça', icone: '⛵', preco: 350, texto: 'Acorda de mau humor e desconta nos caranguejos.',
    velocidade: 10.8, giro: 2.8, vida: 160, armadura: 1, comprimento: 4.8, largura: 2.1, cor: '#4f9a6b', vela: '#ffe9b8',
    estagios: [[proa, bordos, popa]], passivos: { tripulacao: true, reliquia: true, furia: true } },
  { id: 'barco4', nivel: 4, nome: 'Escuna Metida', classe: 'Escuna', icone: '🚢', preco: 820, texto: 'Só navega com o vento penteando a vela.',
    velocidade: 11.4, giro: 2.8, vida: 205, armadura: 1, comprimento: 5.6, largura: 2.3, cor: '#3b7fc4', vela: '#ffffff',
    estagios: [[proa, bordos, popa, mastro]], passivos: { tripulacao: true, reliquia: true, furia: true } },
  { id: 'barco5', nivel: 5, nome: 'Galeão Encrenqueiro', classe: 'Galeão', icone: '🏴‍☠️', preco: 1700, texto: 'Entra no porto já pedindo desculpa pelo estrago.',
    velocidade: 11.2, giro: 2.5, vida: 260, armadura: 2, comprimento: 6.6, largura: 2.8, cor: '#a8452f', vela: '#f7dcc0',
    estagios: [[proa, bombordo, estibordo, popa, mastro]], passivos: { tripulacao: true, reliquia: true, furia: true } },
  { id: 'barco6', nivel: 6, nome: 'Terror dos Sete Mares', classe: 'Capitânia', icone: '👑', preco: 2900, texto: 'O mar abre passagem. Por educação e por medo.',
    velocidade: 11.6, giro: 2.4, vida: 330, armadura: 3, comprimento: 7.6, largura: 3.2, cor: '#4b2f73', vela: '#ffd76a',
    estagios: [[proa, bombordo, estibordo, popa, mastro, mastro2]], passivos: { tripulacao: true, reliquia: true, furia: true } },
];
for (const b of BARCOS) b.inicial = ['bordos', 'canhao'];
export const barcoDoNivel = (nivel) => BARCOS[nivel - 1];
