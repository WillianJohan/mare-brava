// O que não vem por evento é lido do mundo: golpes dos bichos, canhões inimigos, alvos pintados, chefe e tesouro.
import { familia } from './efeitos/familias.js';

// [tipo][ação] -> som que toca quando a ação começa
const ACOES = {
  jacare: { mirando: 'inflar', bote: 'mordida', boiando: 'mergulho' },
  sapo: { salto: 'coaxo', lingua: 'cuspe' },
  dragonete: { cuspindo: 'cuspe', rasante: 'estocada' },
  pinguim: { deslizando: 'jato', tonto: 'zonzo' },
  dragao: { mirando: 'rugido', rasante: 'bafo', pousando: 'erguer', batendo: 'ventania', rugindo: 'rugido', furia: 'rugido', cansado: 'mergulho', decolando: 'salto' },
  tubarao: { bote: 'mordida' },
  megalodonte: { bote: 'mordida', mordida: 'mordida', salto: 'salto', mergulhando: 'mergulho', emergindo: 'emerge' },
  espada: { estocada: 'estocada', tonto: 'zonzo' },
  baiacu: { inchando: 'inflar', inchado: 'espinhos' },
  polvinho: { cuspindo: 'cuspe', jato: 'jato' },
  arraia: { salto: 'salto', boiando: 'mergulho' },
  fantasma: { sumido: 'sumir', mirando: 'assombrar' },
  reicaranguejo: { martelo: 'erguer', batida: 'martelada', varrida: 'erguer', varrendo: 'tesoura', canhoes: 'bordada', casco: 'encolher', investida: 'rolar', tonto: 'zonzo' },
};
// o chefe ou bicho grande que ainda não está na lista
const GERAIS = { mergulhando: 'mergulho', emergindo: 'emerge', bote: 'mordida', salto: 'salto' };
const PROJETEIS = { 'bala-inimiga': 'canhaoInimigo', nota: 'canto', espinho: 'espinho' };
const ZONAS = { tinta: 'tinta', choque: 'choque-eletrico' };

export function criarVigia(tocarEm) {
  let acoes = new Map();
  let ultimoTiro = 0;
  let ultimaZona = 0;
  let tempoVisto = -1;
  let tema = 0;
  let enche = 0;
  let pulso = 0;
  const e = { andando: false, porto: false, chuva: 0, tempestade: false, vel: 0, curva: 0, fogo: 0, areia: 0, tensao: 0, chefe: false };

  return {
    recomecar() { acoes.clear(); ultimoTiro = ultimaZona = 0; },
    olhar(mundo, foco, agora) {
      // com o jogo parado (pausa, cartas, fim) o relógio dele não anda
      e.andando = !!mundo && mundo.estado === 'jogando' && mundo.tempo !== tempoVisto;
      tempoVisto = mundo?.tempo ?? -1;
      const clima = mundo?.clima;
      e.chuva = e.andando && clima?.tipo ? clima.forca : 0;
      e.tempestade = e.andando && clima?.tipo === 'tempestade';
      e.vel = e.andando ? Math.min(1, Math.hypot(foco.vx ?? 0, foco.vz ?? 0) / 14) : 0;
      e.curva = e.andando ? foco.curva ?? 0 : 0;
      e.fogo = 0;
      e.areia = 0;
      e.tensao = 0;
      if (!mundo) { e.chefe = false; return e; }
      for (const il of mundo.ilhas) e.areia = Math.max(e.areia, 1 - Math.max(0, Math.hypot(il.x - foco.x, il.z - foco.z) - il.raio) / 16);
      if (!e.andando) return e;

      const distancia = (o) => Math.hypot(o.x - foco.x, o.z - foco.z);
      const agoraVai = new Map();
      let perto = 0;
      let ronda = null;
      e.chefe = false;
      for (const b of mundo.inimigos) {
        if (b.vida <= 0) continue;
        const d = distancia(b);
        if (d < 28) perto++;
        if (b.chefe) e.chefe = true;
        if (b.tipo === 'megalodonte' && (b.acao === 'rondando' || b.acao === 'mirando')) ronda = b;
        if (!b.acao) continue;
        agoraVai.set(b.id, b.acao);
        if (acoes.get(b.id) === b.acao || d > 42) continue;
        const som = (ACOES[b.tipo] ?? (b.chefe ? GERAIS : familia(b.tipo) === 'peixe' ? GERAIS : null))?.[b.acao];
        if (som) tocarEm(som, b, b.chefe ? 3 : 2);
      }
      acoes = agoraVai;

      let novo = ultimoTiro;
      for (const p of mundo.projeteis) {
        if (p.dono !== 'inimigo' || p.id <= ultimoTiro) continue;
        if (p.id > novo) novo = p.id;
        if (PROJETEIS[p.tipo]) tocarEm(PROJETEIS[p.tipo], p, 1, 0.3);
      }
      ultimoTiro = novo;

      let zona = ultimaZona;
      for (const z of mundo.zonas) {
        if (z.tipo === 'fogo' && distancia(z) < 22) e.fogo = Math.min(1, e.fogo + 0.17);
        if (z.id <= ultimaZona) continue;
        if (z.id > zona) zona = z.id;
        if (z.dono !== 'inimigo') continue;
        const alcance = (z.forma === 'faixa' ? z.comprimento / 2 : z.raio) + 5;
        if ((z.tipo === 'aviso' || z.tipo === 'mira') && distancia(z) < alcance) tocarEm('perigo', z, 3, 0.55);
        else if (ZONAS[z.tipo] && distancia(z) < 26) tocarEm(ZONAS[z.tipo], z, 1, 0.45);
      }
      ultimaZona = zona;

      const fraco = foco.vida > 0 && foco.vida < foco.vidaMax * 0.3;
      e.tensao = fraco || perto >= 24 ? 2 : perto >= 9 ? 1 : 0;
      if (fraco && agora >= pulso) {
        tocarEm('coracao', null, 3);
        pulso = agora + 0.62 + (foco.vida / foco.vidaMax) * 1.6;
      }

      // duas notas graves que apertam o passo quando a barbatana chega perto
      if (ronda && agora >= tema) {
        const quao = Math.max(0, Math.min(1, 1 - (distancia(ronda) - 8) / 30));
        const passo = ronda.acao === 'mirando' ? 0.22 : 0.62 - quao * 0.3;
        tocarEm('barbatana', null, 3, 0, passo);
        tema = agora + passo * 2 + 0.08;
      }
      // o tesouro enchendo: um tinido que sobe junto
      const t = mundo.tesouro;
      if (t?.estado === 'ativa' && t.dentro && agora >= enche) {
        tocarEm('tinido', null, 2, 0, t.progresso);
        enche = agora + 0.45;
      }
      return e;
    },
  };
}
