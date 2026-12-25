// Toque, teclado e mouse viram uma direção só: { x, z }, de -1 a 1. O navio briga sozinho; o único botão é o da
// Fúria, que no teclado é o espaço.
const TECLAS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
const ALCANCE = 55; // pixels do centro do direcional até a força máxima

export function criarControles(canvas, furia = () => false) {
  const apertadas = new Set();
  const dedo = { id: null, origem: null, atual: null };

  addEventListener('keydown', (e) => { if (TECLAS[e.code] && !e.ctrlKey && !e.metaKey) { apertadas.add(e.code); e.preventDefault(); } });
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && !e.ctrlKey && !e.metaKey && furia()) e.preventDefault(); });
  addEventListener('keyup', (e) => apertadas.delete(e.code));
  // a tecla solta fora da janela não avisa: sem isto o navio seguiria sozinho
  addEventListener('blur', () => apertadas.clear());
  // o mouse funciona como o dedo: segurar e arrastar
  canvas.addEventListener('pointerdown', (e) => {
    if (dedo.id !== null) return;
    dedo.id = e.pointerId;
    dedo.origem = { x: e.clientX, y: e.clientY };
    dedo.atual = { ...dedo.origem };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dedo.id) return;
    dedo.atual = { x: e.clientX, y: e.clientY };
    // o centro acompanha o dedo que passou do limite, para a volta ser imediata
    const dx = dedo.atual.x - dedo.origem.x;
    const dy = dedo.atual.y - dedo.origem.y;
    const d = Math.hypot(dx, dy);
    if (d > ALCANCE) {
      dedo.origem.x += (dx / d) * (d - ALCANCE);
      dedo.origem.y += (dy / d) * (d - ALCANCE);
    }
  });
  const soltar = (e) => { if (e.pointerId === dedo.id) dedo.id = null; };
  for (const nome of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(nome, soltar);

  return {
    ler() {
      if (dedo.id !== null) return { x: (dedo.atual.x - dedo.origem.x) / ALCANCE, z: (dedo.atual.y - dedo.origem.y) / ALCANCE };
      let x = 0;
      let z = 0;
      for (const t of apertadas) { x += TECLAS[t][0]; z += TECLAS[t][1]; }
      return { x, z };
    },
    soltarTudo() { apertadas.clear(); dedo.id = null; },
    // para a interface desenhar o direcional: null ou { origem, atual, alcance }
    direcional: () => (dedo.id === null ? null : { origem: dedo.origem, atual: dedo.atual, alcance: ALCANCE }),
  };
}
