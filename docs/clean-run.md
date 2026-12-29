# Clean copy reproduction

The acceptance path is a copy of the repository **without** `node_modules` or `dist`.
On Windows 11 x64 / Node 24.14.0 / pnpm 9.15.4 / Chrome 159 (headless, SwiftShader):

```powershell
# copy the package, excluding node_modules and dist
robocopy . ..\clean\aervane-k65 /E /XD node_modules dist .git tmp-shots tmp-svg
cd ..\clean\aervane-k65\reference

pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm verify
```

The reference page is then served by `pnpm serve 4173` (or any static server rooted at
`reference/dist`). `pnpm verify` starts its own loopback static server, launches the system
Chrome, and writes `../docs/evidence/verify.json`; the clean copy has its own evidence
directory, so it does not overwrite the delivered evidence.

The actual run recorded for this delivery is in
[`evidence/clean-run.txt`](evidence/clean-run.txt). It ended with `clean-run: OK` and
reported 29 `PASS`, 0 `FAIL`, 3 `MANUAL` (V5/V6 are visual review; Q7 is the clean-run
self-reference, which only becomes PASS in the primary copy after this log is present).
In the primary copy, a subsequent `pnpm verify` reports 30 `PASS`, 0 `FAIL`, 2 `MANUAL`
(V5/V6).

Notes:

- `pnpm install` needs registry access. The running page does not.
- `playwright-core` does not download a browser; a system Chrome/Chromium is required.
  Set `CHROME_PATH` if `channel: chrome` cannot find it.
- The clean run used the same pnpm lockfile and package versions as the primary copy.
- `pnpm verify` may take 20–40 s on SwiftShader because the exploded animation is
  sampled while software rendering is slow; on a hardware GPU it is faster.
