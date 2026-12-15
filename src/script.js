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
 * Tir (raycaster) : clic sur un projectile
 */
createShooter(camera, canvas, projectiles, (projectile) => {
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
