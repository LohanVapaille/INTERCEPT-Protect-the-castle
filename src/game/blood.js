import { random } from "./utils";

/**
 * Filtre SVG "goo" : flou + seuillage de l'opacité
 * → les formes proches fusionnent comme un liquide visqueux
 * + éclairage spéculaire pour l'aspect brillant / gluant
 */
const FILTER_SVG = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="blood-goo" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
    <feColorMatrix in="blur" type="matrix"
      values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
    <feGaussianBlur in="goo" stdDeviation="3" result="gooBlur" />
    <feSpecularLighting in="gooBlur" surfaceScale="5" specularConstant="0.8"
      specularExponent="22" lighting-color="#ff9c9c" result="spec">
      <feDistantLight azimuth="225" elevation="50" />
    </feSpecularLighting>
    <feComposite in="spec" in2="goo" operator="in" result="specIn" />
    <feComposite in="goo" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.7" k4="0" />
  </filter>
</svg>`;

/**
 * Crée un élément avec une classe et des variables CSS
 */
const element = (className, vars = {}) => {
  const el = document.createElement("div");
  el.className = className;
  Object.entries(vars).forEach(([key, value]) => el.style.setProperty(key, value));
  return el;
};

/**
 * Écran de sang (version PEGI 18) : coulures, gouttes, éclaboussures, bords rougis
 * @param {HTMLElement} container - l'écran de Game Over
 */
export const createBloodScreen = (container) => {
  document.body.insertAdjacentHTML("beforeend", FILTER_SVG);

  const layer = element("blood");
  layer.hidden = true;
  container.prepend(layer);

  const fill = () => {
    const goo = element("blood__goo");

    // Bande de sang en haut de l'écran, au bord irrégulier
    goo.appendChild(element("blood__band"));
    for (let i = 0; i < 40; i++) {
      const size = random(30, 90);
      goo.appendChild(
        element("blood__bump", {
          left: `${random(-2, 100)}%`,
          width: `${size}px`,
          height: `${size}px`,
        }),
      );
    }

    // Coulures qui descendent lentement + gouttes qui tombent du bout
    for (let i = 0; i < 26; i++) {
      const width = random(8, 30);
      const length = random(12, 80);
      const duration = random(3, 9);
      const delay = random(0, 1.5);
      const left = `${random(0, 100)}%`;

      goo.appendChild(
        element("blood__drip", {
          left,
          "--w": `${width}px`,
          "--len": `${length}vh`,
          "--dur": `${duration}s`,
          "--delay": `${delay}s`,
        }),
      );

      // Une coulure sur deux laisse tomber des gouttes en boucle
      if (i % 2 === 0) {
        const size = width * random(0.6, 0.9);
        goo.appendChild(
          element("blood__drop", {
            left: `calc(${left} + ${(width - size) / 2}px)`,
            "--s": `${size}px`,
            "--start": `${length}vh`,
            "--dur": `${random(1.2, 2.2)}s`,
            "--delay": `${delay + duration * 0.8 + random(0, 2)}s`,
          }),
        );
      }
    }

    // Éclaboussures : une tache centrale et des gouttelettes projetées autour
    for (let i = 0; i < 6; i++) {
      const splat = element("blood__splat", {
        left: `${random(0, 100)}%`,
        top: `${random(10, 95)}%`,
        "--delay": `${random(0, 0.3)}s`,
      });

      const main = random(50, 120);
      splat.appendChild(
        element("blood__dot", {
          width: `${main}px`,
          height: `${main * random(0.7, 1)}px`,
          left: `${-main / 2}px`,
          top: `${-main / 2}px`,
        }),
      );

      for (let j = 0; j < 12; j++) {
        const angle = random(0, Math.PI * 2);
        const distance = random(main * 0.5, main * 1.6);
        const size = random(6, 26);
        splat.appendChild(
          element("blood__dot", {
            width: `${size}px`,
            height: `${size}px`,
            left: `${Math.cos(angle) * distance - size / 2}px`,
            top: `${Math.sin(angle) * distance - size / 2}px`,
          }),
        );
      }

      goo.appendChild(splat);
    }

    layer.appendChild(goo);
    layer.appendChild(element("blood__vignette"));
  };

  const show = () => {
    layer.innerHTML = "";
    fill(); // nouvelles coulures aléatoires à chaque Game Over
    layer.hidden = false;
  };

  const hide = () => {
    layer.hidden = true;
    layer.innerHTML = "";
  };

  return { show, hide };
};
