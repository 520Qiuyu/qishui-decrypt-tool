// node_modules/.pnpm/file+..+soda-decrypt-1.0.0.tgz/node_modules/soda-decrypt/browser-libs/decode-spade.js
var SPADE_PREFIX = [250, 85];
var bitCount = (value) => {
  let current = value >>> 0;
  current -= current >>> 1 & 1431655765;
  current = (current & 858993459) + (current >>> 2 & 858993459);
  return (current + (current >>> 4) & 252645135) * 16843009 >>> 24;
};
var decodeBase36 = (value) => {
  if (value >= 48 && value <= 57) return value - 48;
  if (value >= 97 && value <= 122) return value - 97 + 10;
  return 255;
};
var decryptSpadeInner = (bytes) => {
  const result = new Uint8Array(bytes.length);
  const buff = new Uint8Array(SPADE_PREFIX.length + bytes.length);
  buff.set(SPADE_PREFIX, 0);
  buff.set(bytes, SPADE_PREFIX.length);
  for (let i = 0; i < bytes.length; i++) {
    const raw = (bytes[i] ^ buff[i]) - bitCount(i) - 21;
    result[i] = raw >= 0 ? raw : (raw % 255 + 255) % 255;
  }
  return result;
};
var fromBase64 = (playAuth) => {
  const t = String(playAuth).trim().replace(/\s+/g, "");
  const pad = t.length % 4;
  const b64 = pad ? t + "=".repeat(4 - pad) : t;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
var decodeSpade = (playAuth) => {
  const bytes = fromBase64(playAuth);
  if (bytes.length < 3) throw new Error("playAuth too short");
  const paddingLength = (bytes[0] ^ bytes[1] ^ bytes[2]) - 48;
  if (bytes.length < paddingLength + 2) throw new Error("invalid playAuth padding");
  const tmpBuff = decryptSpadeInner(bytes.subarray(1, bytes.length - paddingLength));
  if (!tmpBuff.length) throw new Error("spade inner decrypt failed");
  const endIndex = 1 + (bytes.length - paddingLength - 2) - decodeBase36(tmpBuff[0]);
  const keyStr = new TextDecoder().decode(tmpBuff.subarray(1, endIndex));
  if (!/^[0-9a-fA-F]{32}$/.test(keyStr)) {
    throw new Error('key extraction failed (got "' + keyStr + '")');
  }
  return keyStr.toLowerCase();
};

// node_modules/.pnpm/file+..+soda-decrypt-1.0.0.tgz/node_modules/soda-decrypt/browser-libs/aes-ctr.js
var SBOX = new Uint8Array([
  99,
  124,
  119,
  123,
  242,
  107,
  111,
  197,
  48,
  1,
  103,
  43,
  254,
  215,
  171,
  118,
  202,
  130,
  201,
  125,
  250,
  89,
  71,
  240,
  173,
  212,
  162,
  175,
  156,
  164,
  114,
  192,
  183,
  253,
  147,
  38,
  54,
  63,
  247,
  204,
  52,
  165,
  229,
  241,
  113,
  216,
  49,
  21,
  4,
  199,
  35,
  195,
  24,
  150,
  5,
  154,
  7,
  18,
  128,
  226,
  235,
  39,
  178,
  117,
  9,
  131,
  44,
  26,
  27,
  110,
  90,
  160,
  82,
  59,
  214,
  179,
  41,
  227,
  47,
  132,
  83,
  209,
  0,
  237,
  32,
  252,
  177,
  91,
  106,
  203,
  190,
  57,
  74,
  76,
  88,
  207,
  208,
  239,
  170,
  251,
  67,
  77,
  51,
  133,
  69,
  249,
  2,
  127,
  80,
  60,
  159,
  168,
  81,
  163,
  64,
  143,
  146,
  157,
  56,
  245,
  188,
  182,
  218,
  33,
  16,
  255,
  243,
  210,
  205,
  12,
  19,
  236,
  95,
  151,
  68,
  23,
  196,
  167,
  126,
  61,
  100,
  93,
  25,
  115,
  96,
  129,
  79,
  220,
  34,
  42,
  144,
  136,
  70,
  238,
  184,
  20,
  222,
  94,
  11,
  219,
  224,
  50,
  58,
  10,
  73,
  6,
  36,
  92,
  194,
  211,
  172,
  98,
  145,
  149,
  228,
  121,
  231,
  200,
  55,
  109,
  141,
  213,
  78,
  169,
  108,
  86,
  244,
  234,
  101,
  122,
  174,
  8,
  186,
  120,
  37,
  46,
  28,
  166,
  180,
  198,
  232,
  221,
  116,
  31,
  75,
  189,
  139,
  138,
  112,
  62,
  181,
  102,
  72,
  3,
  246,
  14,
  97,
  53,
  87,
  185,
  134,
  193,
  29,
  158,
  225,
  248,
  152,
  17,
  105,
  217,
  142,
  148,
  155,
  30,
  135,
  233,
  206,
  85,
  40,
  223,
  140,
  161,
  137,
  13,
  191,
  230,
  66,
  104,
  65,
  153,
  45,
  15,
  176,
  84,
  187,
  22
]);
var RCON = new Uint8Array([0, 1, 2, 4, 8, 16, 32, 64, 128, 27, 54]);
var xtime = (a) => (a << 1 ^ (a & 128 ? 27 : 0)) & 255;
var expandKey = (key) => {
  const w = new Uint8Array(176);
  w.set(key);
  for (let i = 16, rc = 1; i < 176; i += 4) {
    let a = w[i - 4], b = w[i - 3], c = w[i - 2], d = w[i - 1];
    if (i % 16 === 0) {
      const t = a;
      a = SBOX[b] ^ RCON[rc++];
      b = SBOX[c];
      c = SBOX[d];
      d = SBOX[t];
    }
    w[i] = w[i - 16] ^ a;
    w[i + 1] = w[i - 15] ^ b;
    w[i + 2] = w[i - 14] ^ c;
    w[i + 3] = w[i - 13] ^ d;
  }
  return w;
};
var encryptBlock = (state, w) => {
  const s = new Uint8Array(state);
  const addKey = (round) => {
    const o = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= w[o + i];
  };
  const subShift = () => {
    s[0] = SBOX[s[0]];
    s[4] = SBOX[s[4]];
    s[8] = SBOX[s[8]];
    s[12] = SBOX[s[12]];
    let t = SBOX[s[1]];
    s[1] = SBOX[s[5]];
    s[5] = SBOX[s[9]];
    s[9] = SBOX[s[13]];
    s[13] = t;
    t = SBOX[s[2]];
    s[2] = SBOX[s[10]];
    s[10] = t;
    t = SBOX[s[6]];
    s[6] = SBOX[s[14]];
    s[14] = t;
    t = SBOX[s[15]];
    s[15] = SBOX[s[11]];
    s[11] = SBOX[s[7]];
    s[7] = SBOX[s[3]];
    s[3] = t;
  };
  const mix = (i, a, b, c, d) => {
    const a2 = xtime(a), b2 = xtime(b), c2 = xtime(c), d2 = xtime(d);
    s[i] = a2 ^ b2 ^ b ^ c ^ d;
    s[i + 1] = a ^ b2 ^ c2 ^ c ^ d;
    s[i + 2] = a ^ b ^ c2 ^ d2 ^ d;
    s[i + 3] = a2 ^ a ^ b ^ c ^ d2;
  };
  addKey(0);
  for (let r = 1; r < 10; r++) {
    subShift();
    mix(0, s[0], s[1], s[2], s[3]);
    mix(4, s[4], s[5], s[6], s[7]);
    mix(8, s[8], s[9], s[10], s[11]);
    mix(12, s[12], s[13], s[14], s[15]);
    addKey(r);
  }
  subShift();
  addKey(10);
  state.set(s);
};
var incCounter = (counter) => {
  for (let i = 15; i >= 0; i--) {
    counter[i] = counter[i] + 1 & 255;
    if (counter[i]) break;
  }
};
var aes128Ctr = (key, iv, data) => {
  if (key.length !== 16) throw new Error("AES-128 \u9700\u8981 16 \u5B57\u8282\u5BC6\u94A5");
  if (iv.length !== 16) throw new Error("CTR IV \u9700\u8981 16 \u5B57\u8282");
  const roundKey = expandKey(key);
  const counter = new Uint8Array(iv);
  const block = new Uint8Array(16);
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 16) {
    block.set(counter);
    encryptBlock(block, roundKey);
    const n = Math.min(16, data.length - i);
    for (let j = 0; j < n; j++) out[i + j] = data[i + j] ^ block[j];
    incCounter(counter);
  }
  return out;
};

