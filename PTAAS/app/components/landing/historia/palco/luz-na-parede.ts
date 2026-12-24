// A luz que só a parede tem: sombra do batente e da maçaneta, vermelho do vão da 403 e teto do brilho.
// Tudo é conta dentro do material, e não mapa de sombra: por isso o celular vê o mesmo que o computador.
//
// Nomes que se repetem no GLSL: P é o ponto, N para onde a face olha e L a direção da luz.
import type * as THREE from "three";
import { aplicaLuz } from "./luz";
import { PORTA, glsl, lugar } from "./medidas";

const [px, py] = lugar(PORTA);

/** O vermelho da marca, um grão que tira as faixas do degradê e a luz que sai de um retângulo aceso. */
export const JANELA = /* glsl */ `
const vec3 VERMELHO = vec3(1.0, 0.0232, 0.0369); // #ff2a36

float grao() {
  return fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
}

vec3 aresta(vec3 a, vec3 b) {
  float x = dot(a, b);
  float y = abs(x);
  float v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.417594 + (4.1616724 + y) * y);
  return cross(a, b) * (x > 0.0 ? v : 0.5 * inversesqrt(max(1.0 - x * x, 1e-7)) - v);
}

// O retângulo a b c d visto de P: a direção média dele e, no comprimento, quanto dele se vê, de 0 a 1
vec3 janela(vec3 P, vec3 a, vec3 b, vec3 c, vec3 d) {
  a = normalize(a - P);
  b = normalize(b - P);
  c = normalize(c - P);
  d = normalize(d - P);
  return aresta(a, b) + aresta(b, c) + aresta(c, d) + aresta(d, a);
}

// Um retângulo do tamanho da porta, na profundidade z, visto de P. A origem é a dobradiça.
vec3 vao(vec3 P, float z) {
  return janela(P, vec3(0.0, -0.75, z), vec3(0.0, 0.75, z), vec3(0.9, 0.75, z), vec3(0.9, -0.75, z));
}
`;

