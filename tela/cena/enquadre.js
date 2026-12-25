// A câmera da partida em repouso, em relação ao navio. As reações (cena/camera.js) partem daqui.
export const ALTURA = 0.84; // fração da distância que vai para cima
export const RECUO = 0.54; // e para trás
export const ABERTURA = 38; // graus
export const distanciaDaCamera = (escala, aspecto) => (aspecto < 1 ? 68 : 52) * (1 + (escala - 1) * 0.35);
