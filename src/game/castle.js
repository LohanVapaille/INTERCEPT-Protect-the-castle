import * as THREE from 'three'
import { GROUND_Y, random } from './utils';

/**
 * Matériaux du château (low-poly : flatShading)
 * Palette accordée au coucher de soleil
 */
const materials = {
    stone:      new THREE.MeshStandardMaterial({ color: 0xd9c3a5, flatShading: true, roughness: 0.95 }),
    stoneDark:  new THREE.MeshStandardMaterial({ color: 0xa88f78, flatShading: true, roughness: 0.95 }),
    stoneBase:  new THREE.MeshStandardMaterial({ color: 0x7f6b5d, flatShading: true, roughness: 1 }),
    roof:       new THREE.MeshStandardMaterial({ color: 0x8e2c48, flatShading: true, roughness: 0.6 }),
    roofDark:   new THREE.MeshStandardMaterial({ color: 0x6b1f38, flatShading: true, roughness: 0.6 }),
    gold:       new THREE.MeshStandardMaterial({ color: 0xf2b544, metalness: 0.7, roughness: 0.3, flatShading: true }),
    wood:       new THREE.MeshStandardMaterial({ color: 0x4a2f22, flatShading: true }),
    iron:       new THREE.MeshStandardMaterial({ color: 0x2f2b30, metalness: 0.6, roughness: 0.5, flatShading: true }),
    window:     new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa53d, emissiveIntensity: 1.4 }),
    banner:     new THREE.MeshStandardMaterial({ color: 0x9b2335, side: THREE.DoubleSide, flatShading: true }),
    flag:       new THREE.MeshStandardMaterial({ color: 0xf28c28, side: THREE.DoubleSide, flatShading: true }),
    flame:      new THREE.MeshBasicMaterial({ color: 0xffc04d }),
    rock:       new THREE.MeshStandardMaterial({ color: 0x6f6460, flatShading: true, roughness: 1 }),
    bush:       new THREE.MeshStandardMaterial({ color: 0x5d6b35, flatShading: true, roughness: 1 }),
};

/**
 * Petit helper : crée un mesh, le place et l'ajoute au groupe
 */
const add = (group, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
};

/**
 * Fenêtre en arc (rectangle + demi-cercle) avec un encadrement sombre
 */
const createArchWindow = (width, height) => {
    const group = new THREE.Group();

    // Encadrement
    add(group, new THREE.BoxGeometry(width + 0.08, height + 0.04, 0.04), materials.stoneBase, 0, 0, -0.01);
    add(group, new THREE.CircleGeometry(width / 2 + 0.04, 10, 0, Math.PI), materials.stoneBase, 0, height / 2, -0.005);

    // Vitre éclairée
    add(group, new THREE.BoxGeometry(width, height, 0.05), materials.window);
    add(group, new THREE.CircleGeometry(width / 2, 10, 0, Math.PI), materials.window, 0, height / 2, 0.026);

    // Croisillon
    add(group, new THREE.BoxGeometry(0.02, height + width / 2, 0.06), materials.iron, 0, width / 4, 0.01);

    return group;
};

/**
 * Couronne de créneaux autour d'une tour ronde
 */
const addRoundCrenels = (group, { radius, y, count, size }) => {
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const crenel = add(
            group,
            new THREE.BoxGeometry(size, size * 1.2, size * 0.8),
            materials.stone,
            Math.cos(angle) * radius,
            y + size * 0.6,
            Math.sin(angle) * radius
        );
        crenel.rotation.y = -angle;
    }
};

/**
 * Rangée de créneaux sur un mur droit
 */
const addCrenels = (group, { width, y, z, count, size }) => {
    const step = width / (count - 1);
    for (let i = 0; i < count; i++) {
        add(group, new THREE.BoxGeometry(size, size * 1.2, size), materials.stone, -width / 2 + i * step, y + size * 0.6, z);
    }
};

