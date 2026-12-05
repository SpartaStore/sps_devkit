# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.2.x | ✔ |

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

- Use GitHub's private vulnerability reporting on the repository (*Security → Report a vulnerability*), or
- contact SPARTA STORE privately on Discord: <https://discord.gg/33T4U3VeZT> (open a ticket and ask for a
  security contact).

Include the version, a description, reproduction steps and the impact you expect. We aim to acknowledge
reports within 72 hours and to publish a fix and advisory once a patch is available. Reporters are
credited unless they prefer otherwise.

## Scope

In scope: permission bypasses with server-side impact, ways to make SPS DEVKIT spawn networked entities
or affect other players, code execution through imports or generated code, NUI injection, data
exposure.

Out of scope: reading local game data with a modified client (any client can already do this), issues in
third-party libraries that exported code targets, and social engineering.

See [docs/security-review.md](docs/security-review.md) for the design and known limits.
