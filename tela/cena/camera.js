// A câmera da partida: segue o navio sem girar e reage ao que acontece. Conta pura (roda no Node);
// só `aplicar` e `projetar` sabem o que é uma câmera. Tudo anda por segundos, nunca por quadro.
import { ABERTURA, ALTURA, RECUO, distanciaDaCamera } from './enquadre.js';
import { PESSOAIS, ehCoop, foco } from './foco.js';

export const LIMITE = {
  zoom: [0.8, 1.3], // sobre a distância da partida
  distancia: [36, 118],
  lado: 0.38, // o quanto o navio pode sair do meio, em fração de meia tela (deitado sobra espaço)
  fundo: 0.16, // o mesmo para cima e para baixo, em fração da distância
  inclina: 0.1, // radianos
  abre: 7, // graus de campo de visão
  tremor: 0.7, // unidades no soco mais forte
};
const QUEDA = 1.3; // trauma perdido por segundo
const CALMO = 0.08; // o que sobra com "reduzir movimento"

// Curvas [segundo, valor]. `zoom` + afasta; `inclina` + deita o olhar; `abre` em graus;
// `empurra` em unidades na direção do golpe; `passeio` 0..1 até o lado do alvo; `centra` 0..1 esquece o
// olhar à frente e foca o navio; `espera` em segundos.
export const REACOES = {
  dano: { espera: 0.15, trauma: 0.6, zoom: [[0, 0], [0.09, 0.045], [0.45, 0]], empurra: [[0, 0], [0.06, 1.2], [0.45, 0]] },
  explosao: { espera: 0.35, trauma: 0.65, zoom: [[0, 0], [0.14, 0.09], [0.75, 0]], empurra: [[0, 0], [0.09, 0.8], [0.6, 0]] },
  raio: { espera: 0.5, trauma: 0.5, zoom: [[0, 0], [0.12, 0.05], [0.55, 0]], empurra: [[0, 0], [0.08, 0.5], [0.45, 0]] },
  nova: { espera: 1.2, zoom: [[0, 0], [0.15, 0.035], [0.6, 0]] },
  onda: { espera: 1, zoom: [[0, 0], [0.5, 0.09], [1.1, 0.07], [1.8, 0]] },
  surfe: { espera: 1, zoom: [[0, 0], [0.22, -0.04], [0.65, 0.09], [1.5, 0]], abre: [[0, 0], [0.55, 4], [1.5, 0]] },
  crescer: { espera: 1.5, zoom: [[0, 0], [0.32, -0.19], [0.95, -0.2], [1.6, 0.085], [2.05, -0.02], [2.5, 0]], inclina: [[0, 0], [0.32, 0.05], [0.95, 0.05], [1.7, 0]], centra: [[0, 0], [0.32, 1], [1, 1], [1.8, 0]] },
  evoluir: { espera: 1, zoom: [[0, 0], [0.25, -0.09], [0.65, -0.09], [1.05, 0.03], [1.4, 0]] },
  mordida: { espera: 0.7, zoom: [[0, 0], [0.07, -0.025], [0.26, 0]] },
  toque: { espera: 0.5, zoom: [[0, 0], [0.1, -0.024], [0.38, 0]] },
  chefeChegou: { espera: 2, zoom: [[0, 0], [0.4, 0.07], [0.95, 0]], passeio: [[0, 0], [0.36, 1], [0.52, 1], [0.95, 0]] },
  chefeMorreu: { espera: 2, zoom: [[0, 0], [1, -0.15], [1.8, -0.15], [3, 0]], passeio: [[0, 0], [0.9, 0.5], [1.8, 0.5], [3, 0]] },
  chegada: { espera: 0.5, zoom: [[0, 0.24], [1.3, 0]], inclina: [[0, -0.09], [1.3, 0]] },
  furia: { espera: 1, zoom: [[0, 0], [0.3, -0.13], [0.68, 0.17], [1.5, 0.13], [2.5, 0]], abre: [[0, 0], [0.3, -2], [0.68, 5], [1.5, 3], [2.5, 0]] },
  furiaPreparo: { espera: 0.5, zoom: [[0, 0], [0.3, -0.13], [0.7, 0]] },
  furiaGolpe: { espera: 1, trauma: 0.6, zoom: [[0, 0], [0.3, 0.17], [1.2, 0.13], [2.2, 0]], abre: [[0, 0], [0.3, 5], [1.2, 3], [2.2, 0]] },
};
const CANAIS = ['zoom', 'inclina', 'abre', 'empurra', 'passeio', 'centra'];
for (const r of Object.values(REACOES)) r.dura = Math.max(...CANAIS.map((c) => r[c]?.at(-1)[0] ?? 0));

