# 0.1.0-alpha.5 release notes

Part 05 adds cloud-oriented runtime configuration and a deliberately narrow offline attendance workflow.

Implemented:

- Production start, migration, health, cookie, pool, upload-path, shutdown, and error-handling configuration.
- Render Blueprint configuration without deployment or credential values.
- PWA manifest, versioned service worker, cached shell, and authenticated-API cache exclusion.
- IndexedDB storage for explicitly downloaded assigned sessions and attendance events.
- One offline device assignment per session.
- Batch synchronization with per-event acknowledgements, retries, duplicate protection, assignment checks, enrollment checks, and conflict responses.
- Staff connection and synchronization states.

Not verified in this environment:

- Live cloud deployment, PostgreSQL migration, browser PWA install, iPhone Safari, Android Chrome, camera hardware, network interruption, restart recovery, backup/restore, and multi-user pilot execution.