const LUZ = /* glsl */ `
varying vec3 vMuro; // o ponto, nas medidas da parede
uniform vec3 uAberta; // quanto a 403 abriu, de 0 a 1, e o cosseno e o seno do ângulo dela
uniform float uGiro; // o quanto a maçaneta dela desceu
const vec3 CANTO = vec3(${glsl(px)}, ${glsl(py)}, 0.0); // a dobradiça da 403
${JANELA}
// Direções: da vista para a parede e da parede para a vista
vec3 noMuro(vec3 d) {
  return normalize((vec4(d, 0.0) * viewMatrix).xyz);
}
vec3 naVista(vec3 d) {
  return (viewMatrix * vec4(d, 0.0)).xyz;
}

// Sombra calculada: a do batente sobre a porta e a da folha aberta sobre a parede
float sombraDoMuro(vec3 P, vec3 L) {
  float luz = 1.0;
  float fundo = 0.1 - P.z; // quanto o ponto fica atrás da frente dos batentes
  float k = 1.0 / max(L.z, 0.03);
  if (fundo > 0.0005) {
    vec2 c = vec2(mod(P.x + 0.1, 1.1) - 0.1, mod(P.y + 0.85, 1.7) - 0.85); // o ponto, na porta dele
    vec2 q = c + L.xy * fundo * k; // onde o raio de luz cruza a frente dos batentes
    float pen = 0.0025 + 0.045 * fundo * k;
    float d;
    if (c.x > -0.0085 && c.x < 0.9085 && abs(c.y) < 0.7585) {
      vec2 b = min(q - vec2(-0.0085, -0.7585), vec2(0.9085, 0.7585) - q);
      d = min(b.x, b.y);
    } else {
      vec2 v = abs(vec2(mod(q.x + 0.65, 1.1) - 0.55, mod(q.y + 1.7, 1.7) - 0.85));
      d = P.z < -0.05 ? -1.0 : max(0.0485 - v.x, 0.0485 - v.y);
    }
    luz = smoothstep(-pen, pen, d);
  }
  #ifndef GIRA
  if (uAberta.x > 0.0) {
    // Vistos de cima: V é a folha aberta, W vai do ponto à dobradiça e D é a luz
    vec2 V = uAberta.yz;
    vec2 W = CANTO.xz - P.xz;
    vec2 D = L.xz;
    float den = D.x * V.y - D.y * V.x;
    float t = (W.x * V.y - W.y * V.x) / den;
    float u = (W.x * D.y - W.y * D.x) / den;
    if (t > 0.0) {
      float pen = 0.006 + 0.05 * t;
      float b = min(min(u, 0.9 - u), 0.75 - abs(P.y + L.y * t - CANTO.y));
      luz *= 1.0 - smoothstep(-pen, pen, b);
    }
  }
  #endif
  return luz;
}

// Distância de p ao traço que vai de a até b
float traco(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  vec2 w = p - a;
  return length(w - v * clamp(dot(w, v) / max(dot(v, v), 1e-9), 0.0, 1.0));
}

// Sombra da maçaneta num plano da folha, h abaixo dela.
// p e l nas medidas da folha: o ponto e o quanto a luz anda de lado por unidade de altura.
float daMacaneta(vec2 p, vec2 l, float h) {
  float giro = 0.0;
  #ifdef GIRA
  giro = uGiro;
  #endif
  vec2 eixo = vec2(0.8, 0.03);
  float cabo = traco(p + l * h, eixo, eixo - 0.1525 * vec2(cos(giro), sin(giro)));
  float haste = traco(p, eixo, eixo - l * h);
  return min(cabo, haste) - 0.0125;
}

// A direção da luz, do muro para a folha
vec2 naFolha(vec3 L) {
  #ifdef GIRA
  L = vec3(dot(L.xz, uAberta.yz), L.y, dot(L.xz, vec2(-uAberta.z, uAberta.y)));
  #endif
  return L.xy / max(L.z, 0.08);
}

// O vermelho que sai do vão. F aponta para a luz. Devolve a força da luz direta e a do ar aceso em volta.
// O que está virado para o vão recebe direto; a parede recebe o que bate no avesso da folha e volta.
vec2 vermelhoEm(vec3 P, out vec3 F) {
  vec3 Q = P - CANTO;
  float ca = uAberta.y;
  float sa = uAberta.z;
  float frente = Q.z * ca - Q.x * sa; // positivo do lado de fora da folha
  float direta = 0.0;
  float passa;
  F = vec3(0.0);
  #ifdef GIRA
  passa = 1.0 - smoothstep(-0.041, 0.0, frente);
  direta = 1.5 * passa;
  F = vao(Q, -0.07);
  #else
  float alto = 0.9 * sa - 0.04 * ca; // até onde a ponta da folha sai da parede
  passa = 1.0 - smoothstep(-0.12, 0.02, frente);
  if (Q.x > -0.0085 && Q.x < 0.9085 && abs(Q.y) < 0.7585 && Q.z < 0.0999) {
    // Dentro do batente: a luz vem do próprio vão
    F = vao(Q, -0.0701);
    direta = 1.5 * (1.0 - smoothstep(-0.05, 0.035, frente));
  } else if (alto > 0.1005) {
    // Na parede: a luz vem do pedaço do avesso da folha que passa da frente dos batentes
    vec2 A = vec2(0.04 * sa, -0.04 * ca);
    vec2 B = A + 0.9 * vec2(ca, sa);
    A = mix(A, B, (0.1 - A.y) / (B.y - A.y));
    F = janela(Q, vec3(A.x, -0.75, A.y), vec3(B.x, -0.75, B.y), vec3(B.x, 0.75, B.y), vec3(A.x, 0.75, A.y));
    direta = 3.2 * (1.0 - 0.574 * uAberta.x) * passa;
  }
  #endif
  float longe = length(vec3(max(abs(Q.xy - vec2(0.45, 0.0)) - vec2(0.45, 0.75), 0.0), max(Q.z - 0.1, 0.0)));
  float ar = 2.6 * exp(-3.0 * longe) * passa * smoothstep(0.0, 0.45, uAberta.x);
  return vec2(direta, ar);
}

// Segura um brilho que passou do joelho: dali em diante ele sobe cada vez menos e nunca chega ao teto
float comTeto(float brilho, float joelho, float teto) {
  return joelho + (teto - joelho) * (1.0 - exp((joelho - brilho) / (teto - joelho)));
}
`;

