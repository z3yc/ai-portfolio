# Lando Norris Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Recreate the reference site's immersive presentation using Zhang Yu's verified portfolio information.

**Architecture:** Keep Astro's server-rendered static page and data modules. Compose focused visual sections with scoped styles; use a small TypeScript controller for navigation, scroll-linked effects, a two-project gallery and image lightbox. Deliver assets locally, with readable content when motion or JavaScript is unavailable.

**Tech Stack:** Astro 7, TypeScript, CSS and inline SVG; no new client framework or backend.

**Spec:** `docs/superpowers/specs/2026-12-03-landonorris-portfolio-design.md`

## Global Constraints

- User approved the written design and explicitly said to start implementation. Continue without another design or execution-choice gate.
- Work in the existing requested workspace on `codex/landonorris-portfolio`, based on `main`; preserve `main` and the new branch.
- 主色为荧光绿 `#d2ff00`、深橄榄绿 `#282c20`、暖白 `#f4f4ed`，辅以灰绿 `#b4b8a5` 与 `#dde1d2`。
- `src/data/profile.ts` and `src/data/projects.ts` remain the factual authorities. Preserve claims and all real links, screenshots and resume files.
- Do not invent personal photos, interests, race claims, deployment status, metrics or employers.
- Homepage is a continuous document; remove six-scene paging and global wheel interception.
- User correction on 2026-12-03 rejects the helmet/head motif. Use a warm-white, oversized visible `ZHANG YU / 张宇` hero with restrained linework, a system-boundary story diagram, typographic portal brackets and real project screenshots visible by default. Preserve contrasting sections, horizontal story, dual portals and the two-item gallery.
- Keep keyboard navigation, readable no-JavaScript content, reduced-motion fallback, working deep links and native touch behavior.
- Check 1440×900, 1280×800, 768×1024 and 390×844. Build success does not equal visual acceptance.
- Start dev server with `astro dev --background`; use `astro dev status`, `astro dev logs`, `astro dev stop`.
- No push, remote deletion, merge to main or deployment.
- Do not remove the dirty old worktree. Verified backup then detach it, retaining its files and dependency junction; delete only old local branch references. This is the least destructive way to satisfy the requested branch set.

## File map

- `src/pages/index.astro`: compose new sections.
- `src/layouts/SiteLayout.astro`: shared metadata, document, font loading, global style.
- `src/styles/global.css`: reset, tokens, typography, shared controls and reduced motion.
- `src/components/SiteNav.astro`: fixed navigation and full-screen menu.
- `src/components/Hero.astro`: opening screen, title and original visual.
- `src/components/Story.astro`: narrative typography and horizontal desktop sequence.
- `src/components/FeaturePortals.astro`: BUILD / VERIFY split with real anchors.
- `src/components/ProjectGallery.astro`: two real projects in a framed grid, focus navigation and captions.
- `src/components/ProjectDetails.astro`: evidence and project explanations.
- `src/components/Experience.astro`: true work and education history.
- `src/components/SiteFooter.astro`: notes, toolkit, contact and dramatic closing title.
- `src/scripts/portfolio.ts`: progressive interaction initialization and cleanup.
- `public/`: preserve existing real screenshots, font assets and resume PDFs; abstract linework is inline SVG. Remove unused helmet/head scene and fallback assets.
- `public/fonts/`: licensed display font, if obtained, with local fallback.
- `README.md`: current content map, commands and verification results.
- `.local-backups/2026-12-03-branch-cleanup/`: self-ignored backup, inventories, restore verification and recovery instructions.

### Task 1: Build the complete immersive portfolio

**Files:** all frontend files above, excluding README and branch backups.

**Interfaces:** Components receive no mutable state. They read the existing data or receive typed project arrays. The page imports the interaction entry once:

```astro
<SiteLayout>
  <SiteNav />
  <main id="main">
    <Hero />
    <Story />
    <FeaturePortals />
    <ProjectGallery />
    <ProjectDetails />
    <Experience />
  </main>
  <SiteFooter />
</SiteLayout>
<script>
  import '../scripts/portfolio';
</script>
```

