// Pixel Director Storyboard Studio — core page state & deterministic compilers.
// Exported as App.page so both UI controls and Agentic Web site-actions share one source of truth.

export class App {
  static BEATS = ["Hook", "Escalation", "Turn", "Cliffhanger"];
  static SHOT_TYPES = ["ECU", "CU", "MS", "WS"];
  static CAMERA_MOVES = ["Static", "Slow Push-In", "Handheld Track", "Whip-Pan"];
  static DIALECTS = {
    veo31: {
      id: "veo31",
      label: "Google Veo 3.1 (9:16 Native Audio)",
      notes: "Native 9:16 vertical framing with synchronized 48kHz dialogue and ambient foley.",
    },
    kling: {
      id: "kling",
      label: "Kling / Runway Motion Control",
      notes: "Camera trajectory emphasis with explicit subject-to-background motion separation.",
    },
    seedance2: {
      id: "seedance2",
      label: "Seedance 2.0 Shot Language",
      notes: "Cinematic shot-card syntax separating framing, lens movement, lighting, and beat rhythm.",
    },
  };

  static INITIAL_SHOTS = [
    {
      id: "S1",
      beat: "Hook",
      durationSec: 4,
      shotType: "ECU",
      cameraMove: "Slow Push-In",
      subjectAction: "A brass elevator floor indicator freezes between 12 and 13 while fluorescent light flickers across a courier's rain-soaked gloved hand gripping a sealed silver envelope.",
      dialogue: "The penthouse doesn't have a thirteenth floor.",
      audioCue: "Sharp elevator cable groan, fluorescent hum, soft rain ticking against glass.",
      aspectRatio: "9:16",
      refImage: "./assets/shot-s1.jpg",
      referenceAssets: ["Courier_CharRef_01", "Elevator_Keyframe_S1"],
    },
    {
      id: "S2",
      beat: "Escalation",
      durationSec: 5,
      shotType: "CU",
      cameraMove: "Handheld Track",
      subjectAction: "The courier checks her smartwatch; the countdown jumps backwards from 00:59 to 01:00 as the brushed-steel doors slide open onto an empty marble hallway.",
      dialogue: "Wait—why is the timer resetting?",
      audioCue: "Crisp smartwatch double-beep, hollow hallway air draft, distant footsteps.",
      aspectRatio: "9:16",
      refImage: "./assets/shot-s2.jpg",
      referenceAssets: ["Courier_CharRef_01", "Smartwatch_Keyframe_S2"],
    },
    {
      id: "S3",
      beat: "Turn",
      durationSec: 5,
      shotType: "MS",
      cameraMove: "Static",
      subjectAction: "At the end of the corridor, a single desk lamp illuminates an identical silver envelope already resting on a reception counter with her own handwritten signature on the wax seal.",
      dialogue: "",
      audioCue: "Sudden drop to near-silence, subtle sub-bass tension swell, faint paper rustle.",
      aspectRatio: "9:16",
      refImage: "./assets/shot-s3.jpg",
      referenceAssets: ["Corridor_SetRef_01", "SilverEnvelope_PropRef"],
    },
  ];

