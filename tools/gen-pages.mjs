// Generates the CMS template pages: work/<slug>/index.html and journal/<slug>/index.html.
// In Webflow these are the Projects and Journal collection template pages.
import { mkdirSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { PROJECTS, JOURNAL } from '../src/js/data.js';
import { caseBody, journalBody, esc } from './templates.mjs';

const page = (meta, body, kind) => `<!doctype html>
<html lang="en" data-page="${kind}">
<head>
<!-- @include head -->
<title>${esc(meta.title)} | Halftone Society</title>
<meta name="description" content="${esc(meta.desc)}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.desc)}">
</head>
<body id="top">
<!-- @include header -->
<main id="main" class="page-wrapper">
${body}
</main>
<!-- @include footer -->
<script type="module" src="/src/js/main.js"></script>
</body>
</html>
`;
for (const d of readdirSync('work', { withFileTypes: true })) if (d.isDirectory()) rmSync('work/' + d.name, { recursive: true });
for (const d of readdirSync('journal', { withFileTypes: true })) if (d.isDirectory()) rmSync('journal/' + d.name, { recursive: true });
for (const p of PROJECTS) {
  mkdirSync(`work/${p.slug}`, { recursive: true });
  writeFileSync(`work/${p.slug}/index.html`, page({ title: `${p.title}: ${p.type.toLowerCase()} for ${p.client}`, desc: p.summary }, caseBody(p), 'case'));
}
for (const j of JOURNAL) {
  mkdirSync(`journal/${j.slug}`, { recursive: true });
  writeFileSync(`journal/${j.slug}/index.html`, page({ title: j.title, desc: j.dek }, journalBody(j), 'post'));
}
console.log(`generated ${PROJECTS.length} case studies, ${JOURNAL.length} journal posts`);
