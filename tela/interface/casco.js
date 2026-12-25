// O casco visto de cima, com a proa para cima e os encaixes por cima.
import { el } from './comum.js';

const SVG = 'http://www.w3.org/2000/svg';
function caminho(d, atributos) {
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', d);
  for (const [k, v] of Object.entries(atributos)) p.setAttribute(k, v);
  return p;
}
const contorno = (l, a, m) => `M${l / 2} ${m}C${l * 0.72} ${a * 0.05} ${l - m} ${a * 0.2} ${l - m} ${a * 0.46}L${l - m - l * 0.05} ${a * 0.88}Q${l - m - l * 0.08} ${a - m} ${l * 0.68} ${a - m}H${l * 0.32}Q${m + l * 0.08} ${a - m} ${m + l * 0.05} ${a * 0.88}L${m} ${a * 0.46}C${m} ${a * 0.2} ${l * 0.28} ${a * 0.05} ${l / 2} ${m}Z`;

// afasta as bolinhas que ficariam uma em cima da outra (mastros muito juntos)
function afastar(pontos, d, altura) {
  for (let volta = 0; volta < 40; volta++) {
    for (let i = 0; i < pontos.length; i++) {
      for (let k = i + 1; k < pontos.length; k++) {
        const a = pontos[i];
        const b = pontos[k];
        const dx = Math.abs(a.x - b.x);
        if (dx >= d) continue;
        const preciso = Math.sqrt(d * d - dx * dx);
        const falta = preciso - Math.abs(a.y - b.y);
        if (falta <= 0.5) continue;
        const [cima, baixo] = a.y <= b.y ? [a, b] : [b, a];
        cima.y = Math.max(d / 2, cima.y - falta / 2);
        baixo.y = Math.min(altura - d / 2, baixo.y + falta / 2);
      }
    }
  }
}

// a mancha de para onde a arma atira: leque na proa e nos bordos, anel no mastro, rastro na popa
function mancha({ tipo, z, ambos }, x, y, l, a) {
  const cor = { fill: '#ffd23fb0', stroke: '#3a2213', 'stroke-width': 1, 'stroke-linejoin': 'round' };
  if (tipo === 'mastro') return [caminho(`M${x - l * 0.62} ${y}a${l * 0.62} ${l * 0.62} 0 1 0 ${l * 1.24} 0a${l * 0.62} ${l * 0.62} 0 1 0 ${-l * 1.24} 0`, { fill: '#ffd23f59', stroke: '#ffb51f', 'stroke-width': 2.5, 'stroke-dasharray': '5 3' })];
  if (tipo === 'proa') return [caminho(`M${x} ${y}L${x - l * 0.42} ${y - a * 0.34}Q${x} ${y - a * 0.46} ${x + l * 0.42} ${y - a * 0.34}Z`, cor)];
  if (tipo === 'popa') return [caminho(`M${x - l * 0.16} ${y}L${x - l * 0.3} ${y + a * 0.34}H${x + l * 0.3}L${x + l * 0.16} ${y}Z`, cor)];
  const lado = (s) => caminho(`M${l / 2 + s * l * 0.3} ${y}L${l / 2 + s * l * 0.95} ${y - a * 0.2}Q${l / 2 + s * l * 1.1} ${y} ${l / 2 + s * l * 0.95} ${y + a * 0.2}Z`, cor);
  return ambos ? [lado(-1), lado(1)] : [lado(Math.sign(z) || 1)];
}

// vagas: [{ id, tipo, x, z, ambos, ... }] em fração do casco; desenhar(vaga) devolve o elemento da bolinha
export function casco({ largura, altura, bolinha, cor, vagas, tiro = null }, desenhar) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
  svg.setAttribute('width', largura);
  svg.setAttribute('height', altura);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(
    caminho(contorno(largura, altura, 2), { fill: cor, stroke: '#3a2213', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }),
    caminho(contorno(largura, altura, largura * 0.09), { fill: '#e2ae6a', stroke: '#3a2213', 'stroke-width': 2 }),
    caminho([0.34, 0.5, 0.66].map((f) => `M${largura * f} ${altura * 0.22}V${altura * 0.88}`).join(''), { stroke: '#b98245', 'stroke-width': 1.5, fill: 'none' }),
  );
  const pontos = vagas.flatMap((vaga) => (vaga.ambos ? [-0.8, 0.8] : [vaga.z]).map((z) => ({
    vaga,
    x: largura / 2 + z * (largura / 2 - bolinha * 0.3),
    y: altura / 2 - vaga.x * (altura * 0.43),
  })));
  afastar(pontos, bolinha + 2, altura);
  if (tiro) { const p = pontos.find((o) => o.vaga === tiro); svg.append(...mancha(tiro, p.x, p.y, largura, altura)); }
  const caixa = el('div', { class: 'casco' });
  // posições pelo objeto de estilo, que a política de segurança aceita
  caixa.style.width = `${largura}px`;
  caixa.style.height = `${altura}px`;
  caixa.style.setProperty('--bolinha', `${bolinha}px`);
  caixa.append(svg);
  for (const p of pontos) {
    const no = desenhar(p.vaga);
    no.classList.add('vaga', `tipo-${p.vaga.tipo}`);
    no.style.left = `${p.x}px`;
    no.style.top = `${p.y}px`;
    caixa.append(no);
  }
  return caixa;
}
