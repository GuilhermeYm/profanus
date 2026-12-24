// As três pinturas da chave: o desgaste do metal, o estúdio que ele reflete e a etiqueta com o 404.
import { PLACA } from "./chave-pecas";
import { escreve, pinta, sorteio } from "./pintura";

const { cos, sin } = Math;

/** Um risco reto que sai de (x, y), no ângulo dado. */
function risca(g: CanvasRenderingContext2D, x: number, y: number, comprimento: number, angulo: number) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + comprimento * cos(angulo), y + comprimento * sin(angulo));
  g.stroke();
}

/**
 * Desgaste: manchas de mão e riscos finos na rugosidade. Só aparecem onde a luz bate.
 * A ordem dos sorteios faz parte do desenho, aqui e na etiqueta: não troque.
 */
export const pintaRiscos = (lado: number) =>
  pinta(
    lado,
    lado,
    (g, w, h) => {
      const s = sorteio(11);
      g.fillStyle = "#8c8c8c";
      g.fillRect(0, 0, w, h);

      for (let i = 0; i < 26; i++) {
        const x = s() * w;
        const y = s() * h;
        const raio = (0.06 + s() * 0.16) * w;
        const tom = s() > 0.5 ? "255,255,255" : "0,0,0";
        const mancha = g.createRadialGradient(x, y, 0, x, y, raio);
        mancha.addColorStop(0, `rgba(${tom},${0.05 + s() * 0.1})`);
        mancha.addColorStop(1, `rgba(${tom},0)`);
        g.fillStyle = mancha;
        g.fillRect(x - raio, y - raio, 2 * raio, 2 * raio);
      }

      for (let i = 0; i < 420; i++) {
        const x = s() * w;
        const y = s() * h;
        const comprimento = (0.03 + s() * s() * 0.4) * w;
        const angulo = (s() - 0.5) * (s() > 0.8 ? 2.6 : 0.5);
        g.strokeStyle = `rgba(${s() > 0.4 ? "255,255,255" : "0,0,0"},${0.04 + s() * 0.14})`;
        g.lineWidth = ((0.4 + s() * 0.6) * w) / 512;
        risca(g, x, y, comprimento, angulo);
      }
    },
    { cor: false },
  );

/** O que o metal reflete: a porta acesa atrás dele, uma janela alta à esquerda e um filete à direita. */
export const pintaEstudio = () =>
  pinta(256, 128, (g, w, h) => {
    const fundo = g.createLinearGradient(0, 0, 0, h);
    fundo.addColorStop(0, "#3a3a40");
    fundo.addColorStop(0.45, "#1c1c20");
    fundo.addColorStop(0.62, "#0c0c0e");
    fundo.addColorStop(1, "#050506");
    g.fillStyle = fundo;
    g.fillRect(0, 0, w, h);

    // Uma luz com o meio em (u, v), que some até (lu, lv). `cheia` é a parte do raio que não perde força.
    const luz = (u: number, v: number, lu: number, lv: number, tom: string, cheia = 0) => {
      // A imagem dá a volta no horizonte: o que sai de um lado entra pelo outro
      for (const volta of [-1, 0, 1]) {
        const brilho = g.createRadialGradient(0, 0, cheia, 0, 0, 1);
        brilho.addColorStop(0, tom);
        brilho.addColorStop(1, `${tom}00`);
        g.save();
        g.translate((u + volta) * w, (1 - v) * h);
        g.scale(lu * w, lv * h);
        g.fillStyle = brilho;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      }
    };
    luz(0.25, 0.62, 0.2, 0.3, "#8e8e98");
    luz(0.2, 0.67, 0.05, 0.09, "#ffffff", 0.3);
    luz(0.36, 0.46, 0.1, 0.24, "#6d6d75");
    luz(0.9, 0.72, 0.13, 0.2, "#ffffff", 0.6);
    luz(0.545, 0.6, 0.035, 0.34, "#e8e8ee", 0.4);
    luz(0.62, 0.55, 0.15, 0.32, "#85858f");
  });

export const pintaPlaqueta = (largura: number, fonte: string) =>
  pinta(largura, Math.round((largura * PLACA.altura) / PLACA.largura), (g, w, h) => {
    const s = sorteio(23);
    const u = w / PLACA.largura; // pontos da imagem por unidade da porta
    g.fillStyle = "#f5f2f2";
    g.fillRect(0, 0, w, h);

    // A sombra do ilhós
    const y0 = PLACA.alto * u;
    const sombra = g.createRadialGradient(w / 2, y0, 0.007 * u, w / 2, y0, 0.026 * u);
    sombra.addColorStop(0, "rgba(5,5,6,.34)");
    sombra.addColorStop(1, "rgba(5,5,6,0)");
    g.fillStyle = sombra;
    g.fillRect(0, 0, w, h);

    const caixa = (0.0485 * u) / 0.6047; // 0,6047 é a altura do algarismo dentro da caixa de `escreve`
    g.fillStyle = "#050506";
    escreve(g, fonte, "404", 0, 0.0308 * u - 0.1616 * caixa, w, caixa);

    // Riscos de uso, por cima de tudo
    for (let i = 0; i < 60; i++) {
      const x = s() * w;
      const y = s() * h;
      const comprimento = (0.02 + s() * 0.1) * w;
      const angulo = (s() - 0.5) * 3;
      g.strokeStyle = `rgba(${s() > 0.5 ? "245,242,242" : "90,86,88"},${0.05 + s() * 0.16})`;
      g.lineWidth = ((0.6 + s()) * w) / 640;
      risca(g, x, y, comprimento, angulo);
    }
  });