// node_modules/.pnpm/file+..+soda-decrypt-1.0.0.tgz/node_modules/soda-decrypt/browser-libs/bytes.js
var readUInt16BE = (buf, offset) => buf[offset] << 8 | buf[offset + 1];
var readUInt32BE = (buf, offset) => (buf[offset] << 24 | buf[offset + 1] << 16 | buf[offset + 2] << 8 | buf[offset + 3]) >>> 0;
var readInt32BE = (buf, offset) => readUInt32BE(buf, offset) | 0;
var readBigUInt64BE = (buf, offset) => {
  const hi = readUInt32BE(buf, offset);
  const lo = readUInt32BE(buf, offset + 4);
  return BigInt(hi) * 0x100000000n + BigInt(lo);
};
var readType = (buf, p) => String.fromCharCode(buf[p + 4], buf[p + 5], buf[p + 6], buf[p + 7]);
var indexOfAscii = (buf, ascii, start = 0, end = buf.length) => {
  const n = ascii.length;
  const last = end - n;
  outer: for (let i = start; i <= last; i++) {
    for (let j = 0; j < n; j++) {
      if (buf[i + j] !== ascii.charCodeAt(j)) continue outer;
    }
    return i;
  }
  return -1;
};
var writeLatin1 = (buf, offset, str) => {
  for (let i = 0; i < str.length; i++) buf[offset + i] = str.charCodeAt(i);
};
var hexToBytes = (hex) => {
  const h = String(hex).trim().replace(/\s+/g, "");
  if (h.length % 2) throw new Error("hex \u957F\u5EA6\u5FC5\u987B\u662F\u5076\u6570");
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) {
    const n = parseInt(h.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(n)) throw new Error("\u975E\u6CD5 hex");
    out[i] = n;
  }
  return out;
};

