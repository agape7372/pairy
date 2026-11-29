// 캡처 두 묶음을 화소 단위로 견준다(의존성 없음): node scripts/shot-compare.mjs <전 폴더> <후 폴더> [나란히 그림 폴더]
// sweep.mjs 로 찍은 두 폴더에서 같은 이름의 PNG 끼리 견준다. 결과는 셋으로 나뉜다: 바이트 동일 / 오차 안(다른 화소가 전부 채널 차이 TOL 이하) / 다름.
// TOL 은 환경 변수로 바꾼다(기본 12 · 0 이면 한 화소라도 다르면 「다름」). 셋째 인자를 주면 다른 자리를 전 | 후 나란히 잘라 저장한다.
// 인자 없이 부르면 자가 검사(PNG 왕복)만 한다.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const [, , dirA, dirB, outDir] = process.argv
const TOL = Number(process.env.TOL ?? 12) // 채널 차이가 이 값 이하면 같은 화소로 친다(글자 가장자리 번짐)

function decodePng(buf) {
  let pos = 8
  let width, height, bitDepth, colorType, interlace
  const idat = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4)
      bitDepth = data[8]; colorType = data[9]; interlace = data[12]
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    pos += 12 + len
  }
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`지원하지 않는 PNG(깊이 ${bitDepth} · 색 ${colorType} · 인터레이스 ${interlace})`)
  }
  const bpp = colorType === 6 ? 4 : 3
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const stride = width * bpp
  const out = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const off = y * (stride + 1)
    const ft = raw[off]
    const cur = y * stride
    const prev = cur - stride
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[cur + x - bpp] : 0
      const b = y > 0 ? out[prev + x] : 0
      const c = y > 0 && x >= bpp ? out[prev + x - bpp] : 0
      let v = raw[off + 1 + x]
      if (ft === 1) v += a
      else if (ft === 2) v += b
      else if (ft === 3) v += (a + b) >> 1
      else if (ft === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      out[cur + x] = v & 255
    }
  }
  return { width, height, bpp, data: out }
}

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return (buf) => {
    let c = 0xffffffff
    for (let i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 255] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
})()
function chunk(type, data) {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(CRC(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, crc])
}
function encodeRgb(width, height, rgb) {
  const stride = width * 3
  const raw = Buffer.alloc(height * (stride + 1))
  for (let y = 0; y < height; y++) rgb.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
function px(img, x, y) {
  const i = (y * img.width + x) * img.bpp
  return [img.data[i], img.data[i + 1], img.data[i + 2]]
}
// 다른 자리를 전 | 후 나란히 잘라 낸다(가운데 4px 빨간 띠)
function sideBySide(a, b, box, file) {
  const pad = 40
  const x0 = Math.max(0, box.x0 - pad), y0 = Math.max(0, box.y0 - pad)
  const x1 = Math.min(a.width - 1, box.x1 + pad), y1 = Math.min(Math.min(a.height, b.height) - 1, box.y1 + pad)
  const w = x1 - x0 + 1
  const h = Math.min(y1 - y0 + 1, 1400)
  const W = w * 2 + 4
  const out = Buffer.alloc(W * h * 3)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pa = px(a, x0 + x, y0 + y), pb = px(b, x0 + x, y0 + y)
      const ia = (y * W + x) * 3, ib = (y * W + w + 4 + x) * 3
      out[ia] = pa[0]; out[ia + 1] = pa[1]; out[ia + 2] = pa[2]
      out[ib] = pb[0]; out[ib + 1] = pb[1]; out[ib + 2] = pb[2]
    }
    for (let x = w; x < w + 4; x++) { const i = (y * W + x) * 3; out[i] = 230; out[i + 1] = 40; out[i + 2] = 60 }
  }
  fs.writeFileSync(file, encodeRgb(W, h, out))
}
function grow(box, x, y) {
  if (x < box.x0) box.x0 = x
  if (x > box.x1) box.x1 = x
  if (y < box.y0) box.y0 = y
  if (y > box.y1) box.y1 = y
}

