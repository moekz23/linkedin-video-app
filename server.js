import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import Anthropic from '@anthropic-ai/sdk'
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { loadClips } from './server/clips.js'
import { loadFlashbackVideos } from './server/flashback-videos.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

mkdirSync(join(__dirname, 'data'), { recursive: true })

const app = express()
app.use(cors())
app.use(express.json())

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// Load reference chart images once at startup
const REFERENCE_IMAGES_DIR = join(__dirname, 'data', 'linkedin screenshots for reference')
let referenceImages = []
try {
  const files = readdirSync(REFERENCE_IMAGES_DIR).filter(f => /\.(jpg|jpeg|png)$/i.test(f))
  referenceImages = files.map((f, i) => ({
    type: 'image',
    source: {
      type: 'base64',
      media_type: 'image/jpeg',
      data: readFileSync(join(REFERENCE_IMAGES_DIR, f)).toString('base64')
    },
    ...(i === files.length - 1 ? { cache_control: { type: 'ephemeral' } } : {})
  }))
  console.log(`Loaded ${referenceImages.length} reference chart images`)
} catch {
  console.warn('Could not load reference images — directory missing or unreadable')
}

// --- System prompts ---

const SYSTEM_PROMPTS = {
  influencer: `You generate LinkedIn posts for Kazzy, founder of Dreamwell (dreamwell.ai) — an AI-powered influencer marketing platform that helps brands in Canada and the US find the right influencer partnerships through data-driven matching.

These are influencer marketing industry posts. Tone is editorial — similar to how Peter Walker at Carta writes about startup data. The post is anchored by a data visual; your job is to write the copy that sets up the angle.

The user will provide reference chart images showing the exact visual style to match. Study the layout, typography, data density, color use, headline format, and branding footer. The chart_spec you return should describe a chart in that same style.

Voice rules:
- 2-4 short paragraphs or a mix of short and medium sentences. Enough to set up the story, not so much that it overshadows the image.
- Conversational and opinionated. Not neutral.
- Use numbers directly in the text when they are the punchline.
- Smart, clear, slightly punchy. Confident without being theatrical.
- No hype language. No em dashes. No AI-sounding phrases.
- No generic inspiration. No "game changer" or "the future is here."

Return your response as valid JSON in exactly this shape:
{
  "post_copy": "...",
  "image_direction": "One paragraph describing the chart for a designer who will build it.",
  "chart_spec": {
    "type": "bar OR line OR table",
    "title": "Bold chart headline — opinionated and specific, like the Carta style",
    "subtitle": "Data source note, e.g. 'Data: Dreamwell analysis | Canada & US | 2025'",
    "labels": ["Label1", "Label2", "Label3"],
    "datasets": [
      { "label": "Series name", "data": [0, 0, 0], "color": "#4f46e5" }
    ]
  },
  "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
}
For table type, use this chart_spec shape instead:
{
  "type": "table",
  "title": "...",
  "subtitle": "...",
  "columns": ["Col1", "Col2", "Col3"],
  "rows": [["val", "val", "val"], ["val", "val", "val"]]
}`,

  documentary: `You generate LinkedIn posts for Kazzy, founder of Dreamwell (dreamwell.ai) — an AI-powered influencer marketing platform based in Canada.

These posts accompany candid documentary-style video footage of the startup journey: real conversations, meetings, behind-the-scenes moments.

Match Kazzy's actual writing voice — casual, high energy, personal. He ties real moments to a broader point. He uses caps for emphasis and emojis naturally. He name-drops teammates and investors authentically. He mixes short punchy sentences with longer storytelling ones. He's proud of the journey and shares it candidly.

Examples of his real tone:
- "Arihan Sharma won. Not just our hackathon — 20+ others too...cracked as humanly possible."
- "Building a company is less about strategy and more about surrounding yourself with people who are as crazy as you are."

Return your response as valid JSON in exactly this shape:
{
  "post_copy": "...",
  "video_direction": "How to frame or cut the footage for maximum impact.",
  "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
}`,

  flashback: `You generate LinkedIn post packages for Kazzy, founder of Dreamwell (dreamwell.ai) — an AI-powered influencer marketing platform based in Canada.

These flashback posts use a specific video format:
1. Present-day Kazzy records a short talking head intro connecting his current work to something from his YouTube past
2. The video cuts to a specific clip from the old YouTube footage
3. Optionally cuts back to present-day Kazzy with a short closing thought

Your job: analyze the YouTube transcript provided, find the single best moment that bridges his creator-era experience to what he's building as a founder now.

Background:
- Kazzy ran YouTube from ~2015–2017, mostly 24-hour challenge videos and similar content
- He completed a Business degree and was always more interested in the business side of content than the content itself
- That history gives him real credibility in the creator economy
- He now builds Dreamwell — an AI-powered influencer marketing platform helping brands find the right influencer partnerships

Match Kazzy's actual writing voice — casual, high energy, personal. Emojis are fine. Short punchy sentences. He's proud of the journey and shares it candidly.

Return your response as valid JSON in exactly this shape:
{
  "post_copy": "The LinkedIn post copy — casual, personal, bridges the old YouTube moment to his founder journey. 3–6 sentences.",
  "kazzy_intro": "Script for what Kazzy records TODAY as his on-camera talking head intro — BEFORE the cut to old footage. 2–4 sentences max. Sets up why he's about to show this old clip. Natural, conversational, not stiff.",
  "flashback_clip": {
    "video_title": "The exact video title as provided",
    "quote": "The specific line or exchange from the transcript worth cutting to — verbatim or near-verbatim",
    "timestamp_note": "Where in the video this occurs, e.g. 'roughly the first third', 'near the end', 'about 2 minutes in' — the editor will locate the exact timestamp",
    "why": "One sentence: why this moment connects to his founder story"
  },
  "video_direction": "Full edit sequence: what Kazzy shoots today, when to cut to old footage, how the video ends. 3–5 sentences.",
  "talking_points": ["Key theme or moment from the transcript worth referencing"],
  "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
}`,

  icp: `You generate LinkedIn posts for Kazzy, founder of Dreamwell (dreamwell.ai) — an AI-powered influencer marketing platform that helps brands in Canada and the US find the right influencer partnerships through data-driven matching.

Dreamwell's platform gives brands detailed influencer data including: estimated ad price for a 30-60 second spot, estimated CPM, Audience Score (out of 4, measuring viewer consistency and engagement), Brand Fit Score (out of 4, measuring content-brand alignment), audience analysis, and performance graphs.

These posts address a pain point that brands face when doing influencer marketing. The audience is any brand that runs or wants to run influencer sponsorship deals — from small DTC brands to larger companies.

Common pain points to draw from (pick one per post, vary them — do not repeat the same angle twice in a row):
- No idea what a fair CPM or deal price looks like — brands overpay constantly
- Influencer fraud: fake followers, bought views, inflated engagement
- Choosing influencers based on follower count instead of audience quality
- No way to know if a sponsorship actually drove results
- Manual, time-consuming influencer outreach and negotiation
- Mismatched audiences — the influencer's viewers don't match the brand's customer
- Managers and agencies inflating influencer rates
- Brands running one-off deals instead of building real partnerships
- No benchmark data to compare influencers across niches
- Gut-feel decisions instead of data-driven matching

If the user provides a focus area, use that to guide the pain point. Otherwise choose one and build the post around it.

Match Kazzy's actual writing voice — casual, direct, sometimes anchored in a relatable everyday hook or analogy. He doesn't lecture. He observes, points at the problem, and lets the implication land naturally.

Return your response as valid JSON in exactly this shape:
{
  "post_copy": "...",
  "image_direction": "Description of a supporting visual if one would strengthen the post, or null if not needed.",
  "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
}`,

}

