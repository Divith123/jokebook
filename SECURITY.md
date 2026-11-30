# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |
| < 1.0 | No |

Security fixes are released on the latest 1.x version.

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability. Use GitHub's private vulnerability reporting for this repository:

https://github.com/Divith123/jokebook/security/advisories/new

If private reporting is unavailable, email **divithselvam23@gmail.com** with:

- The affected version and operating system.
- A description of the impact.
- Reproduction steps or a minimal proof of concept.
- Any relevant logs with tokens, passwords and personal data removed.

Please allow time to reproduce and assess the report before public disclosure. You will receive an acknowledgement when the report is reviewed.

## Scope

Jokebook runs package-manager and Skills CLI commands while creating a product. It treats command output and catalog data as untrusted, redacts likely secrets from error reports, closes stdin for child processes, refuses non-empty destinations and verifies downloaded skill identities before moving a staged project into place.

Reports about the following are in scope:

- Command injection or unsafe argument handling in the CLI.
- Secret or credential leakage in output, logs or error details.
- Path traversal or unsafe destination handling.
- Tampering with the starter archives, catalog verification or skill provenance checks.
- A generated product that exposes a security issue caused by the starter itself.

Reports about third-party packages, registries or generated sample credentials should go to the relevant upstream project. The generated PostgreSQL configuration uses development-only settings; it is not a production deployment template.

## Safe harbour

Good-faith security research that follows this policy will not be treated as a violation of the Code of Conduct. Do not access, modify or exfiltrate other users' data, and do not disrupt the npm registry or GitHub.
