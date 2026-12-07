// Cover image rule tests, using Vite transforms and Node's built-in runner.

import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { createServer } from 'vite'

const storage = new Map()
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
  clear: () => storage.clear(),
}
const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': '""',
    'import.meta.env.VITE_SUPABASE_ANON_KEY': '""',
  },
})
const api = await server.ssrLoadModule('/src/lib/api/client.ts')
const cover = await server.ssrLoadModule('/src/lib/projects/cover.ts')

const MB = 1024 * 1024
const image = (type, size) => ({ type, size })

beforeEach(() => storage.clear())
after(async () => {
  await server.close()
})

test('JPEG, PNG, and WebP covers are accepted', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
    assert.doesNotThrow(() => cover.validateCoverImage(image(type, 1024)))
  }
})

test('other file types are refused', () => {
  for (const type of ['image/gif', 'image/svg+xml', 'application/pdf', 'text/html', '']) {
    assert.throws(() => cover.validateCoverImage(image(type, 1024)), /JPEG, PNG, or WebP/)
  }
})

test('the 5 MB limit is exact', () => {
  assert.doesNotThrow(() => cover.validateCoverImage(image('image/png', 5 * MB)))
  assert.throws(() => cover.validateCoverImage(image('image/png', 5 * MB + 1)), /smaller than 5 MB/)
  assert.throws(() => cover.validateCoverImage(image('image/png', 0)), /empty/)
})

test('the stored extension follows the file type', () => {
  assert.equal(cover.coverExtension('image/jpeg'), 'jpg')
  assert.equal(cover.coverExtension('image/png'), 'png')
  assert.equal(cover.coverExtension('image/webp'), 'webp')
  assert.equal(cover.coverExtension('image/gif'), null)
})

test('an unusable file is refused before any upload is attempted', async () => {
  await api.signInDemo()
  const gif = new File([new Uint8Array(10)], 'cover.gif', { type: 'image/gif' })
  await assert.rejects(() => api.uploadProjectCover(gif), /JPEG, PNG, or WebP/)
})

test('demo mode cannot store files and says so plainly', async () => {
  await api.signInDemo()
  const png = new File([new Uint8Array(10)], 'cover.png', { type: 'image/png' })
  await assert.rejects(() => api.uploadProjectCover(png), /configured backend/)
})

test('a demo submission works with no cover image', async () => {
  await api.signInDemo()
  const project = await api.submitProject({
    title: 'No Cover Project',
    summary: 'A project submitted without any image.',
    description: '',
    category: 'Other',
    tags: [],
    repoUrl: null,
    liveUrl: null,
    openToContributions: false,
    coverImagePath: null,
  })
  assert.equal(project.status, 'pending')
  assert.equal(project.coverImageUrl, null)
})
