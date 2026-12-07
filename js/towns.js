// Towns and villages along the road: the yellow place-name sign where the houses begin, the same sign struck
// through in red where they end, and street lamps in between that come on as the light goes.
// Where the road goes through a place is read from the buildings beside it (OpenStreetMap); the name is the
// nearest town or village on the map. German courses only: the yellow sign is German.
import * as THREE from 'three';
import { loadPlaces } from './minimap.js';

const RANK = { city: 0, town: 1, village: 2, suburb: 3, hamlet: 4 };

// the built-up stretches: road samples with houses close by on either side, small gaps bridged, short runs dropped
function stretches({ P, N, LEN, real }) {
  const B = real.osm.buildings || [];
  if (!B.length) return [];
  const CELL = 60, grid = new Map(), key = (i, j) => i * 100003 + j;
  for (const b of B) { const k = key(Math.floor(b[0] / CELL), Math.floor(b[1] / CELL)); (grid.get(k) || grid.set(k, []).get(k)).push(b); }
  const step = Math.max(1, Math.round(10 / (LEN / N))), M = Math.floor(N / step), near = new Uint8Array(M);
  for (let m = 0; m < M; m++) {
    const p = P[m * step], ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL);
    let n = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++)
      for (const b of grid.get(key(ci + di, cj + dj)) || []) if ((b[0] - p.x) ** 2 + (b[1] - p.z) ** 2 < 55 * 55) n++;
    near[m] = n >= 5 ? 1 : 0;
  }
  // bridge gaps under 150 m (a field between two farms, a church square), drop runs under 250 m
  const runs = [];
  for (let m = 0; m < M;) {
    if (!near[m]) { m++; continue; }
    let e = m; while (e + 1 < M && near[e + 1]) e++;
    if (runs.length && (m - runs.at(-1)[1]) * 10 < 150) runs.at(-1)[1] = e; else runs.push([m, e]);
    m = e + 1;
  }
  return runs.filter(([a, b]) => (b - a) * 10 >= 250).map(([a, b]) => [a * step, Math.min(N - 1, b * step)]);
}

function paintSign(canvas, name, out) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  g.fillStyle = '#f6c500'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#141414'; g.lineWidth = 14; g.strokeRect(22, 22, W - 44, H - 44);
  g.fillStyle = '#141414'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 150; for (; size > 60; size -= 6) { g.font = `700 ${size}px "DIN Alternate", "Arial Narrow", Helvetica, Arial, sans-serif`; if (g.measureText(name).width < W - 110) break; }
  g.fillText(name, W / 2, H / 2 + 6);
  if (out) {                                               // leaving: the name struck through, corner to corner, in red
    g.strokeStyle = '#d0141a'; g.lineWidth = 46; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(40, H - 40); g.lineTo(W - 40, 40); g.stroke();
  }
}

