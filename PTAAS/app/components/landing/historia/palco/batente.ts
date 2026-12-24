// O batente: uma moldura de metal em volta de cada porta.
import * as THREE from "three";
import { naParede, type Receita, type Uniformes } from "./luz-na-parede";
import { moldura } from "./pecas";

/** Escovado no sentido da barra, com a emenda em meia-esquadria e a quina gasta, que é onde a luz pega. */
const RECEITA: Receita = {
  antes: "uniform sampler2D uMetal;",
  depois: {
    map_fragment: /* glsl */ `
// O ponto a partir do meio da porta dele, e o quanto ele passa da borda do vão
vec2 cb = vec2(mod(vMuro.x + 0.1, 1.1) - 0.55, mod(vMuro.y + 0.85, 1.7) - 0.85);
vec2 ab = abs(cb) - vec2(0.45, 0.75);
float nz = noMuro(vNormal).z;
float emenda = abs(ab.x - ab.y);
bool deitada = ab.y >= ab.x;
vec2 naBarra = deitada ? vec2(vMuro.y + vMuro.z, vMuro.x) : vec2(vMuro.x + vMuro.z, vMuro.y);
vec4 met = texture2D(uMetal, naBarra * vec2(1.1, 0.6));
float gasta = smoothstep(0.15, 0.5, nz) * (1.0 - smoothstep(0.85, 0.98, nz));
float esquadro = 1.0 - smoothstep(0.0008, 0.0012 + fwidth(emenda), emenda);
esquadro *= step(-0.0005, min(ab.x, ab.y)) * step(0.9, nz) * smoothstep(0.004, 0.0015, fwidth(ab.x));
float risco = 1.0 + (met.r - 0.5) * 0.12 + (met.b - 0.5) * 0.14;
diffuseColor.rgb *= risco * (1.0 + 1.1 * gasta) * (1.0 - 0.55 * esquadro);
`,
    roughnessmap_fragment: /* glsl */ `
roughnessFactor += (met.r - 0.5) * 0.12 + (met.b - 0.5) * 0.16 - 0.15 * gasta;
`,
    // De longe, a quina fina se apaga em vez de serrilhar
    normal_fragment_maps: /* glsl */ `
if (nz > 0.15 && nz < 0.98) {
  float perto = smoothstep(0.6, 2.6, 0.007 / max(fwidth(max(ab.x, ab.y)), 1e-5));
  normal = normalize(mix(normalize(naVista(vec3(0.0, 0.0, 1.0))), normal, 0.25 + 0.75 * perto));
}
`,
  },
};

export function materialDoBatente(uniformes: Uniformes) {
  const material = new THREE.MeshStandardMaterial({ color: 0x2c2c33, roughness: 0.55, metalness: 0.5 });
  return naParede(material, uniformes, "batente", RECEITA);
}

/** A moldura em volta da porta: sai do fundo, chanfra, corre plana e volta. */
export const formaDoBatente = () =>
  moldura(
    [0, -0.75, 0.9, 0.75],
    [
      [0, -0.07],
      [0, 0.093],
      [0.007, 0.1],
      [0.053, 0.1],
      [0.06, 0.093],
      [0.06, -0.07],
    ],
  );

/** O rebaixo onde a folha encosta. Só aparece na 403, quando ela abre. */
export const formaDoRebaixo = () =>
  moldura(
    [0.018, -0.732, 0.882, 0.732],
    [
      [0, -0.075],
      [0, -0.046],
      [0.018, -0.046],
    ],
  );