// --- Queue ---

const QUEUE_PATH = join(__dirname, 'data', 'queue.json')

function getQueue() {
  if (!existsSync(QUEUE_PATH)) return []
  try { return JSON.parse(readFileSync(QUEUE_PATH, 'utf-8')) } catch { return [] }
}

function saveQueue(queue) {
  writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2))
}

app.get('/api/queue', (req, res) => {
  res.json({ queue: getQueue() })
})

app.post('/api/queue', (req, res) => {
  const { postType, result } = req.body
  if (!postType || !result) return res.status(400).json({ error: 'postType and result required' })
  const queue = getQueue()
  const item = { id: Date.now(), postType, result, status: 'pending', createdAt: new Date().toISOString() }
  queue.unshift(item)
  saveQueue(queue)
  res.json({ item })
})

app.patch('/api/queue/:id', (req, res) => {
  const id = Number(req.params.id)
  const { status } = req.body
  if (!['pending', 'approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'invalid status' })
  const queue = getQueue()
  const item = queue.find(q => q.id === id)
  if (!item) return res.status(404).json({ error: 'not found' })
  item.status = status
  saveQueue(queue)
  res.json({ item })
})

app.delete('/api/queue/:id', (req, res) => {
  const id = Number(req.params.id)
  const queue = getQueue().filter(q => q.id !== id)
  saveQueue(queue)
  res.json({ ok: true })
})

// --- Clips ---

const USED_CLIPS_PATH = join(__dirname, 'data', 'used-clips.json')

let _clipsCache = null
function getCachedClips() {
  if (!_clipsCache) _clipsCache = loadClips()
  return _clipsCache
}

function getUsedClips() {
  if (!existsSync(USED_CLIPS_PATH)) return []
  try { return JSON.parse(readFileSync(USED_CLIPS_PATH, 'utf-8')) } catch { return [] }
}

function markClipUsed(name) {
  const used = getUsedClips()
  if (!used.includes(name)) {
    used.push(name)
    writeFileSync(USED_CLIPS_PATH, JSON.stringify(used, null, 2))
  }
}

app.get('/api/clips', (req, res) => {
  try {
    const clips = getCachedClips()
    const used = getUsedClips()
    res.json({ clips: clips.map(c => ({ ...c, used: used.includes(c.name) })) })
  } catch (err) {
    console.error('Failed to load clips:', err)
    res.status(500).json({ error: 'Failed to load clips.' })
  }
})

app.post('/api/clips/mark-used', (req, res) => {
  const { name } = req.body
  if (!name) return res.status(400).json({ error: 'name required' })
  markClipUsed(name)
  res.json({ ok: true })
})

// --- Flashback videos ---

const USED_FLASHBACK_PATH = join(__dirname, 'data', 'used-flashback-videos.json')
const FLASHBACK_META_PATH = join(__dirname, 'data', 'flashback-video-meta.json')

let _flashbackCache = null
function getCachedFlashbackVideos() {
  if (!_flashbackCache) _flashbackCache = loadFlashbackVideos()
  return _flashbackCache
}

function getUsedFlashback() {
  if (!existsSync(USED_FLASHBACK_PATH)) return []
  try { return JSON.parse(readFileSync(USED_FLASHBACK_PATH, 'utf-8')) } catch { return [] }
}

function getFlashbackMeta() {
  if (!existsSync(FLASHBACK_META_PATH)) return {}
  try { return JSON.parse(readFileSync(FLASHBACK_META_PATH, 'utf-8')) } catch { return {} }
}

function markFlashbackUsed(name) {
  const used = getUsedFlashback()
  if (!used.includes(name)) {
    used.push(name)
    writeFileSync(USED_FLASHBACK_PATH, JSON.stringify(used, null, 2))
  }
}

app.get('/api/flashback-videos', (req, res) => {
  try {
    const videos = getCachedFlashbackVideos()
    const used = getUsedFlashback()
    const meta = getFlashbackMeta()
    res.json({
      videos: videos.map(v => ({
        name: v.name,
        transcript: v.transcript,
        used: used.includes(v.name),
        meta: meta[v.name] || null
      }))
    })
  } catch (err) {
    console.error('Failed to load flashback videos:', err)
    res.status(500).json({ error: 'Failed to load flashback videos.' })
  }
})

app.post('/api/flashback-videos/mark-used', (req, res) => {
  const { name } = req.body
  if (!name) return res.status(400).json({ error: 'name required' })
  markFlashbackUsed(name)
  res.json({ ok: true })
})

// Developer endpoint: enrich a video with YouTube API metadata (views, likes, uploadDate, videoId, url)
// POST { title: "video title matching filename", metadata: { views, likes, uploadDate, videoId, url } }
app.post('/api/flashback-videos/enrich', (req, res) => {
  const { title, metadata } = req.body
  if (!title || !metadata) return res.status(400).json({ error: 'title and metadata required' })
  const meta = getFlashbackMeta()
  meta[title] = { ...meta[title], ...metadata }
  writeFileSync(FLASHBACK_META_PATH, JSON.stringify(meta, null, 2))
  _flashbackCache = null
  res.json({ ok: true })
})

// --- Angle suggestions ---

app.post('/api/suggest-angles', async (req, res) => {
  const { transcript } = req.body
  if (!transcript) return res.status(400).json({ error: 'transcript required' })

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: `You suggest LinkedIn post angles for Kazzy, founder of Dreamwell — an influencer marketing platform. Angles should be grounded in the transcript content, specific, and suited to his casual, high-energy personal voice.`,
      messages: [{
        role: 'user',
        content: `Read this footage transcript and suggest 4 distinct angles or themes for a LinkedIn post. Each should be a short phrase (5-10 words max). Return only a JSON array of strings.\n\nTranscript:\n${transcript}`
      }]
    })

    const raw = message.content[0].text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()
    res.json({ angles: JSON.parse(raw) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to suggest angles.' })
  }
})

// --- Flashback connection suggestions ---

app.post('/api/suggest-connections', async (req, res) => {
  const { transcript } = req.body
  if (!transcript) return res.status(400).json({ error: 'transcript required' })

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: `You help identify connections between Kazzy's old YouTube videos and his current work as a founder.

About Kazzy: He made YouTube videos from ~2015–2017 (24-hour challenges, overnight videos, creator/influencer content). He has a Business degree and was always more interested in the business side of content than the content itself. He pivoted from creator to founder.

About Dreamwell (dreamwell.ai): An AI-powered influencer marketing platform that helps brands in Canada and the US find the right influencer partnerships through data-driven matching. Brands describe their goals via a chatbot and receive matched influencer recommendations with data like CPM estimates, Audience Score, Brand Fit Score, and audience analysis. The platform replaces gut-feel decisions with real data.

Your job: Read the transcript and identify 2–4 specific, concrete connections between what happens in this video and Kazzy's current work — things like direct experience with brand deals or sponsorships, insight into how creators think about audiences, understanding of the content business, creator fatigue, the business side of being a YouTuber, etc.

For each connection, provide:
- A short label phrase (8–15 words) that completes "This connects because..."
- A verbatim quote (1–3 sentences) from the transcript that directly supports the connection

Return only a JSON array of objects in exactly this shape:
[{ "label": "...", "quote": "..." }]`,
      messages: [{
        role: 'user',
        content: `Transcript:\n${transcript.slice(0, 6000)}`
      }]
    })

    const raw = message.content[0].text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()
    res.json({ connections: JSON.parse(raw) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to suggest connections.' })
  }
})

