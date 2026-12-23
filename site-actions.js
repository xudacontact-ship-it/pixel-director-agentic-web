// Registers Pixel Director Storyboard Studio operations with the Open Agentic Web runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getStudioStateAction());
    actions.register(SiteActions.addShotAction());
    actions.register(SiteActions.updateShotAction());
    actions.register(SiteActions.removeShotAction());
    actions.register(SiteActions.compileShotPromptAction());
    actions.register(SiteActions.runStoryboardQcAction());
    actions.register(SiteActions.exportProductionBundleAction());
  }

  static getStudioStateAction() {
    return {
      name: "get_studio_state",
      description: "Read the current 9:16 storyboard deck (all shot IDs, beats, durations, camera moves, dialogue, audio cues), deckVersion, supported prompt dialects, and latest QC/export status.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static addShotAction() {
    return {
      name: "add_shot",
      description: "Append a new 9:16 vertical short-drama shot to the storyboard deck. Returns the created shot and updated deckVersion.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["beat", "durationSec", "shotType", "cameraMove", "subjectAction", "audioCue"],
        properties: {
          beat: { type: "string", enum: App.BEATS, description: "Narrative beat role." },
          durationSec: { type: "integer", minimum: 2, maximum: 10, description: "Shot duration in seconds." },
          shotType: { type: "string", enum: App.SHOT_TYPES, description: "Framing scale." },
          cameraMove: { type: "string", enum: App.CAMERA_MOVES, description: "Camera movement." },
          subjectAction: { type: "string", minLength: 10, maxLength: 600, description: "Concrete visual description." },
          dialogue: { type: "string", maxLength: 240, description: "Optional spoken English line." },
          audioCue: { type: "string", minLength: 4, maxLength: 240, description: "Ambient sound and foley cue." },
        },
      },
      execute: (args) => App.page.addShot(args),
    };
  }

  static updateShotAction() {
    return {
      name: "update_shot",
      description: "Update one or more fields of an existing shot by its ID from website_get_studio_state.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", description: "Existing shot ID such as S1." },
          beat: { type: "string", enum: App.BEATS },
          durationSec: { type: "integer", minimum: 2, maximum: 10 },
          shotType: { type: "string", enum: App.SHOT_TYPES },
          cameraMove: { type: "string", enum: App.CAMERA_MOVES },
          subjectAction: { type: "string", minLength: 10, maxLength: 600 },
          dialogue: { type: "string", maxLength: 240 },
          audioCue: { type: "string", minLength: 4, maxLength: 240 },
        },
      },
      execute: (args) => App.page.updateShot(args),
    };
  }

  static removeShotAction() {
    return {
      name: "remove_shot",
      description: "Remove a shot from the deck by ID. Refuses if only one shot remains.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", description: "Existing shot ID to remove." },
        },
      },
      execute: (args) => App.page.removeShot(args.id),
    };
  }

  static compileShotPromptAction() {
    return {
      name: "compile_shot_prompt",
      description: "Compile a single shot from the deck into a model-specific prompt dialect (veo31, kling, or seedance2).",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shotId", "dialect"],
        properties: {
          shotId: { type: "string", description: "Shot ID from website_get_studio_state." },
          dialect: { type: "string", enum: Object.keys(App.DIALECTS), description: "Target video model dialect." },
        },
      },
      execute: (args) => App.page.compilePrompt(args.shotId, args.dialect),
    };
  }

  static runStoryboardQcAction() {
    return {
      name: "run_storyboard_qc",
      description: "Run deterministic pacing, opening-hook, cliffhanger, and native-audio QC rules across the current storyboard deck.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.runQc(),
    };
  }

  static exportProductionBundleAction() {
    return {
      name: "export_production_bundle",
      description: "Lock and export the current storyboard deck with compiled prompts and QC summary into a JSON production bundle on the page. Always call website_get_studio_state in the same turn first to pass expectedVersion. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedVersion"],
        properties: {
          projectTitle: { type: "string", maxLength: 100, description: "Optional title for the exported bundle." },
          targetDialect: { type: "string", enum: Object.keys(App.DIALECTS), description: "Model dialect to include in the export (defaults to veo31)." },
          expectedVersion: { type: "integer", minimum: 1, description: "Latest deckVersion from website_get_studio_state." },
        },
      },
      execute: (args) => App.page.exportBundle(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
