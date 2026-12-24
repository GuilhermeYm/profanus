import paredeCelular from "../imagens/parede-cel.webp";
import paredeEmPe from "../imagens/parede-tab.webp";
import parede from "../imagens/parede.webp";

/**
 * O fundo parado atrás da página: primeiro a imagem da parede de portas, depois o 3D por cima.
 * O canvas é criado pelo palco, quando o 3D fica pronto.
 */
export function Cenario() {
  return (
    <div className="cenario" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 3/5)" srcSet={paredeCelular.src} width={840} height={1400} />
        <source media="(orientation: portrait)" srcSet={paredeEmPe.src} width={1200} height={1200} />
        <img src={parede.src} width={2100} height={900} alt="" decoding="async" fetchPriority="high" />
      </picture>
    </div>
  );
}