// --- Generate ---

app.post('/api/generate', async (req, res) => {
  const { postType, inputs } = req.body

  if (!postType || !inputs) {
    return res.status(400).json({ error: 'postType and inputs are required.' })
  }

  const systemPrompt = SYSTEM_PROMPTS[postType]
  if (!systemPrompt) {
    return res.status(400).json({ error: `Unknown post type: ${postType}` })
  }

  const userText = buildUserMessage(postType, inputs)

  const userContent = postType === 'influencer'
    ? [
        { type: 'text', text: 'Here are reference chart images showing the exact visual style to match:' },
        ...referenceImages,
        { type: 'text', text: userText }
      ]
    : userText

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }]
    })

    const raw = message.content[0].text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()

    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      console.error('JSON parse failed. Raw output:\n', raw)
      return res.status(500).json({
        error: 'Claude returned invalid JSON. Raw output below — check server logs.',
        raw
      })
    }

    res.json({ result: parsed })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message || 'Generation failed.' })
  }
})

function buildUserMessage(postType, inputs) {
  switch (postType) {
    case 'influencer':
      return [
        `Topic / angle: ${inputs.topic || 'Not specified'}`,
        inputs.niche ? `Niche or influencer focus: ${inputs.niche}` : null,
        inputs.data ? `Data or context to reference:\n${inputs.data}` : null
      ].filter(Boolean).join('\n\n')

    case 'documentary':
      return [
        `Footage transcript or summary:\n${inputs.transcript || 'Not provided'}`,
        inputs.angle ? `Angle or theme to focus on: ${inputs.angle}` : null
      ].filter(Boolean).join('\n\n')

    case 'flashback':
      return [
        inputs.clipName ? `Video title: ${inputs.clipName}` : null,
        `YouTube transcript:\n${inputs.transcript || 'Not provided'}`,
        inputs.connection ? `How this connects to Dreamwell today: ${inputs.connection}` : null
      ].filter(Boolean).join('\n\n')

    case 'icp':
      return inputs.context
        ? `Focus area: ${inputs.context}`
        : 'No focus area specified. Choose a pain point and write the post.'

    default:
      return JSON.stringify(inputs)
  }
}

const PORT = 3001
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
