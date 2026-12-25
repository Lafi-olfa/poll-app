import 'dotenv/config'
import http, { type IncomingMessage, type ServerResponse } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MongoClient, type Collection } from 'mongodb'
import { WebSocket, WebSocketServer } from 'ws'
import type { Poll } from './src/types.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const port = Number(process.env.PORT) || 3001
const databaseName = process.env.MONGODB_DB || 'tiebreak'
const buildDirectory = path.join(__dirname, 'dist')
const mongoUri = process.env.MONGODB_URI
let pollsCollection: Collection<PollDocument>
let profilesCollection: Collection<ProfileDocument>
let currentPolls: Poll[] = []
let writeQueue: Promise<void> = Promise.resolve()

interface PollDocument extends Poll { _id: string }
interface ProfileDocument { _id: string; name: string; email: string; avatarSeed: string; updatedAt: Date }
interface PollsBody { polls?: Poll[] }
interface ProfileBody { userId?: string; name?: string; email?: string; avatarSeed?: string }

function sendJson(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(JSON.stringify(payload))
}

function readJsonBody<T>(request: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    let body = ''
    request.on('data', (chunk: Buffer) => {
      body += chunk.toString()
      if (body.length > 1_000_000) {
        reject(new Error('Request body is too large.'))
        request.destroy()
      }
    })
    request.on('end', () => {
      try { resolve(JSON.parse(body || '{}') as T) } catch { reject(new Error('Request body must be valid JSON.')) }
    })
    request.on('error', reject)
  })
}

function broadcastPolls(): void {
  const update = JSON.stringify({ type: 'polls:update', polls: currentPolls })
  for (const client of webSockets.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(update)
  }
}

function persistPolls(polls: Poll[]): Promise<void> {
  writeQueue = writeQueue.catch(() => {}).then(async () => {
    const ids = polls.map((poll) => poll.id)
    if (polls.length) {
      await pollsCollection.bulkWrite(polls.map((poll) => ({
        updateOne: {
          filter: { _id: poll.id },
          update: { $set: { ...poll, _id: poll.id } },
          upsert: true,
        },
      })), { ordered: true })
    }
    await pollsCollection.deleteMany(ids.length ? { _id: { $nin: ids } } : {})
    currentPolls = polls
    broadcastPolls()
  })
  return writeQueue
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)

  if (requestUrl.pathname === '/health') {
    sendJson(response, 200, { status: 'ok', database: 'mongodb', realtime: true })
    return
  }

  if (requestUrl.pathname === '/api/polls' && request.method === 'GET') {
    try {
      const polls = await pollsCollection.find({}).toArray()
      currentPolls = polls.map(({ _id, ...poll }) => ({ ...poll, id: poll.id || _id }))
      sendJson(response, 200, { polls: currentPolls })
    } catch (error) {
      console.error('Failed to load polls:', error)
      sendJson(response, 500, { error: 'Could not load polls from MongoDB.' })
    }
    return
  }

  if (requestUrl.pathname === '/api/polls' && request.method === 'PUT') {
    try {
      const body = await readJsonBody<PollsBody>(request)
      if (!Array.isArray(body.polls) || body.polls.some((poll) => !poll || typeof poll.id !== 'string' || !Array.isArray(poll.options))) {
        sendJson(response, 400, { error: 'Polls must be an array of valid poll records.' })
        return
      }
      await persistPolls(body.polls)
      sendJson(response, 200, { saved: body.polls.length })
    } catch (error) {
      console.error('Failed to save polls:', error)
      sendJson(response, 500, { error: 'Could not save polls to MongoDB.' })
    }
    return
  }

  if (requestUrl.pathname === '/api/profile' && request.method === 'GET') {
    const userId = requestUrl.searchParams.get('userId')
    if (!userId) {
      sendJson(response, 400, { error: 'A userId is required.' })
      return
    }
    try {
      const profile = await profilesCollection.findOne({ _id: userId })
      sendJson(response, 200, { profile: profile ? { name: profile.name, email: profile.email, avatarSeed: profile.avatarSeed, guest: false } : null })
    } catch (error) {
      console.error('Failed to load profile:', error)
      sendJson(response, 500, { error: 'Could not load profile from MongoDB.' })
    }
    return
  }

  if (requestUrl.pathname === '/api/profile' && request.method === 'DELETE') {
    const userId = requestUrl.searchParams.get('userId')
    if (!userId) {
      sendJson(response, 400, { error: 'A userId is required.' })
      return
    }
    try {
      await profilesCollection.deleteOne({ _id: userId })
      sendJson(response, 200, { signedOut: true })
    } catch (error) {
      console.error('Failed to remove profile:', error)
      sendJson(response, 500, { error: 'Could not remove profile from MongoDB.' })
    }
    return
  }

  if (requestUrl.pathname === '/api/profile' && request.method === 'PUT') {
    try {
      const body = await readJsonBody<ProfileBody>(request)
      if (typeof body.userId !== 'string' || !body.userId || typeof body.name !== 'string' || typeof body.email !== 'string') {
        sendJson(response, 400, { error: 'Profile requires userId, name, and email.' })
        return
      }
      const profile = {
        name: body.name.trim().slice(0, 32),
        email: body.email.trim().slice(0, 254),
        avatarSeed: String(body.avatarSeed || 'Jules').slice(0, 40),
        updatedAt: new Date(),
      }
      await profilesCollection.updateOne({ _id: body.userId }, { $set: profile }, { upsert: true })
      sendJson(response, 200, { profile: { ...profile, guest: false } })
    } catch (error) {
      console.error('Failed to save profile:', error)
      sendJson(response, 500, { error: 'Could not save profile to MongoDB.' })
    }
    return
  }

  if (requestUrl.pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'API route not found.' })
    return
  }

  const requestedPath = decodeURIComponent(requestUrl.pathname)
  const safePath = path.normalize(requestedPath).replace(/^([/\\]|\.\.(?:[/\\]|$))+/, '')
  const requestedFile = path.join(buildDirectory, safePath || 'index.html')
  const filePath = requestedFile.startsWith(buildDirectory) ? requestedFile : path.join(buildDirectory, 'index.html')
  const finalPath = fs.existsSync(filePath) && fs.statSync(filePath).isFile() ? filePath : path.join(buildDirectory, 'index.html')

  fs.readFile(finalPath, (error, content) => {
    if (error) {
      response.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' })
      response.end('Build the frontend with npm run build before starting the production server.')
      return
    }
    const extension = path.extname(finalPath)
    const contentType = ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' } as Record<string, string>)[extension] || 'application/octet-stream'
    response.writeHead(200, { 'content-type': contentType, 'cache-control': extension === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' })
    response.end(content)
  })
})

