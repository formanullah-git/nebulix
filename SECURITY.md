# Security Policy

## Supported versions

Nebulix is a static front-end application. Only the latest version on the `main` branch is supported
and receives fixes.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Report it privately through GitHub: open the **Security** tab of this repository and choose
**Report a vulnerability**. Include:

- a description of the problem and its impact
- steps to reproduce, or a proof of concept
- the browser, device and version you used

You can expect an initial response within a few days. If the report is confirmed, a fix will be
prepared and released, and you will be credited if you wish.

## Scope

In scope: the Nebulix source code, its build and deploy workflow, and the published site.

Out of scope: vulnerabilities in third-party libraries (please report those upstream), and issues that
need a modified or compromised browser or device.

## Privacy note

Nebulix runs in your browser. It does not require an account and does not send personal data to a
server of its own. Optional features use the device's time zone and, only when you allow it, your
location or motion sensors, all processed locally. The live ISS position is fetched from a public
third-party API.
