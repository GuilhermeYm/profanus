// O corredor aceso em vermelho atrás da 403: uma caixa vista por dentro, com a luz toda calculada no ponto.
import * as THREE from "three";
import { JANELA } from "./luz-na-parede";
import { PORTA, glsl, lugar } from "./medidas";

const FUNDURA = 1.75;
const [px, py] = lugar(PORTA);

const VERTICE = /* glsl */ `
varying vec3 vP;
void main() {
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Três luminárias no teto e uma parede clara no fundo iluminam paredes de painel, rodapé e piso polido.
 * x de 0 a 0,9, y de -0,75 a 0,75, z de 0 na porta a D no fundo.
 */
const PONTO = /* glsl */ `
varying vec3 vP;
const float D = ${glsl(FUNDURA)};
${JANELA}
// Quanto de uma luminária do teto, que começa em z = a, chega a P
float luminaria(vec3 P, float a, vec3 N) {
  float b = a + 0.22;
  float y = 0.752;
  vec3 luz = janela(P, vec3(0.33, y, a), vec3(0.57, y, a), vec3(0.57, y, b), vec3(0.33, y, b));
  return abs(dot(luz, N));
}

// 1 onde o ponto do teto está dentro de uma luminária
float lampada(vec3 P) {
  float s = 0.0;
  float fz = fwidth(P.z) + 1e-5;
  float fx = fwidth(P.x) + 1e-5;
  for (int i = 0; i < 3; i++) {
    float z = P.z - 0.47 - 0.5 * float(i); // a partir do meio da luminária
    s = max(s, clamp((0.11 - abs(z)) / fz + 0.5, 0.0, 1.0));
  }
  return s * clamp((0.12 - abs(P.x - 0.45)) / fx + 0.5, 0.0, 1.0);
}

// Quanto brilha um ponto do corredor
float brilho(vec3 P, vec3 N) {
  float dentro = P.z / D;
  float E = 0.012 + 0.085 * dentro + 0.10 * dentro * dentro;
  if (N.y > -0.5) {
    E += 19.0 * (luminaria(P, 0.36, N) * 0.75 + luminaria(P, 0.86, N) + luminaria(P, 1.36, N) * 1.3);
  }
  if (N.z > -0.5) E += 1.05 * max(0.0, dot(vao(P, D + 0.001), N)); // a parede do fundo

  float claro = 0.95;
  if (N.y > 0.5) claro = 0.30; // chão
  if (N.y < -0.5) claro = 0.62; // teto
  if (N.z > -0.5) {
    // emendas dos painéis
    float emenda = abs(abs(mod(P.z + 0.02, 0.50) - 0.25) - 0.25);
    claro *= 1.0 - 0.45 * (1.0 - smoothstep(0.002, 0.0021 + fwidth(P.z), emenda));
  }
  if (abs(N.x) > 0.5) claro *= mix(0.42, 1.0, smoothstep(-0.652, -0.648, P.y)); // rodapé

  vec3 canto = vec3(min(P.x, 0.9 - P.x), min(P.y + 0.75, 0.75 - P.y), D - P.z) + abs(N);
  E *= 1.0 - 0.38 * exp(-min(canto.x, min(canto.y, canto.z)) / 0.06);
  return N.y < -0.5 ? mix(E * claro, 2.6, lampada(P)) : E * claro;
}

// Em qual face da caixa o ponto está, pelo lugar dele
vec3 face(vec3 P) {
  if (abs(P.x) < 0.0005) return vec3(1.0, 0.0, 0.0);
  if (abs(P.x - 0.9) < 0.0005) return vec3(-1.0, 0.0, 0.0);
  if (P.y > 0.7495) return vec3(0.0, -1.0, 0.0);
  if (P.y < -0.7495) return vec3(0.0, 1.0, 0.0);
  return vec3(0.0, 0.0, -1.0);
}

void main() {
  vec3 N = face(vP);
  float I = brilho(vP, N);
  if (N.y > 0.5) {
    // O piso polido devolve o que está em cima: segue o reflexo até a face mais próxima
    vec3 olho = vec3(cameraPosition.xy - vec2(${glsl(px)}, ${glsl(py)}), -0.07 - cameraPosition.z);
    vec3 v = normalize(vP - olho);
    vec3 r = reflect(v, N);
    vec3 t = vec3((r.x > 0.0 ? 0.9 - vP.x : -vP.x) / r.x, 1.5 / r.y, r.z > 0.0 ? (D - vP.z) / r.z : 99.0);
    float m = min(t.x, min(t.y, t.z));
    vec3 M = m == t.x ? vec3(-sign(r.x), 0.0, 0.0) : m == t.y ? vec3(0.0, -1.0, 0.0) : vec3(0.0, 0.0, -1.0);
    I += brilho(vP + r * m, M) * (0.10 + 0.75 * pow(1.0 - max(0.0, dot(-v, N)), 3.0)) * exp(-m * 0.5);
  }
  vec3 cor = VERMELHO * min(I, 1.0) + vec3(0.0, 0.088, 0.091) * max(I - 1.0, 0.0);
  gl_FragColor = vec4(cor + grao() / 420.0, 1.0);
  #include <colorspace_fragment>
}
`;

/** A caixa do corredor, no lugar dela, com o z crescendo para dentro da parede. */
export function criaCorredor() {
  const forma = new THREE.BoxGeometry(0.9, 1.5, FUNDURA).translate(0.45, 0, FUNDURA / 2);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: VERTICE,
    fragmentShader: PONTO,
  });
  const corredor = new THREE.Mesh(forma, material);
  corredor.scale.z = -1;
  corredor.position.set(px, py, -0.07);
  corredor.frustumCulled = false; // fica pronto já na primeira imagem, sem engasgo na hora de abrir
  return corredor;
}
