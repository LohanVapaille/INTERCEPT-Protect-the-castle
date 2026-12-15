import * as THREE from 'three'
import { random, GROUND_Y } from './utils';

/**
 * Palette coucher de soleil
 */
const COLORS = {
    skyTop:    '#2b1d4e',
    skyMiddle: '#b8456e',
    skyBottom: '#ffb36b',
    fog:       0xe8836a,
    sun:       0xffd98a,
    hillsFar:  0xc0607a,
    hillsMid:  0x8a3f6e,
    hillsNear: 0x4f2a5a,
    ground:    0x7d8047,
    cloudTop:    0xfff0e0,
    cloudBottom: 0xe88a95,
};

/**
 * Ciel : dégradé vertical dessiné dans un canvas
 */
const createSky = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, COLORS.skyTop);
    gradient.addColorStop(0.55, COLORS.skyMiddle);
    gradient.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
};

/**
 * Soleil bas sur l'horizon, à gauche (d'où arrivent les projectiles)
 */
const createSun = () => {
    const group = new THREE.Group();

    const sun = new THREE.Mesh(
        new THREE.CircleGeometry(4, 32),
        new THREE.MeshBasicMaterial({ color: COLORS.sun, fog: false })
    );

    const halo = new THREE.Mesh(
        new THREE.CircleGeometry(7, 32),
        new THREE.MeshBasicMaterial({ color: COLORS.sun, transparent: true, opacity: 0.18, fog: false, depthWrite: false })
    );
    halo.position.z = -0.1;

    group.add(halo, sun);
    group.position.set(-14, 1, -45);
    return group;
};

/**
 * Chaîne de collines low-poly (silhouette en dents de scie)
 */
const createHills = ({ color, z, baseY, amplitude, step }) => {
    const shape = new THREE.Shape();
    const width = 80;

    shape.moveTo(-width, -30);
    for (let x = -width; x <= width; x += step) {
        shape.lineTo(x, baseY + random(0, amplitude));
    }
    shape.lineTo(width, -30);

    const mesh = new THREE.Mesh(
        new THREE.ShapeGeometry(shape),
        new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.z = z;
    return mesh;
};

/**
 * Sol low-poly (plan avec un léger relief aléatoire)
 */
const createGround = () => {
    const geometry = new THREE.PlaneGeometry(90, 30, 45, 15);
    geometry.rotateX(-Math.PI / 2);

    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
        position.setY(i, random(-0.15, 0.15));
    }
    geometry.computeVertexNormals();

    const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color: COLORS.ground, flatShading: true, roughness: 1 })
    );
    mesh.position.set(0, GROUND_Y, -8);
    return mesh;
};

/**
 * Texture d'une « bouffée » de nuage : disque blanc au bord très flou
 */
const createPuffTexture = () => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.75)');
    gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.25)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
};

const puffTexture = createPuffTexture();
const cloudTop = new THREE.Color(COLORS.cloudTop);
const cloudBottom = new THREE.Color(COLORS.cloudBottom);

/**
 * Nuage doux : plusieurs sprites flous qui se superposent
 * - plus épais au centre, effilé sur les côtés
 * - haut éclairé par le soleil, bas plus rosé
 */
const createCloud = () => {
    const group = new THREE.Group();
    const width = random(5, 9);
    const puffs = Math.floor(width * 2.5);

    for (let i = 0; i < puffs; i++) {
        const x = random(-width / 2, width / 2);
        const edge = 1 - Math.abs(x) / (width / 2); // 1 au centre, 0 aux bords
        const y = random(-0.2, 0.9) * edge;
        const scale = random(1.6, 2.8) * (0.45 + edge * 0.55);

        // Couleur selon la hauteur dans le nuage
        const t = THREE.MathUtils.clamp((y + 0.2) / 1.1, 0, 1);
        const color = cloudBottom.clone().lerp(cloudTop, t);

        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: puffTexture,
            color,
            transparent: true,
            opacity: random(0.45, 0.7),
            depthWrite: false,
        }));
        sprite.position.set(x, y, random(-0.3, 0.3));
        sprite.scale.set(scale * 1.4, scale, 1);
        group.add(sprite);
    }

    group.userData.speed = random(0.15, 0.35);
    return group;
};

/**
 * Lumières : ambiance chaude venant de la gauche (le soleil)
 */
const createLights = (scene) => {
    const hemisphere = new THREE.HemisphereLight(0xffc8a0, 0x3a2a4a, 1.3);
    scene.add(hemisphere);

    const sunLight = new THREE.DirectionalLight(0xffb070, 2.5);
    sunLight.position.set(-10, 5, 8);
    scene.add(sunLight);
};

/**
 * Construit tout le décor et renvoie une fonction d'animation
 */
export const createDecor = (scene) => {
    scene.background = createSky();
    scene.fog = new THREE.Fog(COLORS.fog, 18, 70);

    createLights(scene);

    scene.add(createSun());
    scene.add(createHills({ color: COLORS.hillsFar,  z: -40, baseY: -2, amplitude: 6, step: 6 }));
    scene.add(createHills({ color: COLORS.hillsMid,  z: -28, baseY: -3, amplitude: 4, step: 4 }));
    scene.add(createHills({ color: COLORS.hillsNear, z: -18, baseY: -3.5, amplitude: 2.5, step: 3 }));
    scene.add(createGround());

    // Nuages
    const clouds = [];
    const CLOUD_LIMIT = 30;
    for (let i = 0; i < 8; i++) {
        const cloud = createCloud();
        cloud.position.set(random(-CLOUD_LIMIT, CLOUD_LIMIT), random(3, 7), random(-25, -12));
        scene.add(cloud);
        clouds.push(cloud);
    }

    const update = (delta) => {
        clouds.forEach((cloud) => {
            cloud.position.x += cloud.userData.speed * delta;
            if (cloud.position.x > CLOUD_LIMIT) cloud.position.x = -CLOUD_LIMIT;
        });
    };

    return { update };
};
