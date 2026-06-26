# LockBox Product Spec

LockBox is a lawful endpoint-control MVP for authorized Windows devices. The system allows an admin to manage policy from an Electron desktop app connected to an Express API server. Windows devices run a visible Go agent that polls outward for policy and reports events.

## MVP Features

- USB storage allow/block.
- Website allow/block foundation using hosts-file blocking.
- Clipboard allow/block without collecting clipboard content.
- File monitoring for create, modify, rename, and delete metadata.

## Explicitly Out of Scope

- Hidden or stealth installation.
- Keylogging.
- Screenshots.
- Webcam or microphone access.
- Password collection.
- Clipboard content collection.
- File content upload.
- Browser history collection.
- Kernel drivers, DNS proxies, WebSockets, MQTT, Kafka, Redis, Docker, Kubernetes, PostgreSQL for MVP.

