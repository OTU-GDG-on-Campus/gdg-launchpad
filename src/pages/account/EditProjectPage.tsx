// Edit one of your own projects. Changes to a published or rejected project go back to review.

import { useParams } from 'react-router'
import { AccountPageHeader } from '@/components/account/AccountPageHeader'
import { ProjectForm } from '@/components/projects/ProjectForm'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/PageState'
import { getProjectBySlug } from '@/lib/api/client'
import { useAuth } from '@/lib/auth/useAuth'
import { useAsync } from '@/lib/useAsync'

export function EditProjectPage() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const { data: project, loading, error } = useAsync(() => getProjectBySlug(slug), slug)

  if (error) return <ErrorState error={error} />
  if (loading) return <LoadingState label="Loading your project" />
  if (!project || project.authorId !== user?.id) {
    return (
      <EmptyState
        title="Project not found"
        hint="You can only edit projects you posted. Check My Projects for the list."
      />
    )
  }

  return (
    <>
      <AccountPageHeader
        eyebrow="Your work"
        title="Edit project"
        description="Update the details or change the cover image. Edits to a published project are reviewed by a coordinator again before it is public."
      />
      <div className="max-w-2xl">
        <ProjectForm key={project.id} project={project} />
      </div>
    </>
  )
}
