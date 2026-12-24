/** O que cada seção recebe quando liga o seu movimento. */
export interface Contexto {
  /** O visitante pediu menos movimento no aparelho. */
  reduzido: boolean;
}

/** Liga o movimento de uma seção e devolve como desligar. Desligar deixa o HTML como o servidor mandou. */
export type Monta = (secao: HTMLElement, contexto: Contexto) => () => void;

/** Fala da cena presa que está na tela. 0 é nenhuma. */
export type Fala = 0 | 3 | 4;

/** A seção das portas: a rolagem diz a ela o que mostrar. */
export interface SecaoPortas extends HTMLElement {
  /**
   * @param fala qual fala aparece
   * @param presente a cena presa está na tela
   * @param porta número da porta sob a luz; 0 não muda o que está escrito
   * @param soChave sem o 3D, mostra a imagem da chave antes da porta aberta
   */
  mostra?: (fala: Fala, presente: boolean, porta?: number, soChave?: boolean) => void;
}

/** Recados entre as seções e a parede de portas, sempre pelo document. */
declare global {
  interface DocumentEventMap {
    /** O TXT apareceu: a luz volta na parede. */
    "historia:posse": CustomEvent<null>;
    /** A chamada final chegou: a porta fecha. */
    "historia:fecha": CustomEvent<null>;
    /** A porta terminou de fechar: o botão acende. */
    "historia:fechada": CustomEvent<null>;
    /** Uma resposta abriu: o que vem embaixo desliza junto, em vez de pular. */
    "perguntas:desliza": CustomEvent<(secao: HTMLElement) => void>;
  }
}