const VERTICE_MURO = /* glsl */ `
vec4 muro = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
muro = instanceMatrix * muro;
#endif
vMuro = (modelMatrix * muro).xyz;
`;

/** Relevo menor que um ponto da tela vira aspereza, em vez de piscar. */
const ASPERO = /* glsl */ `
{
  vec3 dn = max(abs(dFdx(normal)), abs(dFdy(normal)));
  material.roughness = min(1.0, sqrt(material.roughness * material.roughness + min(dot(dn, dn), 0.35)));
}
`;

/**
 * Depois das luzes brancas, a vermelha. `rubro` é a força dela. Só vira cor no fim, já em cor de tela, para
 * o tom ser sempre o #ff2a36.
 */
const VERMELHA = /* glsl */ `
float rubro = 0.0;
if (uAberta.x > 0.0) {
  vec3 F;
  vec2 forca = vermelhoEm(vMuro, F);
  F = naVista(F);
  float visto = length(F);
  float liso = material.roughness;
  float difuso = material.diffuseContribution.r;

  IncidentLight acesa;
  acesa.color = vec3(visto * PI);
  acesa.direction = F / max(visto, 1e-5);
  acesa.visible = true;
  ReflectedLight so = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
  material.roughness = max(liso, 0.62);
  RE_Direct(acesa, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, so);
  material.roughness = liso;

  vec3 meio = CANTO + vec3(0.45, clamp(vMuro.y - CANTO.y, -0.6, 0.6), 0.3); // de onde vem a luz do ar
  vec3 S = normalize(naVista(meio - vMuro));
  float batida = max(0.0, (visto * visto + dot(F, normal)) / (visto + 1.0));
  rubro = forca.x * (difuso * batida + so.directSpecular.r);
  rubro += forca.y * (difuso + 0.06) * (0.55 + 0.45 * dot(normal, S));
}
`;

const VERMELHO_NA_TELA = /* glsl */ `
{
  vec3 r = VERMELHO * (1.0 - exp(-1.35 * rubro)) + vec3(0.0, 0.07, 0.075) * smoothstep(0.8, 2.4, rubro);
  gl_FragColor.rgb += r * (1.0 - min(gl_FragColor.rgb, 1.0));
}
`;

/** O ar aceso em volta do vão: um véu logo na frente dos batentes. p é onde o olhar cruza esse plano. */
const VEU = /* glsl */ `
if (uAberta.x > 0.0 && vMuro.z < 0.108) {
  float k = (cameraPosition.z - 0.108) / (cameraPosition.z - vMuro.z);
  vec2 p = mix(cameraPosition.xy, vMuro.xy, k) - CANTO.xy;
  float fim = 1.0 - max(abs(p.x - 0.6), abs(p.y)) / 2.3;
  if (fim > 0.0) {
    float m = (0.92 - 0.9 * uAberta.y) * 0.5;
    float r = length(max(abs(p - vec2(0.9 - m, 0.0)) - vec2(m, 0.75), 0.0));
    float fora = smoothstep(-0.004, 0.008, max(abs(p.x - 0.45) - 0.45, abs(p.y) - 0.75));
    float forca = 0.15 * exp(-r * 9.0) + 0.085 * exp(-r * 2.6);
    float I = forca * fim * smoothstep(0.0, 0.3, uAberta.x) * mix(0.05, 1.0, fora);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.10, 0.15), max(I + grao() / 400.0, 0.0));
  }
}
`;

/** O brilho branco do metal tem teto, com joelho macio: ele não estoura nem com a luz no máximo. */
const TETO = /* glsl */ `
{
  float exposicao = 1.0;
  #ifdef TONE_MAPPING
  exposicao = toneMappingExposure;
  #endif
  float brilho = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)) * exposicao;
  float joelho = teto * 0.45;
  if (brilho > joelho) outgoingLight *= comTeto(brilho, joelho, teto) / brilho;
}
`;

