// A folha da porta: um retângulo só. O relevo da chapa, o metal escovado e o número saem do material.
import * as THREE from "three";
import { naParede, type Receita, type Uniformes } from "./luz-na-parede";

const VERTICE = {
  declara: /* glsl */ `
attribute vec4 porta; // os três algarismos e um sorteio
uniform float larguras[10];
varying vec3 vFolha;
flat varying vec4 vPorta, vCorte;
flat varying vec3 vFace, vT, vB, vN;
`,
  calcula: /* glsl */ `
vFolha = position;
vPorta = porta;
vFace = normal;
vec3 larg = vec3(larguras[int(porta.x)], larguras[int(porta.y)], larguras[int(porta.z)]);
float meio = (larg.x + larg.y + larg.z) * 0.5;
vCorte = vec4(-meio, larg.x - meio, larg.x + larg.y - meio, meio); // onde começa e acaba cada algarismo
mat3 eixos = normalMatrix;
#ifdef USE_INSTANCING
eixos = normalMatrix * mat3(instanceMatrix);
#endif
vT = normalize(eixos[0]);
vB = normalize(eixos[1]);
vN = normalize(eixos[2]);
`,
};

const FUNCOES = /* glsl */ `
varying vec3 vFolha;
flat varying vec4 vPorta, vCorte;
flat varying vec3 vFace, vT, vB, vN;
uniform sampler2D uAlgarismos, uMetal;
const float CORPO = 0.2408; // tamanho da letra
const float CONTRASTE = 2.7; // entre o número e o metal em volta
const vec3 TINTA = vec3(0.40, 0.395, 0.405);

// Quina de estamparia: d é a distância até ela, w a largura e ponto o tamanho de um ponto da tela.
// Menor que ele, ela espalha e enfraquece em vez de piscar.
float quina(float d, float w, float ponto) {
  float f = max(ponto * 2.4, w);
  float t = clamp(d / f + 0.5, 0.0, 1.0);
  return 6.0 * t * (1.0 - t) * w / f;
}

// Um retângulo de meia medida m, com o canto cortado em c.
// x: distância até ele, negativa dentro. yz: para que lado fica a borda mais próxima.
vec3 caixa(vec2 p, vec2 m, float c) {
  vec2 a = abs(p) - m;
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  float k = (a.x + a.y + c) * 0.70711;
  if (c > 0.0 && k > max(a.x, a.y)) return vec3(k, s * 0.70711);
  return a.x > a.y ? vec3(a.x, s.x, 0.0) : vec3(a.y, 0.0, s.y);
}

// O número da porta, montado com os algarismos.
// x: distância até a borda, positiva dentro. y: tinta. zw: para onde fica o miolo do traço.
vec4 numero(vec2 p, vec2 gx, vec2 gy) {
  vec2 q = (p - vec2(0.45, 0.4288)) / CORPO;
  gx /= CORPO;
  gy /= CORPO;
  if (q.x < vCorte.x - 0.04 || q.x > vCorte.w + 0.04 || abs(q.y) > 0.46) return vec4(-1.0, 0.0, 0.0, 0.0);
  // Em qual dos três algarismos o ponto está, e onde esse algarismo começa e acaba
  float qual = vPorta.z;
  vec2 vai = vCorte.zw;
  if (q.x < vCorte.y) {
    qual = vPorta.x;
    vai = vCorte.xy;
  } else if (q.x < vCorte.z) {
    qual = vPorta.y;
    vai = vCorte.yz;
  }
  float doMeio = q.x - (vai.x + vai.y) * 0.5;
  vec2 lugar = vec2((qual + 0.5 + doMeio / 0.8) * 0.1, 0.5 + q.y); // casas de 0,8 corpo, dez por linha
  vec4 t = textureGrad(uAlgarismos, lugar, gx * vec2(0.125, 1.0), gy * vec2(0.125, 1.0));
  float d = (t.r - 0.5) * 0.12;
  float ponto = max(length(gx), length(gy));
  float nitida = smoothstep(-0.55, 0.55, d / max(ponto, 1e-5));
  return vec4(d * CORPO, mix(nitida, t.g, smoothstep(0.004, 0.010, ponto)), t.ba * 2.0 - 1.0);
}
`;

/** Além da sombra do batente, a da fechadura e a da maçaneta. */
const SOMBRA = /* glsl */ `
float sombra(vec3 d) {
  vec3 L = noMuro(d);
  float luz = sombraDoMuro(vMuro, L);
  if (vFace.z > 0.5 && vFolha.x > 0.5) {
    vec2 l = naFolha(L);
    vec2 p = vFolha.xy;
    float pen = 0.003 + 0.0022 * length(l);
    float espelho = caixa(p + l * 0.012 - vec2(0.8, -0.05), vec2(0.038, 0.155), 0.012).x;
    luz *= smoothstep(-pen, pen, min(daMacaneta(p, l, 0.052), espelho));
  }
  return luz;
}
`;

