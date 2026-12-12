import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = 'src/components/secondyear/data';
const INDEX_FILE = 'src/components/secondyear/data/index.js';

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function serializeSubject(s) {
  const parts = [];
  parts.push(`alias: ${JSON.stringify(s.alias)}`);
  parts.push(`name: ${JSON.stringify(s.name)}`);
  parts.push(`credits: ${Number(s.credits)}`);
  parts.push(`mse: ${Boolean(s.mse)}`);
  parts.push(`sse: ${Boolean(s.sse)}`);
  parts.push(`maxMSE: ${Number(s.maxMSE)}`);
  if (s.mse && s.mseScale != null && s.mseScale !== '') {
    parts.push(`mseScale: ${Number(s.mseScale)}`);
  }
  parts.push(`maxCIA: ${Number(s.maxCIA)}`);
  if (s.ciaScale != null && s.ciaScale !== '') {
    parts.push(`ciaScale: ${Number(s.ciaScale)}`);
  }
  return `  { ${parts.join(', ')} },`;
}

function serializeSubjectsFile(subjects) {
  const lines = ['export const subjects = ['];
  for (const s of subjects) {
    lines.push(serializeSubject(s));
  }
  lines.push('];');
  lines.push('');
  return lines.join('\n');
}

function parseSubjectsFile(content) {
  // Extract the array literal after `export const subjects =`
  const m = content.match(/export\s+const\s+subjects\s*=\s*(\[[\s\S]*?\])\s*;?\s*$/m);
  if (!m) {
    // Try more permissive match
    const m2 = content.match(/export\s+const\s+subjects\s*=\s*(\[[\s\S]*\]);?/m);
    if (!m2) return [];
    return evalArrayLiteral(m2[1]);
  }
  return evalArrayLiteral(m[1]);
}

