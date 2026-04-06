# codex-discord-bot

`codex-discord-bot` is a private Discord bot for talking to Codex from Discord while giving Codex
access to a mounted local working directory.

It is aimed at a single-user setup and works especially well for markdown-based knowledge bases and
personal wiki workflows inspired by Andrej Karpathy's `llm-wiki` idea:
https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f

## What It Does

- forwards Discord messages to Codex without slash commands
- keeps one daily Codex thread per Discord channel
- supports `/new` to reset the current thread for the channel
- lets Codex work directly against a mounted local directory
- supports web search and link fetching through Codex
- saves allowed Discord attachments locally and exposes them to Codex
- passes image attachments to Codex as `local_image`

## Requirements

- Docker and Docker Compose
- a Discord bot token
- a Discord user ID
- a Discord channel ID if using a server channel
- a local Codex login available in `~/.codex`
- a local directory to mount as the working directory

## Setup

1. Install Codex and log in locally.

```bash
codex login
codex login status
```

`codex login status` should report that Codex is logged in before running the bot in Docker.

2. Create a Discord bot in the Discord Developer Portal.

Enable:

- `MESSAGE CONTENT INTENT`

Invite the bot with permissions for:

- reading messages
- sending messages
- reading message history

3. Copy the example environment file.

```bash
cp .env.example .env
```

4. Fill in `.env`.

At minimum, set:

- `DISCORD_BOT_TOKEN`
- `DISCORD_USER_ID`
- `DISCORD_CHANNEL_ID`
- `WORKING_DIRECTORY`

Optional settings:

- `ATTACHMENT_STORAGE_DIR`
- `ALLOWED_ATTACHMENT_EXTENSIONS`
- `CODEX_MODEL`
- `CODEX_REASONING_EFFORT`

5. Start the bot.

```bash
docker compose up --build
```

## Local Development

For local development without Docker:

```bash
npm install
npm run dev
```

## Docker Volumes

The Docker setup mounts:

- `${WORKING_DIRECTORY}` into `/workspace/project`
- `./.local-data` into `/app/.local-data`
- `${HOME}/.codex` into `/root/.codex`

This allows the container to reuse the local Codex login and work directly against the mounted
directory.

## Runtime Defaults

By default, the bot is configured to:

- enable Codex web search
- enable network access
- use `approvalPolicy: "never"`
- use `sandboxMode: "danger-full-access"`

The model and reasoning effort can be configured through `.env`.
