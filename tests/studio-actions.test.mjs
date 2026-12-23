import test from "node:test";
import assert from "node:assert/strict";
import { App } from "../script.js";
import { registerActions } from "../site-actions.js";
import { AssistantMount } from "../site.js";

test("registers all 7 website actions and runs end-to-end storyboard flow", () => {
  const registered = new Map();
  registerActions({
    register(def) {
      registered.set(def.name, def);
    },
  });

  assert.deepEqual(
    [...registered.keys()].sort(),
    [
      "add_shot",
      "compile_shot_prompt",
      "export_production_bundle",
      "get_studio_state",
      "remove_shot",
      "run_storyboard_qc",
      "update_shot",
    ]
  );

  // 1. Read initial state
  const initial = registered.get("get_studio_state").execute({});
  assert.equal(initial.shotCount, 3);
  assert.equal(initial.aspectRatio, "9:16");

  // 2. Run initial QC (S1 is 4s -> WARN, last shot is Turn -> WARN)
  const qc1 = registered.get("run_storyboard_qc").execute({});
  assert.equal(qc1.overall, "WARN");

  // 3. Tighten S1 to 3s & add a Cliffhanger shot -> QC turns PASS
  const updated = registered.get("update_shot").execute({ id: "S1", durationSec: 3 });
  assert.equal(updated.ok, true);

  const added = registered.get("add_shot").execute({
    beat: "Cliffhanger",
    durationSec: 4,
    shotType: "ECU",
    cameraMove: "Slow Push-In",
    subjectAction: "Close-up on the wax seal cracking open to reveal a glowing brass keycard.",
    dialogue: "That's my own room key.",
    audioCue: "Crisp wax snap, sharp intake of breath, low metallic chime.",
  });
  assert.equal(added.ok, true);

  const qc2 = registered.get("run_storyboard_qc").execute({});
  assert.equal(qc2.overall, "PASS");
  assert.equal(qc2.checks.length, 9);
  assert.ok(qc2.checks.some((c) => c.rule === "OPENING_DIALOGUE_HOOK" && c.status === "PASS"));
  assert.ok(qc2.checks.some((c) => c.rule === "DIALOGUE_WORD_DENSITY" && c.status === "PASS"));
  assert.ok(qc2.checks.some((c) => c.rule === "AVG_SHOT_PACING" && c.status === "PASS"));
  assert.ok(qc2.checks.some((c) => c.rule === "REFERENCE_ASSET_LIMIT" && c.status === "PASS"));

  // 3b. Overly verbose dialogue triggers DIALOGUE_WORD_DENSITY warning
  const verbose = registered.get("update_shot").execute({
    id: "S2",
    dialogue: "Wait a second why is this smartwatch countdown resetting itself backwards right now in front of me?",
  });
  assert.equal(verbose.ok, true);
  const qcVerbose = registered.get("run_storyboard_qc").execute({});
  assert.equal(qcVerbose.overall, "WARN");
  assert.ok(qcVerbose.checks.some((c) => c.rule === "DIALOGUE_WORD_DENSITY" && c.status === "WARN"));

  // Restore concise S2 dialogue so export stays clean
  registered.get("update_shot").execute({ id: "S2", dialogue: "Wait—why is the timer resetting?" });

  // 4. Compile prompts across all 3 dialects
  for (const dialect of ["veo31", "kling", "seedance2"]) {
    const compiled = registered.get("compile_shot_prompt").execute({ shotId: "S1", dialect });
    assert.equal(compiled.ok, true);
    assert.ok(compiled.prompt.length > 40);
  }

  // 5. Confirmation dialog rejects stale expectedVersion and approves fresh version
  const stale = AssistantMount.reviewDetails("export_production_bundle", {
    projectTitle: "Test Episode",
    targetDialect: "veo31",
    expectedVersion: 1,
  });
  assert.ok(stale.refusal);

  const currentVersion = App.page.getState().deckVersion;
  const fresh = AssistantMount.reviewDetails("export_production_bundle", {
    projectTitle: "Test Episode",
    targetDialect: "veo31",
    expectedVersion: currentVersion,
  });
  assert.equal(fresh.refusal, undefined);

  const exported = registered.get("export_production_bundle").execute({
    projectTitle: "Test Episode",
    targetDialect: "veo31",
    expectedVersion: currentVersion,
  });
  assert.equal(exported.ok, true);
  assert.equal(exported.shotCount, 4);
  assert.ok(exported.exportId.startsWith("PD-"));
});
