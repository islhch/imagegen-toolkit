# Contributing

Thanks for your interest in improving this project. It is a small, zero-dependency toolkit; focused PRs with a clear rationale are easiest to review.

## Before you start

- Read [README.md](README.md) and [OTHER_AGENTS.md](OTHER_AGENTS.md).
- For security issues, do **not** open a public issue. Use GitHub's private vulnerability reporting (**Security → Report a vulnerability**) or contact the maintainer privately.
- Do not include API keys, relay URLs, local config files, or generated images in issues or PRs.

## Fork and branch

1. Fork the repository on GitHub.
2. Clone your fork and add the upstream remote:

   ```bash
   git clone https://github.com/<your-user>/<repo>.git
   cd <repo>
   git remote add upstream https://github.com/<owner>/<repo>.git
   git fetch upstream
   ```

3. Branch from `upstream/main`:

   ```bash
   git switch -c feat/short-description upstream/main
   ```

   Use `feat/`, `fix/`, `docs/`, `chore/`, or `ci/` prefixes.

## Local checks

Run the same checks as CI (Node 20 or 22):

```bash
node --check mcp/server.mjs
node --check setup.mjs

node -e "for (const f of ['.zcode-plugin/plugin.json','package.json']) JSON.parse(require('fs').readFileSync(f,'utf8')); console.log('JSON OK')"

printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | IMAGE_GENERATION_PROXY=off node mcp/server.mjs > /tmp/mcp-smoke.jsonl

node -e "const fs=require('fs'); const lines=fs.readFileSync('/tmp/mcp-smoke.jsonl','utf8').trim().split('\n').map(JSON.parse); if(lines.length!==2) throw new Error('expected 2 responses'); if(!lines[1].result.tools?.[0]?.inputSchema?.properties?.prompt) throw new Error('tool schema missing'); console.log('MCP handshake OK')"
```

On Windows, use a path that both Git Bash and Node can see (for example `./.mcp-smoke.jsonl`); `/tmp` may resolve differently.

For a live image-generation test you need a relay key:

```bash
node setup.mjs
```

This writes `~/.zcode/image-generation.json`. **Never commit that file.** Generated images go to `generated-images/`, which is gitignored.

## Coding guidelines

- Keep the MCP server **zero-dependency and stdio-only**. Do not add npm dependencies or start a local HTTP server.
- Keep the skill at `skills/generate-image/SKILL.md`. The loader convention is `skills/<name>/SKILL.md`; do not flatten it.
- The version is fixed at **0.1.0** for now. Do not bump `package.json`, `.zcode-plugin/plugin.json`, or `SERVER_VERSION` in a PR; releases and tags are handled by the maintainer.
- Preserve the security model: workspace-only paths, no overwrite, size limits, https-only downloads with checked redirects, key redaction, and untrusted relay text being folded and quoted.
- Keep parameter descriptions in `mcp/server.mjs` and the parameter tables in the READMEs in sync.
- Update the relevant docs when behavior or parameters change: [README.md](README.md), [README_CN.md](README_CN.md), [OTHER_AGENTS.md](OTHER_AGENTS.md), and the skill references.

## Commit messages

Use Conventional Commits:

```text
feat: add <capability>
fix: correct <behavior>
docs: update <document>
chore: update <metadata>
ci: adjust <workflow>
```

Keep commits focused. Splitting unrelated changes into separate commits is preferred.

## Pull request

1. Push your branch to your fork:

   ```bash
   git push -u origin feat/short-description
   ```

2. Open a PR against `main` and fill in the PR template.
3. Make sure CI is green.
4. Address review comments by pushing new commits; avoid force-pushing unless asked.
5. Keep the branch current:

   ```bash
   git fetch upstream
   git rebase upstream/main
   git push --force-with-lease
   ```

PRs are merged by maintainers, usually with a squash merge. A good PR:

- Explains the problem and the approach.
- Includes the manual verification you ran, and notes if live generation was not possible.
- Avoids unrelated formatting or refactors.
- Contains no secrets, config files, or generated images.
- Keeps the version at 0.1.0.

## Release process

Maintainers create annotated tags (`v0.1.0`, …). Pushing a `v*` tag triggers `.github/workflows/release.yml`, which packages `image-generation-toolkit.zip` and publishes a GitHub Release with a SHA-256 checksum. Do not create release tags from a PR branch.

## License

By contributing, you agree that your contributions are licensed under the Apache License 2.0; see [LICENSE](LICENSE).
