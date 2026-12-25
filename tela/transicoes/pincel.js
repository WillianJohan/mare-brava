// As formas que as transições dividem: tudo chapado, com contorno grosso de tinta.
export const TINTA = '#2b1608';
export const PAPEL = '#fff0cc';
export const OURO = '#ffd23f';
export const FONTE = 'ui-rounded, "SF Pro Rounded", "Nunito", "Arial Rounded MT Bold", "Varela Round", system-ui, sans-serif';

export const TEMAS_DE_MUNDO = [
  { fundo: '#19c0cc', raio: '#3fd3dc', escuro: '#0b6f86', faixa: '#ffd23f', mar: '#1596b8' },
  { fundo: '#3f9d58', raio: '#55b36a', escuro: '#1d5130', faixa: '#d6ee5c', mar: '#2b7a66' },
  { fundo: '#7f8f3a', raio: '#93a447', escuro: '#3b451a', faixa: '#c79bf0', mar: '#566b2e' },
  { fundo: '#e5542f', raio: '#f06c3d', escuro: '#6e1c10', faixa: '#ffb02e', mar: '#b33320' },
  { fundo: '#7fb8ff', raio: '#9ecbff', escuro: '#274a86', faixa: '#f2fbff', mar: '#4f86d6' },
];
export const temaDoMundo = (n) => TEMAS_DE_MUNDO[(n ?? 1) - 1] ?? TEMAS_DE_MUNDO[0];

export const limitar = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
// quanto de [a, b] já passou
export const trecho = (t, a, b) => limitar((t - a) / (b - a));
export const sair = (x) => 1 - (1 - x) ** 3;
export const entrar = (x) => x * x * x;
export const vaivem = (x) => x * x * (3 - 2 * x);
// passa do ponto e volta, como desenho animado
export const quicar = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2);
// tremida que morre depois de uma batida no instante `quando`
export const tranco = (t, quando, forca = 10, dura = 0.25) => (t < quando || t > quando + dura ? 0 : Math.sin((t - quando) * 90) * forca * (1 - (t - quando) / dura));

export function pintar(g, cor, linha = 0, tinta = TINTA) {
  if (linha) {
    g.lineWidth = linha * 2;
    g.strokeStyle = tinta;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();
  }
  if (cor) {
    g.fillStyle = cor;
    g.fill();
  }
}
export function cheio(g, w, h, cor) {
  g.fillStyle = cor;
  g.fillRect(-40, -40, w + 80, h + 80);
}
export function circulo(g, x, y, r, cor, linha = 0) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  pintar(g, cor, linha);
}
export function caixa(g, x, y, w, h, r, cor, linha = 0) {
  const c = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + c, y);
  g.arcTo(x + w, y, x + w, y + h, c);
  g.arcTo(x + w, y + h, x, y + h, c);
  g.arcTo(x, y + h, x, y, c);
  g.arcTo(x, y, x + w, y, c);
  g.closePath();
  pintar(g, cor, linha);
}
export function poligono(g, pontos, cor, linha = 0) {
  g.beginPath();
  for (let i = 0; i < pontos.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pontos[i], pontos[i + 1]);
  g.closePath();
  pintar(g, cor, linha);
}