const DEPOIS = {
  map_fragment: /* glsl */ `
vec2 pf = vFolha.xy;
vec2 pm = pf - vec2(0.45, 0.0);
vec2 gx = dFdx(pf);
vec2 gy = dFdy(pf);
float ponto = max(length(gx), length(gy));
vec2 noMetal = vec2(pf.x + vFolha.z, pf.y) * vec2(1.1111, 0.66667) + vPorta.w * vec2(7.31, 3.77);
vec4 met = texture2D(uMetal, noMetal);
vec2 incl = vec2((met.g - 0.5) * 0.09, 0.0); // a inclinação do relevo
float oclui = 1.0;
float tinta = 0.0;
float halo = 0.0;

if (abs(vFace.z) > 0.5) {
  // Chapa estampada: o miolo é rebaixado, e um dos cantos é cortado como nos botões do site
  vec3 m = caixa(pm, vec2(0.405, 0.705), pm.x > 0.0 && pm.y > 0.0 ? 0.085 : 0.0);
  incl -= m.yz * quina(m.x, 0.011, fwidth(m.x)) * 0.3;
  oclui *= 1.0 - 0.25 * (1.0 - smoothstep(-0.004, 0.004, m.x)) * exp(min(m.x, 0.0) / 0.016);
}

if (vFace.z > 0.5) {
  // A quina da folha, e a sombra que mora entre ela e o batente enquanto está fechada
  vec3 b = caixa(pm, vec2(0.45, 0.75), 0.0);
  float presa = 1.0;
  #ifdef GIRA
  presa = 1.0 - smoothstep(0.0, 0.2, uAberta.x);
  #endif
  oclui *= 1.0 - 0.55 * presa * exp(b.x / 0.02);
  incl += b.yz * quina(b.x + 0.003, 0.006, fwidth(b.x)) * 0.45;

  // Número gravado no metal e preenchido com tinta: a parede do traço pega luz de um lado e sombra do outro
  vec4 num = numero(pf, gx, gy);
  incl += num.zw * quina(num.x - 0.0022, 0.0052, ponto) * 0.8;
  float cheia = num.y * smoothstep(-0.0005, 0.0045, num.x + ponto);
  tinta = mix(cheia, num.y, smoothstep(0.0015, 0.004, ponto));
  halo = 1.0 - smoothstep(0.0, 0.17, length(max(abs(pf - vec2(0.45, 0.4338)) - vec2(0.17, 0.05), 0.0)));
} else if (vFace.z < -0.5) {
  diffuseColor.rgb = vec3(0.16); // o avesso é pintado de claro, para devolver a luz do corredor
}

float gasta = smoothstep(0.55, 0.95, met.a) * 0.8;
tinta *= 1.0 - gasta * 0.5;
diffuseColor.rgb *= 1.0 + ((met.r - 0.5) * 0.10 + (met.b - 0.5) * 0.09) * (abs(vFace.z) > 0.5 ? 1.0 : 0.4);
`,
  color_fragment: /* glsl */ `
diffuseColor.rgb = mix(diffuseColor.rgb, TINTA * (0.94 + 0.12 * met.r) * (1.0 - 0.10 * met.b), tinta);
`,
  roughnessmap_fragment: /* glsl */ `
roughnessFactor = mix(0.45 + (met.r - 0.5) * 0.16 + (met.b - 0.5) * 0.10 - gasta * 0.1, 0.82, tinta);
`,
  metalnessmap_fragment: /* glsl */ `
metalnessFactor = mix(0.45, 0.0, tinta);
`,
  normal_fragment_maps: /* glsl */ `
if (abs(vFace.z) > 0.5) {
  normal = normalize(vN * vFace.z + (vT * incl.x + vB * incl.y) * mix(1.0, 0.35, tinta));
} else {
  normal = normalize(normal + (abs(vFace.x) > 0.5 ? vN : vT) * incl.x * 0.12);
}
`,
  aomap_fragment: /* glsl */ `
reflectedLight.indirectDiffuse *= oclui;
reflectedLight.indirectSpecular *= oclui;
reflectedLight.directDiffuse *= mix(1.0, oclui, 0.6);
reflectedLight.directSpecular *= mix(1.0, oclui, 0.6);
`,
};

/** O vermelho dobra a quina de trás da folha aberta. */
const BORDA = /* glsl */ `
#ifdef GIRA
if (abs(vFace.z) < 0.5) rubro += uAberta.x * (0.04 + 0.55 * exp(-(vFolha.z + 0.04) / 0.005));
#endif
`;

const TETO = /* glsl */ `
float teto = mix(0.32, 8.0, tinta);
vec3 naTinta = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; // o que a tinta mostraria aqui
naTinta = naTinta * TINTA / max(material.diffuseContribution, 1e-4);
`;

/** O número sempre se lê: em volta dele, o metal fica CONTRASTE vezes abaixo da tinta, sob a mesma luz. */
const TELA = /* glsl */ `
if (halo > 0.0) {
  #ifdef TONE_MAPPING
  naTinta = toneMapping(naTinta);
  #endif
  const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
  float claro = min(dot(naTinta, Y), 1.0);
  float brilho = dot(gl_FragColor.rgb, Y);
  float maximo = max((claro + 0.05) / CONTRASTE - 0.05, claro * 0.3);
  float joelho = maximo * 0.5;
  if (brilho > joelho) {
    gl_FragColor.rgb *= mix(1.0, comTeto(brilho, joelho, maximo) / brilho, halo * (1.0 - tinta));
  }
}
`;

const RECEITA: Receita = {
  vertice: VERTICE,
  antes: FUNCOES,
  sombra: SOMBRA,
  depois: DEPOIS,
  borda: BORDA,
  teto: TETO,
  tela: TELA,
};

/**
 * O material das folhas. A geometria precisa do atributo `porta`: os três algarismos e um número de 0 a 1,
 * que escolhe o pedaço de metal.
 */
export function materialDaFolha(uniformes: Uniformes, nome: string, definicoes?: Record<string, number>) {
  const material = new THREE.MeshStandardMaterial({ color: 0x3a3a42 });
  return naParede(material, uniformes, nome, { ...RECEITA, definicoes });
}
