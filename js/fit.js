// A ride as a FIT activity file, the format Garmin's own devices write: Garmin Connect takes power, cadence,
// speed, distance and height from it (from a GPX file it drops the power). Written by hand, no library:
// a header, the messages (file id, timer events, a record a second, a lap, a session, the activity), a CRC.
// Marked as a virtual ride (sport cycling, sub-sport virtual activity), as Zwift and the like do.

const FIT_EPOCH = Date.UTC(1989, 11, 31) / 1000;                   // FIT counts seconds from 31 Dec 1989
const CRC_T = [0x0000, 0xCC01, 0xD801, 0x1400, 0xF001, 0x3C00, 0x2800, 0xE401, 0xA001, 0x6C00, 0x7800, 0xB401, 0x5000, 0x9C01, 0x8801, 0x4400];
function crc16(bytes, crc = 0) {
  for (const b of bytes) {
    let t = CRC_T[crc & 0xF]; crc = (crc >> 4) & 0x0FFF; crc = crc ^ t ^ CRC_T[b & 0xF];
    t = CRC_T[crc & 0xF]; crc = (crc >> 4) & 0x0FFF; crc = crc ^ t ^ CRC_T[(b >> 4) & 0xF];
  }
  return crc;
}

// base types: [code, size, writer, invalid value]
const T = {
  enum: [0x00, 1, 'setUint8', 0xFF], uint8: [0x02, 1, 'setUint8', 0xFF], uint16: [0x84, 2, 'setUint16', 0xFFFF], sint32: [0x85, 4, 'setInt32', 0x7FFFFFFF],
  uint32: [0x86, 4, 'setUint32', 0xFFFFFFFF], uint32z: [0x8C, 4, 'setUint32', 0],
};

// The messages used, each with its fields: [field number, type, name]
const MSG = {
  file_id:  { num: 0,  local: 0, fields: [[0, 'enum', 'type'], [1, 'uint16', 'manufacturer'], [2, 'uint16', 'product'], [3, 'uint32z', 'serial'], [4, 'uint32', 'created']] },
  event:    { num: 21, local: 1, fields: [[253, 'uint32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type']] },
  record:   { num: 20, local: 2, fields: [[253, 'uint32', 'time'], [0, 'sint32', 'lat'], [1, 'sint32', 'lon'], [2, 'uint16', 'alt'], [5, 'uint32', 'dist'], [6, 'uint16', 'speed'], [7, 'uint16', 'power'], [4, 'uint8', 'cad']] },
  lap:      { num: 19, local: 3, fields: [[253, 'uint32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type'], [2, 'uint32', 'start'], [7, 'uint32', 'elapsed'], [8, 'uint32', 'timer'], [9, 'uint32', 'dist'],
    [13, 'uint16', 'avgSpeed'], [14, 'uint16', 'maxSpeed'], [17, 'uint8', 'avgCad'], [18, 'uint8', 'maxCad'], [19, 'uint16', 'avgPower'], [20, 'uint16', 'maxPower'], [21, 'uint16', 'ascent'], [22, 'uint16', 'descent'], [11, 'uint16', 'kcal'], [25, 'enum', 'sport']] },
  session:  { num: 18, local: 4, fields: [[253, 'uint32', 'time'], [0, 'enum', 'event'], [1, 'enum', 'type'], [2, 'uint32', 'start'], [5, 'enum', 'sport'], [6, 'enum', 'subSport'], [7, 'uint32', 'elapsed'], [8, 'uint32', 'timer'],
    [9, 'uint32', 'dist'], [14, 'uint16', 'avgSpeed'], [15, 'uint16', 'maxSpeed'], [18, 'uint8', 'avgCad'], [19, 'uint8', 'maxCad'], [20, 'uint16', 'avgPower'], [21, 'uint16', 'maxPower'],
    [22, 'uint16', 'ascent'], [23, 'uint16', 'descent'], [11, 'uint16', 'kcal'], [25, 'uint16', 'firstLap'], [26, 'uint16', 'laps']] },
  activity: { num: 34, local: 5, fields: [[253, 'uint32', 'time'], [0, 'uint32', 'timer'], [1, 'uint16', 'sessions'], [2, 'enum', 'type'], [3, 'enum', 'event'], [4, 'enum', 'eventType'], [5, 'uint32', 'local']] },
};

