# Roblox Joiner Pages

Static GitHub Pages join helper for Roblox public servers and private server links.

## What it does

- Public server join links using:
  - `placeId`
  - optional `gameInstanceId`
  - optional `launchData` (from `games/start` links)
- Roblox app links such as `roblox://experiences/start?placeId=...&gameInstanceId=...` can be pasted into `/menu`; the Windows app also accepts raw `roblox://` links.
- `games/start` deep-launch links like `https://www.roblox.com/games/start?placeId=...&launchData=...`
- Private server join links using:
  - Roblox share links like `https://www.roblox.com/share?code=...&type=Server`
  - Roblox game URLs with `privateServerLinkCode=...`
- Froststrap-style invite parsing from pasted links
- Simple menu page for generating join links
- Dedicated private servers page with curated and community-submitted share links — copy any join link and share it with friends, no account needed
- Changelogs page
- Windows desktop app (`windows-app/`) that pastes a link and instantly launches Froststrap with it, plus auto-rejoin and an in-app server browser. The invite, servers and sniper pages can hand a join straight to the app with "Open in Arctic Joiner".

## Routes

- `/` - the home page: links to every tool and the Windows app
- `/menu` - manual input page
- `/invite` - opens a generated join page
- `/ps` - private servers and community submissions — share globally with GitHub login (no tokens to paste)
- `/changelogs` - website update history

## Global server sharing (`/ps`)

Servers are stored as GitHub issues in this repo, so they're visible to everyone across devices.

- **Copy any join link** — works for everyone, no login needed.
- **Share your own server** — click "Log in with GitHub" (device flow: enter a code at github.com/device), paste a Roblox share link, and it's posted globally as a community server.
- **Personal vs Community** — choose "Personal" to save a server just for yourself (shown in "My Servers"), or "Community" for everyone to see.
- **Delete** — when logged in, you can delete servers you added.
- **Discord notifications** — set a Discord webhook URL to get a message whenever a server is shared.

### One-time setup

To enable global sharing, create a GitHub OAuth App at https://github.com/settings/developers and set its Client ID as `GITHUB_CLIENT_ID` in `app.v2.js`. No personal access tokens are needed.
- `/snipe` - user sniper: find and join a specific user's public server (keeps a saved watch target)
- `/servers` - servers (Browse / Hop / Watch): see every public server with live player counts, join one or copy its link, hop to a fresh server, or watch for an open slot

Examples:

- Public place only:
  - `/invite?placeId=606849621`
- `/invite?placeId=606849621&launchData=9db6585a-9598-4de7-981d-a82cab6bdec2`
- Public exact server:
  - `/invite?placeId=606849621&gameInstanceId=b7b55207-ab2f-4b62-acd7-7f5962b13a26`
- Private server:
  - `/invite?privateCode=c3a6b94b1cb67c41bd28313b491424ce`

## Supported private link formats

- `https://www.roblox.com/share?code=...&type=Server`
- `https://www.roblox.com/games/1962086868/Tower-of-Hell?privateServerLinkCode=00589493508464507079428306544385`

## Notes

- Public joins can open Roblox directly using a `roblox://` deep link.
- Private joins can open Roblox directly using:
  - `roblox://navigation/share_links?code=SHARE_CODE&type=Server`
- In private mode, opening a normal non-forcing game page is only possible if a public `placeId` is known separately.

## Tech

- Plain HTML
- Plain CSS
- Plain JavaScript
- GitHub Pages static hosting

## Made by

- Built for **Arctic-Dex**
- Implemented with help from **Cline**

## Publishing

This repo is designed for GitHub Pages from the `main` branch root.