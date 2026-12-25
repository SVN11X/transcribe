# 0002. Detect meeting avatars and cameras with simple rules

- Status: proposed
- Date: 2026-12-25
- Proposed by: Claude Code
- Accepted by: pending

## Context

A meeting with no cameras and no shared screen produced many captures. One was forced every 45 seconds, and a change of speaker counted as a new screen.

## Decision

`src/captures.js` looks for round avatars centered on the screen with little text around them. While that lasts, one capture is kept. When the avatars sit in a side or top strip, the screen counts as shared content. The 45 second rule now also needs a visible change.

People on camera are found by looking at the moments before and after each one. Their area keeps moving between cuts and has almost no flat color, while a shared screen that scrolls has flat backgrounds. When people fill the screen, one capture is kept. Small changes near the sides and the top, where thumbnails and clocks sit, do not count. The page therefore checks the whole video first and saves the chosen moments after that.

## Alternatives considered

An AI model in the browser. It adds a download and a third-party dependency.

## Consequences

- No new dependency. About 10 ms per checked moment in the browser test.
- A video or a fast photo slideshow played in the shared screen can look like a camera, so some of its moments can be skipped. In one test, 4 of about 30 photos shown for 5 seconds each were skipped.
- An edit that only touches the outer 15 percent of the sides or the top 20 percent is saved only when it is large.
- A shared slide with a large centered circle and little text can look like an avatar. It is saved only if the screen changes a lot.
- The rules were tuned on public meeting recordings from Wikimedia Commons and checked on parts not used for tuning. The camera gallery was assembled from two public clips of people talking. No recording is stored in the repository.
