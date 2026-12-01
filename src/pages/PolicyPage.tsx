// Plain-language privacy notice and community rules, served at /privacy and /community-rules.

import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { SITE } from '@/config/site'
import { allowedDomainsLabel } from '@/lib/auth/domain'

interface PolicySection {
  heading: string
  points: string[]
}

interface Policy {
  title: string
  description: string
  sections: PolicySection[]
}

const POLICIES: Record<'privacy' | 'community', Policy> = {
  privacy: {
    title: 'Privacy',
    description:
      'What LaunchPad stores about you, who can see it, and how to remove it. Written in plain language by the student club that runs the site.',
    sections: [
      {
        heading: 'What we store',
        points: [
          `Your university email address on ${allowedDomainsLabel()}, used to send sign-in codes and confirm you are an Ontario Tech student.`,
          'Your name, program, and year, plus any optional profile details you choose to add, such as a bio, skills, photos, and links.',
          'The projects you post, the comments you write, the projects you upvote, and the projects you save.',
        ],
      },
      {
        heading: 'Who can see it',
        points: [
          'Anyone can see your name, program, year, the optional profile details you add, your approved projects, and your comments.',
          'Your email address, links you mark private, and unfinished registration drafts are visible only to you and to LaunchPad coordinators.',
          'Saved projects are private to you. Upvote totals are public, and which accounts upvoted a project can be read through the site data.',
        ],
      },
      {
        heading: 'Where it lives',
        points: [
          'Account data, projects, and uploaded images are stored with Supabase. The site itself is hosted on Vercel.',
          'Your browser keeps your theme choice, list or grid preference, profile previews, and recently viewed projects. That data never leaves your device.',
          'We do not run ads, sell data, or add third-party tracking scripts.',
        ],
      },
      {
        heading: 'Removing your data',
        points: [
          'You can edit or remove optional profile details at any time from your settings.',
          'To delete your account and everything attached to it, contact a coordinator on Discord or open an issue on GitHub. We handle requests by hand.',
        ],
      },
    ],
  },
  community: {
    title: 'Community rules',
    description:
      'LaunchPad works because students trust what they find here. These rules apply to every project, comment, and profile.',
    sections: [
      {
        heading: 'Post real work',
        points: [
          'Post projects you built or meaningfully contributed to. Credit your teammates and ask them before posting shared work.',
          'Describe what the project actually does today. Links should work and lead to the project, not to unrelated pages.',
          'Follow your course rules on sharing coursework. Do not post solutions to assignments that are still being graded.',
          'Never link to malware, leaked data, or a repository that exposes passwords or API keys.',
        ],
      },
      {
        heading: 'Be kind in discussions',
        points: [
          'Critique the work, not the person. Specific, constructive feedback is the most useful kind.',
          'No harassment, hate, threats, or sharing anyone else’s private information.',
          'No spam, self-promotion unrelated to the project, or recruitment for paid work without context.',
        ],
      },
      {
        heading: 'Upvote honestly',
        points: [
          'Upvote projects you genuinely find interesting. Do not trade votes or use more than one account.',
          'There are no downvotes. If something breaks these rules, report it instead.',
        ],
      },
      {
        heading: 'How moderation works',
        points: [
          'Every project is reviewed by a coordinator before it appears publicly.',
          'Coordinators may remove projects or comments and suspend accounts that break these rules.',
          'Report a problem to a coordinator on Discord. Include a link to the project or comment.',
        ],
      },
    ],
  },
}

const LINK_CLASS = 'text-brand-700 font-medium underline underline-offset-4'

export function PolicyPage({ kind }: { kind: keyof typeof POLICIES }) {
  const policy = POLICIES[kind]
  return (
    <article className="mx-auto max-w-3xl">
      <PageHeader title={policy.title} description={policy.description} />
      <div className="space-y-10">
        {policy.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mb-3 text-lg font-semibold tracking-tight">{section.heading}</h2>
            <ul className="text-ink-soft list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-ink-muted border-line mt-12 border-t pt-6 text-sm leading-relaxed">
        Questions? Reach us on{' '}
        <a href={SITE.discordUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
          Discord
        </a>{' '}
        or{' '}
        <a href={SITE.githubUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
          GitHub
        </a>
        . See also the{' '}
        <Link to={kind === 'privacy' ? '/community-rules' : '/privacy'} className={LINK_CLASS}>
          {kind === 'privacy' ? 'community rules' : 'privacy notice'}
        </Link>
        . {SITE.disclaimer}
      </p>
    </article>
  )
}
