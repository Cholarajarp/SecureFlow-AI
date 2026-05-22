# Security Policy

SecureFlow AI handles sensitive compliance evidence, questionnaire content, and enterprise security claims. Security reports are appreciated and will be treated seriously.

## Reporting a Vulnerability

Email security reports to:

```text
ccholarajarp@gmail.com
```

Please include:

- Affected component or route
- Reproduction steps
- Potential impact
- Suggested remediation, if available

Do not publish exploit details publicly until the issue is reviewed and remediated.

## Security Expectations

- Do not commit secrets, `.env` files, customer evidence, generated exports, or production data.
- Preserve tenant isolation in every database, storage, and server-action change.
- Keep Supabase service-role usage server-only.
- Add tests for security-sensitive behavior.
- Avoid introducing dependencies with unresolved high or critical advisories.

## Supported Versions

The `main` branch is the supported development line until formal releases are created.
