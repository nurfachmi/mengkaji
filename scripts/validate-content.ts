import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { buildCatalog, ContentError } from '../src/lib/catalog-core';
import { speakerSchema, themeSchema } from '../src/lib/schema';

const root = process.cwd();
const contentDir = join(root, 'content');
const speakersDir = join(contentDir, 'speakers');
const publicDir = join(root, 'public');

const issues: string[] = [];
const warnings: string[] = [];
const speakerSources: Array<{
  id: string;
  data: ReturnType<typeof speakerSchema.parse>;
  file: string;
}> = [];
const themeSources: Array<{
  id: string;
  data: ReturnType<typeof themeSchema.parse>;
  file: string;
}> = [];

function loadYaml(file: string): unknown {
  try {
    return yaml.load(readFileSync(file, 'utf8'));
  } catch (error) {
    const yamlError = error as { mark?: { line?: number }; reason?: string; message?: string };
    const line = yamlError.mark?.line !== undefined ? yamlError.mark.line + 1 : undefined;
    issues.push(
      `${file}${line ? `:${line}` : ''} -> YAML tidak bisa dibaca. ${yamlError.reason ?? yamlError.message ?? ''}`,
    );
    return undefined;
  }
}

function humanPath(path: PropertyKey[]): string {
  if (path.length === 0) return '(akar file)';

  return path
    .map((part) => {
      if (typeof part === 'number') return `video #${part + 1}`;
      if (part === 'themes') return 'tema';
      return String(part);
    })
    .join(' > ');
}

function formatIssues(
  file: string,
  error: { issues: Array<{ path: PropertyKey[]; message: string }> },
): void {
  for (const issue of error.issues) {
    issues.push(`${file} -> ${humanPath(issue.path)}: ${issue.message}`);
  }
}

function checkPhoto(file: string, photo?: string, speakerName?: string): void {
  if (!photo) return;

  if (!photo.startsWith('/')) {
    warnings.push(
      `${file} -> photo "${photo}": gunakan path yang diawali "/", misalnya /images/speakers/nama.jpg.`,
    );
    return;
  }

  if (!existsSync(join(publicDir, photo))) {
    warnings.push(
      `${file} -> foto "${photo}" tidak ditemukan di public${photo} (${speakerName ?? 'penceramah'}). Situs akan memakai inisial.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Tema
// ---------------------------------------------------------------------------

const themesFile = join(contentDir, 'themes.yaml');
const rawThemes = loadYaml(themesFile);

if (rawThemes !== undefined) {
  if (typeof rawThemes !== 'object' || rawThemes === null || Array.isArray(rawThemes)) {
    issues.push(
      'content/themes.yaml harus berisi objek dengan slug sebagai kunci, contoh: tauhid: { name: ... }.',
    );
  } else {
    for (const [id, rawTheme] of Object.entries(rawThemes)) {
      const parsed = themeSchema.safeParse(rawTheme);
      if (!parsed.success) {
        formatIssues(`content/themes.yaml -> tema "${id}"`, parsed.error);
        continue;
      }
      themeSources.push({ id, data: parsed.data, file: 'content/themes.yaml' });
    }
  }
}

// ---------------------------------------------------------------------------
// Penceramah
// ---------------------------------------------------------------------------

if (!existsSync(speakersDir)) {
  issues.push('Folder content/speakers tidak ditemukan.');
} else {
  const files = readdirSync(speakersDir)
    .filter((file) => /\.ya?ml$/i.test(file))
    .filter((file) => !file.startsWith('_'))
    .sort();

  if (files.length === 0) {
    warnings.push('Belum ada file penceramah di content/speakers.');
  }

  for (const file of files) {
    const fullPath = join(speakersDir, file);
    const id = file.replace(/\.ya?ml$/i, '');
    const rawSpeaker = loadYaml(fullPath);

    if (rawSpeaker === undefined) continue;

    const parsed = speakerSchema.safeParse(rawSpeaker);
    if (!parsed.success) {
      formatIssues(`content/speakers/${file}`, parsed.error);
      continue;
    }

    checkPhoto(`content/speakers/${file}`, parsed.data.photo, parsed.data.name);
    speakerSources.push({ id, data: parsed.data, file: `content/speakers/${file}` });
  }
}

// ---------------------------------------------------------------------------
// Validasi silang dan ringkasan
// ---------------------------------------------------------------------------

let catalog: ReturnType<typeof buildCatalog> | undefined;

try {
  catalog = buildCatalog(speakerSources, themeSources);
} catch (error) {
  if (error instanceof ContentError) {
    issues.push(...error.issues);
  } else {
    throw error;
  }
}

if (catalog) {
  const emptyThemes = catalog.themes.filter(
    (theme) => !theme.isUncategorized && theme.videoCount === 0,
  );
  if (emptyThemes.length > 0) {
    warnings.push(
      `Tema tanpa video: ${emptyThemes.map((theme) => theme.slug).join(', ')}. Tidak masalah, tetapi tidak akan tampil di daftar tema.`,
    );
  }
}

if (issues.length === 0) {
  console.log('');
  console.log('Mengkaji - pemeriksaan konten');
  console.log('================================');
  console.log(`OK  ${catalog?.stats.speakers ?? speakerSources.length} penceramah`);
  console.log(
    `OK  ${catalog?.stats.themes ?? 0} tema berisi video (dari ${themeSources.length} tema terdaftar)`,
  );
  console.log(`OK  ${catalog?.stats.videos ?? 0} video`);
  if (warnings.length > 0) {
    console.log('');
    console.log(`${warnings.length} peringatan:`);
    for (const warning of warnings) console.log(`  ! ${warning}`);
  }
  console.log('');
  process.exit(0);
}

console.error('');
console.error('Mengkaji - pemeriksaan konten gagal');
console.error('====================================');
for (const issue of issues) {
  console.error(`  x ${issue}`);
}
if (warnings.length > 0) {
  console.error('');
  console.error('Peringatan:');
  for (const warning of warnings) console.error(`  ! ${warning}`);
}
console.error('');
console.error(
  'Perbaiki masalah di atas lalu jalankan "npm run validate" lagi. Lihat content/README.md untuk contoh.',
);
console.error('');
process.exit(1);
