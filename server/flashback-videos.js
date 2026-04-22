import { readFileSync, readdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const TRANSCRIPTS_DIR = join(__dirname, '..', 'data', 'kazzy official youtube video transcripts')

function cleanTranscript(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function loadFlashbackVideos() {
  if (!existsSync(TRANSCRIPTS_DIR)) {
    console.warn('Flashback transcripts directory not found at', TRANSCRIPTS_DIR)
    return []
  }

  const files = readdirSync(TRANSCRIPTS_DIR).filter(f => f.endsWith('.txt'))

  return files
    .map(file => ({
      name: file.replace(/\.txt$/, ''),
      transcript: cleanTranscript(readFileSync(join(TRANSCRIPTS_DIR, file), 'utf-8'))
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
