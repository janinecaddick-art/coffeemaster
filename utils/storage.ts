// expo-file-system v19 uses a class-based API.
// File, Directory, and Paths are all imported from the main package.
import { Directory, File, Paths } from 'expo-file-system';
// copyAsync is deprecated but still needed for Android content:// URIs
// that come back from the camera — the new File class can't open them directly.
import { copyAsync } from 'expo-file-system';

// Paths.document is a Directory object pointing to the app's document folder.
// We store everything inside a "sessions" sub-folder.
const dir = () => new Directory(Paths.document, 'sessions');
const sessionFile = (id: string, ext: string) => new File(Paths.document, 'sessions', id + ext);

// -----------------------------------------------------------------
// Data shape for one coffee session
// -----------------------------------------------------------------
export interface Session {
  id: string;             // timestamp string, used as filename
  date: string;           // "YYYY-MM-DD" for display
  beanName: string;
  beanWeight: string;     // grams
  waterWeight: string;    // grams
  grindSetting: string;
  isPerfectGrind: boolean;
  tampPressure: string;   // "Light" | "Medium" | "Firm"
  extractionTime: string; // seconds
  tastingNotes: string;
  problems: string[];     // checklist of issues encountered (can be empty)
  photoPath?: string;     // permanent URI after copying from camera roll
}

// -----------------------------------------------------------------
// Internal helpers
// -----------------------------------------------------------------

function ensureDir(): void {
  const d = dir();
  if (!d.exists) d.create();
}

function buildMarkdown(session: Session): string {
  const ratio =
    session.beanWeight && session.waterWeight
      ? ` *(1:${(parseFloat(session.waterWeight) / parseFloat(session.beanWeight)).toFixed(1)} ratio)*`
      : '';

  const perfectLine = session.isPerfectGrind
    ? `\n> ⭐ **Perfect grind found at setting ${session.grindSetting}**\n`
    : '';

  return `# ${session.beanName} — ${session.date}
${perfectLine}
## Bean Info

| Field        | Value |
|--------------|-------|
| Bean         | ${session.beanName} |
| Bean Weight  | ${session.beanWeight}g |
| Water Weight | ${session.waterWeight}g${ratio} |

## Grind & Extraction

| Field            | Value |
|------------------|-------|
| Grind Setting    | ${session.grindSetting} |
| Tamp Pressure    | ${session.tampPressure} |
| Extraction Time  | ${session.extractionTime}s |

## Tasting Notes

${session.tastingNotes || '*No tasting notes recorded.*'}
${session.problems && session.problems.length > 0
  ? `\n## Problems Encountered\n\n${session.problems.map(p => `- ${p}`).join('\n')}\n`
  : ''}`;
}

// -----------------------------------------------------------------
// Public API
// -----------------------------------------------------------------

/** Save a session — writes a .json (for the app) and a .md (for you to read) */
export async function saveSession(session: Session): Promise<void> {
  ensureDir();
  sessionFile(session.id, '.json').write(JSON.stringify(session, null, 2));
  sessionFile(session.id, '.md').write(buildMarkdown(session));
}

/** Return all sessions sorted newest-first */
export async function listSessions(): Promise<Session[]> {
  ensureDir();
  const results: Session[] = [];

  for (const entry of dir().list()) {
    if (entry instanceof File && entry.name.endsWith('.json')) {
      try {
        results.push(JSON.parse(entry.textSync()) as Session);
      } catch {
        // skip corrupted file
      }
    }
  }

  return results.sort((a, b) => b.id.localeCompare(a.id));
}

/** Load a single session by ID */
export async function getSession(id: string): Promise<Session | null> {
  try {
    const file = sessionFile(id, '.json');
    if (!file.exists) return null;
    return JSON.parse(file.textSync()) as Session;
  } catch {
    return null;
  }
}

/** Read the markdown file for a session */
export async function getSessionMarkdown(id: string): Promise<string | null> {
  try {
    const file = sessionFile(id, '.md');
    if (!file.exists) return null;
    return file.textSync();
  } catch {
    return null;
  }
}

/** Delete all files for a session */
export async function deleteSession(id: string): Promise<void> {
  const json = sessionFile(id, '.json');
  const md = sessionFile(id, '.md');
  const photo = sessionFile(id, '.jpg');
  if (json.exists) json.delete();
  if (md.exists) md.delete();
  if (photo.exists) photo.delete();
}

/** Copy a temporary photo URI to permanent storage, return the new path */
export async function savePhoto(tempUri: string, sessionId: string): Promise<string> {
  ensureDir();
  const destFile = new File(Paths.document, 'sessions', sessionId + '.jpg');
  // copyAsync handles content:// URIs from the Android camera picker
  await copyAsync({ from: tempUri, to: destFile.uri });
  return destFile.uri;
}
