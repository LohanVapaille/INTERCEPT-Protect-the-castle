import * as THREE from 'three'

/**
 * Nombre aléatoire entre min et max
 */
export const random = (min, max) => min + Math.random() * (max - min);

/**
 * Demi-largeur / demi-hauteur visibles dans le plan z = 0
 * (sert à placer le château et à savoir quand un projectile sort de l'écran)
 */
export const getVisibleHalfSize = (camera) => {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    return { x: halfHeight * camera.aspect, y: halfHeight };
};

/**
 * Hauteur du sol (le pied du château et la limite basse des projectiles)
 */
export const GROUND_Y = -3.6;

/**
 * Haut de la zone de vol des projectiles = sommet des toits des tours du château
 * (aucun projectile ne passe au-dessus, sinon il ne pourrait pas toucher le château)
 */
export const CASTLE_TOP_Y = GROUND_Y + 4.2;
