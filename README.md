# Social Studio

A calm, local-first workspace for tracking social accounts, organizing content tasks and automation plans, and experimenting with small-model workflows.

## Run on your Mac

No installation or account is required. From this folder, run:

```sh
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in Safari or another browser.

## What’s here

- **Overview:** channel metrics, upcoming tasks, and a built-in content suggestion.
- **Social accounts:** add and track follower counts and engagement rates manually.
- **Task board:** add, complete, and remove content tasks.
- **Automations:** keep repeatable workflow plans and toggle them on or off.
- **AI workspace:** configure small-model steps and run a local heuristic demo.
- **Settings:** save local API and MCP endpoint notes and a preferred model name.

Workspace data is saved in browser local storage on your Mac. This prototype does not connect to social networks, call model APIs, run automations, or make network requests; connector fields are saved as notes only. The optional web font falls back to system fonts when offline.
