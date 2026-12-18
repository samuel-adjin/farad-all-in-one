Project and scope
Build a production-quality, document-focused SaaS frontend. Free users can merge, split, convert, edit and self-sign PDFs without registration or permanent storage. Premium users pay $5/month for an ad-free workspace, cloud storage, organization, sharing and signature requests. External signers do not need accounts and must never see ads.

Next.js owns presentation, browser document processing and thin integration adapters. NestJS owns authoritative business rules, authorization, subscriptions, storage and server processing. Implement only the requested scope; do not build the entire product from this file.
Stack and source of truth
- Next.js App Router, React, strict TypeScript, Tailwind CSS, shadcn/ui and Lucide icons.
- npm for new projects; preserve an existing package manager and lockfile.
- Prefer React Hook Form + Zod for complex forms and TanStack Query for interactive remote state when needed; reuse existing equivalents.
- Inspect package.json, lockfile, existing architecture and design assets before editing. Use installed versions; do not upgrade dependencies without approval.
- Read relevant version-matched Next.js docs in node_modules/next/dist/docs/ when available; otherwise use official documentation for the installed version. Preserve framework-managed AGENTS.md instructions.
- Treat supplied Claude Design screens and tokens as the visual source of truth. Do not redesign approved screens without permission.
Architecture
Use feature-first modules with thin App Router entry points. Proposed structure for a new frontend (under apps/web/ in a monorepo):
src/
  app/
    (public)/                # Landing, pricing, SEO tool pages
    (auth)/                  # Sign in, registration
    (workspace)/dashboard/   # Premium routes
    (signing)/sign/[token]/   # External signing
    (admin)/admin/           # Admin routes
    api/                     # Thin BFF handlers only when needed
    layout.tsx
    globals.css
  features/
    pdf-tools/
    document-conversion/
    pdf-editor/
    documents/
    folders/
    signatures/
    auth/
    billing/
    admin/
  components/
    ui/                      # Design-system primitives
    shared/                  # Cross-feature compositions
    layouts/                 # Header, sidebar, shells
  lib/
    api/                     # HTTP transport and common errors
    env/                     # Validated environment configuration
    utils/                   # Pure generic helpers
  hooks/                     # Truly cross-feature hooks
  providers/                 # Narrow application providers
  config/                    # Shared routes and public configuration
  workers/                   # Shared browser workers, if needed
