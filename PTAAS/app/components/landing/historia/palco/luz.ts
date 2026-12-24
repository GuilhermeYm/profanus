// A luz do palco: as três luzes e o que muda nos materiais do three para elas terem a forma que têm. O
// ShaderChunk do three vale para o programa inteiro, e o painel também usa o three. Por isso ele aqui só é
// lido: os textos trocados são montados uma vez e entram apenas no shader que passa por aplicaLuz.
import { ShaderChunk, SpotLight, Vector3 } from "three";

// ---------- Dentro do shader ----------

// Cada SpotLight da cena ganha uma forma, pela ordem. Os dois primeiros são poças, redondas na parede, que
// somem aos poucos para todos os lados. O terceiro é a faixa: um tubo de luz em pé, sem fim, perto da parede.
const FORMAS = /* glsl */ `#if NUM_SPOT_LIGHTS > 0
	// distance: uma vez e meia a distância até a parede. penumbraCos: o quanto a poça se fecha
	void palcoPoca( const in SpotLight luz, const in vec3 ponto, out IncidentLight light ) {
		vec3 fora = luz.position - luz.direction * luz.distance / 1.5 - ponto;
		light.direction = normalize( luz.position - ponto );
		light.color = luz.color * exp( - 4.0 * dot( fora, fora ) * luz.penumbraCos );
		light.visible = light.color.r > 0.002;
	}
	// distance: meia largura. coneCos: quanto o tubo fica de lado.
	// penumbraCos: o quanto a faixa se fecha no alto e embaixo
	void palcoFaixa(
		const in SpotLight luz, const in vec3 ponto, const in vec3 normal, out IncidentLight light
	) {
		vec3 paraCima = viewMatrix[ 1 ].xyz, praDireita = viewMatrix[ 0 ].xyz, ate = luz.position - ponto;
		float alto = dot( ate, paraCima ), lado = dot( ate, praDireita );
		ate += luz.coneCos * praDireita - alto * paraCima;
		vec3 volta = reflect( normalize( ponto ), normal );
		float d = max( length( ate ), 0.08 ), sobe = dot( volta, paraCima );
		// o reflexo de um tubo é um risco em pé, da mesma força de alto a baixo
		sobe = clamp( sobe / max( 0.2, length( volta - sobe * paraCima ) ), - 1.5, 1.5 );
		light.direction = normalize( ate / d + sobe * paraCima );
		light.color = luz.color * sqrt( 1.0 + sobe * sobe ) / d
			* ( 1.0 - smoothstep( luz.distance * 0.35, luz.distance, abs( lado ) ) )
			* mix( 0.15, 1.0, exp( - 4.0 * alto * alto * luz.penumbraCos ) );
		light.visible = light.color.r > 0.002;
	}
#endif
`;

const ESCOLHE_A_FORMA = /* glsl */ `
		#if UNROLLED_LOOP_INDEX == 2
		palcoFaixa( spotLight, geometryPosition, geometryNormal, directLight );
		#else
		palcoPoca( spotLight, geometryPosition, directLight );
		#endif`;

const NO_PONTO =
  "geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight";
const LUZ_DIRETA = `RE_Direct( directLight, ${NO_PONTO} );`;

// Luz que não chega ao ponto não custa conta. As que chegam ficam somadas em palcoChegou.
const SO_A_QUE_CHEGA = /* glsl */ `if ( directLight.visible ) {
			${LUZ_DIRETA}
			palcoChegou += directLight.color * saturate( dot( geometryNormal, directLight.direction ) );
		}`;

// O brilho do metal tem teto nas faces planas: a chapa inteira não vira um espelho branco atrás do número.
// As quinas e os relevos brilham à vontade.
const TETO_DO_BRILHO = /* glsl */ `#ifdef STANDARD
{
	vec3 tom = material.specularColorBlended;
	float metal = max( tom.r, max( tom.g, tom.b ) ), deFrente = dot( normal, viewMatrix[ 2 ].xyz );
	float plano = mix( 0.08, 0.6, smoothstep( 0.2, 0.5, metal ) );
	vec3 maximo = palcoChegou * RECIPROCAL_PI * mix( 3.0, plano, smoothstep( 0.86, 0.985, deFrente ) );
	reflectedLight.directSpecular *= maximo / max( maximo + reflectedLight.directSpecular, vec3( 1e-6 ) );
}
#endif
`;

