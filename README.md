# Pixel Director — Open Agentic Storyboard Studio

A static, zero-backend agentic website built for the **Open Agentic Web Challenge**, designed for 9:16 vertical short-drama creators.

- **Live demo:** https://xudacontact-ship-it.github.io/pixel-director-agentic-web/ (no API key needed: click `▶ Demo Replay (No Key)`)
- **Demo video:** https://youtu.be/7_NWvxfmOW4 (83s walkthrough with English subtitles)
- **Agent manifest:** [`agent-manifest.json`](https://xudacontact-ship-it.github.io/pixel-director-agentic-web/agent-manifest.json) · [`pixel_director.network.json`](https://xudacontact-ship-it.github.io/pixel-director-agentic-web/pixel_director.network.json)

## What It Does
- **Dark NLE Storyboard Workspace**: Color-coded pacing timeline (`Hook`, `Escalation`, `Turn`, `Cliffhanger`), 9:16 safe-zone viewfinder with preloaded neo-noir Elevator Courier reference frames, and local browser-only reference image attachment (`Ref ⇧`, never uploaded to a server).
- **3-Agent Scoped HOCON Network**:
  - `pixel_director_assistant` (*Showrunner Front-Man*): Owns storyboard deck mutations (`get_studio_state`, `add_shot`, `update_shot`, `remove_shot`) and the guarded JSON export gate (`export_production_bundle`), while delegating specialist work.
  - `prompt_compiler_agent` (*Read-Only Specialist*): Calls `website_compile_shot_prompt` to translate a unified Shot IR into **Google Veo 3.1 (9:16 native audio)**, **Kling Motion Control**, or **Runway Gen-4** prompts—including reference-asset bindings (`<= 3` assets).
  - `retention_qc_agent` (*Read-Only Specialist*): Calls `website_run_storyboard_qc` to audit pacing against **9 deterministic cold-start retention rules** (opening hook pace `<= 3s`, hook beat role, immediate 1-second spoken dialogue, `<= 8` words per line density, average shot pacing `<= 4.5s`, native audio cues, ending cliffhanger, `<= 3` reference assets per shot, and 12–90s vertical window).
- **Zero-Key Reviewer Replay & Protocol Inspector**:
  - **`▶ Demo Replay (No Key)`**: A scripted 5-step replay of the 3-agent workflow. It executes the same page-local tool functions the agents call (QC, update, add, re-run QC, compile) with zero LLM calls, so reviewers can verify behavior without entering an API key.
  - **`Manifest` Inspector**: Displays the 3-agent least-privilege topology, 7 registered browser actions, and live `agent-manifest.json` directly from the top bar.
  - **`Test Stale Guard`**: Demonstrates optimistic concurrency control (`deckVersion` vs. `expectedVersion`) blocking stale bundle exports alongside the browser confirmation dialog.

## Local Run & Verification
Requires Node.js 22+.

```bash
# Run unit tests (7 website actions, 9 deterministic QC rules, optimistic version guard)
node --test "tests/*.test.mjs"

# Serve locally on http://127.0.0.1:8080
python3 -m http.server 8080 --bind 127.0.0.1
```

If you have the upstream `agentify-website` toolkit cloned under `_sandbox/upstream-agentic-web/`, you can also rebuild and verify the generated manifests:

```bash
node _sandbox/upstream-agentic-web/skills/agentify-website/scripts/build_network.mjs \
  pixel_director.hocon --manifest agent-manifest.json --check
```

## Hosting
Deployed as a pure static bundle with **Static BYOK** (Bring Your Own Key stored only in the visitor's browser). Compatible with **GitHub Pages** or any static HTTPS host serving public JSON files with CORS.

## License
[MIT](./LICENSE)
