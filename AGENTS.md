# AGENTS.md

Personal blog and portfolio monorepo (pnpm workspaces). Packages:

- `front-end` — Next.js 16 (App Router, Turbopack) static site. The primary product. Scripts in `front-end/package.json`.
- `cloud` — AWS CDK infrastructure (TypeScript). Scripts in `cloud/package.json`.
- `back-end/demo` — a demo AWS Lambda (Express) that is bundled by the `cloud` stack and, separately, containerized for AWS Lambda via `back-end/docker-compose.yaml`.

## AWS account access

Oleksii's projects are hosted in AWS account `026090449790` (region `eu-west-1`). <!-- pragma: allowlist secret --> The read-only investigator role and its permission boundary are documented in [gha-aws-oidc](https://github.com/AlexeyPopovUA/gha-aws-oidc#ai-agent-read-only-investigator).

### Cloud and headless agents

Cursor cloud agents and other headless agents assume `arn:aws:iam::026090449790:role/ai-agent-readonly-investigator` with external ID `ai-agent-readonly-investigator` and a session name like `ai-agent-cursor`. The IAM user has no direct permissions; only the assumed role does. Take `AGENT_INVESTIGATOR_AWS_ACCESS_KEY_ID` and `AGENT_INVESTIGATOR_AWS_SECRET_ACCESS_KEY` from env secrets and map them only onto the source profile below. Never copy them onto `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` (or any other generic AWS credential env vars) globally.

`~/.aws/config`:

```ini
[profile agent-investigator-user]
region = eu-west-1 # pragma: allowlist secret
aws_access_key_id = <AGENT_INVESTIGATOR_AWS_ACCESS_KEY_ID>
aws_secret_access_key = <AGENT_INVESTIGATOR_AWS_SECRET_ACCESS_KEY>

[profile agent-investigator]
region = eu-west-1 # pragma: allowlist secret
source_profile = agent-investigator-user
role_arn = arn:aws:iam::026090449790:role/ai-agent-readonly-investigator
external_id = ai-agent-readonly-investigator
role_session_name = ai-agent-cursor
duration_seconds = 3600
```

The `pragma: allowlist secret` markers are not AWS configuration. The CLI ignores them. Verify with `aws sts get-caller-identity --profile agent-investigator`.

- Allowed: describing and listing resources, reading S3 object content, Lambda configuration and environment variables, and CloudWatch Logs.
- Denied, and must not be attempted: secret values (`secretsmanager:GetSecretValue`, SSM parameter values).
- Never print, log, or commit credentials. Do not write or deploy with this role.

### Agents on the developer's machine

Prefer asking the developer to authenticate locally via the AWS CLI (`aws login` or `aws sso login`, or their existing local profile) instead of using the investigator keys. Ask before running anything that changes resources.

## Cursor Cloud specific instructions

### Runtime / toolchain
- Node is pinned to `24.22.3` (latest Node.js 24 Krypton release) and pnpm to `12.23.0` (see `mise.toml` / `.nvmrc` / `package.json#packageManager`). `mise` is not installed here; Node 24 is provided via `nvm` and pnpm via `corepack`. The base image ships a different Node (`/exec-daemon/node`, v22) earlier on `PATH`; a one-time `~/.bashrc` edit prepends the nvm Node 24 bin so interactive agent shells default to Node 24. The startup update script also activates Node 24 + pnpm itself, so it does not rely on that shell config.
- Always run repo commands with pnpm workspace filters, e.g. `pnpm --filter front-end <script>`.

### front-end (main app)
- Dev server: `pnpm --filter front-end dev` (serves on `http://localhost:3000`). The `predev`/`prebuild` step (`generate-llm-assets.ts`) regenerates `public/llms*.txt` and `public/blog|portfolio/**/index.md` on every dev/build — do not hand-edit those generated files.
- Lint / test / build: `pnpm --filter front-end lint`, `pnpm --filter front-end test` (vitest), `pnpm --filter front-end build`. `output: 'export'` so the build emits a static site to `front-end/out/`.
- The build renders Mermaid diagrams with Puppeteer. Locally it uses Puppeteer's bundled Chromium (downloaded during `pnpm install`), so no `PUPPETEER_EXECUTABLE_PATH` is needed — unlike CI (`.github/workflows/front-end.yml`), which points it at a system Chrome.

### cloud (AWS CDK)
- Type-check (the CI gate): `pnpm --filter cloud type-check`.
- `cdk synth` / `cdk diff` / `deploy` read AWS settings from env vars (see `cloud/cfg/configuration.ts`): `AWS_ACCOUNT`, `AWS_DEPLOYMENT_REGION`, `HOSTED_ZONE_ID`. Optional `IMAGE_PROXY_ORIGIN_DOMAIN` retargets the images proxy origin (defaults to `dqdoi2i9o4m2u.cloudfront.net` when unset). Without account/region/zone id, `cdk synth` fails with an invalid S3 bucket name (`cdk-hnb659fds-assets--`). With any placeholder account/region it synths fine (Lambda is bundled via esbuild — no Docker required for synth). Actual `deploy` additionally needs real AWS credentials (CI uses OIDC).

### back-end/demo
- Type-check with `cd back-end/demo && npx tsc -p tsconfig.json --noEmit`. It is a Lambda, not a local dev server. Its container flow (`back-end/docker-compose.yaml`) needs Docker, which is not installed in this environment.

### Git hook
- `.husky/pre-commit` runs `pnpm test` only when files under `front-end/content/` or `front-end/lib/image-manifest.json` are staged.
