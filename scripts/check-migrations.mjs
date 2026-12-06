// Fails when a migration inserts literal rows into a data table, which is how fake people and
// projects would reach the hosted project. Migrations run in production, so fake data belongs in
// supabase/seed.sql, which only ever runs on a local database. Copying existing rows with
// `insert ... select` is a legitimate data migration and is allowed.

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA_TABLES = [
  'auth.users',
  'profiles',
  'projects',
  'project_contributors',
  'upvotes',
  'comments',
  'sprints',
  'bookmarks',
  'featured_projects',
  'profile_links',
]

function withoutNoise(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/\$([A-Za-z_]*)\$[\s\S]*?\$\1\$/g, ' ')
}

/** Returns the data tables a script gives literal rows, ignoring comments and function bodies. */
export function findSeedData(sql) {
  const cleaned = withoutNoise(sql)
  return DATA_TABLES.filter((table) => {
    const name = table.includes('.') ? table.replace('.', '\\.') : `(?:public\\.)?${table}`
    const statements = cleaned.matchAll(
      new RegExp(`insert\\s+into\\s+${name}(?![\\w.])[^;]*`, 'gi'),
    )
    return [...statements].some(([statement]) => /\bvalues\b/i.test(statement))
  })
}

export function checkMigrations(directory) {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, tables: findSeedData(readFileSync(join(directory, file), 'utf8')) }))
    .filter((result) => result.tables.length > 0)
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = checkMigrations(join(root, 'supabase', 'migrations'))
  if (problems.length > 0) {
    for (const { file, tables } of problems) {
      console.error(`${file} inserts into ${tables.join(', ')}. Move it to supabase/seed.sql.`)
    }
    console.error('Migrations must not contain data, because they run on production.')
    process.exit(1)
  }
  console.log('Migrations contain no seed or test data.')
}
