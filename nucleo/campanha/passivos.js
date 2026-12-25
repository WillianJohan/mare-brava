// Passivas que não são só atributo (catalogo.js): Voz de Maré, Bala Gêmea e Coral Teimoso. Só valem em fase.
const nivelDe = (mundo, j, tipo, id) => {
  const p = mundo.fase && j.montagem?.[tipo];
  return p && p.id === id ? p.nivel : 0;
};

// quanto a Fúria enche mais rápido
export const ritmoDaFuria = (mundo, j) => 1 + [0, 0.2, 0.35, 0.5][nivelDe(mundo, j, 'tripulacao', 'cantora')];

const ABERTURA = 0.16; // rad entre as duas metades
const METADE = 0.7; // do dano do tiro que se divide

// de tantos em tantos tiros de arma, um sai em dois; `p` acabou de nascer
export function dividirTiro(mundo, p, criar) {
  const nivel = nivelDe(mundo, mundo.jogador, 'reliquia', 'gemea');
  if (!nivel || p.eco || p.orbita || p.golpe || p.volta || p.dono !== 'jogador') return;
  const pod = mundo.jogador.pod;
  pod.gemea = (pod.gemea ?? 0) + 1;
  if (pod.gemea % [4, 2, 1][nivel - 1]) return;
  p.dano *= METADE;
  if (p.impacto) p.impacto *= METADE;
  const outro = { ...p, id: mundo.novoId(), atingidos: p.atingidos && [...p.atingidos] };
  for (const [q, lado] of [[p, -1], [outro, 1]]) {
    if (q.arco) {
      const { de, para } = q.arco;
      const a = (lado * ABERTURA) / 2;
      const dx = para.x - de.x;
      const dz = para.z - de.z;
      q.arco = { ...q.arco, para: { x: de.x + dx * Math.cos(a) - dz * Math.sin(a), z: de.z + dx * Math.sin(a) + dz * Math.cos(a) } };
    } else {
      const a = (lado * ABERTURA) / 2;
      const { vx, vz } = q;
      q.vx = vx * Math.cos(a) - vz * Math.sin(a);
      q.vz = vx * Math.sin(a) + vz * Math.cos(a);
      q.rumo += a;
    }
  }
  criar(outro);
}

// o golpe que afundaria: segura em 1 (1 vez por fase) e cura um tanto
export function segurarNaVida(mundo, j) {
  const nivel = nivelDe(mundo, j, 'reliquia', 'coral');
  if (!nivel || j.pod.coral || j.vida > 0) return;
  j.pod.coral = true;
  j.vida = Math.max(1, j.vidaMax * [0, 0.2, 0.4][nivel - 1]);
  j.protegido = Math.max(j.protegido, 2);
  mundo.eventos.push({ tipo: 'coral', x: j.x, z: j.z, quem: j.id });
}
