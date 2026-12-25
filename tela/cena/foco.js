// Quem a câmera segue (no duelo, um rival quando se está fora) e o que é de cada navio na tela.
let alvo = 0;
export const seguir = (id) => { alvo = id; };
export const seguido = () => alvo;
// com amigos contra o mar (sem modo = versus)
export const ehCoop = (mundo) => mundo.duelo?.modo === 'coop';
export const foco = (mundo) => (alvo && mundo.jogadores.find((j) => j.id === alvo)) || mundo.jogador;

export const CORES = ['#ff4136', '#ffd60a', '#52f06a', '#c77dff']; // por id de 1 a 4
export const corDe = (id) => CORES[(id - 1) % CORES.length];

// eventos que só dizem respeito ao dono
export const PESSOAIS = new Set(['dano-jogador', 'nivel', 'cartas', 'bau', 'estagio', 'evolucao', 'coleta', 'cura', 'onda-surfada', 'onda-bateu', 'furia-pronta']);
export const alheio = (e, mundo) => !!e.quem && e.quem !== mundo.jogador.id;