const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const rampa = (v, de, ate) => { const u = limitar((v - de) / (ate - de), 0, 1); return u * u * (3 - 2 * u); };

export function curva(pontos, t) {
  if (!pontos || t > pontos.at(-1)[0]) return 0;
  for (let k = 1; k < pontos.length; k++) {
    const [b, vb] = pontos[k];
    if (t > b) continue;
    const [a, va] = pontos[k - 1];
    return va + (vb - va) * rampa(t, a, b);
  }
  return 0;
}

// mola sem repique, resolvida por inteiro: o passo do tempo não muda o resultado
function mola(m, alvo, w, dt) {
  const d = m.x - alvo;
  const k = (m.v + w * d) * dt;
  const e = Math.exp(-w * dt);
  m.v = (m.v - w * k) * e;
  m.x = alvo + (d + k) * e;
  return m.x;
}

// ruído suave -1..1, o mesmo para o mesmo instante
const sorte = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
function ruido(x) {
  const i = Math.floor(x);
  const f = x - i;
  return sorte(i) + (sorte(i + 1) - sorte(i)) * f * f * (3 - 2 * f);
}

export function criarCamera({ calmo = () => false } = {}) {
  const ativas = Object.entries(REACOES).map(([nome, dados]) => ({ nome, dados, vagas: [0, 1].map(() => ({ idade: Infinity, forca: 0, dx: 0, dz: 0, longe: 0 })) }));
  const porNome = Object.fromEntries(ativas.map((a) => [a.nome, a]));
  const molas = Object.fromEntries(['base', 'zoom', 'ox', 'oz', 'inclina', 'abre'].map((n) => [n, { x: 0, v: 0 }]));
  const soma = { zoom: 0, inclina: 0, abre: 0, ox: 0, oz: 0, centra: 0 };
  // o que a câmera é neste quadro
  const pose = { x: 0, y: 30, z: 30, tx: 0, ty: 0, tz: 0, abertura: ABERTURA, aspecto: 1, erguido: 0, distancia: 52, zoom: 1 };
  const estado = { porto: true, giro: 0, sobe: 0, trauma: 0, tx: 0, tz: 0, relogio: 0, tempo: -1, parado: 0, mundo: null, olho: 0, x: 0, z: 0, peso: 1, dirX: 0, dirZ: 0 };

  function zerar() {
    for (const a of ativas) for (const v of a.vagas) v.idade = Infinity;
    for (const m of Object.values(molas)) m.x = m.v = 0;
    estado.trauma = 0;
    estado.parado = 0;
  }

  // pede uma reação pelo nome; `dir` {x, z} no plano do mar, `longe` o quanto passeia
  function reagir(nome, { forca = 1, dir, longe = 0 } = {}) {
    const a = porNome[nome];
    if (!a || !(forca > 0)) return;
    const [um, outro] = a.vagas;
    const novo = um.idade <= outro.idade ? um : outro;
    if (novo.idade < a.dados.espera && forca <= novo.forca) return;
    const v = um.idade >= outro.idade ? um : outro;
    const n = Math.hypot(dir?.x ?? 0, dir?.z ?? 0);
    v.idade = 0;
    v.forca = Math.min(1.5, forca);
    v.dx = n ? dir.x / n : 0;
    v.dz = n ? dir.z / n : 0;
    v.longe = longe;
    if (a.dados.trauma) abalar(a.dados.trauma * Math.min(1, forca), v.dx, v.dz);
  }

  function abalar(trauma, dx, dz) {
    if (trauma <= estado.trauma) return;
    estado.trauma = Math.min(1, trauma);
    estado.tx = dx;
    estado.tz = dz;
  }

  // o `tremer` de sempre (até 2,2); o que vem de um evento pesa pela distância dele
  function tremer(forca, dx = 0, dz = 0) {
    abalar(Math.sqrt(Math.min(1, forca / 2.2)) * estado.peso, dx || estado.dirX, dz || estado.dirZ);
  }

  // de onde veio o golpe: o tiro ou o bicho mais perto
  function golpe(mundo, j) {
    let melhor = null;
    let d = 144;
    const ver = (o, folga) => {
      const q = Math.max(0, (o.x - j.x) ** 2 + (o.z - j.z) ** 2 - folga);
      if (q < d) { d = q; melhor = o; }
    };
    for (const p of mundo.projeteis) if (p.dono === 'inimigo') ver(p, 0);
    for (const i of mundo.inimigos) ver(i, i.raio * i.raio);
    for (const z of mundo.zonas) if (z.dono === 'inimigo') ver(z, z.raio * z.raio);
    return melhor ? { x: j.x - melhor.x, z: j.z - melhor.z } : { x: -Math.cos(j.rumo), z: -Math.sin(j.rumo) };
  }

  function evento(e, mundo) {
    const j = foco(mundo);
    const meu = !e.quem || e.quem === j.id;
    const tem = Number.isFinite(e.x);
    const dx = tem ? j.x - e.x : 0;
    const dz = tem ? j.z - e.z : 0;
    const d = Math.hypot(dx, dz);
    const perto = tem ? limitar(1 - (d - (e.raio ?? 0) - 4) / 36, 0, 1) : 1;
    // o que é pessoal de outro navio não treme aqui
    const deOutro = !meu && (PESSOAIS.has(e.tipo) || e.tipo === 'engoliu');
    estado.peso = deOutro ? 0 : tem ? perto : 1;
    estado.dirX = d > 0.5 ? dx / d : 0;
    estado.dirZ = d > 0.5 ? dz / d : 0;
    const de = { x: dx, z: dz };
    const ate = { x: -dx, z: -dz };
    switch (e.tipo) {
      case 'dano-jogador': {
        if (!meu) return;
        const forca = limitar(0.3 + (e.dano / j.vidaMax) * 5, 0.3, 1);
        const dir = golpe(mundo, j);
        const n = Math.hypot(dir.x, dir.z) || 1;
        estado.dirX = dir.x / n; estado.dirZ = dir.z / n;
        return reagir('dano', { forca, dir });
      }
      case 'explosao': return e.raio > 9 ? reagir('explosao', { forca: perto, dir: de }) : undefined;
      case 'relampago': return e.manso ? undefined : reagir('raio', { forca: perto, dir: de });
      case 'nova': return meu ? reagir('nova') : undefined;
      case 'onda-gigante': return reagir('onda', { forca: limitar(1.6 - d / 70, 0, 1) });
      case 'onda-surfada': return meu ? reagir('surfe') : undefined;
      case 'onda-bateu': return meu ? reagir('explosao', { dir: { x: 0, z: 1 } }) : undefined;
      case 'estagio': return meu ? reagir('crescer') : undefined;
      case 'evolucao': return meu ? reagir('evoluir') : undefined;
      case 'engoliu': return meu ? reagir('mordida') : undefined;
      case 'coleta': return meu && e.item === 'bau' ? reagir('toque') : undefined;
      case 'elite-chegou': return reagir('toque', { forca: 0.8 });
      case 'tesouro-conquistado': return reagir('toque', { forca: perto });
      case 'morte':
        if (e.chefe) return reagir('chefeMorreu', { forca: perto, dir: ate, longe: Math.min(9, d) });
        return e.elite ? reagir('toque', { forca: perto }) : undefined;
      case 'chefe-chegou': return reagir('chefeChegou', { dir: ate, longe: Math.min(14, d) });
      case 'voltou': return meu ? reagir('chegada') : undefined;
      case 'afundou': return abalar(meu ? 1 : perto * 0.7, estado.dirX, estado.dirZ);
      case 'fim': return e.resultado === 'vitoria' ? undefined : abalar(1, 0, 0);
      case 'furia': {
        const nome = e.fase === 'preparo' ? 'furiaPreparo' : e.fase === 'golpe' ? 'furiaGolpe' : 'furia';
        return reagir(meu ? nome : 'nova', { forca: meu ? 1 : perto });
      }
      default:
    }
  }

  // o que depende do estado, e não de um instante: velocidade, cerco, chefe, amigo, vida
  const desejo = { zoom: 0, ox: 0, oz: 0, inclina: 0, abre: 0 };
  function vigiar(mundo, j) {
    const vel = Math.hypot(j.vx, j.vz);
    const rapido = rampa(vel, 4, 13);
    const turbo = j.vento > 0 ? rampa(vel, 7, 14) : 0;
    const adiante = 0.18 + 0.1 * rapido + 0.06 * turbo;
    desejo.zoom = 0.05 * rapido + 0.08 * turbo;
    desejo.inclina = 0.06 * turbo;
    desejo.abre = 3.5 * turbo;
    desejo.ox = j.vx * adiante;
    desejo.oz = j.vz * adiante;

    let cerco = 0;
    let chefe = null;
    let dc = 46;
    for (const i of mundo.inimigos) {
      if (i.vida <= 0) continue;
      const d = Math.hypot(i.x - j.x, i.z - j.z);
      if (i.chefe) { if (d < dc) { dc = d; chefe = i; } } else if (d < 20) cerco += i.elite ? 3 : 1;
    }
    let zoom = 0.09 * rampa(cerco, 8, 28);
    if (chefe) {
      const k = 1 - rampa(dc, 36, 46);
      desejo.ox += (chefe.x - j.x) * 0.4 * k;
      desejo.oz += (chefe.z - j.z) * 0.4 * k;
      zoom = Math.max(zoom, k * (0.07 + 0.11 * rampa(dc, 10, 30)));
    }
    if (ehCoop(mundo)) {
      let amigo = null;
      let da = 40;
      for (const o of mundo.jogadores) {
        if (o === j || o.afundado > 0 || o.saiu) continue;
        const d = Math.hypot(o.x - j.x, o.z - j.z);
        if (d < da) { da = d; amigo = o; }
      }
      if (amigo) {
        const k = 1 - rampa(da, 30, 40);
        desejo.ox += (amigo.x - j.x) * 0.35 * k;
        desejo.oz += (amigo.z - j.z) * 0.35 * k;
        zoom = Math.max(zoom, 0.14 * k * rampa(da, 9, 26));
      }
    }
    desejo.zoom += zoom;
    const fraco = j.vida > 0 ? 1 - rampa(j.vida / j.vidaMax, 0.2, 0.34) : 0;
    desejo.zoom -= 0.035 * fraco;
    return fraco;
  }

  function somar(dt) {
    soma.zoom = soma.inclina = soma.abre = soma.ox = soma.oz = soma.centra = 0;
    for (const { dados, vagas } of ativas) {
      let zoom = 0;
      let inclina = 0;
      let abre = 0;
      let ox = 0;
      let oz = 0;
      let centra = 0;
      for (const v of vagas) {
        if (v.idade > dados.dura) continue;
        // duas da mesma não se somam: vale a maior
        const maior = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);
        zoom = maior(zoom, curva(dados.zoom, v.idade) * v.forca);
        inclina = maior(inclina, curva(dados.inclina, v.idade) * v.forca);
        abre = maior(abre, curva(dados.abre, v.idade) * v.forca);
        centra = maior(centra, curva(dados.centra, v.idade) * v.forca);
        const desvio = curva(dados.empurra, v.idade) * v.forca + curva(dados.passeio, v.idade) * v.longe;
        ox = maior(ox, v.dx * desvio);
        oz = maior(oz, v.dz * desvio);
        v.idade += dt;
      }
      soma.zoom += zoom; soma.inclina += inclina; soma.abre += abre; soma.ox += ox; soma.oz += oz; soma.centra += centra;
    }
  }

  function noPorto(j, dt) {
    estado.giro += dt * 0.25;
    const retrato = pose.aspecto < 1;
    // barco grande da campanha pede a câmera mais longe para caber
    const d = (retrato ? 17 : 13) * (j.navio?.startsWith('barco') ? Math.max(1, j.comprimento / 4.4) : 1);
    pose.x = j.x + Math.cos(estado.giro) * d;
    pose.y = 6.5 * Math.max(1, d / (retrato ? 17 : 13));
    pose.z = j.z + Math.sin(estado.giro) * d;
    // no celular o painel ocupa a parte de baixo: olhar mais baixo joga o navio para cima na tela
    pose.tx = j.x; pose.ty = retrato ? -2.6 : 1.4; pose.tz = j.z;
    pose.abertura = ABERTURA;
    return pose;
  }

  // no tabuleiro da campanha: mais alto e olhando adiante, para caber a casa seguinte
  const noTabuleiro = (mundo) => mundo.fase?.id === 'mapa';
  const repouso = (mundo, j, aspecto) => distanciaDaCamera(j.escala, aspecto) * (noTabuleiro(mundo) ? (aspecto < 1 ? 1.42 : 1.12) : 1);

  function atualizar(mundo, dt, aspecto) {
    const j = foco(mundo);
    pose.aspecto = aspecto;
    estado.peso = 1;
    estado.dirX = estado.dirZ = 0;
    if (estado.porto) return noPorto(j, dt);
    pose.erguido += (estado.sobe - pose.erguido) * (1 - Math.exp(-dt * 6));

    // começo de partida, outro navio na mira ou salto no mapa: chega de cima
    const longe = Math.hypot(j.x - estado.x, j.z - estado.z) > 30;
    if (estado.mundo !== mundo || estado.olho !== j.id || longe) {
      // os eventos deste mesmo quadro já podem ter pedido reação: só o salto apaga
      if (estado.olho !== j.id || longe) zerar();
      molas.base.x = repouso(mundo, j, aspecto);
      molas.base.v = 0;
      estado.mundo = mundo;
      estado.olho = j.id;
      reagir('chegada');
    }
    estado.x = j.x;
    estado.z = j.z;

    // com o mar parado (cartas, pausa) as reações esperam para serem vistas
    estado.parado = mundo.estado === 'jogando' && mundo.tempo === estado.tempo ? estado.parado + dt : 0;
    estado.tempo = mundo.tempo;
    const vivo = estado.parado > 0.07 ? 0 : dt;

    const fraco = vigiar(mundo, j);
    const parte = calmo() ? CALMO : 1;
    const base = mola(molas.base, repouso(mundo, j, aspecto), 2.4, dt);
    mola(molas.zoom, desejo.zoom, 1.7, vivo);
    mola(molas.inclina, desejo.inclina, 2, vivo);
    mola(molas.abre, desejo.abre, 2, vivo);
    mola(molas.ox, desejo.ox, 3.5, vivo);
    mola(molas.oz, desejo.oz, 3.5, vivo);
    somar(vivo);

    const folego = fraco * 0.012 * Math.sin(estado.relogio * 5);
    pose.zoom = limitar(1 + (molas.zoom.x + soma.zoom + folego) * parte, ...LIMITE.zoom);
    pose.distancia = limitar(base * pose.zoom, ...LIMITE.distancia);
    pose.abertura = ABERTURA + limitar((molas.abre.x + soma.abre) * parte, -LIMITE.abre, LIMITE.abre);
    const inclina = limitar((molas.inclina.x + soma.inclina) * parte, -LIMITE.inclina, LIMITE.inclina);

    // o navio nunca sai do meio da tela
    const lado = LIMITE.lado * pose.distancia * Math.tan((ABERTURA * Math.PI) / 360) * Math.min(1, aspecto);
    const fundo = LIMITE.fundo * pose.distancia;
    const segue = 1 - limitar(soma.centra * parte, 0, 1);
    const ox = limitar(molas.ox.x * segue + soma.ox * parte, -lado, lado);
    const oz = limitar(molas.oz.x * segue + soma.oz * parte, -fundo, fundo);

    const treme = estado.trauma ** 2 * LIMITE.tremor * parte;
    const a = ruido(estado.relogio * 19);
    const b = ruido(estado.relogio * 17 + 40);
    const reto = estado.tx || estado.tz;
    const sx = (reto ? estado.tx * a - estado.tz * b * 0.35 : a) * treme;
    const sz = (reto ? estado.tz * a + estado.tx * b * 0.35 : b) * treme;

    estado.trauma = Math.max(0, estado.trauma - QUEDA * vivo);
    estado.relogio += vivo;

    const braco = pose.distancia * Math.hypot(ALTURA, RECUO);
    const angulo = Math.atan2(ALTURA, RECUO) - inclina;
    pose.tx = j.x + ox + sx + (noTabuleiro(mundo) ? (aspecto < 1 ? 9.5 : 11) : 0);
    pose.ty = 0;
    pose.tz = j.z + oz + sz;
    pose.x = pose.tx;
    pose.y = braco * Math.sin(angulo);
    pose.z = pose.tz + braco * Math.cos(angulo);
    return pose;
  }

  return {
    pose, atualizar, evento, reagir, tremer,
    modoPorto(sim) {
      estado.porto = sim;
      estado.mundo = null;
      pose.erguido = 0;
      zerar();
    },
    erguer(parte) { estado.sobe = parte; },
  };
}

