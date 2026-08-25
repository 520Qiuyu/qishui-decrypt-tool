import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'

const CACHE_DIR = 'C:/Users/12806/AppData/Roaming/SodaMusic/LunaCacheV2'
const data = JSON.parse(readFileSync('d:/Download/decrypt-tool/data/entries-with-keys.json', 'utf8'))

const ok = data.filter((e) => existsSync(path.join(CACHE_DIR, e.chunkId + '.bin')))
  .sort((a, b) => a.size - b.size)
console.log('缓存中存在的条目数:', ok.length)
if (!ok.length) process.exit(1)

// 挑体积最小的 3 条打印,方便选
for (const e of ok.slice(0, 3)) {
  console.log('---')
  console.log('resourceId:', e.resourceId)
  console.log('chunkId:', e.chunkId)
  console.log('size:', e.size, '| quality:', e.quality, '| contentType:', e.contentType)
  console.log('decryption_key:', e.decryption_key)
  console.log('spade:', e.spade)
  console.log('file exists:', existsSync(path.join(CACHE_DIR, e.chunkId + '.bin')))
}