/**
 * Tour ronde : base évasée, fût, chemin de ronde en saillie, créneaux, toit conique et épi doré
 */
const createTower = ({ radius, height, roofHeight }) => {
    const tower = new THREE.Group();

    // Base évasée (talus)
    add(tower, new THREE.CylinderGeometry(radius, radius * 1.22, 0.6, 10), materials.stoneBase, 0, 0.3, 0);

    // Fût
    add(tower, new THREE.CylinderGeometry(radius, radius, height - 0.6, 10), materials.stoneDark, 0, 0.6 + (height - 0.6) / 2, 0);

    // Bandeau de pierre à mi-hauteur
    add(tower, new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.08, 10), materials.stone, 0, height * 0.55, 0);

    // Chemin de ronde en saillie + créneaux
    add(tower, new THREE.CylinderGeometry(radius * 1.2, radius * 1.02, 0.3, 10), materials.stone, 0, height + 0.15, 0);
    addRoundCrenels(tower, { radius: radius * 1.1, y: height + 0.3, count: 10, size: 0.16 });

    // Toit conique (deux tons) + épi doré
    const roofY = height + 0.3 + roofHeight / 2 + 0.05;
    add(tower, new THREE.ConeGeometry(radius * 1.05, roofHeight, 10), materials.roof, 0, roofY, 0);
    add(tower, new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.06, 10), materials.roofDark, 0, roofY - roofHeight / 2, 0);
    add(tower, new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), materials.gold, 0, roofY + roofHeight / 2 + 0.12, 0);
    add(tower, new THREE.OctahedronGeometry(0.06, 0), materials.gold, 0, roofY + roofHeight / 2 + 0.3, 0);

    // Fenêtre en arc + meurtrière
    const window = createArchWindow(0.18, 0.28);
    window.position.set(0, height * 0.75, radius + 0.01);
    tower.add(window);
    add(tower, new THREE.BoxGeometry(0.05, 0.3, 0.04), materials.iron, 0, height * 0.35, radius + 0.01);

    return tower;
};

/**
 * Donjon carré à l'arrière : plus haut, avec tourelle d'angle et drapeau
 */
const createKeep = () => {
    const keep = new THREE.Group();
    const width = 1.6;
    const height = 3.7;
    const depth = 1.2;

    add(keep, new THREE.BoxGeometry(width + 0.15, 0.5, depth + 0.15), materials.stoneBase, 0, 0.25, 0);
    add(keep, new THREE.BoxGeometry(width, height, depth), materials.stone, 0, height / 2, 0);

    // Corniche + créneaux
    add(keep, new THREE.BoxGeometry(width + 0.2, 0.18, depth + 0.2), materials.stoneDark, 0, height + 0.09, 0);
    addCrenels(keep, { width: width + 0.1, y: height + 0.18, z: depth / 2 + 0.05, count: 6, size: 0.16 });

    // Toit pyramidal + épi
    const roof = add(keep, new THREE.ConeGeometry(1.25, 1.7, 4), materials.roof, 0, height + 0.18 + 0.85, 0);
    roof.rotation.y = Math.PI / 4;
    add(keep, new THREE.OctahedronGeometry(0.08, 0), materials.gold, 0, height + 0.18 + 1.75, 0);

    // Fenêtres
    [-0.4, 0.4].forEach((x) => {
        const window = createArchWindow(0.2, 0.34);
        window.position.set(x, height * 0.72, depth / 2 + 0.01);
        keep.add(window);
    });

    // Tourelle d'angle en encorbellement
    const turret = new THREE.Group();
    add(turret, new THREE.ConeGeometry(0.26, 0.4, 8), materials.stoneDark, 0, -0.2, 0).rotation.x = Math.PI;
    add(turret, new THREE.CylinderGeometry(0.26, 0.26, 0.9, 8), materials.stoneDark, 0, 0.45, 0);
    add(turret, new THREE.ConeGeometry(0.34, 0.8, 8), materials.roofDark, 0, 1.3, 0);
    turret.position.set(-width / 2, height - 0.4, depth / 2);
    keep.add(turret);

    // Drapeau (plan subdivisé pour pouvoir onduler)
    const poleHeight = 1;
    const poleY = height + 0.18 + 1.7 + poleHeight / 2;
    add(keep, new THREE.CylinderGeometry(0.02, 0.02, poleHeight, 6), materials.wood, 0, poleY, 0);

    const flagGeometry = new THREE.PlaneGeometry(0.75, 0.42, 10, 2);
    flagGeometry.translate(0.375, 0, 0); // pivot sur le mât
    const flag = add(keep, flagGeometry, materials.flag, 0.02, poleY + poleHeight / 2 - 0.22, 0);
    flag.name = 'flag';

    return keep;
};

