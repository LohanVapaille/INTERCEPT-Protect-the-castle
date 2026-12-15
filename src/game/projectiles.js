import * as THREE from 'three'
import { random, getVisibleHalfSize, GROUND_Y, CASTLE_TOP_Y } from './utils';

/**
 * Modèles 3D des projectiles (tous orientés vers +x, la droite)
 */

// Flèche : tige en bois, pointe en métal, empennage rouge
const createArrow = () => {
    const arrow = new THREE.Group();

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6),
        new THREE.MeshStandardMaterial({ color: 0x8b5a2b, flatShading: true })
    );
    shaft.rotation.z = Math.PI / 2;

    const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.22, 6),
        new THREE.MeshStandardMaterial({ color: 0xd9d9e0, metalness: 0.8, roughness: 0.3, flatShading: true })
    );
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = 0.66;

    const fletchingMaterial = new THREE.MeshStandardMaterial({ color: 0xe0485f, side: THREE.DoubleSide, flatShading: true });
    const fletchingA = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), fletchingMaterial);
    fletchingA.position.x = -0.45;
    const fletchingB = fletchingA.clone();
    fletchingB.rotation.x = Math.PI / 2;

    // Zone de tir invisible : la flèche est trop fine pour être touchée facilement
    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.35), new THREE.MeshBasicMaterial());
    hitbox.position.x = 0.1;
    hitbox.visible = false; // le raycaster la détecte quand même

    arrow.add(shaft, tip, fletchingA, fletchingB, hitbox);
    return arrow;
};

// Boulet de canon : sphère low-poly en fer
const createCannonball = () => {
    return new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.32, 1),
        new THREE.MeshStandardMaterial({ color: 0x2e2c36, metalness: 0.6, roughness: 0.45, flatShading: true })
    );
};

// Orbe magique : cœur violet lumineux + halo + lumière
const createOrb = () => {
    const orb = new THREE.Group();

    const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: 0xc77dff, emissive: 0x9d4edd, emissiveIntensity: 2, flatShading: true })
    );

    const halo = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.4, 1),
        new THREE.MeshBasicMaterial({
            color: 0xd9a6ff,
            transparent: true,
            opacity: 0.25,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );

    const light = new THREE.PointLight(0xb46bff, 4, 4);

    core.name = 'core';
    halo.name = 'halo';
    orb.add(core, halo, light);
    return orb;
};

/**
 * Types de projectiles
 * points / count : selon les consignes (10 x5, 50 x2, 100 x1)
 */
const PROJECTILE_TYPES = [
    { name: 'arrow',      points: 10,  count: 5, create: createArrow,      size: 0.7,  speed: [2.0, 2.8], zigzag: false },
    { name: 'cannonball', points: 50,  count: 2, create: createCannonball, size: 0.35, speed: [1.2, 1.7], zigzag: false },
    { name: 'orb',        points: 100, count: 1, create: createOrb,        size: 0.4,  speed: [3.2, 3.8], zigzag: true  },
];

const ZIGZAG_AMPLITUDE = 1.5;

/**
 * Replace un projectile à gauche, hors écran
 */
export const respawn = (projectile, camera) => {
    const half = getVisibleHalfSize(camera);
    const data = projectile.userData;

    // Décalage aléatoire pour que les projectiles n'arrivent pas tous ensemble
    projectile.position.x = -half.x - data.size - random(0, half.x * 1.5);

    // Hauteur : entre le sol et le haut du château (marge plus grande pour le zigzag)
    const margin = data.zigzag ? ZIGZAG_AMPLITUDE + data.size : data.size;
    const minY = GROUND_Y + 0.4 + margin;
    const maxY = CASTLE_TOP_Y - margin;
    // Si la zone est trop petite pour le zigzag, on centre
    data.baseY = maxY > minY ? random(minY, maxY) : (minY + maxY) / 2;
    projectile.position.y = data.baseY;

    data.speed = random(data.speedRange[0], data.speedRange[1]);
};

/**
 * Crée tous les projectiles et les ajoute à la scène
 */
export const createProjectiles = (scene, camera) => {
    const projectiles = [];

    PROJECTILE_TYPES.forEach((type) => {
        for (let i = 0; i < type.count; i++) {
            const projectile = type.create();

            // Infos de jeu (données uniquement, pas de fonctions)
            Object.assign(projectile.userData, {
                type: type.name,
                points: type.points,
                size: type.size,
                speedRange: type.speed,
                zigzag: type.zigzag,
                speed: 0,
                baseY: 0,
            });

            respawn(projectile, camera);
            scene.add(projectile);
            projectiles.push(projectile);
        }
    });

    return projectiles;
};

/**
 * Replace tous les projectiles à gauche (nouvelle partie)
 */
export const resetProjectiles = (projectiles, camera) => {
    projectiles.forEach((projectile) => respawn(projectile, camera));
};

/**
 * Déplacement de gauche à droite + petites animations propres à chaque type
 * @param {number} castleFrontX - position x de l'avant du château
 * @param {number} speedMultiplier - accélération globale (augmente avec le temps de partie)
 * @returns {boolean} true si un projectile a atteint le château (Game Over)
 */
export const updateProjectiles = (projectiles, delta, elapsedTime, castleFrontX, speedMultiplier = 1) => {
    let castleHit = false;

    projectiles.forEach((projectile) => {
        const data = projectile.userData;

        projectile.position.x += data.speed * speedMultiplier * delta;

        switch (data.type) {
            case 'arrow':
                // La flèche tourne sur elle-même
                projectile.rotation.x += 4 * delta;
                break;

            case 'cannonball':
                // Le boulet roule
                projectile.rotation.z -= data.speed * speedMultiplier * 2 * delta;
                break;

            case 'orb': {
                // Zigzag : formule exacte de la consigne
                projectile.position.y = data.baseY + Math.sin(elapsedTime * 1.2) * 1.5;
                const core = projectile.getObjectByName('core');
                core.rotation.x += 2 * delta;
                core.rotation.y += 3 * delta;
                projectile.getObjectByName('halo').scale.setScalar(1 + Math.sin(elapsedTime * 6) * 0.12);
                break;
            }
        }

        // L'avant du projectile touche le château → Game Over
        if (projectile.position.x + data.size >= castleFrontX) {
            castleHit = true;
        }
    });

    return castleHit;
};
