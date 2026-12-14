// Gears: the Daum's own gearbox, read and shifted through ergoFACE's web connection (socket.io, as its web page does).
// In SIM mode ergoFACE sets the brake from the road gradient and the speed the Daum reports, and that speed is
// cadence times the gear: a higher gear is harder at the same cadence, as on a real bike.
// ergoFACE is found at daumbikepi:3000 by default (or on the machine that serves the ride); ?ergoface=host:port changes it (kept in this browser), ?ergoface=off
// leaves it alone. Shift with Page Up / Page Down, the + and − beside the gear, or say "hochschalten" / "runterschalten".
const KEY = 'golden-hour-ride-ergoface';

const loadScript = src => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('ergoFACE not reachable')); document.head.append(s);
});

export async function init(ctx) {
  const q = new URLSearchParams(location.search).get('ergoface');
  if (q) try { localStorage.setItem(KEY, q); } catch {}
  const here = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'daumbikepi' : location.hostname;   // served from the Pi itself: ergoFACE is beside it
  const host = (q || localStorage.getItem(KEY) || here + ':3000').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (host === 'off') return;
  const base = (location.protocol === 'https:' ? 'https://' : 'http://') + host;

  // the gear in the bar at the bottom, with a − and + to shift
  const box = document.createElement('div'); box.id = 'gearbox';
  box.title = `Gear on the Daum, through ergoFACE at ${host}. Page Up / Page Down to shift, or say “hochschalten” / “runterschalten”`;
  box.innerHTML = '<b><button class="g" data-d="minus" aria-label="Shift down">−</button><i id="h-gear">–</i><button class="g" data-d="plus" aria-label="Shift up">+</button></b><span>gear</span>';
  ctx.$('h-di').parentElement.before(box);
  const css = document.createElement('style');
  css.textContent = `#gearbox b { display: flex; align-items: center; gap: 6px; } #gearbox i { font-style: normal; min-width: 1.1em; text-align: center; }
    #gearbox button.g { font: inherit; font-size: 15px; line-height: 1; width: 22px; height: 22px; padding: 0; border-radius: 50%; color: #fff; cursor: pointer;
      background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.4); opacity: .8; pointer-events: auto; }   /* the bar lets clicks through */
    #gearbox button.g:hover { opacity: 1; background: rgba(255,255,255,.22); }
    #gearbox.off { opacity: .45; } #gearbox.off button.g { display: none; }`;
  document.head.append(css);
  const out = box.querySelector('#h-gear');
  let socket = null, gear = null;
  const show = () => { out.textContent = gear ?? '–'; box.classList.toggle('off', !(socket && socket.connected)); };
  show();
  ctx.st.gear = () => ({ connected: !!(socket && socket.connected), gear });          // for checking

  const shift = d => {
    if (!socket || !socket.connected) return false;
    socket.emit('shiftGear', d);                       // 'plus' / 'minus': ergoFACE keeps it within the gearbox
    return true;
  };
  box.querySelectorAll('button.g').forEach(b => b.onclick = e => { e.stopPropagation(); shift(b.dataset.d); });
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    if (e.key === 'PageUp') { e.preventDefault(); shift('plus'); }
    if (e.key === 'PageDown') { e.preventDefault(); shift('minus'); }
  });
  // these words came to the hills slider before; with ergoFACE there they shift the real gear (easier / harder still move the slider)
  // (only while ergoFACE is connected; without it they still move the hills slider)
  const live = re => ({ test: s => !!(socket && socket.connected) && re.test(s) });
  ctx.addVoice(live(/\b(hochschalten|gear up|shift up|change up|up a gear|higher gear)\b/), 'Gear up', () => shift('plus'));
  ctx.addVoice(live(/\b(runterschalten|herunterschalten|gear down|shift down|change down|down a gear|lower gear)\b/), 'Gear down', () => shift('minus'));

  try { await loadScript(base + '/socket.io/socket.io.min.js'); }
  catch (err) { box.title = `No ergoFACE at ${host} (start it, or set ?ergoface=host:port). The gear is set on the Daum itself meanwhile.`; return; }
  // websocket only: ergoFACE's server allows no other web page to poll it, a websocket it does
  socket = window.io(base, { transports: ['websocket'], reconnectionDelay: 2000, reconnectionDelayMax: 10000 });
  socket.on('connect', show);
  socket.on('disconnect', show);
  socket.on('gear', g => { gear = +g >= 1 ? +g : null; show(); });   // 0 while the Daum is not in gear mode
  ctx.st.ergoface?.(socket);                                          // the trainer over WLAN, where there is no Bluetooth
}