/**
 * Bannière suspendue (forme en queue d'aronde) avec un médaillon doré
 */
const createBanner = () => {
    const banner = new THREE.Group();
    const w = 0.36;
    const h = 0.8;

    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, -h);
    shape.lineTo(0, -h + 0.14);
    shape.lineTo(-w / 2, -h);
    shape.lineTo(-w / 2, 0);

    add(banner, new THREE.ShapeGeometry(shape), materials.banner);
    add(banner, new THREE.BoxGeometry(w + 0.08, 0.04, 0.04), materials.wood, 0, 0, 0.01);
    add(banner, new THREE.CircleGeometry(0.08, 6), materials.gold, 0, -h * 0.4, 0.01);

    return banner;
};

/**
 * Torche murale : support, flamme lumineuse et petite lumière qui vacille
 */
const createTorch = () => {
    const torch = new THREE.Group();

    add(torch, new THREE.CylinderGeometry(0.025, 0.04, 0.25, 6), materials.wood, 0, 0, 0.05).rotation.x = 0.3;
    const flame = add(torch, new THREE.ConeGeometry(0.07, 0.22, 6), materials.flame, 0, 0.22, 0.09);
    flame.name = 'torch-flame';

    const light = new THREE.PointLight(0xff9a3d, 0.9, 1.6);
    light.position.set(0, 0.25, 0.3);
    light.name = 'torch-light';
    torch.add(light);

    return torch;
};

/**
 * Porte : encadrement en arc, battants en bois, herse en fer
 */
const createGate = () => {
    const gate = new THREE.Group();
    const w = 0.75;
    const h = 0.85;

    // Encadrement en pierre
    add(gate, new THREE.BoxGeometry(w + 0.2, h, 0.06), materials.stoneBase, 0, h / 2, 0);
    add(gate, new THREE.CircleGeometry(w / 2 + 0.1, 12, 0, Math.PI), materials.stoneBase, 0, h, 0.031);

    // Bois
    add(gate, new THREE.BoxGeometry(w, h, 0.07), materials.wood, 0, h / 2, 0.01);
    add(gate, new THREE.CircleGeometry(w / 2, 12, 0, Math.PI), materials.wood, 0, h, 0.046);

    // Herse
    for (let i = 0; i < 5; i++) {
        const x = -w / 2 + 0.1 + i * ((w - 0.2) / 4);
        add(gate, new THREE.BoxGeometry(0.03, h + 0.25, 0.03), materials.iron, x, (h + 0.25) / 2, 0.07);
    }
    [0.25, 0.6].forEach((y) => add(gate, new THREE.BoxGeometry(w, 0.03, 0.03), materials.iron, 0, y, 0.08));

    return gate;
};

/**
 * Rochers et buissons au pied du château
 */
