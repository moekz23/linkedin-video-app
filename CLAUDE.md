# Dreamwell LinkedIn Content Pipeline

## Project Overview

This is an internal tool for **Dreamwell** (dreamwell.ai) to generate LinkedIn content. It produces post copy, video concepts, and image direction for the founder's LinkedIn presence. The goal is to reduce manual work while keeping output on-brand and publishable with minimal editing.

Posts are reviewed before publishing, likely via Slack or Notion (integration TBD).

**Dreamwell** is an AI-powered influencer marketing platform that helps brands find the right influencer partnerships through data-driven matching. Brands log in, describe their goals via a chatbot, and receive matched influencer recommendations. Each influencer profile includes:
- Estimated ad price for a 30-60 second spot
- Estimated CPM
- Audience Score (out of 4) — measures viewer consistency, loyal views, and audience engagement
- Brand Fit Score (out of 4) — measures how well a channel's content matches the brand
- Audience analysis radar chart (demographics and engagement patterns)
- Performance graph and recent video data

Geographic focus: Canada and the US.

**Founderland** (founderland.ai) — a related site showcasing modern founders and startups. Has articles and a browsable founder directory. Built for organic SEO. Not the focus of this tool but part of the broader brand context.

---

## The Founder

**Kazzy** — founder and face of Dreamwell's LinkedIn presence.

**Background:** Did YouTube from roughly 2015-2017, mainly "24-hour challenge" style videos following a popular trend at the time. Completed a degree in Business. Always more interested in the business side of content than the content itself, which led to the pivot from creator to founder. That history gives him genuine credibility in the creator economy.

**His actual writing voice (from real posts):**
- Casual, high energy, personal
- Ties everyday observations or experiences to a business point ("$16.99 OJ got me thinking...")
- Uses caps for emphasis, emojis naturally and often
- Name-drops team members, investors, and collaborators authentically -- not as bragging, just how he writes
- Short punchy sentences mixed with longer storytelling ones
- Humor and self-awareness throughout
- Proud of the startup journey; shares milestones, wins, and moments candidly
- Toronto/Canadian roots but global-facing

**Voice examples (real posts):**
- "You know what's worse than being ripped off on orange juice? RIPPED OFF BY INFLUENCERS AND MANAGERS."
- "Arihan Sharma won. Not just our hackathon — 20+ others too...cracked as humanly possible."
- "Building a company is less about strategy and more about surrounding yourself with people who are as crazy as you are."

---

## Four Content Types

### 1. Influencer Marketing Posts
- **Format:** Photo/image posts (not video)
- **Source:** Live data pulled from RapidAPI and/or IQfluence
- **Scope:** Flexible -- can be about a specific influencer, a niche, a group, a trend, or anything influencer-marketing related
- **Tone:** More editorial than Kazzy's personal posts. Closer to the Peter Walker @ Carta style.
- **Visual reference:** Peter Walker @ Carta on LinkedIn. Posts are anchored by one clean, data-rich chart or table. The image carries the post. Copy is short (2-5 sentences), sets up a specific angle or tension, then lets the visual do the work. Conversational and opinionated, not neutral. Numbers used directly in text when they are the punchline.
- **For Dreamwell:** Equivalent visuals could be CPM benchmarks by niche, engagement rate trends, brand deal market data, influencer tier comparisons, audience score distributions, etc.

### 2. Documentary Style Videos
- **Format:** Video
- **Source:** Existing candid footage -- startup journey content, random conversations, meetings, behind-the-scenes moments
- **Tone:** Kazzy's personal voice. These are authentic, unscripted moments.
- **Approach:** Transcribe or summarize footage first, then generate post copy and video framing. Direct upload of long video files may exceed token limits.

### 3. Flashback Posts
- **Format:** Video
- **Source:** Kazzy's old YouTube videos (24-hour challenge era, ~2015-2017), downloaded and transcribed via Otter.ai
- **Tone:** Personal and reflective. Bridges who Kazzy was as a creator to who he is now as a founder.
- **Approach:** Upload transcripts. Identify moments or themes from the old videos that connect to Dreamwell's current mission or the creator economy. Frame the callback -- what he learned, how it applies now.
- **Status:** YouTube channel access confirmed; download + transcription pipeline still being set up.

### 4. ICP Pain Points
- **Format:** Flexible (video or static -- TBD)
- **Source:** TBD -- awaiting ICP definition
- **ICP:** Not yet defined. Will be updated when confirmed.

---

## Brand Voice

Two modes depending on post type:

### Editorial mode (Influencer Marketing posts)
Based on the Founderland brand guidelines, adapted for Dreamwell. More polished, data-driven, and publishable with minimal edits.

- Smart, clear, observant, slightly punchy. Confident without sounding theatrical.
- Ground the post in a specific angle -- pull the most interesting signal, not just the headline fact
- Use numbers when they are meaningful
- Do not summarize -- frame the story
- Natural LinkedIn rhythm, not rigid copywriting formulas
- Concise paragraphs; do not stack every sentence as its own line

**Avoid in editorial mode:**
- Anything that reads as AI-generated
- Hype language ("game changer," "the future is here," "this is huge")
- Robotic or choppy cadence
- Empty hooks with no payoff
- Generic inspiration talk
- Forced contrarianism
- Em dashes

### Personal mode (Documentary, Flashback, ICP posts)
Match Kazzy's actual voice. Casual, energetic, personal. Emojis are fine. Caps for emphasis is fine. The goal is to sound like him, not like a polished brand account.

### Hashtags
3-5 per post. Relevant and readable. Prefer broad startup/marketing/creator economy tags. Format as plain hashtags (e.g. #influencermarketing, not "hashtag#influencermarketing").

---

## Technical Architecture

### Stack
TBD -- to be chosen during build. Default to a simple, local-first web app.

### API Integrations
- **RapidAPI** -- marketplace hub for various data APIs
- **IQfluence** -- influencer database; search credits for general queries, demographic unlock credits cost more per use
- API keys are placeholders during development. Use environment variables and swap in real keys when available.

### LinkedIn Posting
- Integration desired
- A developer on the team already has a working LinkedIn post pipeline via a CMS-style payload interface -- investigate this before building from scratch
- Fall back to copy-only generation if integration is not yet feasible

### Review Workflow
Posts should go through a review step before publishing. Likely Slack or Notion -- integration approach TBD.

### Output per Post
Each generated post should include:
- Post copy (ready to publish or near-ready)
- Image/video direction notes
- Hashtag suggestions
- Video concept outline (for video post types)

### Frequency
Post mix cadence not yet defined. Approximately one post per day total.

---

## Open Items

- [ ] ICP definition (awaiting input)
- [ ] Post mix cadence per content type
- [ ] Developer's LinkedIn payload setup (need to ask how it's wired)
- [ ] Review workflow -- Slack vs Notion, and how approval triggers posting
- [ ] YouTube download + Otter.ai transcription pipeline
- [ ] RapidAPI and IQfluence API keys
- [ ] LinkedIn developer credentials / app approval status
- [ ] Exact data fields available from IQfluence per influencer
