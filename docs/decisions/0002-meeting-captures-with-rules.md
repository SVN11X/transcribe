# 0002. Detect meeting avatars with simple rules

- Status: proposed
- Date: 2026-12-25
- Proposed by: Claude Code
- Accepted by: pending

## Context

A meeting with no cameras and no shared screen produced many captures. One was forced every 45 seconds, and a change of speaker counted as a new screen.

## Decision

`src/captures.js` looks for round avatars centered on the screen with little text around them. While that lasts, one capture is kept. When the avatars sit in a side or top strip, the screen counts as shared content. The 45 second rule now also needs a visible change.

## Alternatives considered

An AI model in the browser. It adds a download and a third-party dependency.

## Consequences

- No new dependency. About 10 ms per checked moment in the browser test.
- Meetings with cameras on can still produce repeated captures.
- A shared slide with a large centered circle and little text can look like an avatar. It is saved only if the screen changes a lot.
- The rules were tested on synthetic meetings only, not on a real recording.