// texto gigante de contorno grosso; encolhe para caber em `max`
export function texto(g, frase, x, y, tamanho, { cor = '#fff', linha = tamanho * 0.14, max = Infinity, giro = 0, escala = 1 } = {}) {
  if (escala <= 0) return;
  g.save();
  g.translate(x, y);
  g.rotate(giro);
  g.font = `900 ${tamanho}px ${FONTE}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const largura = g.measureText(frase).width + linha * 2;
  const k = escala * Math.min(1, max / largura);
  g.scale(k, k);
  g.lineJoin = 'round';
  g.lineWidth = linha * 2;
  g.strokeStyle = TINTA;
  g.strokeText(frase, 0, tamanho * 0.09);
  g.strokeText(frase, 0, 0);
  g.fillStyle = cor;
  g.fillText(frase, 0, 0);
  g.restore();
}

// quebra em até duas linhas do mesmo tamanho de letra
export function emLinhas(frase, maximo = 14) {
  if (frase.length <= maximo) return [frase];
  const palavras = frase.split(' ');
  let melhor = [frase];
  let pior = Infinity;
  for (let k = 1; k < palavras.length; k++) {
    const duas = [palavras.slice(0, k).join(' '), palavras.slice(k).join(' ')];
    const n = Math.max(duas[0].length, duas[1].length);
    if (n < pior) { pior = n; melhor = duas; }
  }
  return melhor;
}

// letras que caem uma a uma e quicam
export function letras(g, frase, x, y, tamanho, t, { cada = 0.06, cor = OURO, max = Infinity, queda = 120 } = {}) {
  g.save();
  g.font = `900 ${tamanho}px ${FONTE}`;
  const larguras = [...frase].map((c) => g.measureText(c).width + tamanho * 0.06);
  g.restore();
  const total = larguras.reduce((a, b) => a + b, 0);
  const k = Math.min(1, max / (total + tamanho * 0.3));
  let px = x - (total * k) / 2;
  [...frase].forEach((c, i) => {
    const p = trecho(t, i * cada, i * cada + 0.28);
    if (p > 0) texto(g, c, px + (larguras[i] * k) / 2, y - (1 - quicar(p)) * queda + Math.sin(t * 7 - i * 0.8) * tamanho * 0.03 * p, tamanho * k, { cor, giro: (i % 2 ? 0.07 : -0.07) * p, escala: 0.4 + 0.6 * quicar(p) });
    px += larguras[i] * k;
  });
}

export function raios(g, x, y, alcance, n, giro, cor) {
  g.beginPath();
  for (let k = 0; k < n; k++) {
    const a = giro + (k / n) * Math.PI * 2;
    g.moveTo(x, y);
    g.arc(x, y, alcance, a, a + Math.PI / n);
    g.closePath();
  }
  g.fillStyle = cor;
  g.fill();
}

export function estrela(g, x, y, r, cor, giro = 0, linha = 3, pontas = 5, dentro = 0.45) {
  g.beginPath();
  for (let k = 0; k < pontas * 2; k++) {
    const a = giro - Math.PI / 2 + (k * Math.PI) / pontas;
    const d = k % 2 ? r * dentro : r;
    g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  pintar(g, cor, linha);
}

export function moeda(g, x, y, r, giro) {
  const k = Math.abs(Math.cos(giro)) * 0.85 + 0.15;
  g.save();
  g.translate(x, y);
  g.scale(k, 1);
  circulo(g, 0, 0, r, OURO, r * 0.18);
  circulo(g, 0, 0, r * 0.62, '#ffb51f');
  g.fillStyle = '#fff3b0';
  g.fillRect(-r * 0.12, -r * 0.42, r * 0.24, r * 0.84);
  g.restore();
}

// s = altura do crânio; `boca` 0..1 abre o queixo
export function caveira(g, x, y, s, boca = 0, olhos = '#ff5a3c') {
  const l = s * 0.06;
  g.save();
  g.translate(x, y);
  caixa(g, -s * 0.27, s * 0.17 + boca * s * 0.2, s * 0.54, s * 0.27, s * 0.12, PAPEL, l);
  g.beginPath();
  g.arc(0, -s * 0.08, s * 0.44, Math.PI * 0.83, Math.PI * 2.17);
  g.lineTo(s * 0.26, s * 0.3);
  g.lineTo(-s * 0.26, s * 0.3);
  g.closePath();
  pintar(g, PAPEL, l);
  for (const d of [-1, 1]) {
    g.beginPath();
    g.ellipse(d * s * 0.18, -s * 0.06, s * 0.13, s * 0.15, d * 0.35, 0, Math.PI * 2);
    pintar(g, TINTA);
    circulo(g, d * s * 0.16, -s * 0.04, s * 0.045, olhos);
  }
  poligono(g, [0, s * 0.08, -s * 0.06, s * 0.19, s * 0.06, s * 0.19], TINTA);
  g.fillStyle = TINTA;
  for (let k = -2; k <= 2; k++) g.fillRect(k * s * 0.1 - s * 0.01, s * 0.23, s * 0.022, s * 0.07);
  g.restore();
}

export function nuvem(g, x, y, r, semente = 0, cor = '#fff8e6') {
  const bolas = 7;
  for (let volta = 0; volta < 2; volta++) {
    for (let k = 0; k < bolas; k++) {
      const a = (k / bolas) * Math.PI * 2 + semente;
      const b = r * (0.46 + 0.14 * Math.sin(k * 2.3 + semente * 3));
      circulo(g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.45, b, volta ? cor : null, volta ? 0 : r * 0.07);
    }
  }
  circulo(g, x, y, r * 0.7, cor);
}

// faixa de mar de frente, com crista arredondada; `y` é a linha d'água
export function ondas(g, w, h, y, altura, comprimento, fase, cor, linha = 0) {
  g.beginPath();
  g.moveTo(-comprimento, h + 40);
  g.lineTo(-comprimento, y);
  for (let x = -comprimento + (fase % comprimento); x < w + comprimento; x += comprimento) {
    g.quadraticCurveTo(x + comprimento * 0.25, y - altura, x + comprimento * 0.5, y);
    g.quadraticCurveTo(x + comprimento * 0.75, y + altura, x + comprimento, y);
  }
  g.lineTo(w + comprimento * 2, h + 40);
  g.closePath();
  pintar(g, cor, linha);
}

// navio de perfil, proa para a direita; (x, y) é o meio da linha d'água. `nivel` 1..6, `s` é o comprimento
export function navio(g, x, y, s, { nivel = 1, cor = '#a9743f', vela = '#f0dfb8', silhueta = '' } = {}) {
  const c = (v) => silhueta || v;
  const l = silhueta ? 0 : s * 0.025;
  const alto = s * (0.13 + nivel * 0.012);
  g.save();
  g.translate(x, y);
  const mastros = nivel < 2 ? 0 : nivel < 4 ? 1 : nivel < 5 ? 2 : 3;
  for (let k = 0; k < mastros; k++) {
    const mx = mastros === 1 ? 0 : (k - (mastros - 1) / 2) * s * 0.27;
    const mh = s * (0.5 + nivel * 0.025) * (k === Math.floor(mastros / 2) ? 1.12 : 0.9);
    caixa(g, mx - s * 0.015, -alto - mh, s * 0.03, mh, s * 0.01, c('#6b3a1b'), l);
    g.beginPath();
    g.moveTo(mx - s * 0.13, -alto - mh * 0.9);
    g.quadraticCurveTo(mx + s * 0.17, -alto - mh * 0.62, mx - s * 0.13, -alto - mh * 0.24);
    g.closePath();
    pintar(g, c(vela), l);
    poligono(g, [mx, -alto - mh, mx - s * 0.13, -alto - mh - s * 0.035, mx, -alto - mh - s * 0.08], c(TINTA), l);
  }
  if (nivel >= 3) caixa(g, -s * 0.46, -alto - s * 0.11, s * 0.24, s * 0.14, s * 0.02, c(cor), l);
  if (nivel >= 5) caixa(g, s * 0.2, -alto - s * 0.06, s * 0.18, s * 0.09, s * 0.02, c(cor), l);
  g.beginPath();
  g.moveTo(-s * 0.5, -alto);
  g.lineTo(s * 0.36, -alto);
  g.quadraticCurveTo(s * 0.46, -alto * 1.1, s * 0.6, -alto * 1.55);
  g.quadraticCurveTo(s * 0.52, alto * 0.45, s * 0.3, alto * 0.55);
  g.lineTo(-s * 0.34, alto * 0.55);
  g.quadraticCurveTo(-s * 0.48, alto * 0.2, -s * 0.5, -alto);
  g.closePath();
  pintar(g, c(cor), l);
  if (!silhueta) {
    g.fillStyle = '#0003';
    g.fillRect(-s * 0.42, alto * 0.14, s * 0.84, alto * 0.18);
    caixa(g, -s * 0.5, -alto - s * 0.025, s * 0.87, s * 0.045, s * 0.02, nivel >= 6 ? OURO : '#e8bd6a', l * 0.7);
    for (let k = 0; k < Math.min(nivel, 5); k++) circulo(g, -s * 0.28 + k * s * 0.13, -alto * 0.42, s * 0.027, TINTA);
    if (nivel === 1) { // o remendo e o remo do coitado
      caixa(g, -s * 0.2, -alto * 0.55, s * 0.14, alto * 0.6, 3, '#d9a066', l * 0.6);
      g.save(); g.rotate(-0.5); caixa(g, -s * 0.05, -alto * 2.3, s * 0.035, s * 0.34, 3, '#8a5128', l * 0.6); g.restore();
    }
  }
  g.restore();
}

// o emblema de cada mundo, num medalhão de raio r
export function emblema(g, mundo, x, y, r) {
  const tema = temaDoMundo(mundo);
  const l = r * 0.06;
  g.save();
  g.translate(x, y);
  circulo(g, 0, 0, r, OURO, l);
  circulo(g, 0, 0, r * 0.8, tema.fundo, l * 0.7);
  if (mundo === 2) { // árvore
    caixa(g, -r * 0.09, r * 0.05, r * 0.18, r * 0.55, r * 0.05, '#8a5128', l);
    for (const [a, b, c] of [[-0.28, 0.02, 0.27], [0.28, 0.02, 0.27], [0, -0.28, 0.36]]) circulo(g, a * r, b * r, c * r, '#7ed05a', l);
    circulo(g, 0, -r * 0.08, r * 0.24, '#7ed05a');
  } else if (mundo === 3) { // sapo
    for (const d of [-1, 1]) circulo(g, d * r * 0.27, -r * 0.24, r * 0.19, '#a8d84a', l);
    g.beginPath(); g.ellipse(0, r * 0.12, r * 0.52, r * 0.36, 0, 0, Math.PI * 2); pintar(g, '#a8d84a', l);
    for (const d of [-1, 1]) { circulo(g, d * r * 0.27, -r * 0.26, r * 0.11, '#fff'); circulo(g, d * r * 0.27, -r * 0.25, r * 0.055, TINTA); }
    g.beginPath(); g.arc(0, r * 0.02, r * 0.32, 0.35, Math.PI - 0.35); g.lineWidth = l * 1.4; g.strokeStyle = TINTA; g.stroke();
  } else if (mundo === 4) { // labareda
    for (const [k, cor] of [[1, '#ffb02e'], [0.55, '#fff06a']]) {
      g.beginPath();
      g.moveTo(0, r * 0.5);
      g.bezierCurveTo(-r * 0.66 * k, r * 0.45, -r * 0.5 * k, -r * 0.05 * k, -r * 0.22 * k, r * 0.5 - r * 0.8 * k);
      g.quadraticCurveTo(-r * 0.12 * k, r * 0.5 - r * 0.55 * k, 0, r * 0.5 - r * 1.1 * k);
      g.bezierCurveTo(r * 0.3 * k, r * 0.5 - r * 0.7 * k, r * 0.75 * k, r * 0.12, 0, r * 0.5);
      pintar(g, cor, k === 1 ? l : 0);
    }
  } else if (mundo === 5) { // floco
    g.lineCap = 'round';
    for (const [cor, grossura] of [[TINTA, r * 0.2], ['#fff', r * 0.1]]) {
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const cx = Math.cos(a) * r * 0.55; const cy = Math.sin(a) * r * 0.55;
        g.moveTo(0, 0); g.lineTo(cx, cy);
        for (const d of [-0.8, 0.8]) { g.moveTo(cx * 0.62, cy * 0.62); g.lineTo(cx * 0.62 + Math.cos(a + d) * r * 0.2, cy * 0.62 + Math.sin(a + d) * r * 0.2); }
      }
      g.lineWidth = grossura; g.strokeStyle = cor; g.stroke();
    }
  } else { // coqueiro na ilha
    g.beginPath(); g.ellipse(0, r * 0.45, r * 0.55, r * 0.17, 0, 0, Math.PI * 2); pintar(g, '#ffe08a', l);
    g.beginPath();
    g.moveTo(-r * 0.14, r * 0.42); g.quadraticCurveTo(-r * 0.05, 0, r * 0.06, -r * 0.24); g.lineTo(r * 0.18, -r * 0.18); g.quadraticCurveTo(r * 0.1, r * 0.1, r * 0.06, r * 0.44);
    g.closePath(); pintar(g, '#b9813f', l);
    for (const [a, b] of [[-0.55, -0.12], [-0.3, -0.55], [0.35, -0.58], [0.6, -0.1]]) {
      g.beginPath();
      g.moveTo(r * 0.12, -r * 0.24);
      g.quadraticCurveTo(r * (a * 0.5 + 0.06), r * (b - 0.2), r * a, r * b);
      g.quadraticCurveTo(r * a * 0.45, r * (b * 0.5 - 0.05), r * 0.12, -r * 0.24);
      pintar(g, '#3fbf5a', l);
    }
  }
  g.restore();
}

// bandeirola ao vento, presa no alto
export function bandeirola(g, x, y, s, cor, t, mundo) {
  const onda = Math.sin(t * 9 + x) * s * 0.1;
  poligono(g, [x - s * 0.5, y, x + s * 0.5, y, x + s * 0.5 + onda, y + s * 1.35, x + onda * 0.6, y + s * 1.05, x - s * 0.5 + onda, y + s * 1.35], cor, s * 0.06);
  emblema(g, mundo, x + onda * 0.35, y + s * 0.55, s * 0.34);
}

// tampa a tela com um furo redondo de raio r no meio (r = 0: tela inteira tampada)
export function furo(g, w, h, x, y, r, cor) {
  g.beginPath();
  g.rect(-2, -2, w + 4, h + 4);
  if (r > 0) g.arc(x, y, r, 0, Math.PI * 2, true);
  g.fillStyle = cor;
  g.fill('evenodd');
  if (r > 0) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.lineWidth = 14;
    g.strokeStyle = TINTA;
    g.stroke();
  }
}
