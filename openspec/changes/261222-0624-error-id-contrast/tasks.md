# Tasks — 261222-0624 Error ID contrast

## 1. Unit tests (step 4)

Use the data of the delta and of `openspec/specs/front-error-ui/spec.md`. The `describe` is the requirement name, and the `it` is the scenario name.

- [x] `apps/front/src/components/error-screen.spec.tsx` — add `describe('Readable Error ID')` with `it('Error ID colors')`. Read `className` of the element that `screen.getByText('Error ID: 2853510237')` gives.

Run the test. It must fail for the expected reason: the line has no class `dark:text-zinc-400`.

## 2. Code (step 5)

- [x] `apps/front/src/components/error-screen.tsx` — add the class `dark:text-zinc-400` to the line "Error ID: …".
- [x] `docs/design-system/tokens.json` — add the color token `zinc-400` (`oklch(70.5% 0.015 286.067)`). Set `muted` to `{zinc-400}` in the dark theme. Update the usage texts of `muted`, `zinc-400` and `zinc-500`.
- [x] `docs/design-system/README.md` — remove `muted` from the known contrast gaps.
- [x] `docs/design-system/components/ErrorScreen/README.md` — remove the known issue of `muted`. Add `dark:text-zinc-400` to the class list.
- [ ] At the archive (README §9): add the requirement to `openspec/specs/front-error-ui/spec.md`.

## 3. Checks

```bash
pnpm --filter front test error-screen
```

```bash
pnpm --filter front lint
```

```bash
pnpm --filter front build
```

```bash
pnpm security:check
```

## 4. Results

Before the code: the test "Error ID colors" failed for the expected reason: `expected [ 'text-sm', 'text-zinc-500' ] to include 'dark:text-zinc-400'`. The 5 other tests of `error-screen.spec.tsx` passed.

After the code:

- `pnpm --filter front test error-screen`: 6 tests passed. `pnpm --filter front test`: 27 files, 134 tests passed.
- `pnpm --filter front lint`: no error.
- `pnpm --filter front build`: passed, after `pnpm --filter @repo/shared build`, with `NEXT_PUBLIC_API_URL=http://localhost:3000` of `apps/front/.env.example`. The built CSS has the rule `.dark\:text-zinc-400`.
- `pnpm security:check`: 0 errors. The review hits are in files of the back app.