- [ ] Consult official Astro components/styling guides before editing; inspect public reference source and any visual evidence.
- [ ] Build semantic, fully rendered sections; exact anchors are `#intro`, `#about`, `#work`, `#evidence`, `#experience`, `#notes`, `#toolkit`, `#contact`. Preserve useful existing deep links.
- [ ] Compose the warm-white `#F8F8F3` hero with a visible oversized `ZHANG YU / 张宇` identity, thin low-contrast orbit linework, real profile role metadata and existing scroll track/navigation. No head/helmet/3D replacement. Keep the reference fluid desktop rem: clamp(992px,100vw,1920px)/1728*16.
- [ ] Build a large editorial story with staggered visual panels and desktop horizontal progress; on mobile and reduced motion it remains a vertical document.
- [ ] Build full light BUILD/VERIFY portals with centered paired typography and tall edge visuals, not boxed cards. Build a black near-square cut-corner framed two-project grid (source reference has four columns but only two factual projects exist), real screenshots always visible with subtle hover/focus scaling, and readable full project explanations/evidence. Retain explicit previous/next controls as focus navigation rather than hiding either project. Include all existing facts and actual linked claims.
- [ ] Build experience, education, notes, toolkit and contact sections; expose both resume downloads.
- [ ] Implement menu focus trap/restoration, hash navigation, gallery controls, native swipe/scroll and native dialog screenshot enlargement with Escape/close/backdrop behavior.

Interaction contract:

```ts
// Progressive enhancement: add this only after listeners are installed.
document.documentElement.classList.add('is-enhanced');
// Menu button controls #site-menu with aria-expanded and aria-controls.
// Gallery buttons use data-gallery-prev / data-gallery-next.
// Current item is reflected in data-gallery-current and aria-live status.
// Screenshot buttons use data-lightbox-src / data-lightbox-alt.
// Original anchors and static project details always remain available.
```

- [ ] Run `npm run build` and `git diff --check`. Report actual outputs and self-review for factual/keyboard/overflow defects. Request controller review; do not push.

### Task 2: Integrate final assets and verify behavior

**Files:** `public/visuals/*`, affected frontend files, `README.md`.
**Consumes:** complete page, visible identity typography, inline linework and interaction hooks from Task 1; local open-source font supplied by controller.
**Produces:** local assets, complete documentation, verified behavior and accurate known limitations.

- [ ] Verify the visible name/role hero, system-boundary diagram, real default-visible screenshots and no-JavaScript/reduced-motion presentation. Confirm all rejected head/helmet assets, canvas setup and dead selectors are removed. Confirm no false personal claims or copied portrait/brand assets.
- [ ] Check all built internal anchors, both PDFs, project screenshots and data hrefs. Use actual built output, not source-string mirror tests:

```js
const html = await fs.readFile('dist/index.html', 'utf8');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
  if (!ids.has(target)) throw new Error(`Missing anchor: ${target}`);
}
```

- [ ] Use available authorized browser controls to check actual reference and local views, menu, keyboard, gallery, image dialog and reduced motion. Never inspect unrelated private windows. If browser access fails, continue static/build verification and explicitly leave visual verification pending.
- [ ] Fix observed layout/behavior problems, run build and affected checks again. Update README to describe actual implementation, commands and any unverified aspects.

### Task 3: Preserve old work and clean local branch references

**Files:** self-ignored `.local-backups/2026-12-03-branch-cleanup/` and exact Git branch/worktree metadata.
**Consumes:** current local refs and separate dirty glass worktree.
**Produces:** verified recovery bundle, patches, raw file copies, trial restore report, only main plus the new branch.

- [ ] Re-read all refs and both worktree statuses. Record them as bytes/JSON through Python subprocess; preserve raw changed-file bytes and SHA-256.
- [ ] Create all-local-branches Git bundle; verify it; save staged and unstaged binary full-index patches, status, untracked inventory, ignored inventory, index metadata, .astro/dist generated files and recovery instructions. Record rather than traverse the `node_modules` junction.
- [ ] Clone the bundle in a self-ignored recovery directory, restore branch tips and dirty worktree state, overlay raw files; compare commits, exact status, diff outputs and SHA-256 to the source. Use nonrecursive, exact paths for every operation.
- [ ] Immediately recheck source state. Stop old background server through Astro if active; detach old worktree without changing its tracked content. Delete only the four verified refs: `codex/glass-scroll-polish`, `codex/portfolio-project-focus`, `codex/work-2026-12-02`, `fix/portfolio-p0-p2`.
- [ ] Confirm `git branch --list` contains only `main` and `codex/landonorris-portfolio`; verify dirty detached worktree still has its five original modifications and dependency junction.

### Task 4: Final review and delivery

**Files:** review package in plan workspace; README and scoped fixes if needed.
**Consumes:** Task 1–3 changes, build/static/browser evidence and backup verification.
**Produces:** reviewed branch ready for local preview, honest completion report.

- [ ] Generate a branch diff package from merge-base with main and dispatch an independent spec/code-quality review.
- [ ] Address important findings in one scoped fix wave, then recheck the amended behavior and run build.
- [ ] Verify clean or intentionally documented Git state, correct preserved branch set, current server address and final asset existence.
- [ ] Open local preview if available. Report what works, branch name, backup location and any visual/browser limitation; do not claim visual parity without actually observing both sites.
