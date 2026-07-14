// ============================================================
// GenLayer calldata encoder/decoder — ported from genlayer-js SDK
// Used server-side (API routes) where we can't import the full
// ESM-only genlayer-js package.
//
// Encoding:  encode({method, args}) → custom binary, then RLP-wrapped
// Decoding:  Studio returns result as a plain hex string (no 0x prefix)
//            which is the raw calldata-encoded return value.
//            Decode it directly — no result-code byte to strip.
// ============================================================

// ── Type constants ────────────────────────────────────────────

const BITS_IN_TYPE = 3;
const TYPE_SPECIAL = 0;
const TYPE_PINT = 1;
const TYPE_NINT = 2;
const TYPE_BYTES = 3;
const TYPE_STR = 4;
const TYPE_ARR = 5;
const TYPE_MAP = 6;
const SPECIAL_NULL = (0 << BITS_IN_TYPE) | TYPE_SPECIAL; // 0
const SPECIAL_FALSE = (1 << BITS_IN_TYPE) | TYPE_SPECIAL; // 8
const SPECIAL_TRUE = (2 << BITS_IN_TYPE) | TYPE_SPECIAL; // 16

// ── Encoder ───────────────────────────────────────────────────

function writeNum(to: number[], n: bigint): void {
  if (n === 0n) { to.push(0); return; }
  while (n > 0n) {
    let cur = Number(n & 0x7fn);
    n >>= 7n;
    if (n > 0n) cur |= 128;
    to.push(cur);
  }
}

function encodeNumWithType(to: number[], n: bigint, type: number): void {
  writeNum(to, (n << BigInt(BITS_IN_TYPE)) | BigInt(type));
}

function encodeImpl(to: number[], data: unknown): void {
  if (data === null || data === undefined) { to.push(SPECIAL_NULL); return; }
  if (data === true) { to.push(SPECIAL_TRUE); return; }
  if (data === false) { to.push(SPECIAL_FALSE); return; }

  switch (typeof data) {
    case "number": {
      if (!Number.isInteger(data)) throw new Error(`floats not supported: ${data}`);
      const n = BigInt(data);
      n >= 0n ? encodeNumWithType(to, n, TYPE_PINT) : encodeNumWithType(to, -n - 1n, TYPE_NINT);
      return;
    }
    case "bigint": {
      const n = data as bigint;
      n >= 0n ? encodeNumWithType(to, n, TYPE_PINT) : encodeNumWithType(to, -n - 1n, TYPE_NINT);
      return;
    }
    case "string": {
      const b = new TextEncoder().encode(data as string);
      encodeNumWithType(to, BigInt(b.length), TYPE_STR);
      for (const byte of b) to.push(byte);
      return;
    }
    case "object": {
      if (data instanceof Uint8Array) {
        encodeNumWithType(to, BigInt(data.length), TYPE_BYTES);
        for (const byte of data) to.push(byte);
      } else if (Array.isArray(data)) {
        encodeNumWithType(to, BigInt(data.length), TYPE_ARR);
        for (const item of data) encodeImpl(to, item);
      } else {
        // Map with sorted keys — matches SDK's encodeMap sort
        const entries = Object.entries(data as Record<string, unknown>);
        entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
        encodeNumWithType(to, BigInt(entries.length), TYPE_MAP);
        for (const [k, v] of entries) {
          const kb = new TextEncoder().encode(k);
          writeNum(to, BigInt(kb.length));
          for (const byte of kb) to.push(byte);
          encodeImpl(to, v);
        }
      }
      return;
    }
  }
}

export function encode(data: unknown): Uint8Array {
  const arr: number[] = [];
  encodeImpl(arr, data);
  return new Uint8Array(arr);
}

// ── Decoder ───────────────────────────────────────────────────

function readULeb128(data: Uint8Array, idx: { i: number }): bigint {
  let res = 0n, shift = 0n;
  while (true) {
    const byte = data[idx.i++];
    res += BigInt(byte & 0x7f) * (1n << shift);
    shift += 7n;
    if (byte < 0x80) break;
  }
  return res;
}

function decodeImpl(data: Uint8Array, idx: { i: number }): unknown {
  const cur = readULeb128(data, idx);
  if (cur === BigInt(SPECIAL_NULL)) return null;
  if (cur === BigInt(SPECIAL_TRUE)) return true;
  if (cur === BigInt(SPECIAL_FALSE)) return false;

  const type = Number(cur & 0x7n);
  const rest = cur >> BigInt(BITS_IN_TYPE);

  switch (type) {
    case TYPE_BYTES: {
      const slice = data.slice(idx.i, idx.i + Number(rest));
      idx.i += Number(rest);
      return slice;
    }
    case TYPE_PINT: return rest;
    case TYPE_NINT: return -1n - rest;
    case TYPE_STR: {
      const slice = data.slice(idx.i, idx.i + Number(rest));
      idx.i += Number(rest);
      return new TextDecoder().decode(slice);
    }
    case TYPE_ARR: {
      const arr: unknown[] = [];
      let n = rest;
      while (n-- > 0n) arr.push(decodeImpl(data, idx));
      return arr;
    }
    case TYPE_MAP: {
      const obj: Record<string, unknown> = {};
      let n = rest;
      while (n-- > 0n) {
        const kLen = Number(readULeb128(data, idx));
        const kBytes = data.slice(idx.i, idx.i + kLen);
        idx.i += kLen;
        const key = new TextDecoder().decode(kBytes);
        obj[key] = decodeImpl(data, idx);
      }
      return obj;
    }
    default:
      throw new Error(`unknown calldata type ${type} at pos ${idx.i}`);
  }
}

