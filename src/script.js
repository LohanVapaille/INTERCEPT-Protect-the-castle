import { init, run } from "./lib/three-init";
import { getVisibleHalfSize } from "./game/utils";
import { createDecor } from "./game/decor";
import { createCastle, updateCastle } from "./game/castle";
import {
  createProjectiles,
  updateProjectiles,
  respawn,
} from "./game/projectiles";
import { createShooter } from "./game/shooter";

const { scene, camera, renderer, canvas } = init();

/**
 * Caméra : champ plus serré et recul pour voir toute l'aire de jeu
 */
camera.fov = 45;
camera.position.set(0, 0, 12);
camera.updateProjectionMatrix();

/**
 * Décor : ciel, soleil, collines, sol, nuages, lumières
 */
const decor = createDecor(scene);

/**
 * Château à droite de l'écran
 */
const castle = createCastle();
scene.add(castle);

const placeCastle = () => {
  castle.position.x = getVisibleHalfSize(camera).x - 1.8; // la tour de droite dépasse un peu de l'écran
};
placeCastle();
window.addEventListener("resize", placeCastle);

/**
 * Projectiles : flèches (10), boulets (50), orbe magique (100)
 */
const projectiles = createProjectiles(scene, camera);

/**
 * Score
 */
let score = 0;
const scoreElement = document.querySelector("#score");

const addScore = (points) => {
  score += points;
  scoreElement.textContent = score;
};

/**
 * Petit texte "+10" qui s'envole à l'endroit du projectile touché
 */
const showPointsPopup = (projectile, points) => {
  // Position 3D → position à l'écran (en pixels)
  const screen = projectile.position.clone().project(camera);
  const x = (screen.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-screen.y * 0.5 + 0.5) * window.innerHeight;

  const popup = document.createElement("div");
  popup.className = "points-popup";
  popup.textContent = `+${points}`;
  popup.style.left = `${x}px`;
  popup.style.top = `${y}px`;
  document.body.appendChild(popup);

  // On supprime l'élément à la fin de l'animation CSS
  popup.addEventListener("animationend", () => popup.remove());
};

/**
 * Tir (raycaster) : clic sur un projectile
 * Les points sont lus dans le userData du projectile (défini à sa création)
 */
createShooter(camera, canvas, projectiles, (projectile) => {
  const { points } = projectile.userData;

  addScore(points);
  showPointsPopup(projectile, points);
  respawn(projectile, camera);
});

/**
 * Animation loop
 */
let elapsedTime = 0;

const animation = (delta) => {
  elapsedTime += delta;

  decor.update(delta);
  updateCastle(castle, elapsedTime);
  updateProjectiles(projectiles, camera, delta, elapsedTime);
};

run(animation);