function evalArrayLiteral(text) {
  // Dev-only: evaluate JS object literal array from trusted local files.
  // Use Function to allow unquoted keys/single quotes as in source files.
  try {
    const fn = new Function(`"use strict"; return (${text});`);
    const result = fn();
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function sanitizeSegment(value, name) {
  const v = String(value || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(v)) {
    throw new Error(`Invalid ${name}: ${value}`);
  }
  return v;
}

function sanitizeSemester(value) {
  const v = String(value || '').trim();
  if (!/^[1-8]$/.test(v)) throw new Error(`Invalid semester: ${value}`);
  return v;
}

function normalizeSubject(input) {
  const alias = String(input.alias || '').trim();
  const name = String(input.name || '').trim();
  const credits = Number(input.credits);
  const mse = Boolean(input.mse);
  const sse = Boolean(input.sse);
  const maxMSE = Number(input.maxMSE ?? (mse ? 40 : 0));
  const maxCIA = Number(input.maxCIA ?? 0);
  const mseScaleRaw = input.mseScale;
  const mseScale =
    !mse || mseScaleRaw === '' || mseScaleRaw == null
      ? null
      : Number(mseScaleRaw);
  const ciaScaleRaw = input.ciaScale;
  const ciaScale =
    ciaScaleRaw === '' || ciaScaleRaw == null ? null : Number(ciaScaleRaw);

  if (!alias) throw new Error('Subject alias is required');
  if (!name) throw new Error(`Subject name is required for ${alias}`);
  if (!Number.isFinite(credits) || credits <= 0) throw new Error(`Invalid credits for ${alias}`);
  if (!Number.isFinite(maxMSE) || maxMSE < 0) throw new Error(`Invalid maxMSE for ${alias}`);
  if (!Number.isFinite(maxCIA) || maxCIA < 0) throw new Error(`Invalid maxCIA for ${alias}`);
  if (mseScale != null && (!Number.isFinite(mseScale) || mseScale <= 0)) {
    throw new Error(`Invalid mseScale for ${alias}`);
  }
  if (ciaScale != null && (!Number.isFinite(ciaScale) || ciaScale <= 0)) {
    throw new Error(`Invalid ciaScale for ${alias}`);
  }

  // keep key order stable/canonical
  const ordered = {
    alias,
    name,
    credits,
    mse,
    sse,
    maxMSE: mse ? maxMSE : 0,
  };
  if (mse && mseScale != null) ordered.mseScale = mseScale;
  ordered.maxCIA = maxCIA;
  if (ciaScale != null) ordered.ciaScale = ciaScale;
  return ordered;
}

function updateIndexFile(root, semester, branch, label, { skipBranchEntry = false } = {}) {
  const indexPath = path.join(root, INDEX_FILE);
  if (!fs.existsSync(indexPath)) return;
  let src = fs.readFileSync(indexPath, 'utf8');
  const varName = `${branch}Sem${semester}`;
  const importPath = `./sem${semester}/${branch}`;
  const importLine = `import { subjects as ${varName} } from '${importPath}';`;

  if (!src.includes(importLine)) {
    const importRegex = /^import .* from '\.\/sem\d+\/.*';$/gm;
    let lastImportMatch = null;
    for (const m of src.matchAll(importRegex)) lastImportMatch = m;
    if (lastImportMatch) {
      const idx = lastImportMatch.index + lastImportMatch[0].length;
      src = src.slice(0, idx) + '\n' + importLine + src.slice(idx);
    } else {
      const firstImportEnd = src.indexOf('\n\nexport const branches');
      if (firstImportEnd !== -1) {
        src = src.slice(0, firstImportEnd) + '\n' + importLine + src.slice(firstImportEnd);
      }
    }
  }

  // Ensure branch exists in branches array (skipped for 1st/2nd semester
  // cycles, which are saved as physics/chemistry files, not branches)
  if (!skipBranchEntry) {
    const branchRe = new RegExp(`value:\\s*['"]${branch}['"]`);
    if (!branchRe.test(src)) {
      const labelText = String(label || branch.toUpperCase()).trim() || branch.toUpperCase();
      const branchesEnd = src.indexOf('];\n\n// Only verified');
      if (branchesEnd !== -1) {
        src =
          src.slice(0, branchesEnd) +
          `  { value: '${branch}', label: ${JSON.stringify(labelText)} },\n` +
          src.slice(branchesEnd);
      }
    }
  }

  // Ensure subjectData has semester and branch entry
  const semKey = `'${semester}'`;
  if (!src.includes(`${semKey}: {`)) {
    const subjectDataEnd = src.indexOf('\n};\n\nexport function getSubjects');
    if (subjectDataEnd !== -1) {
      const insertion = `  ${semKey}: {\n    ${branch}: ${varName},\n  },\n`;
      src = src.slice(0, subjectDataEnd) + '\n' + insertion + src.slice(subjectDataEnd);
    }
  } else {
    const semBlockRegex = new RegExp(`('${semester}':\\s*\\{)([\\s\\S]*?)(\\n\\s*\\},)`, 'm');
    const semMatch = src.match(semBlockRegex);
    if (semMatch) {
      const blockBody = semMatch[2];
      const branchEntryRegex = new RegExp(`\\b${branch}\\s*:`);
      if (!branchEntryRegex.test(blockBody)) {
        const newBody = blockBody.replace(/\s*$/, `\n    ${branch}: ${varName},`);
        src = src.replace(semBlockRegex, `$1${newBody}$3`);
      } else {
        const replaceEntry = new RegExp(`(\\b${branch}\\s*:\\s*)([A-Za-z0-9_]+)`, 'm');
        src = src.replace(semBlockRegex, (full, g1, g2, g3) => {
          const newG2 = g2.replace(replaceEntry, `$1${varName}`);
          return g1 + newG2 + g3;
        });
      }
    }
  }

  fs.writeFileSync(indexPath, src, 'utf8');
}

function listAvailable(root) {
  const dataDir = path.join(root, DATA_DIR);
  const semesters = [];
  if (!fs.existsSync(dataDir)) return { semesters };
  for (const entry of fs.readdirSync(dataDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const m = entry.name.match(/^sem(\d+)$/);
    if (!m) continue;
    const semester = m[1];
    const semDir = path.join(dataDir, entry.name);
    const branches = [];
    for (const f of fs.readdirSync(semDir, { withFileTypes: true })) {
      if (!f.isFile() || !f.name.endsWith('.js')) continue;
      const branch = f.name.replace(/\.js$/, '');
      const content = fs.readFileSync(path.join(semDir, f.name), 'utf8');
      const subjects = parseSubjectsFile(content);
      branches.push({ branch, count: subjects.length });
    }
    semesters.push({ semester, branches });
  }
  semesters.sort((a, b) => Number(a.semester) - Number(b.semester));
  return { semesters };
}

export default function devSubjectsPlugin() {
  let root = globalThis.process?.cwd?.() || ".";
  return {
    name: 'dev-subjects-editor',
    apply: 'serve',
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (!url.pathname.startsWith('/__dev/api/subjects')) {
          return next();
        }

        try {
          if (req.method === 'GET' && url.pathname === '/__dev/api/subjects') {
            const semesterRaw = url.searchParams.get('semester');
            const branchRaw = url.searchParams.get('branch');
            if (!semesterRaw || !branchRaw) {
              const available = listAvailable(root);
              return sendJson(res, 200, available);
            }
            const semester = sanitizeSemester(semesterRaw);
            const branch = sanitizeSegment(branchRaw, 'branch');
            const filePath = path.join(root, DATA_DIR, `sem${semester}`, `${branch}.js`);
            if (!fs.existsSync(filePath)) {
              return sendJson(res, 200, { semester, branch, subjects: [], exists: false });
            }
            const content = fs.readFileSync(filePath, 'utf8');
            const subjects = parseSubjectsFile(content);
            return sendJson(res, 200, { semester, branch, subjects, exists: true });
          }

          if (req.method === 'POST' && url.pathname === '/__dev/api/subjects') {
            const body = await readJsonBody(req);
            const semester = sanitizeSemester(body.semester);
            const branch = sanitizeSegment(body.branch, 'branch');
            const subjectsIn = Array.isArray(body.subjects) ? body.subjects : [];
            const subjects = subjectsIn.map(normalizeSubject);

            const semDir = path.join(root, DATA_DIR, `sem${semester}`);
            ensureDir(semDir);
            const filePath = path.join(semDir, `${branch}.js`);
            fs.writeFileSync(filePath, serializeSubjectsFile(subjects), 'utf8');

            const isCycleSemester = semester === '1' || semester === '2';
            updateIndexFile(root, semester, branch, body.label, {
              skipBranchEntry: isCycleSemester,
            });

            return sendJson(res, 200, {
              ok: true,
              semester,
              branch,
              count: subjects.length,
              file: path.relative(root, filePath),
            });
          }

          return sendJson(res, 404, { error: 'Not found' });
        } catch (err) {
          return sendJson(res, 400, { error: err?.message || 'Invalid request' });
        }
      });
    },
  };
}
