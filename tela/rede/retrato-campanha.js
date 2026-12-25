// O que o retrato leva a mais na campanha: objetivo, missões, moedas e perigos.
// Só vai o que mudou. Na leitura nada é de confiança: o que não presta fica como estava.
const SITUACOES = ['aberta', 'cumprida', 'perdida'];
const PERIGOS = ['correnteza', 'lodo', 'erupcao', 'gelo'];
const TETO = 60; // pontos, missões e perigos de um retrato

const r2 = (v) => Math.round(v * 100) / 100;
const num = (v, padrao = 0) => (Number.isFinite(v) && Math.abs(v) < 1e7 ? v : padrao);
const lista = (v) => (Array.isArray(v) ? v.slice(0, TETO).filter(Array.isArray) : []);
const palavra = (v) => (typeof v === 'string' ? v.slice(0, 20) : '');

// `memoria`: o que este convidado já tem (um Map por emissor)
export function empacotarCampanha(memoria, mundo, r) {
  const mudou = (chave, valor) => {
    const texto = JSON.stringify(valor);
    if (memoria.get(chave) === texto) return false;
    memoria.set(chave, texto);
    return true;
  };
  const o = mundo.objetivo;
  if (o) {
    const q = [o.tipo, o.feito, o.total, Number.isFinite(o.resta) ? Math.ceil(o.resta) : -1,
      (o.pontos ?? []).map((p) => [p.id, r2(p.x), r2(p.z), r2(p.raio), r2(p.progresso ?? 0), +!!p.feito])];
    if (mudou('q', q)) r.q = q;
  }
  const u = (mundo.missoes ?? []).map((m) => [m.tipo, m.valor, m.parte, Math.floor(m.feito) || 0, SITUACOES.indexOf(m.situacao)]);
  if (mudou('u', u)) r.u = u;
  const g = [mundo.moedas || 0, r2(mundo.feito ?? 0)];
  if (mudou('g', g)) r.g = g;

  // o convidado conta sozinho `aviso` e `idade`: só vai de novo se o relógio do perigo pular
  const vivos = new Set();
  const novos = [];
  for (const p of mundo.perigos ?? []) {
    vivos.add(p.id);
    const a = `${p.tipo},${Math.round(p.x * 4)},${Math.round(p.z * 4)},${Math.round(p.raio * 4)},${r2(p.rumo ?? 0)},${p.forca},${p.aviso > 0 ? Math.round((mundo.tempo + p.aviso) * 2) : 0},${Math.round((mundo.tempo - (p.idade ?? 0)) * 2)}`;
    if (memoria.get(`h${p.id}`) === a) continue;
    memoria.set(`h${p.id}`, a);
    novos.push([p.id, PERIGOS.indexOf(p.tipo), r2(p.x), r2(p.z), r2(p.raio), r2(p.rumo ?? 0), r2(p.forca ?? 0), r2(p.aviso ?? 0), r2(p.idade ?? 0), r2(p.comprimento ?? 0)]);
  }
  const tidos = memoria.get('hs') ?? new Set();
  const sumiram = [...tidos].filter((id) => !vivos.has(id));
  for (const id of sumiram) memoria.delete(`h${id}`);
  memoria.set('hs', vivos);
  if (novos.length) r.h = novos;
  if (sumiram.length) r.hx = sumiram;
}

export function aplicarCampanha(mundo, r) {
  if (Array.isArray(r.q)) {
    const [tipo, feito, total, resta, pontos] = r.q;
    mundo.objetivo = {
      tipo: palavra(tipo), feito: num(feito), total: num(total), ...(num(resta, -1) >= 0 ? { resta } : {}),
      pontos: lista(pontos).map(([id, x, z, raio, progresso, pronto]) => ({ id: num(id), x: num(x), z: num(z), raio: num(raio), progresso: Math.max(0, Math.min(1, num(progresso))), feito: !!pronto })),
    };
  }
  if (Array.isArray(r.u)) mundo.missoes = lista(r.u).map(([tipo, valor, parte, feito, situacao]) => ({ tipo: palavra(tipo), valor: num(valor), parte: num(parte), feito: num(feito), situacao: SITUACOES[situacao] ?? 'aberta' }));
  if (Array.isArray(r.g)) { mundo.moedas = Math.max(0, num(r.g[0])); mundo.feito = Math.max(0, Math.min(1, num(r.g[1]))); }
  if (!r.h && !r.hx) return;
  const perigos = new Map((mundo.perigos ?? []).map((p) => [p.id, p]));
  if (Array.isArray(r.hx)) for (const id of r.hx) perigos.delete(id);
  for (const [id, tipo, x, z, raio, rumo, forca, aviso, idade, comprimento] of lista(r.h)) {
    if (!PERIGOS[tipo] || ![id, x, z, raio].every((v) => Number.isFinite(v))) continue;
    const p = perigos.get(id) ?? {};
    Object.assign(p, { id, tipo: PERIGOS[tipo], x, z, raio, rumo: num(rumo), forca: num(forca), aviso: num(aviso), idade: num(idade), comprimento: num(comprimento) });
    perigos.set(id, p);
  }
  mundo.perigos = [...perigos.values()].slice(0, TETO);
}

export function avancarCampanha(mundo, dt) {
  for (const p of mundo.perigos ?? []) { p.idade += dt; p.aviso = Math.max(0, p.aviso - dt); }
}
