// O que a água de cada mundo tem a mais. Entra no meio do shader do mar, antes das ilhas: tudo fica por baixo dos bichos.
export const MAR_DOS_MUNDOS = /* glsl */`
    // mata: sombra da copa das árvores, com frestas de sol
    if (uTema.x > 0.01) {
      vec4 copa = texture2D(uRuido, p / 58.0 + vec2(sin(uT * 0.25) * 0.012, uT * 0.0015));
      float folhas = texture2D(uRuido, p / 13.0 + vec2(sin(uT * 0.9 + p.y * 0.1), cos(uT * 0.7)) * 0.012).r;
      float sombra = corte(0.54, copa.r + (folhas - 0.5) * 0.45);
      cor = mix(cor, cor * vec3(0.5, 0.62, 0.6), sombra * uTema.x);
      float fresta = corte(0.73, copa.g * 0.55 + folhas * 0.45 + 0.04 * sin(uT + p.x * 0.3)) * (1.0 - sombra);
      cor = mix(cor, vec3(0.55, 0.78, 0.22), fresta * 0.4 * uTema.x);
    }
    // brejo: lentilha-d'água boiando e névoa rasteira
    if (uTema.y > 0.01) {
      float mancha = corte(0.58, texture2D(uRuido, p / 41.0 + vec2(uT * 0.002, 0.3)).g + (torce.r - 0.5) * 0.3);
      float folhinha = 1.0 - corte(0.2, texture2D(uRuido, p / 9.0 + (torce.rg - 0.5) * 0.04).a);
      cor = mix(cor, vec3(0.26, 0.34, 0.03), folhinha * mancha * 0.8 * uTema.y);
      float n1 = texture2D(uRuido, p / vec2(64.0, 34.0) + vec2(uT * 0.008, 0.0)).r;
      float n2 = texture2D(uRuido, p / vec2(31.0, 19.0) - vec2(uT * 0.014, uT * 0.003)).g;
      cor = mix(cor, vec3(0.45, 0.52, 0.3), smoothstep(0.42, 0.75, n1 * 0.62 + n2 * 0.38) * 0.62 * uTema.y);
    }
    // brasa: veios de lava lá no fundo, respirando, e fagulhas acesas
    if (uTema.z > 0.01) {
      float veio = texture2D(uRuido, q / 47.0 + vec2(uT * 0.002, -uT * 0.001)).b;
      float onde = corte(0.5, texture2D(uRuido, p / 90.0 + 0.4).r);
      float respira = 0.7 + 0.3 * sin(uT * 1.4 + torce.r * 12.0);
      cor = mix(cor, vec3(0.3, 0.025, 0.012), (1.0 - corte(0.13, veio)) * onde * 0.45 * uTema.z);
      cor = mix(cor, vec3(0.85, 0.2, 0.015), (1.0 - corte(0.028, veio)) * onde * respira * 0.75 * uTema.z);
    }
    // gelo: cacos boiando e a aurora refletida
    if (uTema.w > 0.01) {
      vec2 cel = floor(p / 8.0);
      vec3 s3 = fract(sin(vec3(dot(cel, vec2(127.1, 311.7)), dot(cel, vec2(269.5, 183.3)), dot(cel, vec2(419.2, 371.9)))) * 43758.5453);
      vec2 d = p - (cel + 0.25 + 0.5 * s3.xy) * 8.0;
      float a = atan(d.y, d.x);
      float caco = length(d) * (1.0 + 0.22 * sin(a * 3.0 + s3.z * 20.0) + 0.14 * sin(a * 5.0 - s3.x * 9.0));
      float tam = step(0.78, s3.z) * (0.4 + s3.x * 0.9);
      cor = mix(cor, vec3(0.3, 0.72, 0.85), (1.0 - liso(tam + 0.35, caco)) * step(0.1, tam) * uTema.w);
      cor = mix(cor, vec3(0.72, 0.88, 0.97), (1.0 - liso(tam, caco)) * step(0.1, tam) * 0.8 * uTema.w);
      float onda = p.x * 0.085 + p.y * 0.035 + largo.r * 7.0 + sin(p.y * 0.07 + uT * 0.35) * 1.6;
      float fita = pow(max(0.0, sin(onda + uT * 0.22)), 5.0);
      float outra = pow(max(0.0, sin(onda * 0.63 - uT * 0.17 + 2.0)), 7.0);
      float riscas = 0.7 + 0.3 * sin(p.x * 1.3 + torce.g * 9.0);
      cor = mix(cor, vec3(0.12, 0.95, 0.55), fita * riscas * 0.6 * uTema.w);
      cor = mix(cor, vec3(0.55, 0.28, 0.95), outra * riscas * 0.5 * uTema.w);
    }
`;
