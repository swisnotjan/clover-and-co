// Editing and encoding Sound recordings only. No synthesis. Original takes stay private.
import { execFileSync } from 'node:child_process'
import { mkdirSync, existsSync } from 'node:fs'

const base = '.work/sound-originals/'
mkdirSync('public/sounds', { recursive: true })
const tracks = {
  morning: [112, -1],
  orchard: [115, -2],
  starlight: [121, 2],
  pick: [0.6, 0],
  put: [0.6, -1],
  nope: [0.6, -1],
  mix: [1.2, 0],
  discover: [2.7, -1],
  coins: [1.4, 4],
  pages: [0.9, 16],
  click: [0.5, 4],
  rank: [3.5, -1],
  bell: [1.8, 4],
  victory: [7.2, 0],
  swish: [0.7, 11],
}
for (const [name, [duration, level]] of Object.entries(tracks)) {
  const song = duration > 10,
    src = base + name + '.wav',
    dest = 'public/sounds/' + name + '.mp3'
  if (!existsSync(src)) throw new Error('Missing Sound master for ' + name)
  const filters = ['volume=' + level + 'dB']
  if (song) filters.push('afade=t=in:st=0:d=0.45', 'afade=t=out:st=' + (duration - 3.5) + ':d=3.45')
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-v',
    'error',
    '-y',
    '-i',
    src,
    '-af',
    filters.join(','),
    '-codec:a',
    'libmp3lame',
    '-q:a',
    '2',
    dest,
  ])
  const actual = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dest]),
  )
  if (Math.abs(actual - duration) > 0.1) throw new Error('Truncated recording ' + dest)
  execFileSync('ffmpeg', ['-v', 'error', '-i', dest, '-f', 'null', '-'])
  console.log(name, actual)
}
