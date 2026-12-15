import * as THREE from "three";
import { init, run } from "./lib/three-init";
import { getVisibleHalfSize } from "./game/utils";
import { createDecor } from "./game/decor";
import { createCastle, updateCastle, CASTLE_FRONT_OFFSET } from "./game/castle";
import {
  createProjectiles,
  updateProjectiles,
  resetProjectiles,
  respawn,
} from "./game/projectiles";
import { createShooter } from "./game/shooter";
import { createExplosion } from "./game/explosion";
import { createBloodScreen } from "./game/blood";

const { scene, camera, renderer, canvas } = init();

/**
 * Version PEGI 18 (test) : ajouter ?pegi18 à l'URL
 * → explosion du château + sang sur l'écran au Game Over
 */
const PEGI18 = new URLSearchParams(window.location.search).has("pegi18");
if (PEGI18) document.body.classList.add("pegi18");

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
 * États du jeu : "playing" | "paused" | "gameover"
 */
let state = "playing";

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
  // On ne peut tirer que pendant la partie (pas en pause ni après le Game Over)
  if (state !== "playing") return;

  const { points } = projectile.userData;

  addScore(points);
  showPointsPopup(projectile, points);
  respawn(projectile, camera);
});

const pauseScreen = document.querySelector("#pause-screen");
const gameOverScreen = document.querySelector("#gameover-screen");
const finalScoreElement = document.querySelector("#final-score");
const replayButton = document.querySelector("#replay-button");
const gameOverText = document.querySelector("#gameover-text");

const blood = PEGI18 ? createBloodScreen(gameOverScreen) : null;
let explosion = null;
let overlayDelay = 0; // PEGI 18 : on laisse voir l'explosion avant l'écran de Game Over

/**
 * Pause : Échap met en pause / reprend
 */
const togglePause = () => {
  if (state === "playing") {
    state = "paused";
    pauseScreen.hidden = false;
  } else if (state === "paused") {
    state = "playing";
    pauseScreen.hidden = true;
  }
};

/**
 * Game Over : un projectile a atteint le château
 */
let shakeTime = 0;

const gameOver = (projectile) => {
  state = "gameover";
  shakeTime = 0.5; // l'écran tremble une demi-seconde

  if (PEGI18) {
    // Explosion au point d'impact sur le château
    const impact = new THREE.Vector3(
      castle.position.x - CASTLE_FRONT_OFFSET,
      projectile.position.y,
      0.8,
    );
    explosion = createExplosion(scene, impact);
    projectile.visible = false;
    shakeTime = 1.2; // tremblement plus fort et plus long

    gameOverText.textContent = "Massacre au château !";
    overlayDelay = 1;
  }

  finalScoreElement.textContent = score;
  if (!PEGI18) gameOverScreen.hidden = false;
};

/**
 * PEGI 18 : après l'explosion, le sang coule et l'écran de Game Over apparaît
 */
const updateOverlayDelay = (delta) => {
  if (overlayDelay <= 0) return;

  overlayDelay -= delta;
  if (overlayDelay <= 0) {
    blood.show();
    gameOverScreen.hidden = false;
  }
};

/**
 * Replay : on remet tout à zéro et on relance
 */
const replay = () => {
  score = 0;
  scoreElement.textContent = score;
  resetProjectiles(projectiles, camera);
  gameTime = 0; // la vitesse repart de ×1

  if (PEGI18) {
    explosion?.dispose();
    explosion = null;
    overlayDelay = 0;
    projectiles.forEach((projectile) => (projectile.visible = true));
    blood.hide();
  }

  gameOverScreen.hidden = true;
  replayButton.blur();
  state = "playing";
};

replayButton.addEventListener("click", replay);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") togglePause();
});

/**
 * Tremblement de caméra (au Game Over)
 */
const updateShake = (delta) => {
  if (shakeTime > 0) {
    shakeTime -= delta;
    const strength = Math.max(shakeTime, 0) * (PEGI18 ? 0.6 : 0.3);
    camera.position.x = (Math.random() - 0.5) * strength;
    camera.position.y = (Math.random() - 0.5) * strength;
  } else {
    camera.position.x = 0;
    camera.position.y = 0;
  }
};

/**
 * Multiplicateur de vitesse : augmente avec le temps écoulé dans la partie
 * (le temps de partie ne compte ni les pauses ni l'après Game Over)
 */
const SPEED_INCREASE = 0.03; // +3 % de vitesse par seconde de partie
const MAX_SPEED_MULTIPLIER = 3; // plafond : 3 fois plus vite
let gameTime = 0;

const speedElement = document.querySelector("#speed");

const getSpeedMultiplier = () => {
  return Math.min(1 + gameTime * SPEED_INCREASE, MAX_SPEED_MULTIPLIER);
};

/**
 * Animation loop
 */
let elapsedTime = 0;

const animation = (delta) => {
  // En pause : on fige tout (le rendu continue d'afficher la dernière image)
  if (state === "paused") return;

  elapsedTime += delta;

  // Le décor et le château restent animés même après le Game Over
  decor.update(delta);
  updateCastle(castle, elapsedTime);
  updateShake(delta);
  explosion?.update(delta);
  updateOverlayDelay(delta);

  if (state === "playing") {
    gameTime += delta;
    const speedMultiplier = getSpeedMultiplier();
    speedElement.textContent = speedMultiplier.toFixed(1);

    const castleFrontX = castle.position.x - CASTLE_FRONT_OFFSET;
    const castleHit = updateProjectiles(
      projectiles,
      delta,
      elapsedTime,
      castleFrontX,
      speedMultiplier,
    );

    if (castleHit) gameOver(castleHit);
  }
};

run(animation);
