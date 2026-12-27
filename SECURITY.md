# Security policy

## Supported versions

The `master` branch is supported. Security fixes are applied to the default branch; there are no long-term support release lines.

## Reporting a vulnerability

Do not disclose security vulnerabilities in public GitHub issues.

Please report privately through GitHub's private security advisory workflow for
this repository when available, or contact the maintainer through the channels
listed on <https://github.com/hieudoanm>.

Include reproduction steps, affected versions or commits, platform details, and
any relevant logs with secrets and personal data removed.

## Security posture

Open Chat is a self-hosted team chat server:

- message content and workspace data are sensitive user data — access control
  checks must be enforced server-side on every query;
- authentication tokens and passwords must never be logged or committed;
- the server is designed for self-hosting; there is no telemetry.

## Sensitive areas

Extra review is required for changes involving:

- authentication and session/token management;
- authorization checks on workspace, channel and message access;
- real-time message delivery and websocket authentication;
- file uploads (type validation, size limits, storage paths);
- SQL or query construction.
