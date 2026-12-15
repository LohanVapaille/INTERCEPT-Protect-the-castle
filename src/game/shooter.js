import * as THREE from "three";

/**
 * Système de tir : au clic, on lance un rayon depuis la caméra
 * à travers la position de la souris, et on regarde quels projectiles il touche.
 *
 * @param {THREE.Camera} camera
 * @param {HTMLCanvasElement} canvas
 * @param {THREE.Object3D[]} projectiles - les cibles possibles
 * @param {function} onHit - appelée avec le projectile touché
 */
export const createShooter = (camera, canvas, projectiles, onHit) => {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  /**
   * Un rayon touche un mesh enfant (ex : la pointe d'une flèche) :
   * on remonte les parents jusqu'à retrouver le projectile lui-même
   */
  const findProjectile = (object) => {
    while (object && !projectiles.includes(object)) {
      object = object.parent;
    }
    return object;
  };

  const shoot = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const intersects = raycaster.intersectObjects(projectiles, true);

    if (intersects.length > 0) {
      const projectile = findProjectile(intersects[0].object);
      if (projectile) onHit(projectile);
    }
  };

  canvas.addEventListener("pointerdown", shoot);
};