export type Uniformes = Record<string, THREE.IUniform>;

/** `#define` das peças que andam com a folha da 403. */
export const GIRA = { GIRA: 1 };

/** O que muda de um material da parede para outro. Tudo é GLSL, e tudo é opcional. */
export interface Receita {
  /** Os `#define` do material. */
  definicoes?: Record<string, number> | undefined;
  /** Declarações e contas do vértice. */
  vertice?: { declara: string; calcula: string };
  /** Declarações e funções do ponto. */
  antes?: string;
  /** Código que entra depois de cada pedaço do three, pelo nome do pedaço. */
  depois?: Record<string, string>;
  /** Declara `float sombra(vec3 d)`: quanto da luz que vem de d, na vista, chega ao ponto. */
  sombra?: string;
  /** Muda `rubro`, a força do vermelho, logo depois de ela ser calculada. */
  borda?: string;
  /** Declara `float teto`: até onde o brilho branco vai. */
  teto?: string;
  /** Mexe na cor depois do ajuste de tom, antes de o vermelho entrar. */
  tela?: string;
}

const SO_O_BATENTE = "float sombra(vec3 d) { return sombraDoMuro(vMuro, noMuro(d)); }";

function troca(texto: string, de: string, para: string) {
  if (!texto.includes(de)) throw new Error(`O three mudou: não achei "${de}" no material padrão dele`);
  return texto.replaceAll(de, () => para);
}

function depoisDe(texto: string, pedaco: string, codigo: string) {
  const inclui = `#include <${pedaco}>`;
  return troca(texto, inclui, `${inclui}\n${codigo}`);
}

function antesDe(texto: string, pedaco: string, codigo: string) {
  const inclui = `#include <${pedaco}>`;
  return troca(texto, inclui, `${codigo}\n${inclui}`);
}

/** Onde o three soma cada luz direta. A sombra calculada entra logo antes. */
const SOMA_A_LUZ = "RE_Direct( directLight";
const COM_SOMBRA = `directLight.color *= sombra( directLight.direction );\n\t\t${SOMA_A_LUZ}`;

/** Põe a luz da parede num material padrão do three. O nome identifica a receita: um para cada programa. */
export function naParede(
  material: THREE.MeshStandardMaterial,
  uniformes: Uniformes,
  nome: string,
  {
    definicoes = {},
    vertice = { declara: "", calcula: "" },
    antes = "",
    depois = {},
    sombra = SO_O_BATENTE,
    borda = "",
    teto = "float teto = 1.0;",
    tela = "",
  }: Receita = {},
) {
  material.defines = { ...material.defines, ...definicoes };
  material.onBeforeCompile = (shader) => {
    aplicaLuz(shader);
    Object.assign(shader.uniforms, uniformes);

    let v = shader.vertexShader;
    v = depoisDe(v, "common", `varying vec3 vMuro;\n${vertice.declara}`);
    v = depoisDe(v, "project_vertex", `${VERTICE_MURO}\n${vertice.calcula}`);
    shader.vertexShader = v;

    let f = shader.fragmentShader;
    f = depoisDe(f, "common", `${LUZ}\n${antes}\n${sombra}`);
    for (const [onde, codigo] of Object.entries(depois)) f = depoisDe(f, onde, codigo);
    f = depoisDe(f, "lights_physical_fragment", ASPERO);
    f = troca(f, SOMA_A_LUZ, COM_SOMBRA);
    f = antesDe(f, "lights_fragment_maps", `${VERMELHA}\n${borda}`); // logo depois das luzes brancas
    f = antesDe(f, "opaque_fragment", `${teto}\n${TETO}`);
    f = depoisDe(f, "tonemapping_fragment", `${tela}\n${VERMELHO_NA_TELA}`);
    f = depoisDe(f, "colorspace_fragment", VEU);
    shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => nome;
  return material;
}
