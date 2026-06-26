# LockBox Agent Spec

The agent is a visible Windows console process. On startup it prints:

```text
LockBox Agent is running. This device is managed by your organization.
```

Startup flow:

1. Load `config.json`.
2. Check Administrator privileges.
3. Queue `AGENT_PERMISSION_WARNING` if not elevated.
4. Send heartbeat.
5. Fetch policy.
6. Apply policy.
7. Poll every configured interval.

The agent applies only four feature areas:

- USB storage policy.
- Website blocking policy.
- Clipboard policy.
- File monitoring policy.

The agent never reads clipboard content, uploads file contents, captures screenshots, logs keystrokes, accesses camera/microphone, or runs in stealth mode.

