// Project form for submitting a new project and for editing one you own, with one optional cover
// image. Both save as pending, so a coordinator reviews the result before it is public.

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PROJECT_CATEGORIES } from '@/config/site'
import {
  isBackendConfigured,
  removeProjectCover,
  submitProject,
  updateProject,
  uploadProjectCover,
} from '@/lib/api/client'
import { COVER_HINT, validateCoverImage } from '@/lib/projects/cover'
import {
  EMPTY_SUBMISSION,
  SUBMISSION_LIMITS,
  projectToInput,
  validateSubmission,
  type SubmissionErrors,
  type SubmissionInput,
} from '@/lib/projects/submission'
import type { Project } from '@/types'

const FIELD_CLASS =
  'border-line bg-surface text-ink focus:border-brand-700 mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm outline-none'

interface FieldProps {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-ink-muted mt-1.5 text-xs">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-danger mt-1.5 text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

function savedMessage(before: Project['status'], after: Project['status']): string {
  if (before === 'approved' && after === 'pending') {
    return 'Your changes are saved. Because this project was published, it has gone back to review and is hidden from the projects page until a coordinator approves it again.'
  }
  if (before === 'rejected' && after === 'pending') {
    return 'Your changes are saved and sent to the coordinators for another look.'
  }
  if (after === 'pending')
    return 'Your changes are saved. This project is still waiting for review.'
  return 'Your changes are saved.'
}

interface ProjectFormProps {
  /** The project being edited. Leave it out to submit a new one. */
  project?: Project
}

export function ProjectForm({ project }: ProjectFormProps) {
  const [values, setValues] = useState<SubmissionInput>(() =>
    project ? projectToInput(project) : EMPTY_SUBMISSION,
  )
  const [errors, setErrors] = useState<SubmissionErrors>({})
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [saved, setSaved] = useState<Project | null>(null)
  const [cover, setCover] = useState<{ file: File; preview: string } | null>(null)
  const [coverError, setCoverError] = useState<string | null>(null)
  const [removeCover, setRemoveCover] = useState(false)
  const coverPreview = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (coverPreview.current) URL.revokeObjectURL(coverPreview.current)
    },
    [],
  )

  function clearCover() {
    if (coverPreview.current) URL.revokeObjectURL(coverPreview.current)
    coverPreview.current = null
    setCover(null)
  }

  function chooseCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      validateCoverImage(file)
    } catch (cause) {
      setCoverError(cause instanceof Error ? cause.message : 'Choose another image.')
      return
    }
    setCoverError(null)
    setRemoveCover(false)
    clearCover()
    const preview = URL.createObjectURL(file)
    coverPreview.current = preview
    setCover({ file, preview })
  }

  function update<Key extends keyof SubmissionInput>(key: Key, value: SubmissionInput[Key]) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setFailure(null)
    const result = validateSubmission(values)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    let uploadedPath: string | null = null
    try {
      if (cover) uploadedPath = await uploadProjectCover(cover.file)
      if (project) {
        const coverImagePath = uploadedPath ?? (removeCover ? null : undefined)
        setSaved(await updateProject(project.id, { ...result.value, coverImagePath }))
      } else {
        setSaved(await submitProject({ ...result.value, coverImagePath: uploadedPath }))
      }
    } catch (cause) {
      if (uploadedPath) void removeProjectCover(uploadedPath).catch(() => {})
      setFailure(cause instanceof Error ? cause.message : 'Could not save the project.')
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <Card>
        <h2 className="font-semibold">{project ? 'Changes saved' : 'Submitted for review'}</h2>
        <p role="status" className="text-ink-soft mt-2 text-sm leading-relaxed">
          {project
            ? savedMessage(project.status, saved.status)
            : `"${saved.title}" was saved as pending. A coordinator will review it before it appears on the projects page.`}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/me/projects"
            className="bg-brand-500 text-on-brand hover:bg-brand-600 inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors"
          >
            View my projects
          </Link>
          {!project && (
            <Button
              variant="secondary"
              onClick={() => {
                setSaved(null)
                clearCover()
                setValues(EMPTY_SUBMISSION)
              }}
            >
              Submit another
            </Button>
          )}
        </div>
      </Card>
    )
  }

  const limits = SUBMISSION_LIMITS
  const currentCover =
    project?.coverImageUrl && !cover && !removeCover ? project.coverImageUrl : null
  const sendsToReview = project !== undefined && project.status !== 'pending'

  return (
    <Card>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
        {sendsToReview && (
          <p
            role="note"
            className="border-flare text-ink rounded-lg border p-3 text-sm leading-relaxed"
          >
            {project.status === 'approved'
              ? 'This project is published. Saving changes sends it back to review, and it will be hidden from the projects page until a coordinator approves it again.'
              : 'Saving changes sends this project back to the coordinators for review.'}
          </p>
        )}

        <Field
          id="project-title"
          label="Project title"
          hint={`${values.title.trim().length}/${limits.titleMax}`}
          error={errors.title}
        >
          <input
            id="project-title"
            value={values.title}
            maxLength={limits.titleMax}
            onChange={(event) => update('title', event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'project-title-error' : undefined}
            className={FIELD_CLASS}
          />
        </Field>

        <Field
          id="project-summary"
          label="One line summary"
          hint={`${values.summary.trim().length}/${limits.summaryMax}. Shown on the project card.`}
          error={errors.summary}
        >
          <textarea
            id="project-summary"
            rows={2}
            value={values.summary}
            maxLength={limits.summaryMax}
            onChange={(event) => update('summary', event.target.value)}
            aria-invalid={Boolean(errors.summary)}
            aria-describedby={errors.summary ? 'project-summary-error' : undefined}
            className={FIELD_CLASS}
          />
        </Field>

        <Field
          id="project-description"
          label="Description (optional)"
          hint="Plain text for now. Bold and other formatting are not supported yet."
          error={errors.description}
        >
          <textarea
            id="project-description"
            rows={6}
            value={values.description}
            maxLength={limits.descriptionMax}
            onChange={(event) => update('description', event.target.value)}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'project-description-error' : undefined}
            className={FIELD_CLASS}
          />
        </Field>

        <Field id="project-category" label="Category" error={errors.category}>
          <select
            id="project-category"
            value={values.category}
            onChange={(event) => update('category', event.target.value)}
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? 'project-category-error' : undefined}
            className={FIELD_CLASS}
          >
            <option value="">Choose a category</option>
            {PROJECT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id="project-tags"
          label="Tech stack and skills (optional)"
          hint={`Separate with commas, up to ${limits.tagsMax}. For example React, Supabase, Python.`}
          error={errors.tags}
        >
          <input
            id="project-tags"
            value={values.tags}
            onChange={(event) => update('tags', event.target.value)}
            aria-invalid={Boolean(errors.tags)}
            aria-describedby={errors.tags ? 'project-tags-error' : undefined}
            className={FIELD_CLASS}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="project-repo" label="Repository link (optional)" error={errors.repoUrl}>
            <input
              id="project-repo"
              inputMode="url"
              placeholder="https://github.com/..."
              value={values.repoUrl}
              onChange={(event) => update('repoUrl', event.target.value)}
              aria-invalid={Boolean(errors.repoUrl)}
              aria-describedby={errors.repoUrl ? 'project-repo-error' : undefined}
              className={FIELD_CLASS}
            />
          </Field>
          <Field id="project-live" label="Live demo link (optional)" error={errors.liveUrl}>
            <input
              id="project-live"
              inputMode="url"
              placeholder="https://..."
              value={values.liveUrl}
              onChange={(event) => update('liveUrl', event.target.value)}
              aria-invalid={Boolean(errors.liveUrl)}
              aria-describedby={errors.liveUrl ? 'project-live-error' : undefined}
              className={FIELD_CLASS}
            />
          </Field>
        </div>

        <label className="text-ink-soft flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={values.openToContributions}
            onChange={(event) => update('openToContributions', event.target.checked)}
            className="accent-brand-700 mt-1 h-4 w-4 shrink-0"
          />
          Open to contributions from other students
        </label>

        <div>
          <label htmlFor="project-cover" className="text-sm font-semibold">
            Cover image (optional)
          </label>
          {isBackendConfigured ? (
            <>
              {currentCover && (
                <div className="mt-3">
                  <img
                    src={currentCover}
                    alt="Current cover image"
                    className="border-line max-h-48 rounded-lg border object-cover"
                  />
                  {project?.coverImagePath && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setRemoveCover(true)}
                    >
                      Remove current image
                    </Button>
                  )}
                </div>
              )}
              {removeCover && !cover && (
                <p className="text-ink-muted mt-3 text-xs">
                  The cover image will be removed when you save.{' '}
                  <button
                    type="button"
                    onClick={() => setRemoveCover(false)}
                    className="text-brand-700 font-semibold"
                  >
                    Undo
                  </button>
                </p>
              )}
              <input
                id="project-cover"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={chooseCover}
                aria-describedby={coverError ? 'project-cover-error' : 'project-cover-hint'}
                className="text-ink-soft file:border-line file:bg-surface-raised file:text-ink mt-1.5 block w-full text-sm file:mr-3 file:rounded-lg file:border file:px-3 file:py-2 file:text-sm"
              />
              {coverError ? (
                <p id="project-cover-error" role="alert" className="text-danger mt-1.5 text-xs">
                  {coverError}
                </p>
              ) : (
                <p id="project-cover-hint" className="text-ink-muted mt-1.5 text-xs">
                  {COVER_HINT}
                  {project ? ' Choosing a new image replaces the current one.' : ''}
                </p>
              )}
              {cover && (
                <div className="mt-3">
                  <img
                    src={cover.preview}
                    alt="Selected cover preview"
                    className="border-line max-h-48 rounded-lg border object-cover"
                  />
                  <Button type="button" variant="ghost" size="sm" onClick={clearCover}>
                    Remove image
                  </Button>
                </div>
              )}
            </>
          ) : (
            <p className="text-ink-muted mt-1.5 text-xs">
              Cover images need a configured backend, so they are not available in demo mode.
            </p>
          )}
        </div>

        <p className="text-ink-muted text-xs leading-relaxed">
          Extra screenshots and a demo video are not supported yet. Changes are reviewed by a
          coordinator before they appear on the projects page.
        </p>

        {failure && (
          <p role="alert" className="border-flare text-ink rounded-lg border p-3 text-sm">
            {failure}
          </p>
        )}

        <Button type="submit" size="lg" disabled={saving} aria-busy={saving}>
          {saving
            ? 'Saving...'
            : sendsToReview
              ? 'Save and send for review'
              : project
                ? 'Save changes'
                : 'Submit for review'}
        </Button>
      </form>
    </Card>
  )
}
