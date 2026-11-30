# æ://motion_pictures · molt.photos

**Motion = state.** L:// LAB's screening room, with **wætz** and **Asimov** as the house stars and hosts.

[Español](README.md) · **Sala: <https://lutheraninstitute.github.io/molt-photos/>** · index: [`motion_pictures.json`](motion_pictures.json)

## The idea

Each film is a **molt**: a sequence of states shed frame by frame.

| state | meaning |
| --- | --- |
| 🛬 | the idea lands (brief) |
| 💧 | voice: script and open voices |
| 🦞 | the molt: frames render one by one |
| 🧶 | the weave: voice, music and frames are cut together |
| 📟 | the receipt: script, voices/models, sources, license, SHA-256 of the MP4 |

- `æ://motion_pictures/<slug>` resolves to a manifest: `films/<slug>/manifest.json` (`ae.motion_picture/0.1`).
- `molt.photos/<slug>` is its public view: `films/<slug>/` in this sala.

## Cast

| character | role | EN voice | ES voice | sheet |
| --- | --- | --- | --- | --- |
| **wætz** | root voice · the idea | tiny-voca F2 “nous girl” | tiny-voca-latam es-419 F2 | [`cast/waetz.json`](cast/waetz.json) |
| **Asimov** | build voice · the plan | tiny-voca M2 “hermes-agent” | tiny-voca-latam es-419 M2 | [`cast/asimov.json`](cast/asimov.json) |

Asimov 1 © Menlo Research, CERN-OHL-S-2.0 (renders of the unmodified CAD).

## Season 1

| slug | title | length | language |
| --- | --- | --- | --- |
| [`opensourcesince1517-es`](films/opensourcesince1517-es/) | #opensourcesince1517 (voices of wætz and Asimov) · **CC BY 4.0** | 59.7 s | es-419 (ES/EN captions) |
| [`waetz-asimov-01-es`](films/waetz-asimov-01-es/) | wætz & Asimov · 01 | 23.5 s | es-419 |
| [`waetz-asimov-01-en`](films/waetz-asimov-01-en/) | wætz & Asimov · 01 (EN) | 23.5 s | en |
| [`laboratorio-de-voz-es`](films/laboratorio-de-voz-es/) | Open voice lab (voices of wætz and Asimov) | 48.7 s | es-419 |

*Voice lab:* the published `video.mp4` is a delivery copy of the master `tvl-lab-demo-es.mp4` (SHA-256 `680f35f3…a9dc`): picture copied bit-for-bit, audio re-encoded AAC 163 → 128 kbps to fit the connector's 4.5 MB upload limit. Both hashes are in the receipt.

## Rules

- **No voice is cloned without the person's permission.** Voices are built-in synthetic speakers of open models.
- **Evidence ≠ Authority:** supervision informs, the human decides. **Yael approves the final cut**; until then every manifest says `approved_by_principal: false`.
- **Many agents. One principal. HUMAN://ROOT.**

## Licenses (pending Yael's decision)

- Films (video, posters, captions, scripts): **CC BY-SA 4.0** ([LICENSE-FILMS.txt](LICENSE-FILMS.txt)).
- Exception chosen by Yael ("más libre", freer): **#opensourcesince1517** is under **CC BY 4.0** (<https://creativecommons.org/licenses/by/4.0/>); attribution in its `manifest.json`. It uses the æ dude assets (CC BY 4.0).
- Code: **GPL-3.0-or-later** ([LICENSE](LICENSE)).
- Voice models: tiny-voca and tiny-voca-es **Apache-2.0**; tiny-voca-latam **GPL-3.0-or-later**.
- Fonts: Nimbus Sans Narrow Bold (URW, AGPL-3.0 with font exception), JetBrains Mono (OFL-1.1).
- The origin of the illustrated workshop stills in wætz & Asimov 01 was not recorded; each receipt lists it as unknown.

## The sala

Static, phone-first, no external requests (CSP `default-src 'self'`), offline after first visit (service worker for the shell; videos stream from the site). Rebuild manifests, captions and pages with `python3 tools/build.py` (needs `ffprobe`).

## Pointing molt.photos later (not done)

Add a root `CNAME` file containing `molt.photos`; at the registrar point the apex `A` records to `185.199.108.153`–`185.199.111.153` (plus `AAAA` `2606:50c0:8000::153`–`8003::153`) or `ALIAS` to `lutheraninstitute.github.io`, and `www` `CNAME` to `lutheraninstitute.github.io`; then set the custom domain in Settings → Pages and enforce HTTPS. This repo does not touch DNS or the registrar.