export function decode(data: Uint8Array): unknown {
  return decodeImpl(data, { i: 0 });
}

// ── makeCalldataObject ────────────────────────────────────────

export function makeCalldataObject(
  method: string,
  args?: unknown[],
): Record<string, unknown> {
  const obj: Record<string, unknown> = { method };
  if (args && args.length > 0) obj["args"] = args;
  return obj;
}

// ── RLP serializer ────────────────────────────────────────────
// Matches viem's toRlp (verified against viem source).

function rlpLenPrefix(len: number, base: number): number[] {
  if (len < 56) return [base + len];
  const lb: number[] = [];
  let l = len;
  while (l > 0) { lb.unshift(l & 0xff); l >>= 8; }
  return [base + 55 + lb.length, ...lb];
}

function rlpItem(bytes: Uint8Array): number[] {
  // Single byte < 0x80 → no prefix (matches viem getEncodableBytes)
  if (bytes.length === 1 && bytes[0] < 0x80) return [bytes[0]];
  return [...rlpLenPrefix(bytes.length, 0x80), ...bytes];
}

export function rlpSerialize(items: Uint8Array[]): Uint8Array {
  const body = items.flatMap(rlpItem);
  return new Uint8Array([...rlpLenPrefix(body.length, 0xc0), ...body]);
}

// ── Hex helpers ───────────────────────────────────────────────

export function bytesToHex(bytes: Uint8Array): string {
  return "0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (!clean.length) return new Uint8Array(0);
  const out = new Uint8Array(Math.ceil(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// ── buildGenCallData ──────────────────────────────────────────
// Mirrors SDK: serialize([encode(makeCalldataObject(fn, args)), leaderOnly])
//   = toRlp([toHex(calldataBytes), toHex(false)])
//   = toRlp([toHex(calldataBytes), "0x0"])
//
// viem toHex(false) → "0x0" → hexToBytes → [0x00]
// RLP of single byte 0x00 (< 0x80) → no prefix → [0x00]

export function buildGenCallData(functionName: string, args: unknown[]): string {
  const calldataBytes = encode(makeCalldataObject(functionName, args));
  const leaderOnlyBytes = new Uint8Array([0x00]); // toHex(false) = "0x0" = [0x00]
  return bytesToHex(rlpSerialize([calldataBytes, leaderOnlyBytes]));
}

// ── decodeGenCallResult ───────────────────────────────────────
// Studio returns result as a plain hex string (no 0x prefix).
// The SDK prepends 0x then calls decode() directly — no byte stripping.
// Node returns { data: "hex", status: { code, message } }.

export function decodeGenCallResult(result: unknown): unknown {
  let hexData: string;

  if (typeof result === "string") {
    // Studio: plain hex string without 0x
    hexData = result.startsWith("0x") ? result : `0x${result}`;
  } else if (result && typeof result === "object" && "data" in (result as object)) {
    // Node: { data, status, eqOutputs, ... }
    const obj = result as { data?: string; status?: { code: number; message: string } };
    if (obj.status && obj.status.code !== 0) {
      throw new Error(`gen_call error ${obj.status.code}: ${obj.status.message}`);
    }
    if (obj.data == null) return null;
    hexData = obj.data.startsWith("0x") ? obj.data : `0x${obj.data}`;
  } else {
    throw new Error(`Unexpected gen_call result: ${JSON.stringify(result)}`);
  }

  const bytes = hexToBytes(hexData);
  if (!bytes.length) return null;

  // Decode directly — the result bytes ARE the encoded return value, no prefix
  return toJsonSafe(decode(bytes));
}

// Alias kept for any remaining imports
export const decodeGenCallResponse = decodeGenCallResult;

// ── toJsonSafe ────────────────────────────────────────────────
// Converts bigints, Maps, Uint8Arrays to JSON-serialisable values.

function toJsonSafe(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean" || typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "bigint") {
    const abs = value < 0n ? -value : value;
    return abs <= 9007199254740991n ? Number(value) : String(value);
  }
  if (value instanceof Uint8Array) return bytesToHex(value);
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value instanceof Map) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of value) obj[String(k)] = toJsonSafe(v);
    return obj;
  }
  if (typeof value === "object") {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) obj[k] = toJsonSafe(v);
    return obj;
  }
  return value;
}
