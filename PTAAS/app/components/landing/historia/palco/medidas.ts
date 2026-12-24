// As medidas da parede. Cada porta tem 0,9 por 1,5, e a origem dela é a dobradiça, no meio da altura.
// O x cresce para a direita, o y para cima e o z para quem olha.

export const COLUNAS = 40;
export const LINHAS = 15;
export const TOTAL = COLUNAS * LINHAS;

/** De uma porta à vizinha do lado e à de cima. */
export const PASSO_X = 1.1;
export const PASSO_Y = 1.7;

/** A porta da história. Na porta vai o índice mais 100: a 303 aparece como 403. */
export const PORTA = 303;

/** Quanto a 403 gira quando está toda aberta, em radianos: 70 graus. */
export const ABERTURA = 1.22;

/** O campo de visão da câmera, em graus. */
export const CAMPO = 38;
/** A distância da câmera em que a névoa já escondeu tudo. */
export const FIM_DA_NEVOA = 32;

/** Onde fica a dobradiça da porta de índice i. */
export function lugar(i: number): [x: number, y: number, z: number] {
  const coluna = i % COLUNAS;
  const linha = Math.floor(i / COLUNAS);
  return [(coluna - COLUNAS / 2) * PASSO_X, (linha - (LINHAS - 1) / 2) * PASSO_Y, 0];
}

/** Um número do jeito que o GLSL aceita, sempre com ponto. */
export const glsl = (x: number) => x.toFixed(2);
