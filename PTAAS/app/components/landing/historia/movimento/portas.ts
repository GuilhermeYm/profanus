import type { Fala, Monta, SecaoPortas } from "../tipos";

/**
 * As falas da cena presa. A seção só sabe mostrar: quem decide a hora de cada uma é o roteiro, pela rolagem.
 * `mostra` roda a cada quadro, por isso só mexe na página quando alguma coisa mudou.
 */
export const monta: Monta = (secao) => {
  const portas: SecaoPortas = secao;
  const palco = secao.querySelector(".portas-palco");
  const tres = secao.querySelector(".portas-cena-tres");
  const quatro = secao.querySelector(".portas-cena-quatro");
  const numero = secao.querySelector(".portas-numero")?.firstChild;
  if (!palco || !tres || !quatro || !(numero instanceof Text)) return () => {};

  const numeroDoServidor = numero.data;
  let falaNaTela: Fala = 0;
  let palcoPresente = false;
  let chaveNaTela = false;
  let portaEscrita = Number(numeroDoServidor);

  portas.mostra = (fala, presente, porta = 0, soChave = false) => {
    if (fala !== falaNaTela) {
      falaNaTela = fala;
      tres.classList.toggle("dentro", fala === 3);
      quatro.classList.toggle("dentro", fala === 4);
    }
    if (presente !== palcoPresente) {
      palcoPresente = presente;
      palco.classList.toggle("presente", presente);
    }
    if (soChave !== chaveNaTela) {
      chaveNaTela = soChave;
      quatro.classList.toggle("so-chave", soChave);
    }
    if (porta && porta !== portaEscrita) {
      portaEscrita = porta;
      numero.data = String(porta);
    }
  };

  return () => {
    delete portas.mostra;
    tres.classList.remove("dentro");
    quatro.classList.remove("dentro", "so-chave");
    palco.classList.remove("presente");
    numero.data = numeroDoServidor;
  };
};
