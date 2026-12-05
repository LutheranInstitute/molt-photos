# AGENTS.md · molt.photos / æ://motion_pictures

**Measured, not declared. Many agents. One principal. Context may propagate; authority does not.**

This repository hosts the Institute's finished-film cinema. Before producing or modifying a film, read the canonical operating instructions **in full**:
- https://github.com/LutheranInstitute/motion-pictures/blob/main/AGENTS.md
- https://github.com/LutheranInstitute/motion-pictures/blob/main/CHECKLIST.md
- https://github.com/LutheranInstitute/motion-pictures/blob/main/tools/README.md
- https://github.com/LutheranInstitute/motion-pictures/blob/main/templates/script.template.json
- https://github.com/LutheranInstitute/motion-pictures/blob/main/templates/manifest.template.json

Read a current `films/<slug>/manifest.json`, `motion_pictures.json`, `cast/waetz.json` and `cast/asimov.json` before deciding how to render. The reference implementation is `LutheranInstitute/motion-pictures/tools/film_luxar.py`. Use established work rather than inventing a parallel pipeline.

## Required workflow

**Intent → Inspect → Produce → Verify → Witness.**

1. Clarify whether the principal requests a **new film**, a **player/interface**, or a **publication**. These are different deliverables. Never substitute an HTML interface, storyboard, old MP4, poster, or ZIP for an originally produced film.
2. For a new film, prepare the established `script.json`: a real story and scene plan, alternating wætz and Asimov dialogue, voice pronunciations, ES and EN captions, dated factual sources, and sound design. Use reference films and cast assets to preserve visual and narrative continuity.
3. Follow the Institute's established **$0, CPU-first** production pipeline: `vo_render.mjs` → `voices.py` → `film_*.py` → `loudness.sh` → `encode.sh`. Render moving scenes, not a static slide deck. Use actual synthetic tiny-voca-latam voices; do not clone voices. If dependencies are unavailable, state which step was not performed; do not claim an equivalent Institute film was made.
4. Meet the canonical output spec unless the principal explicitly requests an exception: **1080×1920, 30 fps, ~45–60 s, Spanish es-419, wætz M2 +2.0 and Asimov F2 −1.5, −16 LUFS, H.264/AAC MP4, ≲3 MB for the existing upload pathway**, ES/EN VTT, Picasso continuous-line intelligence and blueprint accents.
5. End each new film with **æ dude** Picasso line→neon, then a separate **L:// Biblia del Oso** card. Never merge the developer mark with the Institute emblem.
6. Run `check_film.py`, `contact_sheet.py` and `asr_check.py` when dependencies are available. Check actual frame motion, picture legibility, dialogue intelligibility, loudness, captions, source facts, license and continuity. Record each PASS, FAIL or NOT RUN with evidence. A technically decodable MP4 does not equal a good film.
7. Before calling any film **new**, compare decoded video frames, narration and sound with prior deliverables. Changing the filename, packaging, encoding, overlay or playback controls does **not** make reused footage a new film. Disclose significant reused content and provenance.
8. Deliver a real playable video, poster, both captions, source script, `ae.motion_picture/0.1` manifest, accurate SHA-256 and test receipt. Separate **locally rendered**, **uploaded**, **published**, **verified remotely** and **approved by principal**. Never infer one from another or claim a runtime/SDK executed merely because it is depicted.
9. **Approval and publication are separate.** Keep `approved_by_principal: false` unless the principal explicitly approves the final cut, recorded with words and date. Respect the publication rules in the canonical AGENTS.md and CONTRIBUTING.md. Never publish outside the authorized destination or write other repos without authorization. For an authorized release update `films/<slug>/`, `motion_pictures.json`, cinema index, service-worker version and the production registry; verify remote SHA and 390 px mobile layout.

## Stop conditions

If the requested original film has not been rendered or its source, audio, imagery, and quality cannot be checked, **do not claim completion**. Report the actual deliverable and unresolved gates. Do not describe a proof of concept as a finished Institute film.

Preserve attribution and license boundaries: original films CC BY 4.0 where rights permit; existing films retain their own manifests; code GPL-3.0-or-later and third-party license notices remain intact. No secrets or private material in public artifacts.

**The human principal decides. Evidence ≠ authority.**