// põe a pose na câmera do three; a neblina e o fim da vista acompanham a distância
export function aplicar(pose, camera, cena, canvas) {
  const { clientWidth: l, clientHeight: a } = canvas;
  const sobe = pose.erguido > 0.001 ? pose.erguido * a : 0;
  if (Math.abs(camera.fov - pose.abertura) > 0.01 || sobe !== (camera.view?.enabled ? camera.view.offsetY : 0)) {
    camera.fov = pose.abertura;
    if (sobe) camera.setViewOffset(l, a, 0, sobe, l, a);
    else if (camera.view) camera.view.enabled = false;
    camera.updateProjectionMatrix();
  }
  camera.position.set(pose.x, pose.y, pose.z);
  camera.lookAt(pose.tx, pose.ty, pose.tz);
  camera.updateMatrixWorld();
  cena.fog.near = Math.max(90, Math.hypot(pose.y, pose.z - pose.tz) + 26);
  cena.fog.far = cena.fog.near + 120;
}

// ponto do mar em -1..1 da tela (x para a direita, y para cima), mesmo atrás da câmera: para as setas
export function projetar(pose, x, z, saida = { x: 0, y: 0 }) {
  const fx = pose.tx - pose.x;
  const fy = pose.ty - pose.y;
  const fz = pose.tz - pose.z;
  const n = Math.hypot(fx, fy, fz) || 1;
  const rx = -fz / (Math.hypot(fx, fz) || 1);
  const rz = fx / (Math.hypot(fx, fz) || 1);
  const ux = (-rz * fy) / n;
  const uy = (rz * fx - rx * fz) / n;
  const uz = (rx * fy) / n;
  const dx = x - pose.x;
  const dy = -pose.y;
  const dz = z - pose.z;
  const t = Math.tan((pose.abertura * Math.PI) / 360);
  const perto = Math.max(1, (dx * fx + dy * fy + dz * fz) / n) * t;
  saida.x = (dx * rx + dz * rz) / (perto * pose.aspecto);
  saida.y = (dx * ux + dy * uy + dz * uz) / perto + 2 * pose.erguido;
  return saida;
}
