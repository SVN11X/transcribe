# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/2.0.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- The Worker uses Whisper large v3 on Groq first and falls back to the turbo model on Workers AI, then on Groq. The page and the document name the models used.

### Fixed

- People moving on camera, or a change of speaker, no longer produce repeated captures.
- A meeting with no cameras and no shared screen no longer produces a capture every 45 seconds or on each speaker change.