A feature may contain components/, hooks/, services/, schemas/, types/, utils/, workers/, constants/ and tests. Create folders only when needed. Keep feature-specific code inside its feature.
- Dependency direction: app -> features -> shared components/lib. Shared code must never import features or routes.
- Cross-feature imports use explicit public entry points; avoid circular dependencies and broad barrel exports that mix server and client code.
- Keep route files focused on composition, metadata, data loading and route boundaries. Put feature behavior in feature modules.
- Do not introduce repository, factory, controller or generic service layers unless they solve a concrete problem. Prefer composition to inheritance.
Component and TypeScript standards
- Use Server Components by default. Add "use client" only where browser APIs, state, events or effects are needed; keep client boundaries small.
- Build small, cohesive components with typed props and a single responsibility. Split by behavior or visual responsibility, not arbitrary line counts.
- Prefer reusable primitives and composed components over duplicated markup or components with many unrelated boolean props.
- Use named exports for ordinary components, hooks and utilities; use default exports where Next.js route conventions require them.
- Use PascalCase for component/type identifiers, camelCase for functions and variables, kebab-case for files and folders, and use prefixes for hooks. Follow framework-specific filenames.
- Use @/ aliases for cross-directory imports; use local relative imports inside a module. Avoid deep relative paths.
- No explicit any, unsafe assertions, non-null assertions without justification, ignored compiler errors or unexplained lint suppression. Use unknown and narrow external data.
- Validate untrusted inputs at boundaries. Infer types from schemas where practical; reuse generated API contracts if available.
- Keep UI rendering separate from HTTP calls, PDF processing and business logic. Pure transformations belong in utilities; browser orchestration may live in hooks; API access belongs in services.
- Avoid effects for derived state, unnecessary memoization, duplicated state and premature abstraction. Effects must clean up subscriptions and resources.
- Comments explain non-obvious decisions, not obvious code. Remove dead code and unused imports.
Next.js rendering and data
- Use App Router conventions, route groups, nested layouts and appropriate loading/error/not-found boundaries.
- Use Server Components for initial data and SEO content. Use client queries for interactive server state, polling and mutations where appropriate.
- Server Components call the backend directly rather than fetching their own Route Handlers. Use thin BFF handlers only for authentication, secret isolation or necessary request adaptation.
- Centralize HTTP transport, typed errors, cancellation and credential handling. Keep endpoint-specific calls in feature services. Do not invent backend contracts; document missing endpoints and use explicit development mocks when needed.
- Keep transient UI state local; use URL search parameters for shareable filters and pagination. Add global state only for genuine cross-feature needs. Never duplicate query cache data in a global store.
- Declare cache behavior deliberately using APIs supported by the installed Next.js version. Never place private documents, account data or signing links in a shared public cache.
- Use Next.js Link, Image, Font and Metadata APIs where appropriate. Keep public tool pages indexable with unique titles, descriptions and canonical URLs. Exclude private and token-based pages from indexing; noindex is not access control.
UI and accessibility
- Use existing shadcn/ui primitives before adding new UI dependencies. Keep shared primitives independent of domain logic.
- Use semantic CSS variables/design tokens for color, typography, spacing, radius and elevation. Avoid hard-coded brand colors and duplicated styling.
- Preserve the approved design; support responsive layouts and light/dark modes. Prefer document-focused layouts, clear hierarchy and restrained decoration.
- Target WCAG 2.2 AA: semantic elements, keyboard access, visible focus, accessible names, contrast, dialog focus management and screen-reader feedback.
- Drag-and-drop must have keyboard/button alternatives. Provide accessible file inputs and meaningful error messages.
- Every async feature must handle loading, empty, error and success states, plus cancellation or retry where applicable. Prevent duplicate submissions.
- Use realistic mock data only in explicit mock modules. Never pretend a simulated operation has processed, stored or signed a real document.
PDF and document processing
- Prefer local browser processing for merge, split, reorder, rotate, images-to-PDF and basic annotations/self-signing where supported.
- Lazy-load PDF.js, pdf-lib and other large editor/processing libraries. Use browser-only boundaries and Web Workers for expensive operations when practical.
- Keep document binaries out of global state, localStorage, analytics and logs. Revoke object URLs, terminate workers and release buffers when finished.
- Validate file count, size and supported formats. Do not trust MIME type or extension alone. Backend must independently validate uploaded files and enforce limits.
- Use temporary server processing only where necessary; disclose uploads and retention to users. Never automatically persist a free user's documents.
- Use secure, short-lived upload/download URLs issued by the backend. Provide progress, cancel, timeout and recovery behavior for processing jobs.
- Preserve original files when editing; create new output/version. Never claim true redaction unless underlying sensitive content is irreversibly removed and verified.
- Review PDF/conversion library licensing for commercial SaaS before adoption. Do not introduce paid or restrictive-license dependencies without approval.
Security, privacy and entitlements
- Never expose secrets in client code or NEXT_PUBLIC_*. Use server-only modules for sensitive configuration and validate environment variables. Commit .env.example with placeholders only.
- Use the established secure session mechanism; do not store long-lived access tokens in localStorage. Handle unauthorized and expired sessions consistently.
- UI permission checks improve UX but are not security boundaries. Backend must authorize each operation and enforce ownership, subscription entitlements and quotas.
- Centralize plan capabilities and limits. Do not scatter premium checks, pricing or quotas throughout components. Backend responses determine actual entitlements.
- Never send private document data, filenames, signature tokens or recipient information to ad/analytics providers. Isolate ads to approved public surfaces; never load ad scripts in private workspaces, editors or recipient signing pages.
- Treat signing links as sensitive. Do not log them, expose them through analytics or leak them via referrers. Backend verifies tokens, expiry, recipients, consent and completion.
- Never represent a drawn signature alone as a verified cryptographic signature. Signed document integrity and audit records are backend responsibilities.
- Avoid unsafe HTML injection. Validate redirects, URLs and user-controlled content. Apply CSRF protections appropriate to the authentication model.
Testing and verification
- Inspect package scripts and use the repository's actual commands. For a new npm project establish these scripts: npm dev, npm lint, npm typecheck, npm test, npm build, npm test:e2e.
- Use ESLint CLI and tsc --noEmit for linting/type checking as appropriate for the installed version. Prefer Vitest + React Testing Library and Playwright for new test setups; reuse existing tools.
- Unit-test pure transformations, file validation and entitlement presentation. Component-test forms, errors, keyboard interaction and meaningful user behavior.
- E2E-test core routes: anonymous PDF workflow, premium document management, signature request creation, external signing and access restrictions.
- Use synthetic document fixtures only. Test PDF output and failure paths, not just button clicks.
- Run relevant lint, typecheck, tests and build before completion. Do not claim a check passed unless it ran successfully; report unavailable scripts or environment blockers.
Agent workflow and boundaries
1. Inspect relevant files, instructions, design and existing conventions before changing code.
2. For substantial changes, outline a short implementation plan and identify affected modules and contracts.
3. Implement the smallest complete vertical slice; reuse existing abstractions and preserve unrelated behavior.
4. Add or update tests and documentation for changed behavior. Review the diff for regressions, duplication and security issues.
5. Report changed files, key decisions, verification results and remaining limitations.
   - Do not rewrite working modules, upgrade frameworks, add major dependencies, change API contracts, alter billing/auth/security architecture or run destructive commands without approval.
   - Do not deploy, commit, push, delete user files or modify production resources unless explicitly requested.
   - Preserve existing user changes. Never hide failures with disabled checks, fake responses or broad exception swallowing.
   - Prefer a simple maintainable implementation over speculative extensibility. Ask only when an unresolved decision materially affects security, architecture or product behavior; otherwise state reasonable assumptions.
Definition of done
A change is complete when the requested behavior works, follows feature boundaries, matches the approved design, handles relevant states, is responsive and accessible, protects private data, has appropriate tests, and passes available verification commands. Clearly disclose anything not implemented or verified.