// A luz do ambiente morre no fundo dos vãos entre os batentes.
const FRESTA = /* glsl */ `vec4 palcoAteAParede = vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ];
float palcoFresta = mix( 0.06, 1.0, smoothstep( - 0.03, 0.1, dot( palcoAteAParede, viewMatrix[ 2 ] ) ) );
`;

const RETANGULOS = "#if NUM_RECT_AREA_LIGHTS > 0";
const DIFUSA = "#if defined( RE_IndirectDiffuse )";
const REFLEXO = "#if defined( RE_IndirectSpecular )";

type Pedaco = "lights_pars_begin" | "lights_fragment_begin" | "lights_fragment_end";
type Troca = readonly [pedaco: Pedaco, de: string, para: string];

const TROCAS: readonly Troca[] = [
  ["lights_pars_begin", RETANGULOS, `${FORMAS}${RETANGULOS}`],
  ["lights_fragment_begin", "getSpotLightInfo( spotLight, geometryPosition, directLight );", ESCOLHE_A_FORMA],
  [
    "lights_fragment_begin",
    "vec3 geometryNormal = normal;",
    "vec3 geometryNormal = normal, palcoChegou = vec3( 0.0 );",
  ],
  ["lights_fragment_begin", LUZ_DIRETA, SO_A_QUE_CHEGA],
  ["lights_fragment_begin", DIFUSA, `${TETO_DO_BRILHO}${DIFUSA}`],
  ["lights_fragment_end", DIFUSA, `${FRESTA}${DIFUSA}`],
  ["lights_fragment_end", "RE_IndirectDiffuse( irradiance,", "RE_IndirectDiffuse( irradiance * palcoFresta,"],
  ["lights_fragment_end", REFLEXO, `${REFLEXO}\n\tradiance *= palcoFresta;`],
];

// Até a versão 0.187, o three guarda a luz difusa do ambiente em iblIrradiance, longe da fresta, e troca por
// ela uma parte do reflexo do metal. Da 0.188 em diante ele mesmo põe as duas no lugar, e estes textos não
// existem mais.
const TROCAS_ATE_A_187: readonly Troca[] = [
  [
    "lights_fragment_end",
    "#if defined( LAMBERT ) || defined( PHONG )",
    "#if defined( LAMBERT ) || defined( PHONG ) || defined( STANDARD )",
  ],
  [
    "lights_fragment_end",
    `RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, ${NO_PONTO} );`,
    /* glsl */ `vec3 palcoDifusa = reflectedLight.indirectDiffuse;
	RE_IndirectSpecular( radiance, radiance * PI, clearcoatRadiance, ${NO_PONTO} );
	reflectedLight.indirectDiffuse = palcoDifusa;`,
  ],
];

interface Textos {
  pedacos: Record<Pedaco, string>;
  /** Falso quando o three mudou e uma das trocas não coube: os pedaços são os originais dele. */
  comFormas: boolean;
}

function montaTextos(): Textos {
  const { lights_pars_begin, lights_fragment_begin, lights_fragment_end } = ShaderChunk;
  const originais = { lights_pars_begin, lights_fragment_begin, lights_fragment_end };
  const pedacos = { ...originais };
  const ateA187 = lights_fragment_end.includes("iblIrradiance");
  for (const [pedaco, de, para] of ateA187 ? [...TROCAS, ...TROCAS_ATE_A_187] : TROCAS) {
    if (!pedacos[pedaco].includes(de)) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`Parede de portas: o three mudou, e ${pedaco} não tem mais "${de}". Fica a luz dele.`);
      }
      return { pedacos: originais, comFormas: false };
    }
    pedacos[pedaco] = pedacos[pedaco].replaceAll(de, para);
  }
  return { pedacos, comFormas: true };
}

let montados: Textos | undefined;
const textos = () => (montados ??= montaTextos());

