// O relógio de uma transição, sem navegador: cobre até `meio`, chama noMeio com a tela já pintada, segura coberta até
// `abre` enquanto ele não termina e então abre até `dura`. Toque pula. noMeio roda exatamente uma vez.
export const LIMITE_DO_MEIO = 10; // s: noMeio que nunca volta não prende a tela

export function criarPassagem({ dura, meio, abre }, noMeio) {
  let t = 0;
  let velocidade = 1;
  let pulado = false;
  let coberto = false; // já saiu um quadro com a tela tampada
  let chamado = false;
  let pronto = false;
  let esperando = 0;
  let falha = null;

  function chamar() {
    if (chamado) return;
    chamado = true;
    const acabou = () => { pronto = true; };
    const errou = (e) => { falha = e ?? new Error('noMeio'); pronto = true; };
    try {
      const volta = noMeio?.();
      if (volta && typeof volta.then === 'function') volta.then(acabou, errou);
      else acabou();
    } catch (e) { errou(e); }
  }

  return {
    chamar,
    pular() { pulado = true; },
    coberta: () => coberto && t <= abre,
    esperandoMeio: () => chamado && !pronto,
    falha: () => falha,
    quadro(dt) {
      if (coberto) chamar();
      if (chamado && !pronto && (esperando += dt) > LIMITE_DO_MEIO) pronto = true;
      let proximo = t + dt * velocidade;
      if (pulado) {
        if (pronto && t < abre) { proximo = Math.max(proximo, abre); velocidade = 2; }
        else if (!coberto) proximo = meio;
        else velocidade = 2;
      }
      if (!coberto && proximo >= meio) { proximo = meio; coberto = true; }
      else if (!pronto) proximo = Math.min(proximo, abre);
      t = Math.min(dura, Math.max(t, proximo));
      return { t, fim: pronto && t >= dura };
    },
  };
}
