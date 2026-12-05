# VibeLens

**See the AI attribution behind any public GitHub repository.**

VibeLens is an open-source browser extension that inspects explicit Git commit attribution signals. It shows the share of scanned commits with recognized AI agent identities, per-agent counts, monthly history and downloadable evidence. No backend, account, API token, or AI classifier is needed.

## Install (Chrome / Edge)

1. Clone this repository or extract the source ZIP.
2. Open `chrome://extensions` (Edge: `edge://extensions`).
3. Enable **Developer mode** and select **Load unpacked**.
4. Select the `extension/` folder (the folder containing `manifest.json`).
5. Open a public GitHub repository. Click **VibeLens** on the page or the browser toolbar, choose a commit limit, and click **Scan**. Keep the panel open until it finishes.

This is an unpacked development release, not a Chrome Web Store listing. Firefox support is not included in v0.1.

## What it measures

The numerator is the number of unique scanned commits with at least one recognized identity in the GitHub author/committer login, Git author/committer email or a final `Co-authored-by` trailer. The denominator is all unique commits scanned. A commit tagged with two agents counts once toward the total attributed share but once for each agent in the breakdown.

| Agent | Example explicit signal |
|---|---|
| Claude | `noreply@anthropic.com` |
| OpenAI Codex | `chatgpt-codex-connector[bot]`, `noreply@openai.com` |
| GitHub Copilot | `copilot-swe-agent[bot]`, `copilot@github.com` |
| Cursor | `cursoragent@cursor.com` |
| Devin | `devin-ai-integration[bot]` |
| Google Jules | Known Jules bot handles |
| Gemini | Known Gemini Code Assist bot handle |
| OpenCode | `noreply@opencode.ai` |
| Aider | Explicit `Co-authored-by: aider <...>` |

Rules are a conservative starter allowlist, not comprehensive or independently authenticated. Some aliases may change or may have incomplete coverage. Commit metadata can be forged, suppressed, rewritten, or inherited from other repositories. An attributed commit is not necessarily fully AI-written, and an unattributed commit is not necessarily human-written. This is **not a vibe-coding detector, a code-quality score, or a percentage of AI-generated lines**. Ordinary Dependabot or GitHub Actions commits do not count as AI merely because they are bots.

## Coverage and API limits

The extension reads commits reachable from the default branch, newest pages first, pinning the first returned head SHA for subsequent pages. Other branches are not scanned. Author dates are used for monthly buckets. Choose 100, 500, 1,000 or 5,000 commits. The report identifies full history versus a limited or interrupted scan; incomplete scans must not be presented as whole-repository measurements. Monthly bins are based only on scanned commits. GitHub public API limits are shared by IP (normally 60 unauthenticated requests/hour); a 5,000-commit scan uses up to 51 requests. Network errors, cancellation and rate limits may interrupt analysis. No private repositories are supported.

## Privacy and permissions

- Requests go directly to `api.github.com`, only after clicking Scan. No analytics, telemetry, remote code, or separate server.
- `activeTab` identifies the current GitHub repository when the toolbar popup is opened.
- A GitHub content script displays the on-page dashboard; its iframe loads the packaged extension UI.
- Public commit metadata is processed locally. Reports contain repository name, head SHA, counts, matched commit SHAs and evidence roles (not commit messages or email addresses).
- Export is opt-in. Reports are not persisted by the extension. Closing the dashboard can cancel the scan.

## Development

Node.js 20+; no npm dependencies.

```bash
npm test
```

Tests cover exact attribution signals, false positives, overlapping agents, deduplication, URL parsing, pinned pagination, sample limits, partial failures and empty repositories. The extension is Manifest V3. CI runs unit tests and syntax checks. The 12 local unit tests passed; the automated Chromium smoke test did not complete in the build environment. Browser integration, live API behavior and Chrome Web Store review remain to be verified.

## Roadmap

- [x] Local metadata classifier and public repository scan
- [x] Browser dashboard and JSON evidence export
- [ ] Persistent caching and optional local token support
- [ ] Comparison view, shareable cards and README badges
- [ ] Firefox port and browser-store release
- [ ] Public, labeled evaluation dataset and rule precision analysis

## References

- [GitHub REST: list commits](https://docs.github.com/en/rest/commits/commits#list-commits)
- [GitHub REST rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
- [Agent identity examples](https://github.com/jphme/github-coding-agent-tracker)
- [Claude attribution example](https://github.com/anthropics/claude-code/issues/103211)
- [Related work: agentblame](https://github.com/mesa-dot-dev/agentblame)

MIT license.
