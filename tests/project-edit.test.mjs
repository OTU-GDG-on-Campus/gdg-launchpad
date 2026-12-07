// Edit-your-own-project tests: form values, demo-mode edits, and refusing other people's projects.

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
const submission = await server.ssrLoadModule('/src/lib/projects/submission.ts')

const details = {
  title: 'First Title',
  summary: 'A summary that is long enough.',
  description: 'Details',
  category: 'Other',
  tags: ['React', 'Supabase'],
  repoUrl: null,
  liveUrl: null,
  openToContributions: false,
  coverImagePath: null,
}

beforeEach(() => storage.clear())
after(async () => {
  await server.close()
})

test('a saved project turns back into form values and validates unchanged', async () => {
  await api.signInDemo()
  const project = await api.submitProject(details)
  const input = submission.projectToInput(project)
  assert.equal(input.tags, 'React, Supabase')
  assert.equal(input.repoUrl, '')
  const result = submission.validateSubmission(input)
  assert.equal(result.ok, true)
  assert.deepEqual(result.value.tags, ['React', 'Supabase'])
})

test('editing your own project saves the changes and keeps it in review', async () => {
  await api.signInDemo()
  const project = await api.submitProject(details)
  const saved = await api.updateProject(project.id, { ...details, title: 'Second Title' })
  assert.equal(saved.title, 'Second Title')
  assert.equal(saved.slug, project.slug)
  assert.equal(saved.status, 'pending')
  const mine = await api.listMyProjects()
  assert.equal(mine.filter((item) => item.id === project.id).length, 1)
  assert.equal(mine.find((item) => item.id === project.id).title, 'Second Title')
})

test('a published or rejected project goes back to pending when edited', async () => {
  await api.signInDemo()
  const project = await api.submitProject(details)
  for (const status of ['approved', 'rejected']) {
    const state = JSON.parse(storage.get([...storage.keys()][0]))
    state.submitted = state.submitted.map((item) => ({ ...item, status }))
    storage.set([...storage.keys()][0], JSON.stringify(state))
    const saved = await api.updateProject(project.id, {
      ...details,
      summary: `Edited as ${status} ok.`,
    })
    assert.equal(saved.status, 'pending')
  }
})

test('sample projects and unknown projects cannot be edited', async () => {
  await api.signInDemo()
  const {
    projects: [sample],
  } = await api.listProjects()
  await assert.rejects(() => api.updateProject(sample.id, details), /cannot be edited/)
  await assert.rejects(() => api.updateProject('missing', details), /cannot be edited/)
})
