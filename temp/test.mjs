// 端到端功能测试:用 pnpm 安装的 soda-decrypt 包,解密一条真实缓存音频
import { decryptSodaAudio, decodeSpade, decryptM4A } from 'soda-decrypt'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const CACHE_DIR = 'C:/Users/12806/AppData/Roaming/SodaMusic/LunaCacheV2'
const ENTRY = {
  chunkId: '6b7b3784-6842-4ba4-9084-01ae49d81052',
  decryption_key: '311f5694f0404af1aba0f6027ce09a20',
  spade: 'krwc+1SHGMpJgDTHeIA0+Uu+M8dKgDTOfYcy/Ey0Hs5SiBqjow==',
}
const encFile = `${CACHE_DIR}/${ENTRY.chunkId}.bin`
const outFile = 'd:/Download/decrypt-tool/temp/out/decrypted.m4a'

const pass = (name, ok, extra = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${extra ? '  ' + extra : ''}`)
  if (!ok) process.exitCode = 1
}

// 0. 输入文件存在
pass('缓存加密文件存在', existsSync(encFile), `(${statSync(encFile).size} bytes)`)

// 1. decodeSpade(playAuth) 应得出与索引一致的密钥
const keyFromSpade = decodeSpade(ENTRY.spade)
pass('decodeSpade(playAuth) == 索引密钥', keyFromSpade === ENTRY.decryption_key, `=> ${keyFromSpade}`)

// 2. 直接给 key 解密(方式:key + file + out)
const r1 = await decryptSodaAudio({
  key: ENTRY.decryption_key,
  file: encFile,
  out: outFile,
  onProgress: (m) => console.log('   [进度]', m),
})
pass('给 key 解密返回 decryptedBytes > 0', r1.decryptedBytes > 0, `=> ${r1.decryptedBytes} bytes`)
pass('返回 codec 为 mp4a/fLaC', ['mp4a', 'fLaC'].includes(r1.codec), `=> ${r1.codec}`)
pass('返回 key 一致', r1.key === ENTRY.decryption_key)

// 3. 输出文件写入且头部是 MP4 ftyp box
const outBuf = readFileSync(outFile)
const ftyp = outBuf.toString('latin1', 4, 8)
pass('输出文件已写入', existsSync(outFile), `(${outBuf.length} bytes)`)
pass('输出 MP4 头为 ftyp', ftyp === 'ftyp', `=> "${ftyp}"`)

// 4. 给 playAuth 解密(走完整两层:decodeSpade + decryptM4A)
const r2 = await decryptSodaAudio({
  playAuth: ENTRY.spade,
  file: encFile,
})
pass('给 playAuth 完整两层解密成功', r2.decryptedBytes === r1.decryptedBytes, `=> ${r2.decryptedBytes} bytes`)
pass('playAuth 与 key 两种方式结果一致', r2.key === r1.key && r2.codec === r1.codec)

// 5. 底层 decryptM4A 也导出
pass('底层 decryptM4A 可用', typeof decryptM4A === 'function')

// 6. 可选:ffprobe 验证真实可播放格式
try {
  const probe = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration:stream=codec_name,sample_rate,channels',
    '-of', 'default=nw=1', outFile,
  ]).toString().trim().replace(/\n/g, ' | ')
  pass('ffprobe 识别为可播放音频', true, `(${probe})`)
} catch (e) {
  console.log('   (ffprobe 不可用,跳过)')
}

console.log('\n完成。')
