import { readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { parse } from 'csv-parse/sync'

const __dirname = dirname(fileURLToPath(import.meta.url))
const CSV_PATH = join(__dirname, '..', 'data', 'clips.csv')

const SKIP_MARKERS = ['don\'t use', 'too short', 'n/a', 'will come back to']

function cleanTranscript(text) {
  if (!text) return ''
  return text
    .replace(/\[\.\.\.[\d.]+s\]/g, '')  // remove [...0.3s] timestamps
    .replace(/\s{2,}/g, ' ')             // collapse multiple spaces
    .trim()
}

function shouldSkip(row) {
  const transcription = (row[3] || '').toLowerCase().trim()
  const thumbnail = (row[5] || '').toLowerCase().trim()
  const name = (row[0] || '').trim()

  if (!name) return true
  if (SKIP_MARKERS.some(m => transcription.includes(m))) return true
  if (SKIP_MARKERS.some(m => thumbnail.includes(m))) return true
  if (!row[3] || !row[3].trim()) return true

  return false
}

export function loadClips() {
  if (!existsSync(CSV_PATH)) {
    console.warn('clips.csv not found at', CSV_PATH)
    return []
  }

  const content = readFileSync(CSV_PATH, 'utf-8')
  const rows = parse(content, { relax_quotes: true, skip_empty_lines: true })

  // Skip header row
  const dataRows = rows.slice(1)

  return dataRows
    .filter(row => !shouldSkip(row))
    .map(row => ({
      name: row[0]?.trim() || '',
      link: row[1]?.trim() || '',
      description: row[2]?.trim() || '',
      transcript: cleanTranscript(row[3]),
      timestamps: row[4]?.trim() || '',
      thumbnailText: row[5]?.trim() || '',
      people: row[12]?.trim() || ''
    }))
}
