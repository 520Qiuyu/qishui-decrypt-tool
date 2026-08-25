// CJS 引入测试:根导出 + 深路径
const { decryptSodaAudio, decodeSpade } = require('soda-decrypt')
const deep = require('soda-decrypt/lib/decode-spade')

console.log('CJS 根导出:', Object.keys(require('soda-decrypt')).join(','))
console.log('CJS 深路径 decode-spade 可用:', typeof deep.decodeSpade === 'function')

const spade = 'krwc+1SHGMpJgDTHeIA0+Uu+M8dKgDTOfYcy/Ey0Hs5SiBqjow=='
const key = decodeSpade(spade)
console.log('CJS decodeSpade 实测:', key)
console.log(key === '311f5694f0404af1aba0f6027ce09a20' ? '✓ 与索引密钥一致' : '✗ 不一致')