/**
 * Troca a luz do three pela do palco, só no shader recebido. É a primeira linha do `onBeforeCompile` de todo
 * material com luz:
 *
 * ```ts
 * material.onBeforeCompile = (shader) => {
 *   aplicaLuz(shader);
 *   shader.fragmentShader = shader.fragmentShader.replaceAll("RE_Direct( directLight", …);
 * };
 * ```
 *
 * Depois dela, `lights_pars_begin`, `lights_fragment_begin` e `lights_fragment_end` não são mais `#include`:
 * o texto deles, já trocado, está aberto em `shader.fragmentShader`, e quem precisa mexer na luz mexe ali.
 * Material sem mais nada para trocar pode usar `material.onBeforeCompile = aplicaLuz`.
 */
export function aplicaLuz(shader: { fragmentShader: string }): void {
  for (const [nome, texto] of Object.entries(textos().pedacos)) {
    shader.fragmentShader = shader.fragmentShader.replace(`#include <${nome}>`, () => texto);
  }
}

// ---------- As três luzes ----------

export interface Luzes {
  /** Vem rasante do alto, à esquerda, e faz a sombra do batente. */
  principal: SpotLight;
  /** Fica onde o metal a reflete para a câmera: o brilho cai no ponto do foco. */
  macia: SpotLight;
  /** O tubo em pé que varre as portas. */
  faixa: SpotLight;
}

/** As luzes, apagadas. Ponha na cena nesta ordem, que é a que diz ao shader a forma de cada uma. */
export function criaLuzes(cor: number, sombra: boolean): Luzes {
  const cria = () => {
    const luz = new SpotLight(cor, 0);
    if (!textos().comFormas) luz.decay = 0;
    return luz;
  };
  const luzes = { principal: cria(), macia: cria(), faixa: cria() };
  const { shadow } = luzes.principal;
  luzes.principal.castShadow = sombra;
  shadow.mapSize.set(2048, 2048);
  shadow.bias = -0.0004;
  shadow.radius = 3;
  return luzes;
}

// O shader recebe o cosseno da penumbra, e o SpotLight só aceita a penumbra: esta é a conta ao contrário.
function fecha(luz: SpotLight, quanto: number) {
  luz.penumbra = 1 - Math.acos(Math.min(1, quanto)) / luz.angle;
}

/** Aponta uma poça para um ponto da parede: de que direção ela vem, a que distância e com que raio. */
export function apontaPoca(
  luz: SpotLight,
  ponto: { x: number; y: number },
  direcao: Vector3,
  longe: number,
  raio: number,
): void {
  const k = longe / direcao.length();
  luz.target.position.set(ponto.x, ponto.y, 0);
  luz.position.set(ponto.x + direcao.x * k, ponto.y + direcao.y * k, direcao.z * k);
  luz.shadow.camera.near = longe * 0.55;
  luz.angle = Math.atan((1.6 * raio) / longe);
  if (textos().comFormas) {
    luz.distance = longe * 1.5;
    fecha(luz, 0.25 / (raio * raio));
  } else {
    luz.penumbra = 1;
  }
}

export interface FormaDaFaixa {
  x: number;
  y: number;
  /** Distância da parede. */
  recuo: number;
  /** Quanto o tubo se afasta para o lado, para o reflexo dele cair em `x`. */
  lado: number;
  meiaLargura: number;
  /** O quanto ela se fecha no alto e embaixo, de 0 a 1. */
  fecho: number;
}

const DE_FRENTE = new Vector3(0, 0, 1);

/** Aponta a faixa. Com a luz comum do three ela vira uma poça pequena na mesma porta. */
export function apontaFaixa(luz: SpotLight, { x, y, recuo, lado, meiaLargura, fecho }: FormaDaFaixa): void {
  if (!textos().comFormas) {
    apontaPoca(luz, { x, y }, DE_FRENTE, 3, 0.7);
    return;
  }
  luz.position.set(x, y, recuo);
  luz.target.position.set(x, y - 1, recuo);
  luz.distance = meiaLargura;
  luz.angle = Math.acos(-Math.min(0.98, lado));
  fecha(luz, fecho);
}