  static page = new (class StudioPage {
    constructor() {
      this.shots = App.INITIAL_SHOTS.map((s) => ({ ...s }));
      this.nextShotNumber = this.shots.length + 1;
      this.deckVersion = 1;
      this.lastQc = null;
      this.lastExport = null;
      this.listeners = [];
    }

    onChange(fn) {
      this.listeners.push(fn);
    }

    notify() {
      for (const fn of this.listeners) {
        fn();
      }
    }

    resetDemo() {
      this.shots = App.INITIAL_SHOTS.map((s) => ({ ...s }));
      this.nextShotNumber = this.shots.length + 1;
      this.deckVersion = 1;
      this.lastQc = null;
      this.lastExport = null;
      this.notify();
      return { ok: true, deckVersion: this.deckVersion, shotCount: this.shots.length };
    }

    totalDurationSec() {
      return this.shots.reduce((sum, s) => sum + s.durationSec, 0);
    }

    getState() {
      return {
        studioName: "Pixel Director Storyboard Studio",
        aspectRatio: "9:16",
        deckVersion: this.deckVersion,
        shotCount: this.shots.length,
        totalDurationSec: this.totalDurationSec(),
        supportedDialects: Object.values(App.DIALECTS),
        allowedBeats: [...App.BEATS],
        allowedShotTypes: [...App.SHOT_TYPES],
        allowedCameraMoves: [...App.CAMERA_MOVES],
        shots: this.shots.map((s) => ({ ...s })),
        lastQc: this.lastQc ? structuredClone(this.lastQc) : null,
        lastExport: this.lastExport ? {
          exportId: this.lastExport.exportId,
          exportedAt: this.lastExport.exportedAt,
          deckVersion: this.lastExport.deckVersion,
          shotCount: this.lastExport.shotCount,
        } : null,
      };
    }

    addShot(input) {
      if (!input || typeof input !== "object") {
        return { ok: false, reason: "Shot payload must be an object." };
      }
      if (!App.BEATS.includes(input.beat)) {
        return { ok: false, reason: `beat must be one of: ${App.BEATS.join(", ")}.`, field: "beat" };
      }
      const durationSec = Number(input.durationSec);
      if (!Number.isInteger(durationSec) || durationSec < 2 || durationSec > 10) {
        return { ok: false, reason: "durationSec must be an integer between 2 and 10.", field: "durationSec" };
      }
      if (!App.SHOT_TYPES.includes(input.shotType)) {
        return { ok: false, reason: `shotType must be one of: ${App.SHOT_TYPES.join(", ")}.`, field: "shotType" };
      }
      if (!App.CAMERA_MOVES.includes(input.cameraMove)) {
        return { ok: false, reason: `cameraMove must be one of: ${App.CAMERA_MOVES.join(", ")}.`, field: "cameraMove" };
      }
      const subjectAction = String(input.subjectAction || "").trim();
      if (subjectAction.length < 10) {
        return { ok: false, reason: "subjectAction must be at least 10 characters describing concrete visuals.", field: "subjectAction" };
      }
      const audioCue = String(input.audioCue || "").trim();
      if (audioCue.length < 4) {
        return { ok: false, reason: "audioCue is required for native-audio vertical drama.", field: "audioCue" };
      }
      const dialogue = String(input.dialogue || "").trim();
      const refImage = input.refImage ? String(input.refImage).trim() : "";
      const referenceAssets = Array.isArray(input.referenceAssets)
        ? input.referenceAssets.map((r) => String(r).trim()).filter(Boolean)
        : [];

      const shot = {
        id: `S${this.nextShotNumber++}`,
        beat: input.beat,
        durationSec,
        shotType: input.shotType,
        cameraMove: input.cameraMove,
        subjectAction,
        dialogue,
        audioCue,
        aspectRatio: "9:16",
        refImage,
        referenceAssets,
      };
      this.shots.push(shot);
      this.deckVersion += 1;
      this.notify();
      return { ok: true, shot: { ...shot }, deckVersion: this.deckVersion };
    }

    updateShot(input) {
      if (!input || !input.id) {
        return { ok: false, reason: "Shot id is required.", field: "id" };
      }
      const shot = this.shots.find((s) => s.id === input.id);
      if (!shot) {
        return { ok: false, reason: `Shot "${input.id}" not found.`, field: "id" };
      }

      const patch = {};
      if (input.beat !== undefined) {
        if (!App.BEATS.includes(input.beat)) {
          return { ok: false, reason: `beat must be one of: ${App.BEATS.join(", ")}.`, field: "beat" };
        }
        patch.beat = input.beat;
      }
      if (input.durationSec !== undefined) {
        const d = Number(input.durationSec);
        if (!Number.isInteger(d) || d < 2 || d > 10) {
          return { ok: false, reason: "durationSec must be an integer between 2 and 10.", field: "durationSec" };
        }
        patch.durationSec = d;
      }
      if (input.shotType !== undefined) {
        if (!App.SHOT_TYPES.includes(input.shotType)) {
          return { ok: false, reason: `shotType must be one of: ${App.SHOT_TYPES.join(", ")}.`, field: "shotType" };
        }
        patch.shotType = input.shotType;
      }
      if (input.cameraMove !== undefined) {
        if (!App.CAMERA_MOVES.includes(input.cameraMove)) {
          return { ok: false, reason: `cameraMove must be one of: ${App.CAMERA_MOVES.join(", ")}.`, field: "cameraMove" };
        }
        patch.cameraMove = input.cameraMove;
      }
      if (input.subjectAction !== undefined) {
        const text = String(input.subjectAction).trim();
        if (text.length < 10) {
          return { ok: false, reason: "subjectAction must be at least 10 characters.", field: "subjectAction" };
        }
        patch.subjectAction = text;
      }
      if (input.dialogue !== undefined) {
        patch.dialogue = String(input.dialogue).trim();
      }
      if (input.audioCue !== undefined) {
        const cue = String(input.audioCue).trim();
        if (cue.length < 4) {
          return { ok: false, reason: "audioCue cannot be empty.", field: "audioCue" };
        }
        patch.audioCue = cue;
      }
      if (input.refImage !== undefined) {
        patch.refImage = String(input.refImage || "").trim();
      }
      if (Array.isArray(input.referenceAssets)) {
        patch.referenceAssets = input.referenceAssets.map((r) => String(r).trim()).filter(Boolean);
      }

      if (Object.keys(patch).length === 0) {
        return { ok: false, reason: "Provide at least one field to update." };
      }

      Object.assign(shot, patch);
      this.deckVersion += 1;
      this.notify();
      return { ok: true, shot: { ...shot }, deckVersion: this.deckVersion };
    }

    removeShot(id) {
      const idx = this.shots.findIndex((s) => s.id === id);
      if (idx === -1) {
        return { ok: false, reason: `Shot "${id}" not found.`, field: "id" };
      }
      if (this.shots.length <= 1) {
        return { ok: false, reason: "At least one shot must remain in the storyboard deck." };
      }
      const [removed] = this.shots.splice(idx, 1);
      this.deckVersion += 1;
      this.notify();
      return { ok: true, removedId: removed.id, deckVersion: this.deckVersion };
    }

    compilePrompt(shotId, dialectId) {
      const shot = this.shots.find((s) => s.id === shotId);
      if (!shot) {
        return { ok: false, reason: `Shot "${shotId}" not found.`, field: "shotId" };
      }
      const dialect = App.DIALECTS[dialectId];
      if (!dialect) {
        return { ok: false, reason: `Unsupported dialect "${dialectId}". Use veo31, kling, or seedance2.`, field: "dialect" };
      }

      const refs = Array.isArray(shot.referenceAssets) ? shot.referenceAssets : [];
      const refLine = refs.length > 0
        ? `[REFERENCE ASSETS (${refs.length}/3)] ${refs.join(", ")} (Use reference-image mode to lock framing + character continuity without first-frame/character-card conflict.)`
        : "[REFERENCE ASSETS] None attached (text-to-video mode).";

      let prompt = "";
      if (dialectId === "veo31") {
        const dialogueLine = shot.dialogue
          ? `Spoken English dialogue (clear lip-sync, natural pacing): "${shot.dialogue}"`
          : "No spoken dialogue; emphasize atmospheric foley and micro-expressions.";
        prompt = [
          `[FORMAT] 9:16 vertical cinematic short-drama frame, ${shot.durationSec}s continuous shot, crisp 1080p photoreal film grain.`,
          `[SHOT & CAMERA] ${shot.shotType} framing with ${shot.cameraMove.toLowerCase()} motion. Beat: ${shot.beat}.`,
          refLine,
          `[VISUAL ACTION] ${shot.subjectAction}`,
          `[NATIVE AUDIO 48kHz] ${dialogueLine} Ambient/SFX: ${shot.audioCue}`,
          `[GUARDRAILS] Keep subject centered inside vertical 9:16 safe zone; no on-screen captions, no watermarks, no abrupt jump cuts.`,
        ].join("\n");
      } else if (dialectId === "kling") {
        prompt = [
          `Vertical 9:16 cinematic ${shot.shotType}, ${shot.durationSec}s. Camera motion: ${shot.cameraMove}.`,
          `References: ${refs.length > 0 ? refs.join(", ") : "None"}`,
          `Scene: ${shot.subjectAction}`,
          `Motion priority: steady subject silhouette with realistic depth parallax; maintain lighting continuity.`,
          `Sound design reference (post-sync): ${shot.audioCue}${shot.dialogue ? ` | Line: "${shot.dialogue}"` : ""}`,
        ].join("\n");
      } else {
        prompt = [
          `# Shot ${shot.id} (${shot.beat} | ${shot.durationSec}s | 9:16)`,
          `- Framing: ${shot.shotType} / Camera: ${shot.cameraMove}`,
          `- Reference Assets: ${refs.length > 0 ? refs.join(", ") : "None"}`,
          `- Subject & Action: ${shot.subjectAction}`,
          `- Dialogue: ${shot.dialogue || "(Silent beat)"}`,
          `- Audio Layer: ${shot.audioCue}`,
        ].join("\n");
      }

      return {
        ok: true,
        shotId: shot.id,
        dialect: dialect.id,
        dialectLabel: dialect.label,
        prompt,
      };
    }

    runQc() {
      const checks = [];
      const firstShot = this.shots[0];
      const totalSec = this.totalDurationSec();

      if (!firstShot) {
        checks.push({ rule: "DECK_NON_EMPTY", status: "FAIL", message: "Deck has no shots." });
      } else {
        if (firstShot.durationSec <= 3) {
          checks.push({ rule: "OPENING_HOOK_PACE", status: "PASS", message: `Opening shot ${firstShot.id} is ${firstShot.durationSec}s (meets <= 3s retention hook target).` });
        } else {
          checks.push({ rule: "OPENING_HOOK_PACE", status: "WARN", message: `Opening shot ${firstShot.id} is ${firstShot.durationSec}s; tighten to <= 3s to reduce first-3-second swipe-away.` });
        }

        if (firstShot.beat === "Hook") {
          checks.push({ rule: "OPENING_BEAT_ROLE", status: "PASS", message: `Opening shot ${firstShot.id} is tagged as Hook.` });
        } else {
          checks.push({ rule: "OPENING_BEAT_ROLE", status: "WARN", message: `Opening shot ${firstShot.id} is tagged "${firstShot.beat}" instead of "Hook".` });
        }

        const firstDialogue = String(firstShot.dialogue || "").trim();
        if (firstDialogue.length > 0) {
          checks.push({ rule: "OPENING_DIALOGUE_HOOK", status: "PASS", message: `Opening shot ${firstShot.id} breaks silence immediately with spoken dialogue for 1-second cold-start retention.` });
        } else {
          checks.push({ rule: "OPENING_DIALOGUE_HOOK", status: "WARN", message: `Opening shot ${firstShot.id} has no spoken dialogue; cold-start vertical shorts retain better with an immediate 0.2–1.0s spoken hook.` });
        }
      }

      const denseDialogueShots = this.shots
        .map((s) => {
          const words = String(s.dialogue || "").trim().split(/\s+/).filter(Boolean).length;
          return { id: s.id, words };
        })
        .filter((item) => item.words > 8);
      if (denseDialogueShots.length === 0) {
        checks.push({ rule: "DIALOGUE_WORD_DENSITY", status: "PASS", message: "All spoken lines stay <= 8 words per shot for fast mobile subtitle scanning." });
      } else {
        const detail = denseDialogueShots.map((d) => `${d.id} (${d.words}w)`).join(", ");
        checks.push({ rule: "DIALOGUE_WORD_DENSITY", status: "WARN", message: `Long spoken lines detected in ${detail}; keep mobile lines punchy (ideally 4–6 words, max 8 per shot).` });
      }

      const avgSec = this.shots.length > 0 ? Number((totalSec / this.shots.length).toFixed(2)) : 0;
      if (avgSec > 0 && avgSec <= 4.5) {
        checks.push({ rule: "AVG_SHOT_PACING", status: "PASS", message: `Average shot length is ${avgSec}s (keeps vertical beat turnover brisk <= 4.5s).` });
      } else {
        checks.push({ rule: "AVG_SHOT_PACING", status: "WARN", message: `Average shot length is ${avgSec}s; trim shots toward 2.5–4.0s average to maintain vertical pacing.` });
      }

      const missingAudio = this.shots.filter((s) => !s.audioCue || s.audioCue.trim().length < 4);
      if (missingAudio.length === 0) {
        checks.push({ rule: "NATIVE_AUDIO_CUES", status: "PASS", message: `All ${this.shots.length} shots include explicit ambience/foley cues.` });
      } else {
        checks.push({ rule: "NATIVE_AUDIO_CUES", status: "FAIL", message: `Missing audio cues in: ${missingAudio.map((s) => s.id).join(", ")}.` });
      }

      const lastShot = this.shots[this.shots.length - 1];
      if (lastShot && lastShot.beat === "Cliffhanger") {
        checks.push({ rule: "ENDING_CLIFFHANGER", status: "PASS", message: `Final shot ${lastShot.id} ends on a Cliffhanger beat.` });
      } else {
        checks.push({ rule: "ENDING_CLIFFHANGER", status: "WARN", message: `Final shot ${lastShot ? lastShot.id : "N/A"} is not a Cliffhanger beat; consider adding a reveal hook for Part 2 retention.` });
      }

      const overloadedRefs = this.shots.filter((s) => Array.isArray(s.referenceAssets) && s.referenceAssets.length > 3);
      if (overloadedRefs.length === 0) {
        checks.push({ rule: "REFERENCE_ASSET_LIMIT", status: "PASS", message: "All shots keep reference assets <= 3 (prevents multi-reference drift in Veo/Omni pipelines)." });
      } else {
        checks.push({ rule: "REFERENCE_ASSET_LIMIT", status: "WARN", message: `Shots exceeding 3 reference assets: ${overloadedRefs.map((s) => `${s.id} (${s.referenceAssets.length})`).join(", ")}; cap at <= 3 per shot.` });
      }

      if (totalSec >= 12 && totalSec <= 90) {
        checks.push({ rule: "VERTICAL_DURATION_WINDOW", status: "PASS", message: `Total duration ${totalSec}s fits vertical micro-drama demo window (12–90s).` });
      } else {
        checks.push({ rule: "VERTICAL_DURATION_WINDOW", status: "WARN", message: `Total duration is ${totalSec}s (recommended 12–90s for Shorts/X vertical pacing).` });
      }

      const hasFail = checks.some((c) => c.status === "FAIL");
      const hasWarn = checks.some((c) => c.status === "WARN");
      const overall = hasFail ? "FAIL" : hasWarn ? "WARN" : "PASS";

      this.lastQc = {
        ok: true,
        overall,
        deckVersion: this.deckVersion,
        shotCount: this.shots.length,
        totalDurationSec: totalSec,
        checks,
      };
      this.notify();
      return structuredClone(this.lastQc);
    }

    checkExport(args) {
      const expectedVersion = args?.expectedVersion;
      if (expectedVersion !== undefined && expectedVersion !== this.deckVersion) {
        return {
          ok: false,
          reason: `Deck version changed (expected v${expectedVersion}, current v${this.deckVersion}). Read studio state again before exporting.`,
        };
      }
      if (this.shots.length === 0) {
        return { ok: false, reason: "Cannot export an empty storyboard deck." };
      }
      const projectTitle = String(args?.projectTitle || "Untitled Vertical Episode").trim();
      const targetDialect = args?.targetDialect || "veo31";
      if (!App.DIALECTS[targetDialect]) {
        return { ok: false, reason: `Unsupported targetDialect "${targetDialect}".` };
      }
      return {
        ok: true,
        projectTitle,
        targetDialect,
        dialectLabel: App.DIALECTS[targetDialect].label,
        shotCount: this.shots.length,
        totalDurationSec: this.totalDurationSec(),
        deckVersion: this.deckVersion,
      };
    }

    exportBundle(args) {
      const check = this.checkExport(args);
      if (!check.ok) {
        return check;
      }
      const qc = this.runQc();
      const compiledPrompts = this.shots.map((s) => this.compilePrompt(s.id, check.targetDialect));
      const exportId = `PD-${Date.now().toString(36).toUpperCase()}`;
      const bundle = {
        ok: true,
        exportId,
        exportedAt: new Date().toISOString(),
        projectTitle: check.projectTitle,
        deckVersion: this.deckVersion,
        aspectRatio: "9:16",
        shotCount: this.shots.length,
        totalDurationSec: check.totalDurationSec,
        targetDialect: check.targetDialect,
        qcSummary: { overall: qc.overall, checks: qc.checks },
        shots: this.shots.map((s, idx) => ({
          ...s,
          compiledPrompt: compiledPrompts[idx].prompt,
        })),
      };
      this.lastExport = bundle;
      this.notify();
      return structuredClone(bundle);
    }
  })();

