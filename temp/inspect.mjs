import { readFileSync } from 'node:fs'

const raw = readFileSync('d:/Download/decrypt-tool/data/entries-with-keys.json', 'utf8')
const data = JSON.parse(raw)
console.log('顶层类型:', Array.isArray(data) ? 'array' : typeof data)
console.log('顶层长度:', Array.isArray(data) ? data.length : Object.keys(data).length)

// 取一个样本条目看字段结构
let sample
if (Array.isArray(data)) sample = data[0]
else sample = data[Object.keys(data)[0]]
console.log('--- 样本条目字段 ---')
console.log(Object.keys(sample))
for (const k of Object.keys(sample)) {
  const v = sample[k]
  if (typeof v === 'string' && v.length > 80) console.log(`  ${k}: (${v.length} chars) ${v.slice(0, 60)}...`)
  else console.log(`  ${k}: ${JSON.stringify(v).slice(0, 80)}`)
}
