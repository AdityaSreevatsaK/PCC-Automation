# PCC Automation

Reusable scheduling and execution contracts for a modular application. This repository is a library, not a deployed service. The consuming application owns persistence, authentication, configuration, handler registration and deployment.

Status: initial contract candidate; no production scheduler, transport or persistence adapter is implemented. The policy helpers are intentionally pure and use synthetic inputs only.

## Local checks

Use Node.js 22 with TypeScript stripping support and TypeScript 5.8 (already installed in the validation environment). No runtime dependencies or network access required.

```sh
tsc --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext src/policy.ts
node --experimental-strip-types --test tests/policy.test.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
```

The SQLite reference queries are for contract validation only; consuming applications allocate migrations and validate their own storage integration. See [execution contract](docs/execution-contract.md) and [operations](docs/operations.md).
