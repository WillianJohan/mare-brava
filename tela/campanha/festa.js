// A recompensa barulhenta: contagem que sobe de tom, moedas voando, carimbo, confete e tremida no aparelho.
// Tudo vive por cima da tela e some sozinho.
const CORES = ['#ffd23f', '#ff5a3c', '#3fd16a', '#35b6ff', '#c78bff', '#ffffff'];
const PEDACOS = 160;
const MOEDAS = 24;

export const vibrar = (padrao) => { try { globalThis.navigator?.vibrate?.(padrao); } catch { /* aparelho sem motor */ } };

export function criarFesta({ som } = {}) {
  const tocar = (nome, extra) => som?.tocar({ tipo: 'ui', nome, ...extra });
  const pendentes = new Set(); // o que ainda está acontecendo: cada um sabe terminar na hora
  const calmo = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const por = (classe) => {
    const no = document.createElement('div');
    no.className = classe;
    document.body.append(no);
    return no;
  };

  // promessa que dá para apressar: `fim` roda uma vez só
  function promessa(montar) {
    return new Promise((ok) => {
      let feito = false;
      let limpar = null;
      const acabar = () => {
        if (feito) return;
        feito = true;
        pendentes.delete(acabar);
        limpar?.();
        ok();
      };
      pendentes.add(acabar);
      limpar = montar(acabar);
    });
  }

  function contar(no, de, ate, ms = 800) {
    return promessa((acabar) => {
      const inicio = performance.now();
      let quadro = 0;
      let tique = -1;
      const passo = (agora) => {
        const p = Math.min(1, Math.max(0, (agora - inicio) / Math.max(1, ms)));
        no.textContent = String(Math.round(de + (ate - de) * (1 - (1 - p) ** 2)));
        const n = Math.floor((agora - inicio) / 60);
        if (n !== tique && de !== ate) { tique = n; tocar('contagem', { passo: p }); }
        if (p < 1) quadro = requestAnimationFrame(passo);
        else { acabar(); no.animate?.([{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); }
      };
      quadro = requestAnimationFrame(passo);
      return () => { cancelAnimationFrame(quadro); no.textContent = String(ate); };
    });
  }

  function chover(deNo, paraNo, n = 10) {
    return promessa((acabar) => {
      const a = deNo.getBoundingClientRect();
      const b = paraNo.getBoundingClientRect();
      const moedas = [];
      let faltam = Math.max(0, Math.min(MOEDAS, Math.round(n)));
      if (!faltam || calmo()) { queueMicrotask(acabar); return null; }
      for (let k = 0, total = faltam; k < total; k++) {
        const m = por('festa-moeda');
        moedas.push(m);
        const x0 = a.left + a.width / 2 + (Math.random() - 0.5) * a.width * 0.6;
        const y0 = a.top + a.height / 2 + (Math.random() - 0.5) * 16;
        const x1 = b.left + b.width / 2;
        const y1 = b.top + b.height / 2;
        const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 180;
        const my = Math.min(y0, y1) - 60 - Math.random() * 90;
        const em = (x, y, e) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${e})`;
        const voo = m.animate([{ transform: em(x0, y0, 0.2) }, { transform: em(mx, my, 1.25), offset: 0.45 }, { transform: em(x1, y1, 0.8) }], { duration: 480 + Math.random() * 120, delay: k * 45, easing: 'cubic-bezier(.45,.05,.65,1)', fill: 'both' });
        voo.onfinish = () => {
          m.remove();
          tocar('moeda');
          paraNo.animate?.([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 140 });
          if (--faltam === 0) acabar();
        };
      }
      return () => moedas.forEach((m) => { m.getAnimations().forEach((v) => { v.onfinish = null; v.cancel(); }); m.remove(); });
    });
  }

  function carimbar(no) {
    no.classList.add('carimbado');
    tocar('carimbo');
    vibrar(35);
    if (calmo()) return Promise.resolve();
    return promessa((acabar) => {
      const giro = getComputedStyle(no).getPropertyValue('--giro') || '-8deg';
      const v = no.animate([
        { transform: `scale(3.2) rotate(${giro})`, opacity: 0 },
        { transform: `scale(.85) rotate(${giro})`, opacity: 1, offset: 0.6 },
        { transform: `scale(1.1) rotate(${giro})`, offset: 0.8 },
        { transform: `scale(1) rotate(${giro})`, opacity: 1 },
      ], { duration: 320, easing: 'ease-in' });
      v.onfinish = acabar;
      return () => v.finish();
    });
  }

  // um canvas só para todos os pedaços de papel; some quando o último cai
  let papel = null;
  const x = new Float32Array(PEDACOS);
  const y = new Float32Array(PEDACOS);
  const vx = new Float32Array(PEDACOS);
  const vy = new Float32Array(PEDACOS);
  const vida = new Float32Array(PEDACOS);
  let proximo = 0;
  let quadro = 0;
  let antes = 0;

  function apagar() {
    cancelAnimationFrame(quadro);
    papel?.remove();
    papel = null;
    vida.fill(0);
  }
  function cair(agora) {
    const dt = Math.min(0.05, Math.max(0, agora - antes) / 1000);
    antes = agora;
    const g = papel.getContext('2d');
    g.clearRect(0, 0, papel.width, papel.height);
    let vivos = 0;
    for (let i = 0; i < PEDACOS; i++) {
      if (vida[i] <= 0) continue;
      vida[i] -= dt;
      vivos++;
      vy[i] += 900 * dt;
      vx[i] *= 1 - 1.6 * dt;
      vy[i] *= 1 - 1.6 * dt;
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
      const vira = Math.sin(vida[i] * 14 + i);
      g.fillStyle = CORES[i % CORES.length];
      g.fillRect(x[i] - 5, y[i] - 4 * vira, 10, 8 * vira || 1);
    }
    if (vivos) quadro = requestAnimationFrame(cair);
    else apagar();
  }
  function confete(cx, cy) {
    if (calmo()) return;
    if (!papel) {
      papel = document.createElement('canvas');
      papel.className = 'festa-confete';
      papel.width = innerWidth;
      papel.height = innerHeight;
      document.body.append(papel);
      antes = performance.now();
      quadro = requestAnimationFrame(cair);
    }
    for (let k = 0; k < 60; k++) {
      const i = proximo++ % PEDACOS;
      const a = Math.random() * Math.PI * 2;
      const v = 150 + Math.random() * 520;
      x[i] = cx ?? innerWidth / 2;
      y[i] = cy ?? innerHeight / 3;
      vx[i] = Math.cos(a) * v;
      vy[i] = Math.sin(a) * v - 260;
      vida[i] = 1.1 + Math.random() * 0.8;
    }
  }

  function piscar(cor = '#fff') {
    if (calmo()) return;
    const no = por('festa-clarao');
    no.style.background = cor;
    const v = no.animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
    v.onfinish = () => no.remove();
  }

  return {
    contar, chover, carimbar, confete, piscar,
    // termina já o que está no ar (quem toca para pular)
    encerrar() { for (const acabar of [...pendentes]) acabar(); },
    limpar() { this.encerrar(); apagar(); },
  };
}
