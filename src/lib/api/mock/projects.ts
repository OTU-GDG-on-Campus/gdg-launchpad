// Real student projects shown by the unconfigured, browser-local demo. Links point at the public
// repositories and live demos. Covers are screenshots of the live demos where one exists.

import type { Project } from '@/types'

const AUTHOR = {
  authorId: 'user-dhruv-thakar',
  authorName: 'Dhruv Thakar',
  authorAvatarUrl: null,
  authorHeadline: 'Computer Science Year 3',
  sprintId: null,
  status: 'approved',
  upvoteCount: 0,
  viewerHasUpvoted: false,
  commentCount: 0,
  screenshotUrls: [],
  contributors: [],
} satisfies Partial<Project>

export const MOCK_PROJECTS: Project[] = [
  {
    ...AUTHOR,
    id: 'project-shadowscope',
    slug: 'shadowscope',
    title: 'ShadowScope',
    summary:
      'Finds a business’s exposed online assets and uses Gemini to explain what to fix first.',
    description:
      'Built at HackWestern 13. After proving domain ownership with a DNS TXT record, a scan collects Certificate Transparency names, DNS records, and TLS details for public hosts, matches uploaded dependency lockfiles against OSV.dev, and builds an attack-path graph. Gemini writes a validated triage memo, with a deterministic fallback when it is unavailable. No port scanning, brute forcing, or exploitation.',
    category: 'AI/ML',
    tags: ['React', 'FastAPI', 'Supabase', 'Gemini API', 'Tailwind CSS'],
    repoUrl: 'https://github.com/dhruvht612/HackWestern_13',
    liveUrl: null,
    coverImageUrl: null,
    openToContributions: false,
    createdAt: '2026-11-21T15:00:00.000Z',
  },
  {
    ...AUTHOR,
    id: 'project-eventbook',
    slug: 'eventbook',
    title: 'EventBook',
    summary:
      'Event booking for member organizations, with checkout holds and waitlist offers built in.',
    description:
      'Visitors, members, organizers, and administrators share one app. A seat is held for 15 minutes at checkout, and freed seats are offered to the waitlist for 24 hours. The demo runs on sample data with a simulated server, and a demo clock drives background jobs like hold expiry, reminders, and membership renewals.',
    category: 'Web App',
    tags: ['React', 'Vite', 'JavaScript', 'PostgreSQL'],
    repoUrl: 'https://github.com/dhruvht612/EventBook',
    liveUrl: 'https://event-book-zeta.vercel.app',
    coverImageUrl: '/projects/eventbook.jpg',
    openToContributions: true,
    createdAt: '2026-11-27T15:00:00.000Z',
  },
  {
    ...AUTHOR,
    id: 'project-medguard',
    slug: 'medguard',
    title: 'MedGuard',
    summary: 'An AI medication safety assistant that triages symptoms and flags risks for doctors.',
    description:
      'Built for GenAI Genesis 2026. Patients describe symptoms and get severity-scored responses from rule-based checks plus Gemini. Severe cases generate structured reports for the assigned doctor, and medications are cross-checked against Health Canada’s Drug Product Database through an MCP tool server.',
    category: 'AI/ML',
    tags: ['React', 'FastAPI', 'Python', 'Gemini API', 'MCP'],
    repoUrl: 'https://github.com/dhruvht612/GenAI_Genesis_2026',
    liveUrl: null,
    coverImageUrl: null,
    openToContributions: false,
    createdAt: '2026-03-14T15:00:00.000Z',
  },
  {
    ...AUTHOR,
    id: 'project-internix',
    slug: 'internix',
    title: 'Internix',
    summary: 'An AI internship copilot that finds roles, tailors resumes, and tracks applications.',
    description:
      'A full-stack app for the internship search. Students discover opportunities, tailor their resume to a posting with Claude, track every application, and see analytics on how their search is going. React client, FastAPI backend, MongoDB storage, and JWT authentication.',
    category: 'Web App',
    tags: ['React', 'FastAPI', 'MongoDB', 'Claude API'],
    repoUrl: 'https://github.com/dhruvht612/Internix-AI-Internship-Copilot',
    liveUrl: null,
    coverImageUrl: null,
    openToContributions: true,
    createdAt: '2026-04-27T15:00:00.000Z',
  },
  {
    ...AUTHOR,
    id: 'project-connectly',
    slug: 'connectly',
    title: 'Connectly',
    summary: 'Real-time multi-room chat with a shared whiteboard, presence, and file sharing.',
    description:
      'A team final project for CSCI 2020U. Multiple clients join rooms over Socket.io and share synchronized state: chat, a collaborative whiteboard, presence, and uploaded files, with admin moderation tools. Express and SQLite on the server, React on the client.',
    category: 'Web App',
    tags: ['React', 'TypeScript', 'Socket.io', 'Express', 'SQLite'],
    repoUrl: 'https://github.com/dhruvht612/Connectly',
    liveUrl: 'https://connectly-kappa-umber.vercel.app',
    coverImageUrl: '/projects/connectly.jpg',
    openToContributions: false,
    createdAt: '2026-04-29T15:00:00.000Z',
  },
  {
    ...AUTHOR,
    id: 'project-farm-flight',
    slug: 'farm-flight',
    title: 'Farm Flight',
    summary: 'A dashboard for agricultural drone missions and AI crop health alerts.',
    description:
      'Farmers manage farms and fields, schedule drone missions, browse scan imagery with AI analysis, and act on generated alerts and recommendations. A frontend prototype with demo logins for an admin and a farmer.',
    category: 'Data Science',
    tags: ['React', 'Vite', 'Tailwind CSS', 'Recharts'],
    repoUrl: 'https://github.com/dhruvht612/farmflight-ai',
    liveUrl: null,
    coverImageUrl: null,
    openToContributions: true,
    createdAt: '2026-03-06T15:00:00.000Z',
  },
]