const webSockets = new WebSocketServer({ server, path: '/ws' })

webSockets.on('connection', (socket) => {
  socket.send(JSON.stringify({ type: 'polls:update', polls: currentPolls }))

  socket.on('message', (rawMessage) => {
    try {
      const message = JSON.parse(rawMessage.toString()) as { type?: string; polls?: Poll[] }
      if (message.type === 'polls:update' && Array.isArray(message.polls)) {
        persistPolls(message.polls).catch((error: unknown) => {
          console.error('WebSocket poll persistence failed:', error)
          socket.send(JSON.stringify({ type: 'error', message: 'Could not save poll data to MongoDB.' }))
        })
      }
    } catch {
      socket.send(JSON.stringify({ type: 'error', message: 'Invalid update payload.' }))
    }
  })
})

async function start(): Promise<void> {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env and add your MongoDB connection string.')
  }
  const client = new MongoClient(mongoUri)
  await client.connect()
  const database = client.db(databaseName)
  pollsCollection = database.collection<PollDocument>('polls')
  profilesCollection = database.collection<ProfileDocument>('profiles')
  await pollsCollection.createIndex({ createdAt: -1 })
  currentPolls = (await pollsCollection.find({}).toArray()).map(({ _id, ...poll }) => ({ ...poll, id: poll.id || _id }))
  server.listen(port, '0.0.0.0', () => {
    console.log(`tieBreak server connected to MongoDB database "${databaseName}" on port ${port}`)
  })

  const close = async (): Promise<void> => {
    server.close()
    webSockets.close()
    await client.close()
  }
  process.on('SIGINT', () => { void close() })
  process.on('SIGTERM', () => { void close() })
}

start().catch((error: unknown) => {
  console.error(`Could not start tieBreak: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
