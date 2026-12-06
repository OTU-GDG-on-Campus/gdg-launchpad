// Cover image rules for project submissions. The project-covers storage bucket enforces the same
// size and type limits, so this only gives the student an immediate message before an upload.

export const COVER_MAX_BYTES = 5 * 1024 * 1024

const COVER_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const COVER_HINT = 'JPEG, PNG, or WebP, up to 5 MB.'

/** Throws a message fit to show a student when the file cannot be used as a cover. */
export function validateCoverImage(file: Pick<File, 'type' | 'size'>): void {
  if (!COVER_EXTENSIONS[file.type]) throw new Error('Choose a JPEG, PNG, or WebP image.')
  if (!file.size) throw new Error('That file is empty. Choose another image.')
  if (file.size > COVER_MAX_BYTES) throw new Error('Choose an image smaller than 5 MB.')
}

/** The file extension stored in the object path, or null for a type that is not allowed. */
export function coverExtension(type: string): string | null {
  return COVER_EXTENSIONS[type] ?? null
}