class Writer {
  constructor() { this.buf = new DataView(new ArrayBuffer(1 << 16)); this.n = 0; this.defined = new Set(); }
  room(k) { if (this.n + k > this.buf.byteLength) { const b = new DataView(new ArrayBuffer(this.buf.byteLength * 2)); new Uint8Array(b.buffer).set(new Uint8Array(this.buf.buffer)); this.buf = b; } }
  u8(v) { this.room(1); this.buf.setUint8(this.n++, v); }
  put(name, v) {
    const m = MSG[name];
    if (!this.defined.has(name)) {                         // the definition message, once per kind
      this.defined.add(name);
      this.u8(0x40 | m.local); this.u8(0); this.u8(0);       // header, reserved, little-endian
      this.room(2); this.buf.setUint16(this.n, m.num, true); this.n += 2;
      this.u8(m.fields.length);
      for (const [f, t] of m.fields) { this.u8(f); this.u8(T[t][1]); this.u8(T[t][0]); }
    }
    this.u8(m.local);
    for (const [, t, key] of m.fields) {
      const [, size, set, bad] = T[t], x = v[key];
      this.room(size);
      this.buf[set](this.n, x === undefined || x === null || !isFinite(x) ? bad : Math.round(x), true); this.n += size;
    }
  }
  bytes() { return new Uint8Array(this.buf.buffer, 0, this.n); }
}

// pts: [seconds from t0, lat, lon, height, power, cadence (-1: none), new segment, distance m?, speed m/s?]
export function fitFile(t0ms, pts) {
  const ts = s => Math.round(t0ms / 1000 + s - FIT_EPOCH), semi = d => d * 2147483648 / 180;
  const R = Math.PI / 180, hav = (a, b) => 2 * 6371000 * Math.asin(Math.sqrt(Math.sin((b[1] - a[1]) * R / 2) ** 2 + Math.cos(a[1] * R) * Math.cos(b[1] * R) * Math.sin((b[2] - a[2]) * R / 2) ** 2));
  // distance and speed: as recorded, or worked out from the positions for tracks recorded before they were kept
  let dist = 0, timer = 0, up = 0, down = 0, maxP = 0, sumP = 0, maxC = 0, sumC = 0, nC = 0, maxV = 0, work = 0;
  const rows = pts.map((p, i) => {
    const q = pts[i - 1], dt = q ? p[0] - q[0] : 0, moving = q && dt > 0 && dt <= 5;
    const step = p[7] !== undefined && q && q[7] !== undefined ? p[7] - q[7] : q && !p[6] ? hav(q, p) : 0;
    if (q && !p[6]) dist += Math.max(0, step);
    const v = p[8] !== undefined ? p[8] : moving ? step / dt : 0;
    if (moving) { timer += dt; work += p[4] * dt; const dh = p[3] - q[3]; if (dh > 0) up += dh; else down -= dh; }
    maxP = Math.max(maxP, p[4]); sumP += p[4]; maxV = Math.max(maxV, v);
    if (p[5] >= 0) { maxC = Math.max(maxC, p[5]); sumC += p[5]; nC++; }
    return { time: ts(p[0]), lat: semi(p[1]), lon: semi(p[2]), alt: (p[3] + 500) * 5, dist: dist * 100, speed: v * 1000, power: p[4], cad: p[5] >= 0 ? p[5] : null };
  });
  const start = ts(pts[0][0]), end = ts(pts.at(-1)[0]), elapsed = (end - start) * 1000, n = pts.length;
  const sums = { start, elapsed, timer: timer * 1000, dist: dist * 100, avgSpeed: timer ? dist / timer * 1000 : 0, maxSpeed: maxV * 1000,
    avgCad: nC ? sumC / nC : null, maxCad: nC ? maxC : null, avgPower: sumP / n, maxPower: maxP, ascent: up, descent: down, kcal: work / 1000 };   // kJ of work is about the kcal burnt

  const w = new Writer();
  w.put('file_id', { type: 4, manufacturer: 255, product: 0, serial: 0x47485231, created: start });     // an activity, from a "development" maker
  w.put('event', { time: start, event: 0, type: 0 });                                                   // timer start
  for (let i = 0; i < rows.length; i++) {
    if (i && (pts[i][0] - pts[i - 1][0] > 5)) {                                                         // a pause: timer stopped and started again
      w.put('event', { time: ts(pts[i - 1][0]), event: 0, type: 4 }); w.put('event', { time: rows[i].time, event: 0, type: 0 });
    }
    w.put('record', rows[i]);
  }
  w.put('event', { time: end, event: 0, type: 4 });                                                     // timer stop all
  w.put('lap', { time: end, event: 9, type: 1, sport: 2, ...sums });
  w.put('session', { time: end, event: 8, type: 1, sport: 2, subSport: 58, firstLap: 0, laps: 1, ...sums });
  w.put('activity', { time: end, timer: timer * 1000, sessions: 1, type: 0, event: 26, eventType: 1, local: end - new Date(t0ms).getTimezoneOffset() * 60 });

  const data = w.bytes(), out = new Uint8Array(14 + data.length + 2), dv = new DataView(out.buffer);
  dv.setUint8(0, 14); dv.setUint8(1, 0x20); dv.setUint16(2, 2132, true); dv.setUint32(4, data.length, true);
  out.set([0x2E, 0x46, 0x49, 0x54], 8);                                                                // ".FIT"
  dv.setUint16(12, crc16(out.subarray(0, 12)), true);
  out.set(data, 14);
  dv.setUint16(14 + data.length, crc16(out.subarray(0, 14 + data.length)), true);
  return out;
}
