// Floating island line drawing for the homepage.
// Hovering (or focusing) anything with data-feature="<key>" spins the island
// so that feature faces the viewer.

import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const INK = 0x141414;
const BASE_WIDTH = 1.5;
const FOCUS_WIDTH = 2.6;

// Order sets where each feature sits around the island.
const FEATURES = ['now', 'albert', 'vibecheck', 'valuestudies', 'works', 'contact', 'writing'];

// Nav links live in a shared template, so they are wired up by id here.
const NAV_FEATURES = {
  now: 'now', works: 'works', writing: 'writing', contact: 'contact',
};

function init() {
  const stage = document.getElementById('island');
  if (!stage) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  stage.appendChild(renderer.domElement);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const lookTarget = new THREE.Vector3(0, -1.3, 0);

  // Faces are filled with the page colour so hidden lines disappear,
  // leaving only a black outline drawing.
  const paper = new THREE.Color(getComputedStyle(document.body).backgroundColor || '#e1c6d4');
  const fill = new THREE.MeshBasicMaterial({
    color: paper,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const lineMaterials = [];
  function inkMaterial(width = BASE_WIDTH) {
    const m = new LineMaterial({ color: INK, linewidth: width });
    lineMaterials.push(m);
    return m;
  }
  const baseInk = inkMaterial();

  // A solid shape: page-coloured faces plus inked edges.
  function solid(geo, parent, mat, opts = {}) {
    const g = new THREE.Group();
    const edges = new THREE.EdgesGeometry(geo, opts.threshold ?? 12);
    const lines = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), mat);
    g.add(new THREE.Mesh(geo, fill), lines);
    place(g, opts);
    parent.add(g);
    return g;
  }

  // Loose strokes: a list of polylines, each a list of [x, y, z].
  function strokes(polylines, parent, mat, opts = {}) {
    const pos = [];
    polylines.forEach((pts) => {
      for (let i = 0; i < pts.length - 1; i += 1) pos.push(...pts[i], ...pts[i + 1]);
    });
    const g = new LineSegments2(new LineSegmentsGeometry().setPositions(pos), mat);
    place(g, opts);
    parent.add(g);
    return g;
  }

  function place(obj, { p, r, s } = {}) {
    if (p) obj.position.set(...p);
    if (r) obj.rotation.set(...r);
    if (s !== undefined) {
      if (Array.isArray(s)) obj.scale.set(...s);
      else obj.scale.setScalar(s);
    }
  }

  function group(parent, opts = {}) {
    const g = new THREE.Group();
    place(g, opts);
    parent.add(g);
    return g;
  }

  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg);
  const dome = (r, seg = 8) => new THREE.SphereGeometry(r, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const circle = (cx, cy, z, r, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
  });
  const hash = (x, y, z) => {
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    return h - Math.floor(h);
  };

  // ---------- island ----------
  const world = group(scene);
  const island = group(world);

  solid(cyl(5, 4.7, 0.7, 18), island, baseInk, { p: [0, -0.35, 0] });

  // Scalloped grass lip just under the rim.
  const lip = [];
  const scallops = 40;
  for (let i = 0; i <= scallops * 4; i += 1) {
    const a = (i / (scallops * 4)) * Math.PI * 2;
    const t = (i % 4) / 4;
    const y = -0.1 - 0.16 * Math.sin(t * Math.PI);
    const rad = 5 - 0.3 * (-y / 0.7) + 0.02;
    lip.push([Math.sin(a) * rad, y, Math.cos(a) * rad]);
  }
  strokes([lip], island, baseInk);

  // Jagged rock underneath, pointing down.
  const rockGeo = new THREE.ConeGeometry(4.7, 4.2, 12, 2);
  const rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i += 1) {
    const x = rp.getX(i); const y = rp.getY(i); const z = rp.getZ(i);
    if (y < -2.09 || y > 2.09) continue; // keep the rim and the tip
    const k = 1 + (hash(x, y, z) - 0.5) * 0.3;
    rp.setXYZ(i, x * k, y, z * k);
  }
  rockGeo.computeVertexNormals();
  solid(rockGeo, island, baseInk, { p: [0, -0.7 - 2.1, 0], r: [Math.PI, 0, 0], threshold: 6 });

  // Little rocks drifting under the island.
  const pebbles = [
    solid(new THREE.IcosahedronGeometry(0.35, 0), island, baseInk, { p: [3.9, -2.6, 1.4] }),
    solid(new THREE.IcosahedronGeometry(0.25, 0), island, baseInk, { p: [-3.6, -3.4, -1.2] }),
    solid(new THREE.IcosahedronGeometry(0.2, 0), island, baseInk, { p: [1.3, -5.1, 1.6] }),
  ];

  // Hill in the middle with a flag on top.
  solid(dome(1.2, 10), island, baseInk, { s: [1, 0.6, 1] });
  solid(box(0.04, 0.7, 0.04), island, baseInk, { p: [0, 1.05, 0] });
  const flagGeo = new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.45, -0.12), new THREE.Vector2(0, -0.24),
  ]));
  solid(flagGeo, island, baseInk, { p: [0.02, 1.38, 0] });

  // Trees between the features.
  const step = (Math.PI * 2) / FEATURES.length;
  for (let i = 0; i < FEATURES.length; i += 1) {
    const a = (i + 0.5) * step;
    const sc = 0.85 + hash(i, 1, 2) * 0.4;
    const tree = group(island, { p: [Math.sin(a) * 4.15, 0, Math.cos(a) * 4.15], s: sc });
    solid(cyl(0.06, 0.08, 0.3, 5), tree, baseInk, { p: [0, 0.15, 0] });
    solid(cone(0.34, 0.6), tree, baseInk, { p: [0, 0.6, 0] });
    solid(cone(0.26, 0.45), tree, baseInk, { p: [0, 0.88, 0] });
  }

  // ---------- features ----------
  const builders = {
    now(g, ink) {
      // signpost: you are here
      solid(box(0.1, 1.5, 0.1), g, ink, { p: [0, 0.75, 0] });
      solid(cone(0.09, 0.14, 4), g, ink, { p: [0, 1.57, 0], r: [0, Math.PI / 4, 0] });
      const arrow = (w) => {
        const sh = new THREE.Shape([
          new THREE.Vector2(0, -0.11), new THREE.Vector2(w, -0.11), new THREE.Vector2(w + 0.13, 0),
          new THREE.Vector2(w, 0.11), new THREE.Vector2(0, 0.11),
        ]);
        return new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
      };
      solid(arrow(0.55), g, ink, { p: [0.05, 1.28, 0.03] });
      solid(arrow(0.45), g, ink, { p: [-0.05, 0.98, 0.03], r: [0, Math.PI, 0] });
      solid(arrow(0.5), g, ink, { p: [0.05, 0.7, -0.03], r: [0, -0.5, 0] });
      solid(cyl(0.16, 0.2, 0.1, 8), g, ink, { p: [0, 0.05, 0] });
    },

    albert(g, ink) {
      solid(box(1.0, 0.75, 0.7), g, ink, { p: [-0.1, 0.375, -0.15] });
      const roof = new THREE.ExtrudeGeometry(new THREE.Shape([
        new THREE.Vector2(-0.6, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0, 0.45),
      ]), { depth: 0.8, bevelEnabled: false });
      roof.translate(0, 0, -0.4);
      solid(roof, g, ink, { p: [-0.1, 0.75, -0.15] });
      solid(box(0.24, 0.42, 0.03), g, ink, { p: [-0.1, 0.21, 0.21] });
      solid(box(0.24, 0.07, 0.02), g, ink, { p: [-0.1, 0.92, 0.26] });
      solid(box(0.07, 0.24, 0.02), g, ink, { p: [-0.1, 0.92, 0.26] });
      const wz = 0.205;
      [-0.42, 0.22].forEach((x) => {
        strokes([[[x - 0.09, 0.38, wz], [x + 0.09, 0.38, wz], [x + 0.09, 0.56, wz], [x - 0.09, 0.56, wz], [x - 0.09, 0.38, wz]],
          [[x, 0.38, wz], [x, 0.56, wz]]], g, ink);
      });
      // a little car pulling up
      const car = group(g, { p: [0.72, 0, 0.55], r: [0, 0.75, 0] });
      solid(box(0.72, 0.2, 0.36), car, ink, { p: [0, 0.2, 0] });
      solid(box(0.38, 0.16, 0.32), car, ink, { p: [-0.05, 0.38, 0] });
      [[-0.22, 0.19], [0.22, 0.19], [-0.22, -0.19], [0.22, -0.19]].forEach(([x, z]) => {
        solid(cyl(0.09, 0.09, 0.06, 8), car, ink, { p: [x, 0.09, z], r: [Math.PI / 2, 0, 0] });
      });
    },

    vibecheck(g, ink) {
      [-0.5, 0.5].forEach((x) => {
        solid(box(0.12, 1.2, 0.12), g, ink, { p: [x, 0.6, 0] });
      });
      solid(box(1.14, 0.08, 0.1), g, ink, { p: [0, 1.24, 0] });
      solid(box(0.42, 0.34, 0.04), g, ink, { p: [0, 1.45, 0] });
      const z = 0.025;
      const q = [];
      for (let i = 0; i <= 8; i += 1) {
        const a = Math.PI * 0.9 - (i / 8) * Math.PI * 1.35;
        q.push([Math.cos(a) * 0.07, 1.52 + Math.sin(a) * 0.07, z]);
      }
      q.push([0, 1.41, z]);
      strokes([q, [[-0.012, 1.35, z], [0.012, 1.35, z]]], g, ink);
      solid(box(0.86, 0.06, 0.04), g, ink, { p: [0, 0.78, 0] });
      solid(box(0.86, 0.06, 0.04), g, ink, { p: [0, 0.24, 0] });
      for (let i = 0; i < 5; i += 1) {
        solid(box(0.06, 0.66, 0.03), g, ink, { p: [-0.32 + i * 0.16, 0.5, 0.02] });
      }
      [-1, 1].forEach((sgn) => {
        solid(box(0.42, 0.04, 0.03), g, ink, { p: [sgn * 0.77, 0.3, 0] });
        solid(box(0.42, 0.04, 0.03), g, ink, { p: [sgn * 0.77, 0.58, 0] });
        solid(box(0.07, 0.72, 0.07), g, ink, { p: [sgn * 1.0, 0.36, 0] });
      });
    },

    valuestudies(g, ink) {
      // easel holding a value study: a shaded sphere on a table
      [-1, 1].forEach((sgn) => {
        solid(box(0.07, 1.6, 0.07), g, ink, { p: [sgn * 0.3, 0.78, 0], r: [0, 0, sgn * 0.14] });
      });
      solid(box(0.07, 1.6, 0.07), g, ink, { p: [0, 0.76, -0.3], r: [0.35, 0, 0] });
      solid(box(1.0, 0.06, 0.18), g, ink, { p: [0, 0.52, 0.08] });
      solid(box(0.9, 0.8, 0.05), g, ink, { p: [0, 0.95, 0.08] });
      const z = 0.115;
      const hatch = [];
      for (let i = 0; i < 5; i += 1) {
        const x = 0.02 + i * 0.045;
        const h = Math.sqrt(0.24 * 0.24 - x * x);
        hatch.push([[x, 1.0 - h, z], [x, 1.0 + h * (0.7 - i * 0.1), z]]);
      }
      strokes([circle(0, 1.0, z, 0.24, 20), [[-0.45, 0.76, z], [0.45, 0.76, z]], ...hatch], g, ink);
    },

    works(g, ink) {
      solid(box(1.1, 0.08, 0.5), g, ink, { p: [0, 0.55, 0] });
      [[-0.48, -0.19], [0.48, -0.19], [-0.48, 0.19], [0.48, 0.19]].forEach(([x, z]) => {
        solid(box(0.08, 0.51, 0.08), g, ink, { p: [x, 0.255, z] });
      });
      solid(box(1.0, 0.04, 0.4), g, ink, { p: [0, 0.18, 0] });
      // toolbox
      solid(box(0.42, 0.2, 0.22), g, ink, { p: [-0.22, 0.69, 0] });
      solid(box(0.03, 0.08, 0.03), g, ink, { p: [-0.33, 0.83, 0] });
      solid(box(0.03, 0.08, 0.03), g, ink, { p: [-0.11, 0.83, 0] });
      solid(box(0.25, 0.03, 0.03), g, ink, { p: [-0.22, 0.875, 0] });
      // hammer
      const hammer = group(g, { p: [0.22, 0.61, 0.08], r: [0, 0.4, 0] });
      solid(box(0.45, 0.04, 0.04), hammer, ink);
      solid(box(0.07, 0.07, 0.2), hammer, ink, { p: [0.22, 0.015, 0] });
      // a cog leaning on the leg
      solid(cyl(0.17, 0.17, 0.05, 10), g, ink, { p: [0.66, 0.17, 0.2], r: [Math.PI / 2, 0, 0.2] });
      solid(cyl(0.05, 0.05, 0.06, 6), g, ink, { p: [0.66, 0.17, 0.21], r: [Math.PI / 2, 0, 0.2] });
    },

    contact(g, ink) {
      solid(box(0.1, 0.8, 0.1), g, ink, { p: [0, 0.4, 0] });
      solid(box(0.36, 0.25, 0.6), g, ink, { p: [0, 0.92, 0] });
      const top = new THREE.CylinderGeometry(0.18, 0.18, 0.6, 8, 1, false, Math.PI / 2, Math.PI);
      top.rotateX(Math.PI / 2);
      solid(top, g, ink, { p: [0, 1.045, 0] });
      solid(box(0.03, 0.34, 0.03), g, ink, { p: [0.2, 1.05, -0.12] });
      solid(box(0.02, 0.11, 0.17), g, ink, { p: [0.2, 1.16, -0.04] });
      const env = group(g, { p: [0.03, 0.94, 0.33], r: [0, 0, 0.18] });
      solid(box(0.26, 0.16, 0.01), env, ink);
      strokes([[[-0.13, 0.08, 0.006], [0, -0.01, 0.006], [0.13, 0.08, 0.006]]], env, ink);
    },

    writing(g, ink) {
      solid(box(0.7, 0.12, 0.5), g, ink, { p: [-0.1, 0.06, 0], r: [0, 0.1, 0] });
      solid(box(0.62, 0.1, 0.46), g, ink, { p: [-0.1, 0.17, 0], r: [0, -0.15, 0] });
      solid(box(0.66, 0.11, 0.48), g, ink, { p: [-0.1, 0.275, 0], r: [0, 0.25, 0] });
      const pencil = group(g, { p: [0.3, 0.64, 0.2], r: [0, 0, 0.5] });
      solid(cyl(0.07, 0.07, 1.0, 6), pencil, ink);
      solid(cone(0.07, 0.2, 6), pencil, ink, { p: [0, -0.6, 0], r: [Math.PI, 0, 0] });
      solid(cyl(0.07, 0.07, 0.12, 6), pencil, ink, { p: [0, 0.56, 0] });
    },
  };

  const featureRadius = 3.1;
  const features = {};
  FEATURES.forEach((key, i) => {
    const a = i * step;
    const holder = group(island, { p: [Math.sin(a) * featureRadius, 0, Math.cos(a) * featureRadius], r: [0, a, 0] });
    const g = group(holder, { s: 1.4 });
    const ink = inkMaterial();
    builders[key](g, ink);
    features[key] = { angle: a, g, ink, hop: 1, width: BASE_WIDTH };
  });

  // ---------- clouds (stay put while the island turns) ----------
  // Flat puffy outlines, like clouds drawn on paper.
  const cloudShape = new THREE.Shape();
  cloudShape.moveTo(-1.2, 0);
  cloudShape.absarc(-0.75, 0.2, 0.45, Math.PI * 1.05, Math.PI * 0.4, true);
  cloudShape.absarc(0, 0.45, 0.6, Math.PI * 0.85, Math.PI * 0.15, true);
  cloudShape.absarc(0.75, 0.2, 0.45, Math.PI * 0.6, -Math.PI * 0.05, true);
  cloudShape.lineTo(-1.2, 0);
  const cloudGeo = new THREE.ShapeGeometry(cloudShape, 8);
  const clouds = [[-5.3, 2.1, -2, 1], [5.6, 0.8, -2, 0.8], [-5.0, -4.2, 1, 0.7]].map(([x, y, z, s], i) => {
    const c = solid(cloudGeo, world, baseInk, { p: [x, y, z], s });
    return { c, x, y, phase: i * 2.1 };
  });

  // ---------- motion ----------
  const IDLE_SPEED = reduceMotion ? 0 : 0.18; // radians per second
  let angle = 0.35;
  let velocity = 0;
  let target = angle;
  let focused = null;
  let zoom = 0;

  function focus(key) {
    const f = features[key];
    if (!f) return;
    focused = key;
    const desired = -f.angle;
    const diff = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
    target = angle + diff;
    f.hop = 0;
  }

  function blur() {
    focused = null;
    target = angle;
  }

  function bind(el, key) {
    el.addEventListener('pointerenter', () => focus(key));
    el.addEventListener('pointerleave', blur);
    el.addEventListener('focus', () => focus(key));
    el.addEventListener('blur', blur);
    el.addEventListener('click', () => focus(key));
  }
  document.querySelectorAll('[data-feature]').forEach((el) => bind(el, el.dataset.feature));
  Object.entries(NAV_FEATURES).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) bind(el, key);
  });

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight || w / 1.5;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    lineMaterials.forEach((m) => m.resolution.set(w, h));
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(stage);

  const clock = new THREE.Clock();
  let t = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    t += dt;

    if (!focused) target += IDLE_SPEED * dt;

    // critically damped spring towards the target angle
    const k = focused ? 90 : 14; // snap to a feature, drift back gently
    velocity += (k * (target - angle) - 2 * Math.sqrt(k) * velocity) * dt;
    angle += velocity * dt;
    island.rotation.y = angle;

    zoom += ((focused ? 1 : 0) - zoom) * Math.min(1, dt * 8);
    const dist = 19 - zoom * 1.5;
    const elev = 0.38 - zoom * 0.04;
    lookTarget.y = -1.3 + zoom * 0.5;
    camera.position.set(0, lookTarget.y + Math.sin(elev) * dist, Math.cos(elev) * dist);
    camera.lookAt(lookTarget);
    clouds.forEach((cl) => cl.c.quaternion.copy(camera.quaternion));

    if (!reduceMotion) {
      island.position.y = Math.sin(t * 0.9) * 0.15;
      island.rotation.z = Math.sin(t * 0.6) * 0.02;
      pebbles.forEach((p, i) => { p.position.y += Math.sin(t * 1.3 + i * 2) * 0.002; });
      clouds.forEach((cl) => {
        cl.c.position.x = cl.x + Math.sin(t * 0.25 + cl.phase) * 0.4;
        cl.c.position.y = cl.y + Math.sin(t * 0.5 + cl.phase) * 0.12;
      });
    }

    Object.entries(features).forEach(([key, f]) => {
      const goal = key === focused ? FOCUS_WIDTH : BASE_WIDTH;
      f.width += (goal - f.width) * Math.min(1, dt * 8);
      f.ink.linewidth = f.width;
      if (!reduceMotion && f.hop < 1) {
        f.hop = Math.min(1, f.hop + dt * 1.4);
        f.g.position.y = 0.45 * Math.abs(Math.sin(f.hop * Math.PI * 2)) * (1 - f.hop);
      }
    });

    renderer.render(scene, camera);
  }
  frame();
  stage.classList.add('ready');
}

init();