  static mountUI() {
    const listEl = document.querySelector("#shot-list");
    if (!listEl) return;

    const metaShots = document.querySelector("#meta-shots");
    const metaDuration = document.querySelector("#meta-duration");
    const deckVersionEl = document.querySelector("#deck-version");
    const qcTopPill = document.querySelector("#qc-top-pill");
    const timelineTrack = document.querySelector("#timeline-track");
    const vfImg = document.querySelector("#vf-img");
    const vfRefs = document.querySelector("#vf-refs");
    const vfFileInput = document.querySelector("#vf-file-input");
    const vfId = document.querySelector("#vf-id");
    const vfCamera = document.querySelector("#vf-camera");
    const vfVisual = document.querySelector("#vf-visual");
    const vfDialogue = document.querySelector("#vf-dialogue");
    const vfAudio = document.querySelector("#vf-audio");
    const compiledOut = document.querySelector("#compiled-output");
    const qcList = document.querySelector("#qc-list");
    const qcBadge = document.querySelector("#qc-badge");
    const exportOut = document.querySelector("#export-output");
    const addDialog = document.querySelector("#add-shot-dialog");
    const addForm = document.querySelector("#add-shot-form");
    const feedback = document.querySelector("#form-feedback");

    let selectedId = App.page.shots[0]?.id || null;
    let activeDialect = "veo31";

    const switchTab = (tabName) => {
      document.querySelectorAll(".tab-btn").forEach((btn) => {
        const on = btn.dataset.tab === tabName;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
      });
      document.querySelectorAll(".tab-pane").forEach((pane) => {
        pane.classList.toggle("is-active", pane.dataset.pane === tabName);
      });
    };

    const render = () => {
      const state = App.page.getState();
      if (!state.shots.some((s) => s.id === selectedId)) {
        selectedId = state.shots[0]?.id || null;
      }

      metaShots.textContent = String(state.shotCount);
      metaDuration.textContent = `${state.totalDurationSec}s`;
      deckVersionEl.textContent = `v${state.deckVersion}`;

      // Timeline Ribbon
      timelineTrack.innerHTML = "";
      for (const s of state.shots) {
        const seg = document.createElement("button");
        seg.type = "button";
        seg.className = `tl-seg beat-${s.beat.toLowerCase()}${s.id === selectedId ? " is-selected" : ""}`;
        seg.style.flex = `${s.durationSec} 1 0`;
        seg.dataset.select = s.id;
        seg.innerHTML = `<span>${s.id} · ${s.beat}</span><span>${s.durationSec}s</span>`;
        timelineTrack.append(seg);
      }

      // Shot Deck List
      listEl.innerHTML = "";
      for (const s of state.shots) {
        const card = document.createElement("article");
        card.className = `shot-card${s.id === selectedId ? " is-selected" : ""}`;
        card.dataset.select = s.id;
        card.innerHTML = `
          <div class="shot-top">
            <div class="shot-meta">
              <span class="chip chip-id">${s.id}</span>
              <span class="chip beat-${s.beat.toLowerCase()}">${s.beat}</span>
              <span class="chip">${s.shotType}</span>
              <span class="chip">${s.durationSec}s</span>
            </div>
            <button type="button" class="btn-del" data-remove="${s.id}" title="Remove shot" aria-label="Remove ${s.id}">✕</button>
          </div>
          <p class="shot-summary">${escapeHtml(s.subjectAction)}</p>
        `;
        listEl.append(card);
      }

      // 9:16 Viewfinder + Auto-Compiled Prompt
      const current = state.shots.find((s) => s.id === selectedId);
      if (current) {
        if (current.refImage) {
          vfImg.src = current.refImage;
          vfImg.hidden = false;
        } else {
          vfImg.hidden = true;
        }
        vfId.textContent = `${current.id} · ${current.beat}`;
        vfCamera.textContent = `${current.shotType} · ${current.cameraMove} · ${current.durationSec}s`;
        vfVisual.textContent = current.subjectAction;
        vfDialogue.textContent = current.dialogue ? `“${current.dialogue}”` : "(Silent visual beat)";
        vfAudio.textContent = `♪ ${current.audioCue}`;
        const refs = Array.isArray(current.referenceAssets) ? current.referenceAssets : [];
        vfRefs.textContent = refs.length > 0 ? `Refs (${refs.length}/3): ${refs.join(" · ")}` : "Refs (0/3): Click Ref ⇧ to attach local image";

        const compiled = App.page.compilePrompt(current.id, activeDialect);
        compiledOut.textContent = compiled.ok ? compiled.prompt : compiled.reason;
      }

      // QC Status
      if (state.lastQc) {
        const level = state.lastQc.overall.toLowerCase();
        qcBadge.textContent = state.lastQc.overall;
        qcBadge.className = `badge badge-${level}`;
        qcTopPill.textContent = `QC: ${state.lastQc.overall}`;
        qcTopPill.className = `stat-pill stat-${level}`;

        qcList.innerHTML = "";
        for (const c of state.lastQc.checks) {
          const li = document.createElement("li");
          li.className = `qc-item qc-${c.status.toLowerCase()}`;
          li.innerHTML = `<strong>[${c.status}] ${escapeHtml(c.rule)}</strong> — ${escapeHtml(c.message)}`;
          qcList.append(li);
        }
      }

      // Export Output
      if (App.page.lastExport) {
        exportOut.textContent = JSON.stringify(App.page.lastExport, null, 2);
      }
    };

    const handleSelect = (e) => {
      const removeBtn = e.target.closest("[data-remove]");
      if (removeBtn) {
        e.stopPropagation();
        App.page.removeShot(removeBtn.getAttribute("data-remove"));
        return;
      }
      const target = e.target.closest("[data-select]");
      if (target) {
        selectedId = target.getAttribute("data-select");
        render();
      }
    };

    listEl.addEventListener("click", handleSelect);
    timelineTrack.addEventListener("click", handleSelect);

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDialect = btn.dataset.dialect;
        document.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        render();
      });
    });

    document.querySelector("#btn-upload-ref").addEventListener("click", () => {
      vfFileInput.value = "";
      vfFileInput.click();
    });

    vfFileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file || !selectedId) return;
      const current = App.page.shots.find((s) => s.id === selectedId);
      if (!current) return;
      const objectUrl = URL.createObjectURL(file);
      const nextRefs = [...(current.referenceAssets || [])];
      const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 24) || "Local_Ref";
      if (!nextRefs.includes(cleanName)) nextRefs.push(cleanName);
      App.page.updateShot({ id: selectedId, refImage: objectUrl, referenceAssets: nextRefs });
    });

    const triggerQc = () => {
      App.page.runQc();
      switchTab("qc");
    };
    document.querySelector("#btn-run-qc").addEventListener("click", triggerQc);
    document.querySelector("#btn-run-qc-tab").addEventListener("click", triggerQc);

    document.querySelector("#btn-export").addEventListener("click", () => {
      App.page.exportBundle({
        projectTitle: "Pixel Director Demo Episode",
        targetDialect: activeDialect,
        expectedVersion: App.page.deckVersion,
      });
      switchTab("export");
    });

    document.querySelector("#btn-test-stale").addEventListener("click", () => {
      const staleVersion = Math.max(0, App.page.deckVersion - 1);
      const res = App.page.exportBundle({
        projectTitle: "Pixel Director Demo Episode",
        targetDialect: activeDialect,
        expectedVersion: staleVersion,
      });
      exportOut.textContent = JSON.stringify(
        {
          guard: "OPTIMISTIC_CONCURRENCY_BLOCKED",
          sentExpectedVersion: staleVersion,
          currentDeckVersion: App.page.deckVersion,
          result: res,
        },
        null,
        2
      );
      switchTab("export");
    });

    // Protocol Manifest Inspector Dialog
    const manifestDialog = document.querySelector("#manifest-dialog");
    const manifestPreview = document.querySelector("#manifest-json-preview");
    let manifestLoaded = false;
    document.querySelector("#btn-open-manifest").addEventListener("click", async () => {
      manifestDialog.showModal();
      if (!manifestLoaded) {
        try {
          const resp = await fetch("./agent-manifest.json");
          if (resp.ok) {
            const json = await resp.json();
            manifestPreview.textContent = JSON.stringify(json, null, 2);
            manifestLoaded = true;
          } else {
            manifestPreview.textContent = `HTTP ${resp.status} while reading ./agent-manifest.json`;
          }
        } catch (err) {
          manifestPreview.textContent = `Could not fetch ./agent-manifest.json: ${err.message}`;
        }
      }
    });
    document.querySelector("#btn-close-manifest").addEventListener("click", () => manifestDialog.close());

    // Zero-Key Deterministic 3-Agent Demo Replay
    const replayBtn = document.querySelector("#btn-demo-replay");
    const resetBtn = document.querySelector("#btn-reset-demo");
    const replayBox = document.querySelector("#replay-trace");
    const replaySteps = document.querySelector("#replay-steps");
    const replayStatus = document.querySelector("#replay-status");
    let replaying = false;

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const appendTrace = (html, isPass = false) => {
      const li = document.createElement("li");
      if (isPass) li.className = "is-pass";
      li.innerHTML = html;
      replaySteps.append(li);
    };

    replayBtn.addEventListener("click", async () => {
      if (replaying) return;
      replaying = true;
      replayBtn.disabled = true;
      resetBtn.hidden = true;
      replayBox.hidden = false;
      replaySteps.innerHTML = "";
      replayStatus.textContent = "Running…";

      App.page.resetDemo();
      selectedId = "S1";
      render();

      await sleep(300);
      const qc1 = App.page.runQc();
      switchTab("qc");
      appendTrace(
        `<strong>[Showrunner → retention_qc_agent]</strong> website_run_storyboard_qc() → <strong>${qc1.overall}</strong> (S1 is 4s &amp; missing Cliffhanger)`
      );

      await sleep(750);
      const u1 = App.page.updateShot({ id: "S1", durationSec: 3 });
      selectedId = "S1";
      render();
      appendTrace(
        `<strong>[Showrunner]</strong> website_update_shot({ id: "S1", durationSec: 3 }) → deckVersion v${u1.deckVersion}`
      );

      await sleep(750);
      const a1 = App.page.addShot({
        beat: "Cliffhanger",
        durationSec: 4,
        shotType: "ECU",
        cameraMove: "Slow Push-In",
        subjectAction: "Close-up on the wax seal cracking open to reveal a glowing brass keycard engraved with her own name.",
        dialogue: "That's my own room key.",
        audioCue: "Crisp wax snap, sharp intake of breath, low metallic chime.",
        refImage: "./assets/shot-s4.jpg",
        referenceAssets: ["Courier_CharRef_01", "Keycard_Reveal_S4"],
      });
      selectedId = a1.shot.id;
      render();
      appendTrace(
        `<strong>[Showrunner]</strong> website_add_shot({ beat: "Cliffhanger", durationSec: 4 }) → added ${a1.shot.id} (deckVersion v${a1.deckVersion})`
      );

      await sleep(750);
      const qc2 = App.page.runQc();
      switchTab("qc");
      appendTrace(
        `<strong>[Showrunner → retention_qc_agent]</strong> website_run_storyboard_qc() → <strong>${qc2.overall}</strong> (${qc2.checks.length}/${qc2.checks.length} cold-start rules passed)`,
        qc2.overall === "PASS"
      );

      await sleep(750);
      selectedId = "S1";
      activeDialect = "veo31";
      document.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.dialect === "veo31"));
      const comp = App.page.compilePrompt("S1", "veo31");
      switchTab("prompt");
      render();
      appendTrace(
        `<strong>[Showrunner → prompt_compiler_agent]</strong> website_compile_shot_prompt({ shotId: "S1", dialect: "veo31" }) → ${comp.prompt.length} chars ready`,
        true
      );

      replayStatus.textContent = "Done (0 API calls)";
      replayBtn.disabled = false;
      resetBtn.hidden = false;
      replaying = false;
    });

    resetBtn.addEventListener("click", () => {
      App.page.resetDemo();
      selectedId = "S1";
      replayBox.hidden = true;
      replaySteps.innerHTML = "";
      resetBtn.hidden = true;
      exportOut.textContent = "Click Export JSON Bundle (or ask the agent) to lock and export the current deck.";
      qcTopPill.textContent = "QC: —";
      qcTopPill.className = "stat-pill stat-neutral";
      qcBadge.textContent = "Not run";
      qcBadge.className = "badge badge-neutral";
      qcList.innerHTML = `<li class="qc-empty">Click "Run QC" or ask the Director Agent below to validate pacing &amp; native audio.</li>`;
      switchTab("prompt");
      render();
    });

    const flashCopy = async (btn, text) => {
      await navigator.clipboard?.writeText(text);
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = prev; }, 1200);
    };

    document.querySelector("#btn-copy-prompt").addEventListener("click", (e) => {
      flashCopy(e.currentTarget, compiledOut.textContent);
    });
    document.querySelector("#btn-copy-bundle").addEventListener("click", (e) => {
      flashCopy(e.currentTarget, exportOut.textContent);
    });

    document.querySelector("#btn-open-add").addEventListener("click", () => {
      feedback.textContent = "";
      addDialog.showModal();
    });
    document.querySelector("#btn-close-add").addEventListener("click", () => addDialog.close());

    addForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(addForm);
      const res = App.page.addShot({
        beat: fd.get("beat"),
        durationSec: Number(fd.get("durationSec")),
        shotType: fd.get("shotType"),
        cameraMove: fd.get("cameraMove"),
        subjectAction: fd.get("subjectAction"),
        dialogue: fd.get("dialogue"),
        audioCue: fd.get("audioCue"),
      });
      if (res.ok) {
        selectedId = res.shot.id;
        addForm.reset();
        addDialog.close();
        render();
      } else {
        feedback.textContent = res.reason;
      }
    });

    App.page.onChange(render);
    render();
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.mountUI());
  } else {
    App.mountUI();
  }
}
