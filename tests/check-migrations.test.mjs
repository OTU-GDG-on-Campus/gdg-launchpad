// Tests for the migration data guard, which keeps test data out of production.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const guard = await import(pathToFileURL(join(process.cwd(), 'scripts', 'check-migrations.mjs')))

test('a top level insert into a data table is flagged', () => {
  assert.deepEqual(guard.findSeedData("insert into public.projects (slug) values ('x');"), [
    'projects',
  ])
  assert.deepEqual(guard.findSeedData("INSERT INTO auth.users (id) VALUES ('1');"), ['auth.users'])
  assert.deepEqual(guard.findSeedData('insert into profiles (id) values (1);'), ['profiles'])
})

test('copying existing rows is a data migration, not seed data', () => {
  const copy = `insert into public.profile_links (user_id, platform)
    select id, 'github' from public.profiles where github_url is not null;`
  assert.deepEqual(guard.findSeedData(copy), [])
  assert.deepEqual(guard.findSeedData("insert into public.profiles (id) values ('1');"), [
    'profiles',
  ])
})

test('inserts inside function bodies are ignored', () => {
  const sql = `create function f() returns trigger language plpgsql as $$
    begin insert into public.profiles (id) values (new.id); return new; end $$;`
  assert.deepEqual(guard.findSeedData(sql), [])
  const tagged = `create function g() returns void language plpgsql as $fn$
    begin insert into public.projects (slug) values ('x'); end $fn$;`
  assert.deepEqual(guard.findSeedData(tagged), [])
})

test('comments and configuration inserts are ignored', () => {
  assert.deepEqual(guard.findSeedData('-- insert into public.projects is for the seed only'), [])
  assert.deepEqual(guard.findSeedData('/* insert into public.comments */ select 1;'), [])
  assert.deepEqual(
    guard.findSeedData("insert into storage.buckets (id, name) values ('covers', 'covers');"),
    [],
  )
})

test('similar table names are not confused', () => {
  assert.deepEqual(guard.findSeedData('insert into public.project_covers_log (id) values (1);'), [])
  assert.deepEqual(guard.findSeedData('insert into public.projects_archive (id) values (1);'), [])
})

test('the real migrations contain no data', () => {
  assert.deepEqual(guard.checkMigrations(join(process.cwd(), 'supabase', 'migrations')), [])
})