if (!dirA || !dirB) {
  // 자가 검사: 만든 PNG 를 다시 풀어 화소가 그대로인지 본다
  const rgb = Buffer.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 9, 8, 7])
  const back = decodePng(encodeRgb(2, 2, rgb))
  if (back.width !== 2 || back.height !== 2 || !back.data.equals(rgb)) throw new Error('PNG 왕복 실패')
  console.log('자가 검사 통과. 쓰는 법: node scripts/shot-compare.mjs <전 폴더> <후 폴더> [나란히 그림 폴더]')
  process.exit(0)
}

const names = fs.readdirSync(dirA).filter((n) => n.endsWith('.png')).sort()
if (outDir) fs.mkdirSync(outDir, { recursive: true })
let identical = 0
const missing = []
const near = [] // 바이트는 다르지만 다른 화소가 전부 오차 안
const diffs = []
for (const n of names) {
  const pb = path.join(dirB, n)
  if (!fs.existsSync(pb)) { missing.push(n); continue }
  const ba = fs.readFileSync(path.join(dirA, n)), bb = fs.readFileSync(pb)
  if (ba.equals(bb)) { identical++; continue }
  const a = decodePng(ba), b = decodePng(bb)
  const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height)
  let any = 0, over = 0, maxDelta = 0
  const boxAny = { x0: w, y0: h, x1: -1, y1: -1 }
  const box = { x0: w, y0: h, x1: -1, y1: -1 }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ia = (y * a.width + x) * a.bpp, ib = (y * b.width + x) * b.bpp
      const d = Math.max(
        Math.abs(a.data[ia] - b.data[ib]),
        Math.abs(a.data[ia + 1] - b.data[ib + 1]),
        Math.abs(a.data[ia + 2] - b.data[ib + 2])
      )
      if (d === 0) continue
      any++
      if (d > maxDelta) maxDelta = d
      grow(boxAny, x, y)
      if (d <= TOL) continue
      over++
      grow(box, x, y)
    }
  }
  const sizeChanged = a.width !== b.width || a.height !== b.height
  const size = sizeChanged ? `${a.width}×${a.height} → ${b.width}×${b.height}` : `${a.width}×${a.height}`
  const row = { n, any, over, maxDelta, pct: (over / (w * h)) * 100, box, boxAny, size }
  if (over === 0 && !sizeChanged) { near.push(row); continue }
  diffs.push(row)
  if (outDir && over > 0) sideBySide(a, b, box, path.join(outDir, n))
}
const extra = fs.readdirSync(dirB).filter((n) => n.endsWith('.png') && !names.includes(n))
console.log(
  `견준 캡처 ${names.length} · 바이트 동일 ${identical} · 오차 안 ${near.length}(채널 차이 ${TOL} 이하) · 다름 ${diffs.length} · 후에 없음 ${missing.length} · 후에만 있음 ${extra.length}`
)
const boxText = (b) => `(${b.x0},${b.y0})-(${b.x1},${b.y1})`
diffs.sort((x, y) => y.pct - x.pct)
for (const d of diffs) {
  console.log(`  다름    ${d.pct.toFixed(3).padStart(7)}%  ${String(d.over).padStart(8)}px  최대 차이 ${String(d.maxDelta).padStart(3)}  상자 ${boxText(d.box)}  ${d.size}  ${d.n}`)
}
near.sort((x, y) => y.any - x.any)
for (const d of near) {
  console.log(`  오차 안 ${String(d.any).padStart(8)}px  최대 차이 ${String(d.maxDelta).padStart(3)}  상자 ${boxText(d.boxAny)}  ${d.size}  ${d.n}`)
}
if (missing.length) console.log('후에 없음:', missing.join(' '))
if (extra.length) console.log('후에만 있음:', extra.join(' '))