const addFoliage = (group) => {
    const spots = [
        { x: -2.6, z: 0.9, s: 0.35, type: 'rock' },
        { x: -2.3, z: 1.1, s: 0.3,  type: 'bush' },
        { x: -1.1, z: 1.0, s: 0.22, type: 'bush' },
        { x: 0.9,  z: 1.0, s: 0.25, type: 'rock' },
        { x: 1.2,  z: 1.1, s: 0.28, type: 'bush' },
        { x: 2.6,  z: 1.0, s: 0.3,  type: 'bush' },
    ];

    spots.forEach(({ x, z, s, type }) => {
        const mesh = add(group, new THREE.IcosahedronGeometry(s, 0), materials[type], x, s * 0.5, z);
        mesh.scale.y = type === 'rock' ? 0.7 : 0.85;
        mesh.rotation.set(random(0, Math.PI), random(0, Math.PI), 0);
    });
};

/**
 * Distance entre le centre du château et son avant (face extérieure de la tour de gauche)
 * Sert à détecter quand un projectile atteint le château
 */
export const CASTLE_FRONT_OFFSET = 2.45;

/**
 * Construit le château complet
 * Origine du groupe = au sol, au centre du château
 */
export const createCastle = () => {
    const castle = new THREE.Group();

    // Donjon en arrière-plan
    const keep = createKeep();
    keep.position.set(0.1, 0, -0.75);
    castle.add(keep);

    // Courtine (mur avant) avec soubassement, chemin de ronde et créneaux
    const wallWidth = 3.4;
    const wallHeight = 1.9;
    add(castle, new THREE.BoxGeometry(wallWidth + 0.1, 0.35, 0.95), materials.stoneBase, 0, 0.175, 0.3);
    add(castle, new THREE.BoxGeometry(wallWidth, wallHeight, 0.8), materials.stone, 0, wallHeight / 2, 0.3);
    add(castle, new THREE.BoxGeometry(wallWidth, 0.12, 0.95), materials.stoneDark, 0, wallHeight, 0.32);
    addCrenels(castle, { width: wallWidth - 0.2, y: wallHeight + 0.06, z: 0.72, count: 9, size: 0.17 });

    // Contreforts
    [-0.95, 0.95].forEach((x) => {
        add(castle, new THREE.BoxGeometry(0.22, 1.3, 0.2), materials.stoneDark, x, 0.65, 0.78);
    });

    // Porte
    const gate = createGate();
    gate.position.set(0, 0, 0.71);
    castle.add(gate);

    // Bannières
    [-0.6, 0.6].forEach((x) => {
        const banner = createBanner();
        banner.position.set(x * 2.25, 1.7, 0.72);
        castle.add(banner);
    });

    // Torches de part et d'autre de la porte
    [-0.6, 0.6].forEach((x) => {
        const torch = createTorch();
        torch.position.set(x, 0.95, 0.7);
        castle.add(torch);
    });

    // Tours avant
    [-1.85, 1.85].forEach((x) => {
        const tower = createTower({ radius: 0.6, height: 3.0, roofHeight: 1.5 });
        tower.position.set(x, 0, 0.3);
        castle.add(tower);
    });

    addFoliage(castle);

    castle.position.y = GROUND_Y;
    return castle;
};

/**
 * Animations : drapeau qui ondule, torches qui vacillent
 */
export const updateCastle = (castle, elapsedTime) => {
    // Drapeau : on déforme les sommets en z selon leur distance au mât
    const flag = castle.getObjectByName('flag');
    const position = flag.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i);
        position.setZ(i, Math.sin(x * 8 - elapsedTime * 7) * 0.07 * x * 1.5);
    }
    position.needsUpdate = true;
    flag.geometry.computeVertexNormals();

    // Torches
    castle.getObjectsByProperty('name', 'torch-light').forEach((light, i) => {
        light.intensity = 0.9 + Math.sin(elapsedTime * 13 + i * 2) * 0.2 + Math.sin(elapsedTime * 29 + i) * 0.15;
    });
    castle.getObjectsByProperty('name', 'torch-flame').forEach((flame, i) => {
        flame.scale.y = 1 + Math.sin(elapsedTime * 17 + i * 3) * 0.15;
    });
};