export async function init(ctx) {
  const { scene, P, T, R, N, LEN, meshH, onBridge, nearSide, LANE, COURSE_INFO, real, st } = ctx;
  if (!real || !real.zone || COURSE_INFO.vintage) return;
  const runs = stretches(ctx);
  st.towns = runs.map(([a, b]) => [Math.round(a * LEN / N), Math.round(b * LEN / N)]);        // for checking: where they start and end, in metres
  if (!runs.length) return;
  const side = Math.sign(LANE) || 1, group = new THREE.Group(); scene.add(group);
  const clear = (i, off) => {                              // not on a bridge, not across a side road
    for (let d = -12; d <= 12; d++) if (onBridge[(i + d + N) % N]) return false;
    const x = P[i].x + R[i].x * off, z = P[i].z + R[i].z * off, sd = nearSide(x, z);
    return !(sd && sd.d < 3);
  };
  const free = (i, off, dir) => { for (let k = 0; k < 40; k++, i = (i + dir + N) % N) if (clear(i, off)) return i; return -1; };

  /* ---------- street lamps: on the far side of the road, every 30 to 36 m ---------- */
  const lampSide = -side, OFF = 5.4, H = 6.2, lamps = [];
  for (const [a, b] of runs) {
    for (let s = a * LEN / N + 15; s < b * LEN / N - 10; s += 30 + ((s * 7.31) % 6)) {
      const i = free(Math.floor(s / LEN * N) % N, lampSide * OFF, 1);
      if (i >= 0 && (!lamps.length || Math.abs(i - lamps.at(-1)) * LEN / N > 18)) lamps.push(i);
    }
  }
  if (lamps.length) {
    const poleG = new THREE.CylinderGeometry(0.07, 0.1, H, 8); poleG.translate(0, H / 2, 0);
    const armG = new THREE.BoxGeometry(0.08, 0.08, 1.5); armG.translate(0, H - 0.1, 0.7);
    const headG = new THREE.BoxGeometry(0.34, 0.12, 0.6); headG.translate(0, H - 0.2, 1.35);
    const steel = new THREE.MeshStandardMaterial({ color: 0x4d5257, metalness: 0.5, roughness: 0.5 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x55504a, toneMapped: false, fog: false });
    const pole = new THREE.InstancedMesh(poleG, steel, lamps.length), arm = new THREE.InstancedMesh(armG, steel, lamps.length), head = new THREE.InstancedMesh(headG, glow, lamps.length);
    // the pool of light on the road under each lamp: a soft disc laid on the road, added to what is there
    const poolMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      uniforms: { uOn: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uOn; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.; float a = (1. - smoothstep(0., 1., r)); gl_FragColor = vec4(vec3(1., 0.78, 0.5) * a * a * 0.55 * uOn, 1.); }',
    });
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), poolMat, lamps.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    lamps.forEach((i, k) => {
      const x = P[i].x + R[i].x * lampSide * OFF, z = P[i].z + R[i].z * lampSide * OFF, y = Math.min(meshH(x, z), P[i].y + 0.3);
      const toRoad = Math.atan2(-R[i].x * lampSide, -R[i].z * lampSide);
      m.makeRotationY(toRoad).setPosition(x, y, z);
      pole.setMatrixAt(k, m); arm.setMatrixAt(k, m); head.setMatrixAt(k, m);
      // centred under the head, tilted with the road
      const cx = x - R[i].x * lampSide * 1.6, cz = z - R[i].z * lampSide * 1.6;
      n.crossVectors(T[i], R[i]).normalize(); if (n.y < 0) n.negate();
      q.setFromUnitVectors(up, n);
      m.compose(new THREE.Vector3(cx, P[i].y + 0.06, cz), q, one); pool.setMatrixAt(k, m);
    });
    for (const im of [pole, arm]) { im.castShadow = true; im.receiveShadow = true; }
    pool.frustumCulled = false; pool.renderOrder = 2;
    group.add(pole, arm, head, pool);
    st.lamps = lamps.length;
    // on as the light goes: barely at the golden hour, half on in the rain, fully under the stars
    const off = new THREE.Color(0x55504a), on = new THREE.Color(2.4, 1.9, 1.25);
    var lampHook = () => {
      const k = Math.max(0, Math.min(1, (ctx.lit() - 0.35) / 0.5));
      glow.color.copy(off).lerp(on, k); poolMat.uniforms.uOn.value = k;
      pool.visible = k > 0.01;
    };
  }

  /* ---------- place-name signs: at each end of a stretch, on the rider's side, facing the rider ---------- */
  const signs = [];
  const SW = 1.55, SH = 0.9, OFFS = 4.9;
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8c9196, metalness: 0.5, roughness: 0.5 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.4, roughness: 0.6 });
  const place = (i, out) => {
    const x = P[i].x + R[i].x * side * OFFS, z = P[i].z + R[i].z * side * OFFS, y = Math.min(meshH(x, z), P[i].y + 0.2);
    const b = new THREE.Group(); b.position.set(x, y, z);
    const face = new THREE.Vector3(-T[i].x - R[i].x * side * 0.25, 0, -T[i].z - R[i].z * side * 0.25).normalize();
    b.rotation.y = Math.atan2(face.x, face.z);
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 594;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    panel.position.set(0, 1.75 + SH / 2, 0.02);
    const back = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.04, SH + 0.04, 0.03), backMat); back.position.set(0, 1.75 + SH / 2, -0.005);
    b.add(panel, back);
    for (const px of [-SW / 2 + 0.25, SW / 2 - 0.25]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.75 + SH + 0.5, 8), postMat);
      post.position.set(px, (1.75 + SH + 0.5) / 2 - 0.5, -0.06); post.castShadow = true; b.add(post);
    }
    b.visible = false; group.add(b);
    signs.push({ b, canvas, tex, out, i });
    return signs.at(-1);
  };
  const loop = true;                                       // the road is always drawn closed: no sign right at the start
  const named = [];
  for (const [a, b] of runs) {
    const startsAtStart = loop && a === 0, endsAtEnd = loop && b >= N - Math.round(20 / (LEN / N));
    const ia = startsAtStart ? -1 : free(Math.max(0, a - Math.round(8 / (LEN / N))), side * OFFS, -1);
    const ib = endsAtEnd ? -1 : free(Math.min(N - 1, b + Math.round(8 / (LEN / N))), side * OFFS, 1);
    named.push({ mid: P[Math.floor((a + b) / 2)], signs: [ia >= 0 && place(ia, false), ib >= 0 && place(ib, true)].filter(Boolean) });
  }
  st.signs = signs.length;
  // the names come from the map, which may take a moment the first time
  loadPlaces(COURSE_INFO.id, real).then(pl => {
    const towns = (pl || []).filter(p => RANK[p[3]] !== undefined);
    for (const t of named) {
      let best = null, bd = 2200 ** 2;
      for (const p of towns) {                            // the nearest place, villages and towns before hamlets
        const d = (p[0] - t.mid.x) ** 2 + (p[1] - t.mid.z) ** 2 + (p[3] === 'hamlet' ? 400 ** 2 : 0);
        if (d < bd) { bd = d; best = p; }
      }
      if (!best) continue;
      for (const s of t.signs) { paintSign(s.canvas, best[2], s.out); s.tex.needsUpdate = true; s.b.visible = true; s.name = best[2]; }
    }
    st.signNames = signs.filter(s => s.name).map(s => (s.out ? '⊘ ' : '') + s.name);
  }).catch(() => {});

  return typeof lampHook === 'function' ? lampHook : undefined;
}
