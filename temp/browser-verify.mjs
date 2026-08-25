import { readFileSync } from 'node:fs'
const s = readFileSync(new URL('./bundle.mjs', import.meta.url), 'utf8')
const builtins = ['fs', 'path', 'crypto', 'http', 'https', 'os', 'stream', 'child_process', 'buffer', 'url']
const hits = builtins.filter((b) => new RegExp(`(require\\(["']${b}["']\\)|from\\s+["']${b}["'])`).test(s))
console.log('bundle bytes:', s.length)
console.log('Node 内置模块引用:', hits.length === 0 ? '无 ✓' : hits.join(', '))
console.log('含纯JS AES(aes128Ctr):', s.includes('aes128Ctr'))
console.log('含 fetch:', s.includes('fetch('))
console.log(hits.length === 0 ? 'BROWSER_BUNDLE_CLEAN_OK' : 'HAS_NODE_BUILTINS')
