// Onde a câmera da partida fica em relação ao navio. Usado pela câmera e pelas setas do painel.
export const ALTURA = 0.84; // fração da distância que vai para cima
export const RECUO = 0.54; // e para trás
export const ABERTURA = 38; // graus
export const ADIANTE = 0.35; // segundos à frente do navio para onde ela olha
export const distanciaDaCamera = (escala, aspecto) => (aspecto < 1 ? 68 : 52) * (1 + (escala - 1) * 0.35);
