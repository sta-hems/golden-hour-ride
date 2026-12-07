// The bike's front light: a beam on the road ahead, switched with the Light button, the L key or by voice.
// Barely there by day, as a real one is; it comes into its own in the rain, the mist and under the stars.
import * as THREE from 'three';

const KEY = 'golden-hour-ride-light';

export function init(ctx) {
  const { camera, scene, $ } = ctx;
  const btn = document.createElement('button'); btn.id = 'lightbtn';
  btn.title = 'Front light on the bike (L key, or say “light on” / “Licht an”)';
  ctx.$('clean').before(btn);

  // The lamp: clipped under the head unit, in front of the bars, looking down the road.
  const { rig } = ctx, lamp = new THREE.Group();
  lamp.position.set(0, -0.024, -0.105); lamp.rotation.x = 0.06;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0125, 0.052, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.3, metalness: 0.85 }));          // brushed aluminium, so it shows against the road
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0022, 8, 24), new THREE.MeshStandardMaterial({ color: 0x8d9196, roughness: 0.25, metalness: 0.9 }));
  bezel.position.z = -0.026;
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x2a2a2c, toneMapped: false });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0118, 24).rotateY(Math.PI), lensMat); lens.position.z = -0.0262;
  // the switch on top, at the back, where the rider sees it: a small LED, lit while the lamp is on
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, toneMapped: false });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 8), ledMat); led.position.set(0, 0.0128, 0.016);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.004, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.5 }));
  cap.position.z = 0.026;
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.014), cap.material); clamp.position.set(0, 0.022, 0.004);
  lamp.add(body, bezel, lens, clamp, led, cap);
  rig.add(lamp);
  // Lit from the start and only dimmed to nothing when off: adding a light later would rebuild every material.
  const beam = new THREE.SpotLight(0xfff1dc, 0, 70, 0.42, 0.55, 1.6);
  beam.position.set(0, 0, -0.03);
  beam.target.position.set(0, -1.25, -14);
  lamp.add(beam, beam.target);
  if (!camera.parent) scene.add(camera);
  let on = localStorage.getItem(KEY) === 'on';
  const label = () => { btn.textContent = 'Light: ' + (on ? 'on' : 'off'); btn.classList.toggle('on', on); };
  const set = v => { on = v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} label(); };
  btn.onclick = () => set(!on);
  addEventListener('keydown', e => { if ((e.key === 'l' || e.key === 'L') && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) set(!on); });
  ctx.addVoice(/\b(light|licht|lampe)( on| an)\b/, 'Light on', () => set(true));
  ctx.addVoice(/\b(light|licht|lampe)( off| aus)\b/, 'Light off', () => set(false));
  label();
  let level = on ? 1 : 0;
  ctx.st.light = () => { const p = lamp.getWorldPosition(new THREE.Vector3()).project(camera); return { on, intensity: beam.intensity, screen: [+p.x.toFixed(3), +p.y.toFixed(3)] }; };        // for checking: on or off, and where the lamp is on screen (-1 to 1)
  return dt => {
    level += ((on ? 1 : 0) - level) * Math.min(1, dt * 12);
    beam.intensity = level * 260;
    lensMat.color.setRGB(0.16 + level * 2.6, 0.16 + level * 2.45, 0.17 + level * 2.2);     // the lens glows when it is on
    ledMat.color.setRGB(0.1 + level * 0.4, 0.1 + level * 2.2, 0.1 + level * 0.7);
  };
}
