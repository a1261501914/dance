import express, { type Request, type Response } from 'express'
import cors from 'cors'
import fs from 'fs/promises'
import fsSync from 'fs'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const dataFile = path.join(__dirname, 'data', 'sessions.json')
const projectRoot = path.resolve(__dirname, '..')
const distDir = path.join(projectRoot, 'dist')
const distIndexFile = path.join(distDir, 'index.html')

interface SessionRecord {
  id: string
  genre: 'classical' | 'jazz' | 'pop'
  seed: string
  personaTitle: string
  personaSubtitle: string
  avgEnergy: number
  avgAmplitude: number
  rhythmStability: number
  dominantMovement: string
  tempo: number
  layers: string[]
  movementStyle: string
  coverPose: Record<string, { x: number; y: number; z: number; visibility: number }>
  posterImage?: string
  createdAt: string
}

const app = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

async function ensureFile() {
  await fs.mkdir(path.dirname(dataFile), { recursive: true })
  try {
    await fs.access(dataFile)
  } catch {
    await fs.writeFile(dataFile, '[]', 'utf8')
  }
}

async function readSessions() {
  await ensureFile()
  const raw = await fs.readFile(dataFile, 'utf8')
  return JSON.parse(raw) as SessionRecord[]
}

async function writeSessions(sessions: SessionRecord[]) {
  await ensureFile()
  await fs.writeFile(dataFile, JSON.stringify(sessions, null, 2), 'utf8')
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ success: true, message: 'ok' })
})

app.post('/api/sessions', async (req: Request, res: Response) => {
  const sessions = await readSessions()
  const record: SessionRecord = {
    ...(req.body as Omit<SessionRecord, 'createdAt'>),
    createdAt: new Date().toISOString(),
  }
  sessions.unshift(record)
  await writeSessions(sessions)
  res.json(record)
})

app.get('/api/sessions/:id', async (req: Request, res: Response) => {
  const sessions = await readSessions()
  const record = sessions.find((item) => item.id === req.params.id)
  if (!record) {
    res.status(404).json({ success: false, error: 'Session not found' })
    return
  }
  res.json(record)
})

app.put('/api/sessions/:id/poster', async (req: Request, res: Response) => {
  const sessions = await readSessions()
  const index = sessions.findIndex((item) => item.id === req.params.id)
  if (index === -1) {
    res.status(404).json({ success: false, error: 'Session not found' })
    return
  }
  sessions[index] = { ...sessions[index], posterImage: req.body.posterImage ?? '' }
  await writeSessions(sessions)
  res.json(sessions[index])
})

if (fsSync.existsSync(distDir) && fsSync.existsSync(distIndexFile)) {
  app.use(express.static(distDir))

  app.get('*', (req: Request, res: Response, next) => {
    if (req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(distIndexFile)
  })
}

app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'API not found' })
})

export default app
