import * as THREE from "three";
import { random, GROUND_Y } from "./utils";

/**
 * Texture ronde et floue pour la fumée
 */
const createSmokeTexture = () => {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.5, "rgba(255, 255, 255, 0.5)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const smokeTexture = createSmokeTexture();
const STONE_COLORS = [0xd9c3a5, 0xa88f78, 0x7f6b5d];
const GRAVITY = -9.8;

/**
 * Explosion au point d'impact :
 * flash lumineux, boule de feu, onde de choc, débris de pierre, étincelles et fumée
 *
 * @returns {{ update: function, dispose: function }}
 */
export const createExplosion = (scene, position) => {
  const group = new THREE.Group();
  group.position.copy(position);
  scene.add(group);

  let time = 0;

  // Flash de lumière
  const flash = new THREE.PointLight(0xff8a3d, 40, 18);
  group.add(flash);

  // Boule de feu (extérieur orange + cœur jaune)
  const fireball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xff7b29, transparent: true, depthWrite: false }),
  );
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.7, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, depthWrite: false }),
  );
  group.add(fireball, core);

  // Onde de choc (anneau face caméra)
  const shockwave = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 1, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffd08a,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  group.add(shockwave);

  // Débris de pierre (projetés vers la gauche et le haut, retombent avec la gravité)
  const debris = [];
  for (let i = 0; i < 30; i++) {
    const size = random(0.08, 0.3);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, size * random(0.6, 1.2), size * random(0.6, 1.2)),
      new THREE.MeshStandardMaterial({
        color: STONE_COLORS[i % STONE_COLORS.length],
        flatShading: true,
      }),
    );
    mesh.userData = {
      size,
      velocity: [random(-6, 2), random(2, 9), random(-2, 3)],
      spin: [random(-10, 10), random(-10, 10), random(-10, 10)],
    };
    group.add(mesh);
    debris.push(mesh);
  }

  // Étincelles
  const sparks = [];
  const sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffc04d, transparent: true });
  for (let i = 0; i < 40; i++) {
    const spark = new THREE.Mesh(new THREE.TetrahedronGeometry(random(0.03, 0.07)), sparkMaterial);
    const angle = random(0, Math.PI * 2);
    const speed = random(4, 11);
    spark.userData.velocity = [Math.cos(angle) * speed, Math.sin(angle) * speed + 2, random(-2, 2)];
    group.add(spark);
    sparks.push(spark);
  }

  // Fumée
  const smokes = [];
  for (let i = 0; i < 14; i++) {
    const smoke = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTexture,
        color: new THREE.Color().setHSL(0.05, 0.15, random(0.12, 0.3)),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    smoke.position.set(random(-0.6, 0.6), random(-0.3, 0.6), random(-0.3, 0.3));
    smoke.userData = {
      delay: random(0.05, 0.4),
      rise: random(0.6, 1.4),
      drift: random(-0.5, 0.2),
      growth: random(1.5, 3),
    };
    group.add(smoke);
    smokes.push(smoke);
  }

  // Hauteur du sol dans le repère du groupe
  const groundLocalY = GROUND_Y - position.y;

  const update = (delta) => {
    time += delta;

    // Flash : s'éteint très vite
    flash.intensity = Math.max(0, 40 * (1 - time / 0.5));

    // Boule de feu : grossit puis disparaît
    const fireProgress = Math.min(time / 0.6, 1);
    fireball.scale.setScalar(0.3 + fireProgress * 2.6);
    fireball.material.opacity = 1 - fireProgress;
    core.scale.setScalar(0.3 + fireProgress * 1.6);
    core.material.opacity = 1 - Math.min(time / 0.35, 1);

    // Onde de choc
    const waveProgress = Math.min(time / 0.5, 1);
    shockwave.scale.setScalar(0.5 + waveProgress * 5);
    shockwave.material.opacity = 0.8 * (1 - waveProgress);

    // Débris : gravité + rebond amorti sur le sol
    debris.forEach((mesh) => {
      const { velocity, spin, size } = mesh.userData;
      velocity[1] += GRAVITY * delta;
      mesh.position.x += velocity[0] * delta;
      mesh.position.y += velocity[1] * delta;
      mesh.position.z += velocity[2] * delta;

      const floor = groundLocalY + size / 2;
      if (mesh.position.y < floor) {
        mesh.position.y = floor;
        velocity[1] *= -0.35;
        velocity[0] *= 0.6;
        velocity[2] *= 0.6;
        spin.forEach((_, i) => (spin[i] *= 0.6));
      }

      mesh.rotation.x += spin[0] * delta;
      mesh.rotation.y += spin[1] * delta;
      mesh.rotation.z += spin[2] * delta;
    });

    // Étincelles : gravité légère + extinction
    sparkMaterial.opacity = Math.max(0, 1 - time / 1.2);
    sparks.forEach((spark) => {
      const velocity = spark.userData.velocity;
      velocity[1] += GRAVITY * 0.5 * delta;
      spark.position.x += velocity[0] * delta;
      spark.position.y += velocity[1] * delta;
      spark.position.z += velocity[2] * delta;
    });

    // Fumée : apparaît, monte, grossit, s'estompe
    smokes.forEach((smoke) => {
      const { delay, rise, drift, growth } = smoke.userData;
      const t = Math.max(0, time - delay);
      const life = Math.min(t / 4, 1);
      smoke.position.y += rise * delta * (1 - life);
      smoke.position.x += drift * delta;
      smoke.scale.setScalar(1 + t * growth * (1 - life * 0.5));
      smoke.material.opacity = t > 0 ? 0.75 * Math.min(t / 0.3, 1) * (1 - life) : 0;
    });
  };

  // Nettoyage (au replay)
  const dispose = () => {
    scene.remove(group);
    group.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
  };

  return { update, dispose };
};
