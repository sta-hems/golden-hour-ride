// The bike's front light: a beam on the road ahead, switched with the Light button, the L key or by voice.
// Barely there by day, as a real one is; it comes into its own in the rain, the mist and under the stars.
import * as THREE from 'three';

const KEY = 'golden-hour-ride-light';

export function init(ctx) {
  const { camera, scene, $ } = ctx;
  const btn = document.createElement('button'); btn.id = 'lightbtn';
  btn.title = 'Front light on the bike (L key, or say “light on” / “Licht an”)';
  ctx.$('clean').before(btn);

  // Lit from the start and only dimmed to nothing when off: adding a light later would rebuild every material.
  const beam = new THREE.SpotLight(0xfff1dc, 0, 70, 0.42, 0.55, 1.6);
  beam.position.set(0, -0.35, -0.3);
  beam.target.position.set(0, -1.6, -14);
  camera.add(beam, beam.target);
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
  ctx.st.light = () => ({ on, intensity: beam.intensity });        // for checking
  return dt => {
    level += ((on ? 1 : 0) - level) * Math.min(1, dt * 12);
    beam.intensity = level * 260;
    beam.visible = true;
  };
}
