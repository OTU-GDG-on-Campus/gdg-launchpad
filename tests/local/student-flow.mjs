// Opt-in end-to-end check of the student journey against local Supabase and Mailpit: register,
// reject Gmail, submit, coordinator approval, public visibility, and an upvote from a second student.

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createClient } from '@supabase/supabase-js'
import { createServer } from 'vite'

const raw = execFileSync(
  process.execPath,
  ['node_modules/supabase/dist/supabase.js', 'status', '-o', 'json'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
)
const config = JSON.parse(raw.slice(raw.indexOf('{')))
assert.equal(
  config.API_URL,
  'http://127.0.0.1:54321',
  'This test must never run against a hosted project',
)
const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(config.API_URL),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(config.ANON_KEY),
  },
})
const api = await server.ssrLoadModule('/src/lib/api/client.ts')
const { supabase } = await server.ssrLoadModule('/src/lib/supabase/client.ts')
const { emptyOnboarding } = await server.ssrLoadModule('/src/lib/onboarding.ts')
const visitor = createClient(config.API_URL, config.ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const run = Date.now()

async function signInWithCode(email, mode) {
  const sentAfter = Date.now() - 1000
  await api.sendEmailCode(email, mode)
  for (let attempt = 0; attempt < 25; attempt++) {
    const inbox = await fetch(
      `${config.MAILPIT_URL}/api/v1/search?query=${encodeURIComponent('to:' + email)}`,
    ).then((response) => response.json())
    const latest = inbox.messages?.find((message) => Date.parse(message.Created) >= sentAfter)
    if (latest) {
      const message = await fetch(`${config.MAILPIT_URL}/api/v1/message/${latest.ID}`).then(
        (response) => response.json(),
      )
      const code = (message.Text || message.HTML).match(/\b\d{6}\b/)?.[0]
      if (code) return api.verifyEmailCode(email, code)
    }
    await new Promise((resolve) => setTimeout(resolve, 400))
  }
  throw new Error(`Mailpit never received a code for ${email}`)
}

async function registerStudent(email, firstName) {
  await signInWithCode(email, 'register')
  await api.publishDeveloperProfile(
    {
      ...emptyOnboarding(),
      firstName,
      lastName: 'Tester',
      displayName: `${firstName} Tester`,
      program: 'Computer Science',
      studyYear: 'Year 2',
    },
    0,
  )
  assert.ok((await api.getCurrentUser()).registeredAt, `${email} finishes registration`)
}

// The privilege guard blocks every role change from the API, so promotion mirrors supabase/seed.sql.
function promoteToAdmin(id) {
  assert.match(id, /^[0-9a-f-]{36}$/)
  const sql = `alter table public.profiles disable trigger guard_profile_privileges;
    update public.profiles set role = 'admin' where id = '${id}';
    alter table public.profiles enable trigger guard_profile_privileges;`
  execFileSync('docker', ['exec', 'supabase_db_gdg-launchpad', 'psql', '-U', 'postgres', '-c', sql])
}

async function publicProject(id) {
  const { data, error } = await visitor.from('projects').select('id, upvote_count').eq('id', id)
  assert.equal(error, null)
  return data[0] ?? null
}

try {
  await assert.rejects(api.sendEmailCode('someone@gmail.com', 'register'), /Ontario Tech/)
  const gmail = await visitor.auth.signInWithOtp({ email: `flow-${run}@gmail.com` })
  assert.ok(
    gmail.error,
    'the server rejects a Gmail sign-up even when the browser check is skipped',
  )

  await registerStudent(`flow-author-${run}@ontariotechu.net`, 'Author')
  const project = await api.submitProject({
    title: `Flow Test ${run}`,
    summary: 'A project submitted by the end-to-end student flow test.',
    description: 'Checks that submission, review, and publishing work together.',
    category: 'Web App',
    tags: ['TypeScript'],
    repoUrl: 'https://github.com/OTU-GDG-on-Campus/gdg-launchpad',
    liveUrl: null,
    openToContributions: false,
  })
  assert.equal(project.status, 'pending')
  assert.equal(await publicProject(project.id), null, 'pending projects stay off the public feed')
  await api.signOutUser()

  await registerStudent(`flow-coordinator-${run}@ontariotechu.ca`, 'Coordinator')
  promoteToAdmin((await api.getCurrentUser()).id)
  await api.signOutUser()
  await signInWithCode(`flow-coordinator-${run}@ontariotechu.ca`, 'login')
  assert.equal((await api.getCurrentUser()).role, 'admin')
  assert.ok((await api.listPendingProjects()).some((item) => item.id === project.id))
  await api.reviewProject(project.id, 'approved')
  await api.signOutUser()
  assert.ok(await publicProject(project.id), 'approved projects appear publicly')
  const listed = await api.listProjects({ search: `Flow Test ${run}` })
  assert.equal(listed.totalCount, 1, 'the approved project shows up in discovery')

  await registerStudent(`flow-voter-${run}@ontariotechu.ca`, 'Voter')
  const upvoted = await api.toggleUpvote(project.id)
  assert.equal(upvoted.viewerHasUpvoted, true)
  assert.equal(upvoted.upvoteCount, 1)
  assert.equal((await publicProject(project.id)).upvote_count, 1)
  await api.signOutUser()

  console.log(
    'PASS: OTU registration, Gmail rejection, submission, coordinator approval, public listing, and upvote from a second student',
  )
} finally {
  await supabase.auth.stopAutoRefresh()
  await server.close()
}