// node_modules/.pnpm/file+..+soda-decrypt-1.0.0.tgz/node_modules/soda-decrypt/browser-libs/cenc.js
var readBoxes = (buf, start, end) => {
  const boxes = [];
  let p = start;
  while (p + 8 <= end) {
    let size = readUInt32BE(buf, p);
    const type = readType(buf, p);
    let header = 8;
    if (size === 1) {
      size = Number(readBigUInt64BE(buf, p + 8));
      header = 16;
    } else if (size === 0) {
      size = end - p;
    }
    if (size < 8 || p + size > end) break;
    boxes.push({ type, start: p, size, header, dataStart: p + header, dataEnd: p + size });
    p += size;
  }
  return boxes;
};
var find = (boxes, type) => boxes.find((b) => b.type === type);
var findAll = (boxes, type) => boxes.filter((b) => b.type === type);
var decryptSample = (buf, sample, key) => {
  const counter = new Uint8Array(16);
  counter.set(sample.iv, 0);
  return aes128Ctr(key, counter, buf.subarray(sample.off, sample.off + sample.size));
};
var patchSampleEntry = (out, data, stsd) => {
  const encaIdx = indexOfAscii(data, "enca", stsd.dataStart, stsd.dataEnd);
  if (encaIdx >= 0 && encaIdx < stsd.dataEnd) {
    const target = indexOfAscii(data, "dfLa", encaIdx + 8, stsd.dataEnd) >= 0 ? "fLaC" : "mp4a";
    writeLatin1(out, encaIdx, target);
  }
};
var yieldTick = () => new Promise((r) => setTimeout(r, 0));
var decryptM4A = async (data, key, onProgress) => {
  const top = readBoxes(data, 0, data.length);
  const moov = find(top, "moov");
  if (!moov) throw new Error("no moov box");
  const isFragmented = findAll(top, "moof").length > 0;
  const out = new Uint8Array(data);
  let decryptedBytes = 0;
  let codec = "mp4a";
  if (!isFragmented) {
    const trak = find(readBoxes(data, moov.dataStart, moov.dataEnd), "trak");
    const mdia = find(readBoxes(data, trak.dataStart, trak.dataEnd), "mdia");
    const minf = find(readBoxes(data, mdia.dataStart, mdia.dataEnd), "minf");
    const stbl = find(readBoxes(data, minf.dataStart, minf.dataEnd), "stbl");
    const stblBoxes = readBoxes(data, stbl.dataStart, stbl.dataEnd);
    const stsz = find(stblBoxes, "stsz");
    const stco = find(stblBoxes, "stco");
    const stsc = find(stblBoxes, "stsc");
    const stsd = find(stblBoxes, "stsd");
    const senc = find(stblBoxes, "senc");
    if (!stsz || !stco || !stsc) throw new Error("missing sample tables (stsz/stco/stsc)");
    const sampleCount = readUInt32BE(data, stsz.dataStart + 8);
    const sizes = [];
    {
      let p = stsz.dataStart + 12;
      for (let i = 0; i < sampleCount; i++) {
        sizes.push(readUInt32BE(data, p));
        p += 4;
      }
    }
    const chunkCount = readUInt32BE(data, stco.dataStart + 4);
    const chunkOffsets = [];
    {
      let p = stco.dataStart + 8;
      for (let i = 0; i < chunkCount; i++) {
        chunkOffsets.push(readUInt32BE(data, p));
        p += 4;
      }
    }
    const stscCount = readUInt32BE(data, stsc.dataStart + 4);
    const stscEntries = [];
    {
      let p = stsc.dataStart + 8;
      for (let i = 0; i < stscCount; i++) {
        stscEntries.push({ first_chunk: readUInt32BE(data, p), spc: readUInt32BE(data, p + 4) });
        p += 12;
      }
    }
    const spcFor = (c) => {
      let spc = stscEntries[0].spc;
      for (const e of stscEntries) if (c >= e.first_chunk) spc = e.spc;
      return spc;
    };
    const samples = [];
    let si = 0;
    for (let c = 0; c < chunkOffsets.length; c++) {
      const spc = spcFor(c + 1);
      let off = chunkOffsets[c];
      for (let s = 0; s < spc && si < sizes.length; s++) {
        samples.push({ off, size: sizes[si] });
        off += sizes[si];
        si++;
      }
    }
    if (si !== sizes.length) throw new Error("sample count mismatch: " + si + " != " + sizes.length);
    if (!senc) throw new Error("no senc box found (not encrypted?)");
    {
      let p = senc.dataStart;
      const verFlags = readUInt32BE(data, p);
      const flags = verFlags & 16777215;
      const scount = readUInt32BE(data, p + 4);
      p += 8;
      const ivSize = verFlags >>> 24 === 1 ? 16 : 8;
      const ivs = [];
      for (let i = 0; i < scount; i++) {
        ivs.push(data.subarray(p, p + ivSize));
        p += ivSize;
        if (flags & 2) {
          const subCount = readUInt16BE(data, p);
          p += 2 + subCount * 6;
        }
      }
      if (ivs.length !== samples.length)
        throw new Error("senc iv count " + ivs.length + " != samples " + samples.length);
      for (let i = 0; i < samples.length; i++) samples[i].iv = ivs[i];
    }
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      out.set(decryptSample(out, s, key), s.off);
      decryptedBytes += s.size;
      if (i % 48 === 0) {
        onProgress?.(i + 1, samples.length);
        await yieldTick();
      }
    }
    onProgress?.(samples.length, samples.length);
    const encaIdx = indexOfAscii(data, "enca", stsd.dataStart, stsd.dataEnd);
    if (encaIdx >= 0 && encaIdx < stsd.dataEnd) {
      codec = indexOfAscii(data, "dfLa", encaIdx + 8, stsd.dataEnd) >= 0 ? "fLaC" : "mp4a";
    }
    patchSampleEntry(out, data, stsd);
  } else {
    const boxes = top;
    for (let bi = 0; bi < boxes.length; bi++) {
      const b = boxes[bi];
      if (b.type !== "moof") continue;
      const mdatRegions = [];
      for (let j = bi + 1; j < boxes.length; j++) {
        if (boxes[j].type === "moof") break;
        if (boxes[j].type === "mdat") mdatRegions.push(boxes[j]);
      }
      const traf = find(readBoxes(data, b.dataStart, b.dataEnd), "traf");
      const tfhd = find(readBoxes(data, traf.dataStart, traf.dataEnd), "tfhd");
      const trun = find(readBoxes(data, traf.dataStart, traf.dataEnd), "trun");
      const senc = find(readBoxes(data, traf.dataStart, traf.dataEnd), "senc");
      if (!tfhd || !trun) throw new Error("fragmented: missing tfhd/trun");
      let p = tfhd.dataStart;
      const tfFlags = readUInt32BE(data, p) & 16777215;
      p += 8;
      let baseDataOffset = -1;
      if (tfFlags & 1) {
        baseDataOffset = Number(readBigUInt64BE(data, p));
        p += 8;
      } else if (tfFlags & 16) {
        baseDataOffset = Number(readBigUInt64BE(data, p));
        p += 8;
      } else if (tfFlags & 32) {
        baseDataOffset = b.dataEnd;
      } else baseDataOffset = b.dataEnd;
      let q = trun.dataStart;
      const trFlags = readUInt32BE(data, q) & 16777215;
      const sampleCount = readUInt32BE(data, q + 4);
      q += 8;
      let dataOffset = 0;
      if (trFlags & 1) {
        dataOffset = readInt32BE(data, q);
        q += 4;
      }
      let off = baseDataOffset + dataOffset;
      const sampleSizes = [];
      for (let i = 0; i < sampleCount; i++) {
        if (trFlags & 256) {
          sampleSizes.push(readUInt32BE(data, q));
          q += 4;
        }
        if (trFlags & 512) q += 4;
        if (trFlags & 2048) q += 4;
        if (trFlags & 4096) q += 4;
        if (!(trFlags & 256)) sampleSizes.push(0);
      }
      const ivs = [];
      if (senc) {
        let r = senc.dataStart;
        const vf = readUInt32BE(data, r);
        const flags = vf & 16777215;
        const sc = readUInt32BE(data, r + 4);
        r += 8;
        const ivSize = vf >>> 24 === 1 ? 16 : 8;
        for (let i = 0; i < sc; i++) {
          ivs.push(data.subarray(r, r + ivSize));
          r += ivSize;
          if (flags & 2) {
            const sub = readUInt16BE(data, r);
            r += 2 + sub * 6;
          }
        }
      }
      const mdat = mdatRegions[0];
      const dataStart = mdat ? mdat.dataStart : 0;
      if (off < dataStart) off = dataStart + (off - 0);
      for (let i = 0; i < sampleCount; i++) {
        const size = sampleSizes[i];
        if (!ivs[i]) throw new Error("fragmented: no IV for sample");
        const sample = { off, size, iv: ivs[i] };
        if (off + size <= data.length && sample.iv) {
          out.set(decryptSample(out, sample, key), off);
          decryptedBytes += size;
        }
        off += size;
      }
    }
    const moovBoxes = readBoxes(data, moov.dataStart, moov.dataEnd);
    for (const trak of findAll(moovBoxes, "trak")) {
      const t2 = find(readBoxes(data, trak.dataStart, trak.dataEnd), "mdia");
      const t3 = find(readBoxes(data, t2.dataStart, t2.dataEnd), "minf");
      const t4 = find(readBoxes(data, t3.dataStart, t3.dataEnd), "stbl");
      const t5 = find(readBoxes(data, t4.dataStart, t4.dataEnd), "stsd");
      if (t5) patchSampleEntry(out, data, t5);
    }
  }
  return { buffer: out, decryptedBytes, codec };
};

