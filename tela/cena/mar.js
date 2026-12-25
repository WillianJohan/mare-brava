// O mar: malha que acompanha o navio, água toon desenhada no shader, espuma nas ilhas e no casco, e a esteira.
import { CONFIG } from '../../nucleo/config.js';
import { foco } from './foco.js';
import { THREE, ONDAS } from './base.js';
import { ceu } from './clima.js';
import { hora } from './hora.js';
import { MAR_DOS_MUNDOS } from './campanha/mar-temas.js';

const PASSO = 1.5;
const MIOLO = 36; // passos iguais de cada lado; depois a malha abre até a neblina
const ILHAS_PERTO = 6;

function eixo() {
  const meio = [];
  for (let i = 0; i <= MIOLO; i++) meio.push(i * PASSO);
  for (let p = PASSO; meio.at(-1) < 340;) { p *= 1.3; meio.push(meio.at(-1) + p); }
  return [...meio.slice(1).reverse().map((v) => -v), ...meio];
}
function malha() {
  const e = eixo();
  const n = e.length;
  const pos = new Float32Array(n * n * 3);
  const ind = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      pos.set([e[i], 0, e[j]], (j * n + i) * 3);
      if (i < n - 1 && j < n - 1) {
        const a = j * n + i;
        ind.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(ind);
  return g;
}

// ruído que repete sem emenda: R e G manchas suaves, B borda entre células, A distância ao centro da célula
function texturaRuido(lado = 256) {
  const acaso = (x, y, s) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const suave = (u, v, n, s) => {
    const x = u * n;
    const y = v * n;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = (x - xi) ** 2 * (3 - 2 * (x - xi));
    const fy = (y - yi) ** 2 * (3 - 2 * (y - yi));
    const h = (a, b) => acaso(a % n, b % n, s);
    return (h(xi, yi) * (1 - fx) + h(xi + 1, yi) * fx) * (1 - fy) + (h(xi, yi + 1) * (1 - fx) + h(xi + 1, yi + 1) * fx) * fy;
  };
  const manchas = (u, v, s) => suave(u, v, 6, s) * 0.6 + suave(u, v, 12, s + 1) * 0.28 + suave(u, v, 24, s + 2) * 0.12;
  const celulas = 7;
  const dados = new Uint8Array(lado * lado * 4);
  for (let j = 0; j < lado; j++) {
    for (let i = 0; i < lado; i++) {
      const x = (i / lado) * celulas;
      const y = (j / lado) * celulas;
      let d1 = 9;
      let d2 = 9;
      for (let b = -1; b <= 1; b++) {
        for (let a = -1; a <= 1; a++) {
          const cx = Math.floor(x) + a;
          const cy = Math.floor(y) + b;
          const mx = (cx + celulas) % celulas;
          const my = (cy + celulas) % celulas;
          const d = Math.hypot(cx + 0.1 + 0.8 * acaso(mx, my, 3) - x, cy + 0.1 + 0.8 * acaso(mx, my, 9) - y);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
      }
      dados.set([manchas(i / lado, j / lado, 11) * 255, manchas(i / lado, j / lado, 29) * 255, Math.min(1, d2 - d1) * 255, Math.min(1, d1) * 255], (j * lado + i) * 4);
    }
  }
  const t = new THREE.DataTexture(dados, lado, lado);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const ONDAS_GLSL = /* glsl */`
  #define N_ONDAS ${ONDAS.length}
  uniform vec4 uOnda[N_ONDAS];
  uniform float uVel[N_ONDAS];
  uniform float uT;
  float alturaMar(vec2 p) {
    float y = 0.0;
    for (int i = 0; i < N_ONDAS; i++) y += uOnda[i].w * sin(dot(uOnda[i].xy, p) * uOnda[i].z + uVel[i] * uT);
    return y;
  }
`;

const VERTICE = /* glsl */`
  precision highp float;
  ${ONDAS_GLSL}
  varying vec2 vP;
  varying float vAmp;
  #include <fog_pars_vertex>
  void main() {
    vec4 mundo = modelMatrix * vec4(position, 1.0);
    // longe a malha é grossa demais para a onda: achata
    vAmp = 1.0 - smoothstep(80.0, 150.0, max(abs(position.x), abs(position.z)));
    mundo.y = alturaMar(mundo.xz) * vAmp;
    vP = mundo.xz;
    vec4 mvPosition = viewMatrix * mundo;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENTO = /* glsl */`
  precision highp float;
  ${ONDAS_GLSL}
  uniform sampler2D uRuido;
  uniform vec3 uFundo, uMeio, uClaro, uRaso, uEspuma, uPerigoCor, uAbismo;
  uniform vec3 uFundao, uSombra, uBrilho;
  uniform float uNoite;
  uniform vec3 uIlhas[${ILHAS_PERTO}];
  uniform vec4 uCasco;    // x, z, rumo, velocidade 0..1
  uniform vec2 uCascoTam; // comprimento, largura
  uniform float uRaio, uPerigo, uFaixa;
  uniform float uChuva, uTormenta, uClarao;
  uniform vec3 uAreia;
  uniform vec4 uTema;     // campanha: mata, brejo, brasa, gelo
  uniform vec4 uNevoa;    // campanha: cor da neblina e o x onde ela começa a fechar o tabuleiro
  varying vec2 vP;
  varying float vAmp;
  #include <fog_pars_fragment>

  float corte(float limite, float v) {
    float f = fwidth(v) * 0.75 + 0.0005;
    return smoothstep(limite - f, limite + f, v);
  }

  // corte sem derivada, para distâncias em metros: bem mais barato
  float liso(float limite, float v) { return clamp((v - limite) * 6.0 + 0.5, 0.0, 1.0); }

  void main() {
    vec2 p = vP;
    float h = 0.0;
    vec2 g = vec2(0.0);
    for (int i = 0; i < N_ONDAS; i++) {
      float fase = dot(uOnda[i].xy, p) * uOnda[i].z + uVel[i] * uT;
      h += uOnda[i].w * sin(fase);
      g += uOnda[i].xy * (uOnda[i].z * uOnda[i].w * cos(fase));
    }
    h *= vAmp;
    g *= vAmp;

    vec4 torce = texture2D(uRuido, p / 37.0 + vec2(uT * 0.011, -uT * 0.008));
    vec4 largo = texture2D(uRuido, p / 150.0 + vec2(-uT * 0.0025, uT * 0.0018));
    vec2 q = p + (torce.rg - 0.5) * 7.0 + (texture2D(uRuido, p / 14.0 - uT * 0.012).rg - 0.5) * 2.6;

    // do azul-fundo ao turquesa: o relevo da onda desenha as bordas das faixas
    float tom = largo.r * 1.1 + h * 0.34 + (torce.g - 0.5) * 0.55 + g.y * 0.5;
    vec3 cor = mix(uFundao, uFundo, clamp((largo.g + (torce.r - 0.5) * 0.25 - 0.2) * 3.8, 0.0, 1.0));
    cor = mix(cor, uMeio, clamp((tom - 0.41) * 12.0, 0.0, 1.0));
    cor = mix(cor, uClaro, clamp((tom - 0.75) * 16.0, 0.0, 1.0));

    // a encosta virada para o sol acende, a de trás esfria, e a crista deixa a luz passar
    float encosta = dot(g, vec2(-0.77, 0.64));
    cor = mix(cor, uSombra, clamp(-encosta * 3.0, 0.0, 0.42));
    cor = mix(cor, uClaro * 1.12, clamp(encosta * 2.6, 0.0, 0.38));
    float cume = clamp((h + (torce.r - 0.5) * 0.3 - 0.22) * 2.3, 0.0, 1.0);
    cor = mix(cor, mix(uClaro, uRaso, 0.55), cume * 0.42);

    // cáusticas suaves: duas redes de luz deslizando
    float c1 = texture2D(uRuido, q / 34.0 + vec2(uT * 0.014, uT * 0.006)).b;
    float c2 = texture2D(uRuido, q.yx / 21.0 - vec2(uT * 0.011, uT * 0.017)).b;
    float linha = clamp(1.0 - c1 / (0.09 + torce.g * 0.14), 0.0, 1.0);
    float falha = corte(0.53, largo.g + (torce.r - 0.5) * 0.9);
    cor = mix(cor, mix(cor, uRaso, 0.62), linha * (0.1 + 0.62 * falha));
    cor = mix(cor, mix(cor, uClaro, 0.4), (1.0 - corte(0.045, c2)) * (1.0 - falha) * corte(0.42, torce.g));

    // espuma recortada nas cristas
    vec4 fino = texture2D(uRuido, vec2(q.x / 13.0, q.y / 8.0) + vec2(uT * 0.025, 0.0));
    float crista = h * 0.55 + torce.r * 0.55 + fino.r * 0.5 - 0.2;
    cor = mix(cor, mix(cor, uRaso, 0.6), corte(0.82, crista));
    cor = mix(cor, uEspuma, corte(0.885, crista) * corte(0.1, fino.b + fino.r * 0.1));

    // mar revolto: vagalhões escuros e carneirinhos correndo (só pintura)
    if (uTormenta > 0.01) {
      vec4 r1 = texture2D(uRuido, vec2(q.x / 46.0 + uT * 0.035, q.y / 19.0 + uT * 0.05));
      vec4 r2 = texture2D(uRuido, vec2(q.x / 15.0 - uT * 0.02, q.y / 7.0 + uT * 0.11));
      cor = mix(cor, uFundo * 0.6, corte(0.56, r1.g) * 0.55 * uTormenta);
      cor = mix(cor, uEspuma, corte(0.9, r1.r * 0.75 + r2.r * 0.55) * 0.75 * uTormenta);
    }

    // sombra de nuvem
    float nuvem = smoothstep(0.57, 0.68, texture2D(uRuido, p / 170.0 + vec2(uT * 0.009, uT * 0.003)).g + (torce.r - 0.5) * 0.1);
    cor *= 1.0 - nuvem * vec3(0.27, 0.18, 0.08) * (1.0 - uNoite * 0.6);

    // tempo fechado: água cinzenta e escura, antes das cores de perigo
    float cinza = dot(cor, vec3(0.3, 0.55, 0.15));
    cor = mix(cor, mix(cor, vec3(cinza), 0.35) * vec3(0.72, 0.78, 0.9), uChuva);
    cor = mix(cor, mix(cor, vec3(cinza), 0.3) * vec3(0.36, 0.41, 0.66), uTormenta);

    ${MAR_DOS_MUNDOS}

    // ilhas: banco de areia turquesa, luz dançando no raso, espuma que encosta na praia e marolas que se desfazem
    float serrilha = (torce.r - 0.5) * 1.8 + (texture2D(uRuido, p / 11.0 + uT * 0.02).g - 0.5) * 1.2;
    float bolhas = fino.a;
    for (int i = 0; i < ${ILHAS_PERTO}; i++) {
      float d = length(p - uIlhas[i].xy) - uIlhas[i].z;
      if (d > 8.0) continue;
      float ds = d + serrilha;
      cor = mix(cor, uClaro, clamp((8.0 - ds) * 0.2, 0.0, 0.8));
      float onda = fract(d * 0.27 - uT * 0.32 + torce.g * 0.5);
      float longe = clamp((d - 0.8) * 0.23, 0.0, 1.0);
      float marola = liso(0.8 + 0.08 * longe, onda) * (1.0 - longe) * liso(0.2 + longe * 0.55, bolhas + torce.r * 0.3);
      if (ds < 5.0) {
        cor = mix(cor, mix(uRaso, uClaro, 0.5), 1.0 - liso(3.6, ds));
        cor = mix(cor, uRaso, 1.0 - liso(2.0, ds));
        cor = mix(cor, mix(uRaso, uAreia, 0.55), 1.0 - liso(0.95, ds));
        cor = mix(cor, uEspuma, clamp(1.0 - c2 * 10.0, 0.0, 1.0) * clamp((4.6 - ds) * 0.3, 0.0, 0.55));
        float borda = 1.0 - liso(0.55 + 0.25 * sin(uT * 1.6 + torce.r * 9.0), ds);
        float rendado = (1.0 - liso(1.4, ds)) * liso(0.62, bolhas);
        marola = max(marola, max(borda, rendado));
      }
      cor = mix(cor, uEspuma, marola);
    }

    // espuma em volta do casco, e à noite o clarão quente das lanternas
    vec2 rel = p - uCasco.xy;
    float r2 = dot(rel, rel);
    if (r2 < 140.0) {
      vec2 frente = vec2(cos(uCasco.z), sin(uCasco.z));
      vec2 l = vec2(dot(rel, frente), dot(rel, vec2(-frente.y, frente.x)));
      vec2 meio = uCascoTam * vec2(0.5, 0.52);
      float d = (length(l / meio) - 1.0) * meio.y;
      float proa = smoothstep(-0.2, 1.0, l.x / meio.x) * uCasco.w;
      float ds = d + serrilha * 0.55;
      cor = mix(cor, mix(cor, uRaso, 0.7), 1.0 - corte(0.6 + proa * 0.6, ds));
      cor = mix(cor, uEspuma, 1.0 - corte(0.12 + proa * 0.55, ds));
      cor = mix(cor, uEspuma, (1.0 - liso(0.5 + proa, ds)) * liso(0.55, bolhas));
    }
    float lua = 0.0;
    if (uNoite > 0.0) {
      cor += vec3(0.24, 0.12, 0.0) * uNoite * exp(-r2 / (uCascoTam.x * uCascoTam.x * 1.3)) * (0.9 + 0.1 * sin(uT * 7.0 + p.x));
      // o caminho da lua: um rastro prateado que treme acima do navio, à esquerda
      vec2 lr = rel - vec2(-10.0, -15.0);
      lua = uNoite * max(0.0, 1.0 - lr.x * lr.x / 60.0 - lr.y * lr.y / 600.0);
      cor = mix(cor, uBrilho, lua * (0.07 + 0.32 * liso(0.72, fract(p.y * 0.55 + torce.r * 3.0 + uT * 0.25)) * liso(0.52, fino.r)));
    }

    // lantejoulas: acendem só nas encostas que o balanço vira para o sol
    float claridade = (1.0 - nuvem) * (1.0 - uChuva);
    float virada = max(clamp((encosta - 0.03) * 9.0, 0.0, 1.0) * clamp((largo.r - 0.34) * 3.6, 0.0, 1.0), lua);
    if (virada * claridade > 0.15) {
      vec2 pl = q * 1.35;
      vec2 cl = floor(pl);
      vec2 s2 = fract(sin(vec2(dot(cl, vec2(127.1, 311.7)), dot(cl, vec2(269.5, 183.3)))) * 43758.5453);
      float acende = smoothstep(0.55, 1.0, sin(uT * (3.0 + s2.x * 3.0) + s2.y * 40.0)) * step(0.62, s2.x);
      vec2 e = abs(fract(pl) - 0.5);
      cor = mix(cor, uBrilho, clamp((0.34 * acende - e.x - e.y) * 12.0, 0.0, 1.0) * virada * claridade);
    }

    // pingos de chuva: anéis que abrem e somem
    if (uChuva > 0.01) {
      for (int k = 0; k < 2; k++) {
        vec2 pr = p / 3.1 + float(k) * vec2(0.47, 0.71);
        vec2 cel = floor(pr);
        vec3 s1 = fract(sin(vec3(dot(cel, vec2(127.1, 311.7)), dot(cel, vec2(269.5, 183.3)), dot(cel, vec2(419.2, 371.9)))) * 43758.5453);
        float f = fract(uT * 1.5 + s1.z);
        float d = length(fract(pr) - 0.25 - 0.5 * s1.xy) * 3.1;
        float aro = 1.0 - corte(0.065, abs(d - f * 1.1));
        cor = mix(cor, vec3(0.82, 0.93, 1.0), aro * (1.0 - f) * step(s1.x, uChuva * 0.45) * 0.42);
      }
    }

    // brilhos em estrela
    vec2 celula = floor(p / 5.0);
    vec3 s = fract(sin(vec3(dot(celula, vec2(127.1, 311.7)), dot(celula, vec2(269.5, 183.3)), dot(celula, vec2(113.5, 271.9)))) * 43758.5453);
    float pisca = pow(max(0.0, sin(uT * (1.4 + s.z * 1.6) + s.z * 40.0)), 10.0) * step(0.45, fract(s.x * 7.0)) * claridade;
    if (pisca > 0.02) {
      vec2 e = abs(p - (celula + 0.2 + 0.6 * s.xy) * 5.0);
      float estrela = sqrt(e.x) + sqrt(e.y);
      cor = mix(cor, uBrilho, 1.0 - corte(sqrt(pisca * 0.8), estrela));
    }

    // perto das minas a água apodrece; no raio, a linha da morte
    float centro = length(p);
    float perto = smoothstep(uRaio - uFaixa, uRaio, centro + serrilha * 3.0);
    vec3 podre = mix(uAbismo, cor * vec3(0.55, 0.22, 0.5), 0.5);
    cor = mix(cor, podre, perto * (0.82 + 0.12 * uPerigo));
    float listra = corte(0.78, fract((centro + serrilha * 1.6) * 0.11 - uT * 0.3));
    cor = mix(cor, uPerigoCor, listra * perto * perto * (0.1 + 0.16 * uPerigo));
    float linhaMorte = 1.0 - corte(0.55, abs(centro - uRaio + 1.3 + serrilha * 0.3));
    cor = mix(cor, uPerigoCor, linhaMorte * (0.75 + 0.25 * sin(uT * 5.0)));

    cor = mix(cor, vec3(0.75, 0.85, 1.0), uClarao * 0.35);
    cor = mix(cor, uNevoa.rgb, smoothstep(uNevoa.a - 7.0, uNevoa.a + 14.0, p.x + (largo.r - 0.5) * 18.0 + (torce.g - 0.5) * 6.0) * 0.96);

    gl_FragColor = vec4(cor, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

// esteira: fita com o histórico da popa, abrindo em V
const AMOSTRAS = 34;
const INTERVALO = 0.09;
const VIDA = AMOSTRAS * INTERVALO * 0.96;

const VERTICE_ESTEIRA = /* glsl */`
  precision highp float;
  ${ONDAS_GLSL}
  attribute vec4 dado; // lado -1..1, idade 0..1, força, meia-largura
  varying vec4 vD;
  varying vec2 vP;
  #include <fog_pars_vertex>
  void main() {
    vD = dado;
    vP = position.xz;
    vec4 mvPosition = viewMatrix * vec4(position.x, alturaMar(position.xz) + 0.09, position.z, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const FRAGMENTO_ESTEIRA = /* glsl */`
  precision highp float;
  uniform sampler2D uRuido;
  uniform vec3 uEspuma, uRaso;
  uniform float uT;
  varying vec4 vD;
  varying vec2 vP;
  #include <fog_pars_fragment>
  void main() {
    float lado = abs(vD.x);
    float idade = vD.y;
    vec4 r = texture2D(uRuido, vP / 9.0 + vec2(uT * 0.03, 0.0));
    vec4 fino = texture2D(uRuido, vP / 4.3 - vec2(0.0, uT * 0.05));
    float m = lado * vD.w; // metros a partir do meio
    // braços do V: crista cheia junto do casco, que vai se quebrando em bolhas
    float grossura = min(0.85 * (1.0 - idade) + 0.18, vD.w * 0.36);
    float borda = vD.w * 0.96 - m + (r.r - 0.5) * 1.1;
    float braco = step(0.0, borda) * step(borda, grossura) * step(idade * 1.15, r.g * 0.6 + fino.a * 0.6);
    // uma segunda marola, mais fina, por dentro
    float dentro = borda - grossura - 0.9 - idade * 1.3;
    float marola = step(0.0, dentro) * step(dentro, 0.3 * (1.0 - idade)) * step(idade * 1.3 + 0.15, fino.r + r.g * 0.4);
    // riscos curvos entre os braços e o miolo revolto atrás da popa
    float risco = step(0.86, fract(idade * 13.0 + lado * 1.5 - uT * 0.2)) * step(lado, 0.85) * step(idade * 1.6 + 0.2, r.r);
    float miolo = step(m + (fino.g - 0.5) * 1.6, 0.42 * (1.0 - idade * 0.5)) * step(idade * 1.6 + fino.a * 0.7, r.r + 0.45);
    float claro = step(lado, 0.82) * (1.0 - idade) * (0.3 - lado * 0.12);
    float branco = max(max(braco, miolo), max(marola, risco) * 0.75);
    float alfa = max(branco * (1.0 - idade * idade) * 0.94, claro) * vD.z;
    if (alfa < 0.02) discard;
    gl_FragColor = vec4(mix(uRaso, uEspuma, branco), alfa);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function criarMar(palco) {
  const cor = (c) => ({ value: new THREE.Color(c) });
  const ondas = {
    uOnda: { value: ONDAS.map(([dx, dz, k, a]) => new THREE.Vector4(dx, dz, k, a)) },
    uVel: { value: ONDAS.map((o) => o[4]) },
    uT: { value: 0 },
  };
  const ruido = { value: texturaRuido() };
  const u = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...ondas, uRuido: ruido,
    uFundao: cor('#000'), uFundo: cor('#000'), uMeio: cor('#000'), uClaro: cor('#000'), uRaso: cor('#000'), uEspuma: cor('#000'),
    uSombra: cor('#000'), uBrilho: cor('#000'), uAreia: cor('#e9d58e'), uNoite: { value: 0 },
    uPerigoCor: cor('#ff2e88'), uAbismo: cor('#3a1650'),
    uIlhas: { value: Array.from({ length: ILHAS_PERTO }, () => new THREE.Vector3(9999, 9999, 0)) },
    uCasco: { value: new THREE.Vector4() }, uCascoTam: { value: new THREE.Vector2(5, 2) },
    uRaio: { value: 230 }, uFaixa: { value: 36 }, uPerigo: { value: 0 },
    uChuva: { value: 0 }, uTormenta: { value: 0 }, uClarao: { value: 0 },
    uTema: { value: new THREE.Vector4() }, uNevoa: { value: new THREE.Vector4(0, 0, 0, 1e6) },
  };
  const mar = new THREE.Mesh(malha(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTICE, fragmentShader: FRAGMENTO, fog: true }));
  mar.frustumCulled = false;
  mar.renderOrder = -1;

  const posicoes = new Float32Array((AMOSTRAS + 1) * 6);
  const dados = new Float32Array((AMOSTRAS + 1) * 8);
  const fita = new THREE.BufferGeometry();
  fita.setAttribute('position', new THREE.BufferAttribute(posicoes, 3).setUsage(THREE.DynamicDrawUsage));
  fita.setAttribute('dado', new THREE.BufferAttribute(dados, 4).setUsage(THREE.DynamicDrawUsage));
  const indices = [];
  for (let i = 0; i < AMOSTRAS; i++) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  fita.setIndex(indices);
  const esteira = new THREE.Mesh(fita, new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...ondas, uRuido: ruido, uEspuma: u.uEspuma, uRaso: u.uRaso },
    vertexShader: VERTICE_ESTEIRA, fragmentShader: FRAGMENTO_ESTEIRA,
    fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  esteira.frustumCulled = false;
  palco.cena.add(mar, esteira);

  // anel circular de amostras da popa: x, z, direção x, direção z, instante, força
  const hist = Array.from({ length: AMOSTRAS }, () => ({ x: 0, z: 0, dx: 1, dz: 0, t: -99, f: 0 }));
  const agora = { x: 0, z: 0, dx: 1, dz: 0, t: 0, f: 0 };
  let cabeca = 0;
  const perto = new Array(ILHAS_PERTO);
  const longe = new Float32Array(ILHAS_PERTO);

  function ilhasPerto(mundo, x, z) {
    let n = 0;
    for (const ilha of mundo.ilhas) {
      const d = Math.hypot(ilha.x - x, ilha.z - z) - ilha.raio;
      if (n === ILHAS_PERTO && d >= longe[n - 1]) continue;
      let k = n < ILHAS_PERTO ? n++ : n - 1;
      while (k > 0 && longe[k - 1] > d) { longe[k] = longe[k - 1]; perto[k] = perto[k - 1]; k--; }
      longe[k] = d;
      perto[k] = ilha;
    }
    for (let i = 0; i < ILHAS_PERTO; i++) {
      if (i < n) u.uIlhas.value[i].set(perto[i].x, perto[i].z, perto[i].raio);
      else u.uIlhas.value[i].set(9999, 9999, 0);
    }
  }

  function escrever(i, a, tempo, j) {
    const idade = Math.min(1, Math.max(0, (tempo - a.t) / VIDA));
    const meia = j.largura * 0.3 + idade * VIDA * 3.1;
    const forca = idade >= 1 ? 0 : a.f;
    for (let l = 0; l < 2; l++) {
      const lado = l ? 1 : -1;
      const v = i * 2 + l;
      posicoes[v * 3] = a.x - a.dz * meia * lado;
      posicoes[v * 3 + 2] = a.z + a.dx * meia * lado;
      dados[v * 4] = lado;
      dados[v * 4 + 1] = idade;
      dados[v * 4 + 2] = forca;
      dados[v * 4 + 3] = meia;
    }
  }

  function atualizarEsteira(mundo) {
    const j = foco(mundo);
    const tempo = mundo.tempo;
    const v = Math.hypot(j.vx, j.vz);
    if (v > 0.6) { agora.dx = j.vx / v; agora.dz = j.vz / v; }
    agora.x = j.x - Math.cos(j.rumo) * j.comprimento * 0.42;
    agora.z = j.z - Math.sin(j.rumo) * j.comprimento * 0.42;
    agora.t = tempo;
    agora.f = Math.min(1, Math.max(0, (v - 1) / 7));
    const ultima = hist[cabeca];
    if (tempo - ultima.t >= INTERVALO) {
      cabeca = (cabeca + 1) % AMOSTRAS;
      Object.assign(hist[cabeca], agora);
    }
    escrever(0, agora, tempo, j);
    for (let i = 0; i < AMOSTRAS; i++) escrever(i + 1, hist[(cabeca - i + AMOSTRAS) % AMOSTRAS], tempo, j);
    fita.attributes.position.needsUpdate = true;
    fita.attributes.dado.needsUpdate = true;
  }

  return {
    atualizar(mundo, dt, t) {
      const j = foco(mundo);
      mar.position.set(Math.round(j.x / PASSO) * PASSO, 0, Math.round(j.z / PASSO) * PASSO);
      ondas.uT.value = t;
      u.uRaio.value = mundo.config.mapa.raio;
      u.uPerigo.value = mundo.perigoMinas;
      // o anel do duelo aperta: a água podre aperta junto
      u.uFaixa.value = 36 * (mundo.config.mapa.avisoMinas / CONFIG.mapa.avisoMinas);
      u.uChuva.value = ceu.chuva;
      u.uTormenta.value = ceu.tormenta;
      u.uClarao.value = ceu.clarao;
      u.uFundao.value.copy(hora.abismo);
      u.uFundo.value.copy(hora.agua);
      u.uMeio.value.copy(hora.meio);
      u.uClaro.value.copy(hora.claro);
      u.uRaso.value.copy(hora.raso);
      u.uEspuma.value.copy(hora.espuma);
      u.uSombra.value.copy(hora.sombra);
      u.uBrilho.value.copy(hora.brilho);
      u.uAreia.value.copy(hora.areia).multiplyScalar(1 - 0.4 * hora.noite);
      u.uTema.value.set(hora.mata, hora.brejo, hora.brasa, hora.gelo);
      u.uNevoa.value.set(hora.fundo.r, hora.fundo.g, hora.fundo.b, mundo.fase?.limite ?? 1e6);
      u.uNoite.value = hora.noite;
      u.uCasco.value.set(j.x, j.z, j.rumo, Math.min(1, Math.hypot(j.vx, j.vz) / 11));
      u.uCascoTam.value.set(j.comprimento, j.largura);
      ilhasPerto(mundo, j.x, j.z);
      atualizarEsteira(mundo);
    },
    reagir() {},
    recomecar() {
      for (const a of hist) { a.t = -99; a.f = 0; }
    },
  };
}
