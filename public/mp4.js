'use strict';
// H.264 영상과 AAC 소리를 MP4 파일 하나로 묶는다 (moov 를 앞에 두어 바로 재생된다)

const u8 = (...v) => Uint8Array.from(v);
const u16 = (...v) => u8(...v.flatMap((n) => [(n >> 8) & 255, n & 255]));
const u32 = (...v) => u8(...v.flatMap((n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]));
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
function join(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
const box = (type, ...parts) => { const body = join(parts); return join([u32(body.length + 8), ascii(type), body]); };
const full = (type, version, flags, ...parts) => box(type, u32((version << 24) | flags), ...parts);
const list32 = (values) => {
  const out = new Uint8Array(values.length * 4);
  const view = new DataView(out.buffer);
  values.forEach((v, i) => view.setInt32(i * 4, v)); // 음수 ctts 도 함께 처리
  return out;
};
/** 같은 값이 이어지면 [개수, 값]으로 줄인다 */
function runs(values) {
  const out = [];
  for (const v of values) if (out.length && out.at(-1) === v) out[out.length - 2]++; else out.push(1, v);
  return out;
}
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

class Mp4Writer {
  constructor({ width, height, fps }) {
    this.video = { samples: [], scale: fps * 1000, step: 1000, width, height };
    this.audio = null;
  }
  addVideo(chunk, meta) {
    if (meta?.decoderConfig?.description) this.video.config = bytes(meta.decoderConfig.description);
    this.#push(this.video, chunk);
  }
  addAudio(chunk, meta, sampleRate) {
    this.audio ??= { samples: [], scale: sampleRate, step: 1024 };
    if (meta?.decoderConfig?.description) this.audio.config = bytes(meta.decoderConfig.description);
    this.#push(this.audio, chunk);
  }
  #push(track, chunk) {
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    track.samples.push({ data, key: chunk.type === 'key', pts: Math.round(chunk.timestamp * track.scale / 1e6) });
  }

  finish() {
    const tracks = [this.video, this.audio].filter((t) => t?.samples.length);
    // 0.5초씩 영상과 소리를 번갈아 담는다
    const order = [];
    for (const t of tracks) {
      t.chunks = [];
      const per = Math.max(1, Math.round(t.scale * 0.5 / t.step));
      for (let i = 0; i < t.samples.length; i += per) {
        const chunk = { samples: t.samples.slice(i, i + per), time: i * t.step / t.scale };
        chunk.size = chunk.samples.reduce((n, s) => n + s.data.length, 0);
        t.chunks.push(chunk);
        order.push(chunk);
      }
    }
    order.sort((a, b) => a.time - b.time);
    const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'));
    const layout = (start) => { let at = start; for (const c of order) { c.offset = at; at += c.size; } return at - start; };
    const size = layout(0);
    if (size > 4e9) throw new Error('영상이 4GB를 넘습니다. 화질을 낮추거나 폴더를 나누어 내보내세요.');
    const head = ftyp.length + this.#moov(tracks).length + 8;
    layout(head);
    const parts = [ftyp, this.#moov(tracks), u32(size + 8), ascii('mdat')];
    for (const c of order) for (const s of c.samples) parts.push(s.data);
    return new Blob(parts, { type: 'video/mp4' });
  }

  #moov(tracks) {
    const ms = (t) => Math.round(t.samples.length * t.step / t.scale * 1000);
    return box('moov',
      full('mvhd', 0, 0, u32(0, 0, 1000, Math.max(...tracks.map(ms)), 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, tracks.length + 1)),
      ...tracks.map((t, i) => this.#trak(t, i + 1, ms(t))));
  }

  #trak(t, id, duration) {
    const isVideo = t === this.video;
    const s = t.samples;
    const offsets = s.map((x, i) => x.pts - i * t.step);
    const keys = s.flatMap((x, i) => (x.key ? [i + 1] : []));
    const stsc = [];
    t.chunks.forEach((c, i) => { if (stsc.at(-2) !== c.samples.length) stsc.push(i + 1, c.samples.length, 1); });
    const stts = runs(s.map(() => t.step));
    const tables = [full('stts', 0, 0, u32(stts.length / 2), list32(stts))];
    if (isVideo && offsets.some(Boolean)) { const r = runs(offsets); tables.push(full('ctts', 1, 0, u32(r.length / 2), list32(r))); }
    if (isVideo) tables.push(full('stss', 0, 0, u32(keys.length), list32(keys)));
    tables.push(full('stsc', 0, 0, u32(stsc.length / 3), list32(stsc)),
      full('stsz', 0, 0, u32(0, s.length), list32(s.map((x) => x.data.length))),
      full('stco', 0, 0, u32(t.chunks.length), join(t.chunks.map((c) => u32(c.offset)))));
    return box('trak',
      full('tkhd', 0, 3, u32(0, 0, id, 0, duration, 0, 0), u16(0, 0, isVideo ? 0 : 0x100, 0), MATRIX, u32(isVideo ? t.width * 65536 : 0, isVideo ? t.height * 65536 : 0)),
      box('mdia',
        full('mdhd', 0, 0, u32(0, 0, t.scale, s.length * t.step), u16(0x55c4, 0)),
        full('hdlr', 0, 0, u32(0), ascii(isVideo ? 'vide' : 'soun'), u32(0, 0, 0), ascii(isVideo ? 'Video\0' : 'Sound\0')),
        box('minf',
          isVideo ? full('vmhd', 0, 1, u16(0, 0, 0, 0)) : full('smhd', 0, 0, u16(0, 0)),
          box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl', full('stsd', 0, 0, u32(1), isVideo ? avc1(t) : mp4a(t)), ...tables))));
  }
}
const bytes = (d) => (ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice());

function avc1(t) {
  return box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(t.width, t.height), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box('avcC', t.config));
}
function mp4a(t) {
  const tag = (id, ...parts) => { const b = join(parts); return join([u8(id, 0x80, 0x80, 0x80, b.length), b]); };
  const esds = full('esds', 0, 0, tag(3, u16(1), u8(0),
    tag(4, u8(0x40, 0x15, 0, 0, 0), u32(192000, 192000), tag(5, t.config)), tag(6, u8(2))));
  return box('mp4a', new Uint8Array(6), u16(1), u32(0, 0), u16(2, 16, 0, 0), u32(t.scale * 65536), esds);
}