// node_modules/.pnpm/file+..+soda-decrypt-1.0.0.tgz/node_modules/soda-decrypt/browser-libs/decrypt.js
var fetchEncrypted = async (url, onBytes) => {
  let res;
  try {
    res = await fetch(url, {
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
  } catch (e) {
    throw new Error("\u65E0\u6CD5\u76F4\u8FDE\u8BE5 URL\uFF08\u8DE8\u57DF\u88AB\u62E6\u622A\uFF09\u3002\u8BF7\u6539\u7528\u300C\u672C\u5730\u6587\u4EF6\u300D\uFF1A\u5148\u5728\u6D4F\u89C8\u5668\u6253\u5F00\u94FE\u63A5\u53E6\u5B58\uFF0C\u518D\u62D6\u8FDB\u672C\u9875\u3002");
  }
  if (!res.ok) {
    throw new Error("\u4E0B\u8F7D\u5931\u8D25 HTTP " + res.status + "\u3002CDN \u53EF\u80FD\u6821\u9A8C\u4E86\u6765\u6E90\uFF0C\u8BF7\u6539\u7528\u300C\u672C\u5730\u6587\u4EF6\u300D\u3002");
  }
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    onBytes?.(buf.length, buf.length);
    return buf;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onBytes?.(received, total);
  }
  const out = new Uint8Array(received);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
};
var decryptSodaAudio = async (opts) => {
  if (!opts) throw new Error("missing options");
  if (!opts.playAuth && !opts.key) throw new Error("\u9700\u8981 PlayAuth \u6216 32 hex \u5BC6\u94A5");
  if (!opts.url && opts.file == null) throw new Error("\u9700\u8981\u97F3\u9891 URL \u6216\u672C\u5730\u6587\u4EF6");
  const log = opts.onProgress || (() => {
  });
  let key;
  if (opts.key) {
    key = hexToBytes(opts.key);
    if (key.length !== 16) throw new Error("\u5BC6\u94A5\u9700\u8981 32 \u4E2A hex \u5B57\u7B26");
  } else {
    log("decodeSpade...");
    const hex = decodeSpade(opts.playAuth);
    log("decryption_key = " + hex, { key: hex });
    key = hexToBytes(hex);
  }
  let data;
  if (opts.file != null) {
    data = opts.file instanceof Uint8Array ? opts.file : new Uint8Array(opts.file);
    log("\u672C\u5730\u6587\u4EF6 " + data.length + " bytes");
  } else {
    log("\u4E0B\u8F7D " + opts.url);
    data = await fetchEncrypted(opts.url, (received, total) => {
      log("\u4E0B\u8F7D\u4E2D " + received + (total ? " / " + total : "") + " bytes", {
        phase: "download",
        received,
        total
      });
    });
    log("\u4E0B\u8F7D\u5B8C\u6210 " + data.length + " bytes");
  }
  log("\u89E3\u5BC6\u4E2D...");
  const { buffer, decryptedBytes, codec } = await decryptM4A(data, key, (done, total) => {
    log("\u89E3\u5BC6\u6837\u672C " + done + " / " + total, { phase: "decrypt", done, total });
  });
  return { buffer, decryptedBytes, key: Array.from(key, (b) => b.toString(16).padStart(2, "0")).join(""), codec };
};

// browser-entry.mjs
console.log("typeof decryptSodaAudio:", typeof decryptSodaAudio);
console.log("typeof decodeSpade:", typeof decodeSpade);
