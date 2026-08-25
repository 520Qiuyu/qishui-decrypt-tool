// Node ESM 入口:包装 CJS 版 lib/index.js,让 `import { decryptSodaAudio } from 'soda-decrypt'`
// 也能拿到具名导出。浏览器端入口见 browser-libs/decrypt.js(由 exports.browser 解析)。
import index from './index.js'

export const decryptSodaAudio = index.decryptSodaAudio
export const decodeSpade = index.decodeSpade
export const decryptM4A = index.decryptM4A
export const download = index.download
export default index
