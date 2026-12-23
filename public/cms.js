const STORAGE_KEY = "lango_host_prefs";
const CMS_THEME_KEY = "lango_cms_theme";
const CMS_TEXT_SIZE_DEFAULT = "lg";
const CMS_EMPTY_COVER = "/assets/cms/cover-empty.svg";
const CMS_MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const HOME_UPLOAD_MAX_BYTES = 100 * 1024 * 1024;
const MATERIAL_UPLOAD_MAX_BYTES = 25 * 1024 * 1024;
const MATERIAL_VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const MATERIAL_IMAGE_TARGET_BYTES = 5 * 1024 * 1024;
const MATERIAL_VIDEO_TARGET_BYTES = 12 * 1024 * 1024;
const MATERIAL_VIDEO_COMPRESS_MIN_BYTES = 8 * 1024 * 1024;
const MATERIAL_IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i;
const MATERIAL_VIDEO_EXT = /\.(mp4|mov|m4v|mkv|avi|webm)$/i;

const CMS_TOUR_KEY = "lango_cms_tour_v1";

function cmsT(key, vars) {
  return window.LangoI18n?.t?.(key, vars) ?? key;
}

function assertCmsImageFileWithinLimit(file) {
  if (!file) return;
  if (file.size > CMS_MAX_IMAGE_BYTES) {
    throw new Error(cmsT("cms.upload.imageTooLarge"));
  }
}

function cmsCountOneMany(n, oneKey, manyKey) {
  return cmsT(n === 1 ? oneKey : manyKey, { n });
}

function aiSectionStepLabels() {
  return [
    cmsT("cms.ai.step.material"),
    cmsT("cms.ai.step.format"),
    cmsT("cms.ai.step.review"),
    cmsT("cms.ai.step.publish"),
  ];
}

function aiCourseStepLabels() {
  return [
    cmsT("wiz.step.material"),
    cmsT("wiz.step.outline"),
    cmsT("wiz.step.checkSave"),
    cmsT("wiz.step.finish"),
  ];
}
const AI_SECTION_STEP_KINDS = ["material", "format", "review", "publish"];
const AI_COURSE_STEP_KINDS = ["material", "plan", "review", "publish"];

const CMS_FALLBACK_SPEAK_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "yue", label: "Cantonese (粵語)" },
  { code: "zh", label: "Mandarin (普通話, Traditional Chinese)" },
];

const state = {
  token: null,
  user: null,
  loginUsername: "",
  loginSchoolCode: "",
  courses: [],
  communityCourses: [],
  communityLanguages: [],
  communityQuery: "",
  communityLang: "all",
  communityLevel: "all",
  communitySort: "featured",
  communityPreviewId: null,
  classes: [],
  editingCourse: null,
  cmsEditorMode: "edit",
  sections: [],
  editingSectionIndex: null,
  expandedExerciseIndex: null,
  aiMaterialText: "",
  aiMaterialAssets: [],
  aiSelectedFiles: [],
  homeUploadFiles: [],
  homeUploadVideoUrl: "",
  aiDraftExercises: [],
  aiWizardStep: 1,
  aiWizardMaxStep: 1,
  aiWizardActive: false,
  aiWizardBusy: false,
  aiMaterialIngestBusy: false,
  aiPlanGenerateArmed: false,
  aiCourseWorkspace: false,
  aiTemplate: "vocab",
  aiCourseMode: false,
  aiCoursePlan: null,
  aiCourseResults: [],
  aiGenSummary: null,
  aiPublishStagedCount: 0,
  exercisesSaveUnlocked: false,
  globalAgentOpen: false,
  globalAgentBusy: false,
  globalAgentStatus: "",
  globalAgentContextKey: "",
  globalAgentHistory: [],
  globalAgentUndo: [],
  globalAgentSelection: "",
  globalAgentSelectionQuestion: null,
  globalAgentPendingSelection: "",
  globalAgentPendingQuestionNumber: null,
  batchDraftResults: [],
  batchPreparedMaterials: {},
  dashboardClassId: null,
  dashboardCourses: [],
  coursesTab: "all",
  homeCourseProgress: null,
  cmsDirty: false,
  cmsAutosaving: false,
  cmsTourStep: 0,
  cmsAppVariant: "",
  cmsSpeakLanguages: CMS_FALLBACK_SPEAK_LANGUAGES.slice(),
  cmsQuestionLanguages: CMS_FALLBACK_SPEAK_LANGUAGES.slice(),
  cmsDefaultSpeakLangCode: "en",
  cmsTtsProvider: "inworld",
  cmsTtsAvailable: false,
  aiQuestionTts: {},
  aiSpeakLangCode: "",
};

// A count with its noun: "1 section", "3 sections". Chinese has no plural, so
// it only has the base text.
function cmsCount(key, n) {
  const one = `${key}.one`;
  return n === 1 && cmsT(one) !== one ? cmsT(one, { n }) : cmsT(key, { n });
}

// Turns a raw failure into "what happened + what to do next" for teachers.
// The raw text is kept in the console for whoever supports them.
function friendlyCourseError(err) {
  const raw = String(err?.message ?? err ?? "");
  console.warn("Course wizard error:", raw);
  return matchFriendlyCourseError(raw) || cmsT("wiz.err.generic");
}

// The Stop button cancels whatever the wizard is waiting for.
function isAbortError(err) {
  return err?.name === "AbortError";
}

function startAiAbortable() {
  state.aiAbort = new AbortController();
  return state.aiAbort.signal;
}

// The plain-language text for a known failure, or "" when it is not recognised.
// Order matters: the more specific messages come before the broad ones.
function matchFriendlyCourseError(raw) {
  if (/youtube/i.test(raw)) return cmsT("wiz.err.youtube");
  if (/speech|tts|voice/i.test(raw) && /not configured/i.test(raw)) return cmsT("wiz.err.voiceNotReady");
  if (/no sections with material/i.test(raw)) return cmsT("wiz.needSection");
  if (/material text is required|paste text, upload/i.test(raw)) return cmsT("wiz.needMaterial");
  if (/scanned|image pdf|no readable text/i.test(raw)) return cmsT("wiz.err.scannedPdf");
  if (/supported formats|unsupported (file|format)|unexpected file/i.test(raw)) return cmsT("wiz.err.badFormat");
  if (/could not read .*(jpg|photo|heic)|vision ocr|image conversion/i.test(raw)) return cmsT("wiz.err.badImage");
  if (/returned no speech|no speech/i.test(raw)) return cmsT("wiz.err.noSpeech");
  if (/openrouter|inworld|api key/i.test(raw) && /not configured|missing|configure|invalid/i.test(raw)) {
    return cmsT("wiz.err.aiNotReady");
  }
  if (/log in again|unauthori[sz]ed|\b401\b|session expired|sign.?in/i.test(raw)) return cmsT("wiz.err.signedOut");
  if (/too large|max \d+\s*mb|file size|\b413\b/i.test(raw)) return cmsT("wiz.err.tooLarge");
  if (/failed to fetch|networkerror|network request failed|load failed|offline/i.test(raw)) return cmsT("wiz.err.network");
  if (/timed? ?out|timeout|deadline|\b50[34]\b|\b524\b/i.test(raw)) return cmsT("wiz.err.timeout");
  if (/not valid json|incomplete generation|could not generate exercises|model output/i.test(raw)) {
    return cmsT("wiz.err.badAnswer");
  }
  if (/^(llm|vision) \(/i.test(raw.trim()) || /rate limit|\b429\b|overloaded|provider/i.test(raw)) {
    return cmsT("wiz.err.aiBusy");
  }
  return "";
}

function formatCmsErrorMessage(message) {
  const msg = String(message || "");
  if (!msg) return "";
  if (/^file too large$/i.test(msg.trim()) || /max 25\s*mb per file/i.test(msg)) {
    return escapeHtml(cmsT("cms.ai.fileTooLargeGeneric"));
  }
  if (/too large.*2\s*mb/i.test(msg) || /max 2\s*mb/i.test(msg)) {
    return escapeHtml(cmsT("cms.upload.imageTooLarge"));
  }
  const friendly = matchFriendlyCourseError(msg);
  // Teachers cannot open admin.html, so the note tells them who to ask instead of linking there.
  const adminLink = () => (friendly ? "" : ` <span>${escapeHtml(cmsT("wiz.err.adminSettings"))}</span>`);
  if (/openrouter/i.test(msg) && /not configured|api key|missing/i.test(msg)) {
    return `${escapeHtml(friendly || msg)}${adminLink("/admin.html#openrouter")}`;
  }
  if (/inworld/i.test(msg) && /not configured|api key|missing/i.test(msg)) {
    return `${escapeHtml(friendly || msg)}${adminLink("/admin.html#inworld")}`;
  }
  if (/video generator|VIDEO_GENERATOR|router api/i.test(msg) && /not configured|missing|url/i.test(msg)) {
    return `${escapeHtml(friendly || msg)}${adminLink("/admin.html#video")}`;
  }
  // Raw server wording (English) never reaches teachers when we know what it means.
  if (friendly) return escapeHtml(friendly);
  return escapeHtml(msg);
}

function setCmsError(el, message) {
  if (!el) return;
  if (!message) {
    el.textContent = "";
    return;
  }
  el.innerHTML = formatCmsErrorMessage(message);
}

function markCmsDirty() {
  if (!state.editingCourse) return;
  state.cmsDirty = true;
  updateCmsAutosaveStatus();
}

function clearCmsDirty() {
  state.cmsDirty = false;
  updateCmsAutosaveStatus();
}

function updateCmsAutosaveStatus() {
  const text = (() => {
    if (!state.editingCourse || !$("#screen-cms-edit")?.classList.contains("active")) return "";
    if (state.cmsAutosaving) return cmsT("cms.edit.saving");
    if (state.cmsDirty) return cmsT("cms.edit.unsaved");
    return cmsT("cms.edit.saved");
  })();
  const className = state.cmsAutosaving ? "is-saving" : state.cmsDirty ? "is-dirty" : "is-saved";

  ["cms-autosave-status", "cms-exercises-autosave"].forEach((id) => {
    const el = $(`#${id}`);
    if (!el) return;
    el.textContent = text;
    el.classList.remove("is-dirty", "is-saving", "is-saved");
    if (text && className) el.classList.add(className);
  });
}

function syncExercisesSaveButton() {
  const btn = $("#btn-save-exercises");
  if (!btn) return;
  const section = state.editingSectionIndex != null ? state.sections[state.editingSectionIndex] : null;
  const hasExercises = (section?.exercises?.length || 0) > 0;
  btn.hidden = !hasExercises && !state.exercisesSaveUnlocked;
}

// Exercises that are not questions (a video, a slide deck): the check step gives
// each its own card instead of numbering them as questions.
function isSideCardExercise(exercise) {
  return exercise?.type === "video" || exercise?.type === "slides";
}

function aiTypeBadge(type) {
  const label = exerciseTypeShortLabel(type || "mcquiz");
  return `<span class="cms-ai-type-badge cms-ai-type-badge--${escapeHtml(type || "mcquiz")}">${escapeHtml(label)}</span>`;
}

function hasHostSectionForAi() {
  return state.editingSectionIndex != null;
}

function showAiEntryChooser() {
  state.aiWizardActive = false;
  state.aiCourseMode = false;
  state.aiPlanGenerateArmed = false;
  disarmAiPlanGenerate();
  placeAiFormatExtras();
  const wizard = $("#cms-ai-wizard");
  if (wizard) wizard.hidden = true;
  $("#cms-exercises-view")?.classList.remove("is-ai-wizard-active", "is-course-generate", "is-ai-publish-playlist");
  document.body.classList.remove("cms-ai-course-flow");
  const banner = $("#cms-ai-course-banner");
  if (banner) banner.hidden = true;
  syncAiIdleUi();
  syncSectionsStartUi();
  syncExercisesPageTitle();
}

function syncSectionsStartUi() {
  const chooser = $("#cms-ai-entry-chooser");
  if (chooser) chooser.hidden = false;
  const title = $("#cms-sections-start-title");
  const toolbar = $("#cms-sections-toolbar");
  const empty = !(state.sections || []).length;
  if (title) {
    title.hidden = empty;
    title.textContent = cmsT("cms.sections.addTitle");
  }
  if (toolbar) toolbar.hidden = empty;
  const tab = document.getElementById("cms-tab-sections");
  tab?.classList.toggle("is-sections-empty", empty);
  tab?.classList.toggle("has-sections", !empty);
}

function syncAiIdleUi() {
  const idle = $("#cms-ai-idle");
  const panel = $("#cms-ai-panel");
  const wizard = $("#cms-ai-wizard");
  const view = $("#cms-exercises-view");
  if (view) view.classList.toggle("is-manual-entry", Boolean(state.aiManualEntry));
  if (!idle) return;
  const section = state.editingSectionIndex != null ? state.sections[state.editingSectionIndex] : null;
  const hasExercises = (section?.exercises?.length || 0) > 0;
  const show =
    !state.aiWizardActive &&
    !state.aiCourseWorkspace &&
    hasHostSectionForAi() &&
    !state.aiManualEntry &&
    !hasExercises;
  idle.hidden = !show;
  if (panel) {
    const wizardVisible = Boolean(wizard && !wizard.hidden && state.aiWizardActive);
    panel.hidden = !wizardVisible && !show;
  }
}

function syncAiPublishPlaylistUi(step = state.aiWizardStep) {
  const view = $("#cms-exercises-view");
  const saveBtn = $("#btn-save-exercises");
  const isPublish = step === 4 && state.aiWizardActive && !state.aiCourseMode;
  view?.classList.toggle("is-ai-publish-playlist", isPublish);
  if (!saveBtn) return;
  if (isPublish) {
    saveBtn.textContent = cmsT("cms.ai.publishSection");
    saveBtn.hidden = false;
    return;
  }
  saveBtn.textContent = cmsT("cms.ex.save");
  syncExercisesSaveButton();
}

function undoAiPublishStaging() {
  if (!state.aiPublishStagedCount || state.editingSectionIndex == null) {
    state.aiPublishStagedCount = 0;
    return;
  }
  const section = state.sections[state.editingSectionIndex];
  if (section?.exercises?.length) {
    section.exercises.splice(-state.aiPublishStagedCount, state.aiPublishStagedCount);
  }
  state.aiPublishStagedCount = 0;
  renderExerciseEditors({ skipReveal: true });
  syncExercisesSaveButton();
}

function stageAiExercisesForPublish() {
  if (state.aiPublishStagedCount > 0) return state.aiPublishStagedCount;
  const added = addAiExercisesToSection();
  state.aiPublishStagedCount = added;
  return added;
}

function stashOpenSectionWork() {
  if (!isExercisesSubpageOpen()) return;
  if (state.editingSectionIndex != null) syncExercisesFromDom();
}

function ensureBlankSectionIndex() {
  stashOpenSectionWork();
  if (getActiveTabId() === "sections" && !isExercisesSubpageOpen()) syncSectionsMetadataFromDom();
  const reusableIndex = state.sections.findIndex(isSeededEmptySection);
  if (reusableIndex >= 0) return reusableIndex;
  state.sections.push(defaultSection(""));
  markCmsDirty();
  return state.sections.length - 1;
}

function addBlankSection() {
  const index = ensureBlankSectionIndex();
  renderSectionEditors();
  return index;
}

function startAiOneSection() {
  const index = ensureBlankSectionIndex();
  renderSectionEditors();
  openSectionExercises(index, { ai: true, skipMetaSync: true });
}

function startManualSection() {
  const index = ensureBlankSectionIndex();
  renderSectionEditors();
  openSectionExercises(index, { manual: true, skipMetaSync: true });
}

function openAiGeneratePath(mode) {
  state.aiWizardActive = true;
  state.aiCourseMode = mode === "course";
  if (state.aiCourseMode) applyAiTemplate(AI_AUTO_TEMPLATE);
  else if (state.aiTemplate === AI_AUTO_TEMPLATE) applyAiTemplate("vocab");
  state.aiPlanGenerateArmed = false;
  state.aiGenSummary = null;
  const wizard = $("#cms-ai-wizard");
  if (wizard) wizard.hidden = false;
  const idle = $("#cms-ai-idle");
  if (idle) idle.hidden = true;
  const changePath = $("#btn-cms-ai-change-path");
  if (changePath) changePath.hidden = false;
  $("#cms-exercises-view")?.classList.add("is-ai-wizard-active");
  // The wizard sits inside #cms-ai-panel, which stays hidden until this runs.
  syncAiIdleUi();
  syncAiCourseModeUi();
  setAiWizardStep(1);
  syncAiWizardCopy();
  syncAiSpeakLangSelect();
  syncAiMaterialState();
  placeAiFormatExtras();
}

function syncExercisesPageTitle() {
  const h2 = $("#cms-exercises-section-title");
  if (!h2) return;
  if (state.aiCourseWorkspace || (state.aiCourseMode && state.aiWizardActive)) {
    h2.textContent = cmsT("cms.ex.buildingCourse");
    return;
  }
  if (state.editingSectionIndex != null) {
    const activeSection = state.sections[state.editingSectionIndex];
    h2.textContent = activeSection?.title?.trim() || cmsT("cms.sections.untitled");
    return;
  }
  h2.textContent = cmsT("cms.ex.title");
}

function syncAiCourseModeUi() {
  const wizard = $("#cms-ai-wizard");
  wizard?.classList.toggle("is-course", state.aiCourseMode);
  $("#cms-exercises-view")?.classList.toggle(
    "is-course-generate",
    (state.aiCourseMode && state.aiWizardActive) || state.aiCourseWorkspace
  );
  document.body.classList.toggle("cms-ai-course-flow", state.aiCourseMode && state.aiWizardActive);
  const title = $("#cms-ai-wizard-title");
  if (title) {
    title.textContent = state.aiCourseMode ? cmsT("cms.ai.wizardCourseTitle") : cmsT("cms.ai.startSection");
  }
  const banner = $("#cms-ai-course-banner");
  if (banner) banner.hidden = true;
  const labels = state.aiCourseMode ? aiCourseStepLabels() : aiSectionStepLabels();
  document.querySelectorAll(".cms-ai-step .cms-ai-step-name").forEach((el, index) => {
    if (labels[index]) el.textContent = labels[index];
  });
  syncExercisesPageTitle();
  updateAiWizardSummary();
}

function aiWizardStepKinds() {
  return state.aiCourseMode ? AI_COURSE_STEP_KINDS : AI_SECTION_STEP_KINDS;
}

function aiActivePanelKinds(step) {
  const kind = aiWizardStepKinds()[Math.max(0, step - 1)];
  return kind ? [kind] : [];
}

function includedAiPlanCount() {
  const fromDom = [...document.querySelectorAll(".cms-ai-plan-card")].filter((card) => {
    const checked = card.querySelector(".cms-ai-plan-include")?.checked;
    const excerpt = card.querySelector(".cms-ai-plan-excerpt")?.value.trim();
    return checked && excerpt;
  }).length;
  if (fromDom) return fromDom;
  return (state.aiCoursePlan?.sections || []).filter(
    (section) => section.included !== false && !!(section.materialExcerpt || section.material || "").trim()
  ).length;
}

function disarmAiPlanGenerate() {
  state.aiPlanGenerateArmed = false;
  const row = $("#cms-ai-plan-confirm-row");
  if (row) row.hidden = true;
}

function placeAiFormatExtras() {
  const extras = $("#cms-ai-format-extras");
  const mount = $("#cms-ai-plan-format-mount");
  const home = $("#cms-ai-format-extras-home");
  if (!extras) return;
  const onOutline = state.aiCourseMode && state.aiWizardActive && state.aiWizardStep === 2;
  if (onOutline && mount) mount.appendChild(extras);
  else if (home) home.appendChild(extras);
  placeAiSpeakLangRow();
  placeAiFocusRow();
}

// In course mode the "what to focus on" box sits on the material step, folded
// away; in section mode it stays on the format step.
function placeAiFocusRow() {
  const box = document.querySelector(".cms-ai-format-prompt");
  if (!box) return;
  const home = $("#cms-ai-focus-format-home");
  const mount = $("#cms-ai-focus-material-mount");
  const details = $("#cms-ai-focus-details");
  const inCourse = state.aiCourseMode && state.aiWizardActive;
  if (inCourse && mount) mount.appendChild(box);
  else if (home) home.appendChild(box);
  if (details) details.hidden = !inCourse;
}

function aiSpeakLangName() {
  const code = getAiSpeakLangCode();
  const locale = window.LangoI18n?.getLocale?.() || "en";
  if (locale !== "en") {
    try {
      const name = new Intl.DisplayNames([locale], { type: "language" }).of(code);
      if (name && name !== code) return name;
    } catch {
      /* fall back to the English label */
    }
  }
  return communityLangLabel(code);
}

// "Questions will be in English" with the select folded away, so the default
// (the course language) needs no decision.
function syncAiLangSummary() {
  const name = aiSpeakLangName();
  const summary = $("#cms-ai-lang-summary");
  if (summary) summary.textContent = cmsT("wiz.lang.summary", { language: name });
  const note = $("#cms-ai-plan-lang-note");
  if (note) note.textContent = cmsT("wiz.lang.note", { language: name });
}

function placeAiSpeakLangRow() {
  const row = $("#cms-ai-speak-lang-row");
  if (!row) return;
  const formatHome = $("#cms-ai-speak-lang-format-home");
  const materialMount = $("#cms-ai-speak-lang-material-mount");
  const inCourse = state.aiCourseMode && state.aiWizardActive;
  if (inCourse && materialMount) materialMount.appendChild(row);
  else if (formatHome) formatHome.appendChild(row);
  const details = $("#cms-ai-lang-details");
  if (details) details.hidden = !inCourse;
  syncAiLangSummary();
}

function aiPlanMode() {
  if (state.aiTemplate === AI_AUTO_TEMPLATE) return "auto";
  if (AI_TEMPLATES[state.aiTemplate]) return "same";
  return "custom";
}

function syncAiPlanFormatSelect() {
  const mode = aiPlanMode();
  document.querySelectorAll('input[name="cms-ai-plan-mode"]').forEach((radio) => {
    radio.checked = radio.value === mode;
  });
  const sel = $("#cms-ai-plan-format-select");
  if (sel && AI_TEMPLATES[state.aiTemplate]) sel.value = state.aiTemplate;
  const same = $("#cms-ai-plan-same");
  if (same) same.hidden = mode !== "same";
}

function currentAiFormatLabel() {
  if (isAiAutoFormat()) return cmsT("wiz.format.autoLabel");
  const settings = getAiGenerationSettings();
  return aiFormatLabel(settings.types, settings.difficulty, settings.speakLangCode);
}

function aiPlanCardTypes(card) {
  try {
    return JSON.parse(decodeURIComponent(card.dataset.types || "%7B%7D"));
  } catch {
    return {};
  }
}

// "5 questions: 3 multiple choice, 2 speaking", with no jargon and no settings.
function aiPlainFormatSummary(types) {
  const entries = Object.entries(types || {}).filter(([, count]) => count > 0);
  if (!entries.length) return "—";
  const join = cmsT("wiz.card.join");
  const slides = entries.find(([type]) => type === "slides");
  const rest = entries.filter(([type]) => type !== "slides");
  const total = rest.reduce((sum, [type, count]) => (type === "video" ? sum : sum + count), 0);
  const parts = rest.map(([type, count]) => cmsT(`wiz.card.t.${type}`, { n: count })).join(join);
  const restText = total ? cmsT("wiz.card.summary", { questions: cmsCount("wiz.n.questions", total), parts }) : parts;
  const slidesText = slides ? cmsT("wiz.card.t.slides", { n: slides[1] }) : "";
  return [slidesText, restText].filter(Boolean).join(join);
}

function syncAiPlanCardFormatLabels() {
  const auto = isAiAutoFormat();
  const settings = getAiGenerationSettings();
  document.querySelectorAll(".cms-ai-plan-card").forEach((card) => {
    const labelEl = card.querySelector(".cms-ai-plan-format");
    if (labelEl) {
      labelEl.textContent = aiPlainFormatSummary(auto ? aiPlanCardTypes(card) : settings.types);
    }
    const pick = card.querySelector(".cms-ai-plan-section-format");
    const change = card.querySelector(".cms-ai-plan-change");
    const editing = card.dataset.editing === "1";
    if (pick) pick.hidden = !auto || !editing;
    if (change) change.hidden = !auto || editing;
  });
  syncAiLangSummary();
}

function syncAiPlanGenerateUi() {
  const genBtn = $("#btn-cms-ai-generate-course");
  const n = includedAiPlanCount();
  const previewReady = hasAiPreviewReady();
  if (genBtn) {
    genBtn.hidden = !state.aiCourseMode || state.aiWizardStep !== 2 || previewReady;
    genBtn.textContent = cmsT("wiz.makeCourse");
    genBtn.disabled = state.aiWizardBusy || !n;
  }
  const note = $("#cms-ai-plan-make-note");
  if (note) {
    note.hidden = !state.aiCourseMode || state.aiWizardStep !== 2 || previewReady;
    note.textContent = cmsT("wiz.confirmText", { sections: cmsCount("wiz.n.sections", n) });
  }
  const confirmBtn = $("#btn-cms-ai-confirm-generate");
  if (confirmBtn) {
    confirmBtn.textContent = cmsT("wiz.confirmN", { n });
    confirmBtn.disabled = state.aiWizardBusy || !n;
  }
  if (state.aiPlanGenerateArmed) {
    const confirmEl = $("#cms-ai-plan-confirm");
    const row = $("#cms-ai-plan-confirm-row");
    if (row) row.hidden = false;
    if (confirmEl) {
      confirmEl.textContent = cmsT("wiz.confirmText", { sections: cmsCount("wiz.n.sections", n) });
    }
  }
}

function setAiMaterialIngestBusy(busy) {
  state.aiMaterialIngestBusy = busy;
  const next = $("#btn-cms-ai-next");
  const dropZone = $("#cms-ai-file-drop");
  const overlay = $("#cms-ai-upload-overlay");
  const overlayLabel = $("#cms-ai-upload-overlay-label");
  if (next) next.disabled = busy || state.aiWizardBusy;
  if (dropZone) dropZone.classList.toggle("is-busy", busy);
  if (overlay) overlay.hidden = !busy;
  if (busy && overlayLabel && !overlayLabel.textContent) {
    overlayLabel.textContent = cmsT("cms.ai.preparingFiles");
  }
  if (!busy && overlayLabel) overlayLabel.textContent = "";
}

function setAiUploadStatus(message, { isError = false } = {}) {
  const el = $("#cms-ai-extract-status");
  const overlayLabel = $("#cms-ai-upload-overlay-label");
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    el.classList.remove("is-error");
    return;
  }
  el.hidden = false;
  el.textContent = message;
  el.classList.toggle("is-error", isError);
  if (overlayLabel && state.aiMaterialIngestBusy && !isError) {
    overlayLabel.textContent = message;
  }
}

// True while there is generated or half-made work that is not saved yet.
function aiWizardHasUnsavedWork() {
  if (!state.aiWizardActive) return false;
  return Boolean(state.aiWizardBusy || hasAiPreviewReady() || (state.aiCourseMode && state.aiCoursePlan));
}

window.addEventListener("beforeunload", (event) => {
  if (!aiWizardHasUnsavedWork()) return;
  event.preventDefault();
  event.returnValue = "";
});

function setAiWizardBusy(busy, message) {
  state.aiWizardBusy = busy;
  const back = $("#btn-cms-ai-back");
  const next = $("#btn-cms-ai-next");
  const changePath = $("#btn-cms-ai-change-path");
  if (back) back.disabled = busy;
  if (next) {
    next.disabled = busy || state.aiMaterialIngestBusy;
    next.classList.toggle("is-loading", busy);
    if (busy) next.setAttribute("aria-busy", "true");
    else next.removeAttribute("aria-busy");
  }
  if (changePath) changePath.disabled = busy;
  ["#btn-cms-ai-generate-course", "#btn-cms-ai-confirm-generate", "#btn-cms-ai-cancel-generate"].forEach((sel) => {
    const el = $(sel);
    if (el) el.disabled = busy;
  });
  const formatSelect = $("#cms-ai-plan-format-select");
  if (formatSelect) formatSelect.disabled = busy;
  document.querySelectorAll('input[name="cms-ai-plan-mode"]').forEach((radio) => {
    radio.disabled = busy;
  });
  document.querySelectorAll(".cms-ai-step").forEach((btn) => {
    const n = Number(btn.dataset.step);
    btn.disabled = busy ? n !== state.aiWizardStep : n > state.aiWizardMaxStep;
  });
  if (busy && message) {
    const status = $("#cms-ai-generate-status");
    const progress = $("#cms-ai-gen-progress");
    if (status && (!progress || progress.hidden)) {
      status.hidden = false;
      status.textContent = message;
    }
  } else if (!busy) {
    const status = $("#cms-ai-generate-status");
    const progress = $("#cms-ai-gen-progress");
    if (status && progress && !progress.hidden) {
      status.textContent = "";
      status.hidden = true;
    }
  }
  syncAiReviewAgentBusy();
}

let aiGenProgressTicker = null;
let aiGenEtaTicker = null;
let materialExtractPhaseTimer = null;

function stopAiGenProgressTicker() {
  if (aiGenProgressTicker) {
    clearInterval(aiGenProgressTicker);
    aiGenProgressTicker = null;
  }
}

function stopAiGenEtaTicker() {
  if (aiGenEtaTicker) {
    clearInterval(aiGenEtaTicker);
    aiGenEtaTicker = null;
  }
}

function stopMaterialExtractPhaseTimer() {
  if (materialExtractPhaseTimer) {
    clearInterval(materialExtractPhaseTimer);
    materialExtractPhaseTimer = null;
  }
}

function formatAiGenEta(seconds) {
  const value = Math.max(0, Math.ceil(Number(seconds) || 0));
  if (value <= 0) return cmsT("wiz.eta.finishing");
  if (value < 60) return cmsT("wiz.eta.seconds", { n: value });
  return cmsT("wiz.eta.minutes", { n: Math.ceil(value / 60) });
}

function estimateExerciseGenerationMs(material = "", llmTypes = {}) {
  const chars = String(material || "").length;
  const itemCount = Object.values(llmTypes).reduce((sum, count) => sum + (Number(count) || 0), 0);
  return Math.min(240000, Math.max(25000, 18000 + chars / 40 + itemCount * 12000));
}

function describeExerciseGenerationDetail(material, llmTypes) {
  const chars = String(material || "").length;
  const parts = Object.entries(llmTypes)
    .filter(([, count]) => Number(count) > 0)
    .map(([type, count]) => `${count}× ${type}`)
    .join(", ");
  if (!parts) return `Working from ${chars.toLocaleString()} characters of source material.`;
  return `Creating ${parts} from ${chars.toLocaleString()} characters of material.`;
}

function estimateMaterialExtractMs(files = [], pasted = "", videoUrl = "") {
  if (videoUrl) return 180000;
  if (pasted && !files.length) return 8000;
  let ms = 12000;
  for (const file of files) {
    const name = String(file?.name || "").toLowerCase();
    if (name.endsWith(".pdf")) {
      const pageGuess = Math.min(12, Math.max(2, Math.round((file.size || 0) / 100000)));
      ms += pageGuess * 6000;
    } else if (/\.(mp4|mov|webm|mkv|avi|m4v)$/.test(name)) {
      ms += 120000;
    } else if (/\.(mp3|wav|m4a|ogg|flac|aac)$/.test(name)) {
      ms += 45000;
    } else {
      ms += 15000;
    }
  }
  return Math.min(Math.max(ms, 15000), 300000);
}

function startAiGenEtaCountdown(durationMs) {
  stopAiGenEtaTicker();
  const etaEl = $("#cms-ai-gen-progress-eta");
  const endsAt = Date.now() + Math.max(5000, Number(durationMs) || 0);
  const tick = () => {
    const leftMs = Math.max(0, endsAt - Date.now());
    const label = formatAiGenEta(Math.ceil(leftMs / 1000));
    if (etaEl) {
      etaEl.textContent = label;
      etaEl.hidden = false;
    }
  };
  tick();
  aiGenEtaTicker = setInterval(tick, 500);
}

function beginMaterialExtractProgress(files, pasted, videoUrl) {
  const uploadFiles = files?.length ? files : [];
  const durationMs = estimateMaterialExtractMs(uploadFiles, pasted, videoUrl);
  const isPdf = uploadFiles.some((f) => /\.pdf$/i.test(f.name));
  const isVideo =
    Boolean(videoUrl) || uploadFiles.some((f) => /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(f.name));
  const isAudio = uploadFiles.some((f) => /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f.name));

  resetAiGenProgress();
  stopMaterialExtractPhaseTimer();

  const phase = (t, key) => ({
    t,
    label: cmsT(`wiz.extract.${key}`),
    detail: cmsT(`wiz.extract.${key}Detail`),
  });
  const phases = isPdf
    ? [
        phase(0, "pdf.upload"),
        phase(0.1, "pdf.text"),
        phase(0.18, "pdf.ocr"),
        phase(0.55, "pdf.figures"),
        phase(0.82, "finalize"),
      ]
    : isVideo
      ? [
          phase(0, "video.upload"),
          phase(0.12, "video.compress"),
          phase(0.28, "video.transcribe"),
          phase(0.78, "transcript.finalize"),
        ]
      : isAudio
        ? [phase(0, "audio.upload"), phase(0.25, "audio.transcribe"), phase(0.8, "transcript.finalize")]
        : pasted && !uploadFiles.length && !videoUrl
          ? [phase(0, "text.process"), phase(0.6, "finalize")]
          : [phase(0, "file.upload"), phase(0.3, "file.text"), phase(0.75, "finalize")];

  const startedAt = Date.now();
  const applyPhase = (phase) => {
    const pct = Math.min(92, Math.max(5, Math.round(phase.t * 88) + 5));
    setAiGenProgress(pct, phase.label, { detail: phase.detail });
  };

  applyPhase(phases[0]);
  startAiGenEtaCountdown(durationMs);
  startAiGenProgressTicker(5, 92, durationMs);


  materialExtractPhaseTimer = setInterval(() => {
    const elapsed = (Date.now() - startedAt) / durationMs;
    let active = phases[0];
    for (const phase of phases) {
      if (elapsed >= phase.t) active = phase;
    }
    applyPhase(active);
  }, 800);
}

function finishMaterialExtractProgress(data, { keepForGenerate = false } = {}) {
  stopMaterialExtractPhaseTimer();
  stopAiGenEtaTicker();
  stopAiGenProgressTicker();

  const extraction = data?.extraction || {};
  const chars = data?.text?.length || state.aiMaterialText?.length || 0;
  let detail = cmsT("wiz.extract.readyChars", { n: chars.toLocaleString() });
  if (extraction.usedVisionOcr) {
    detail = cmsT("wiz.extract.readyOcr", { pages: extraction.pagesProcessed || "?", detail });
  } else if (extraction.methods?.includes("pdf-text")) {
    detail = cmsT("wiz.extract.readyText", { detail });
  }
  if (data?.imageAssetCount > 0) {
    detail += ` · ${cmsT("wiz.extract.readyFigures", { n: data.imageAssetCount })}`;
  }

  setAiGenProgress(keepForGenerate ? 35 : 100, cmsT("wiz.extract.ready"), { detail, eta: "" });

}

function abortMaterialExtractProgress() {
  stopMaterialExtractPhaseTimer();
  stopAiGenEtaTicker();
  resetAiGenProgress();
}

function setAiGenBarScale(bar, percent) {
  if (!bar) return;
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  bar.style.transform = `scaleX(${value / 100})`;
}

function setAiGenProgress(percent, label, options = {}) {
  const wrap = $("#cms-ai-gen-progress");
  const bar = $("#cms-ai-gen-progress-bar");
  const track = wrap?.querySelector("[role=progressbar]");
  const labelEl = $("#cms-ai-gen-progress-label");
  const detailEl = $("#cms-ai-gen-progress-detail");
  const etaEl = $("#cms-ai-gen-progress-eta");
  const pctEl = $("#cms-ai-gen-progress-pct");
  const statusEl = $("#cms-ai-generate-status");
  if (!wrap || !bar) return;
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  wrap.hidden = false;
  setAiGenBarScale(bar, value);
  track?.setAttribute("aria-valuenow", String(value));
  track?.setAttribute("aria-valuetext", `${value}%`);
  if (pctEl) pctEl.textContent = `${value}%`;
  wrap.classList.toggle("is-complete", value >= 100);
  if (labelEl && label !== undefined) labelEl.textContent = label || "";
  if (detailEl) {
    const detail = options.detail || "";
    detailEl.textContent = detail;
    detailEl.hidden = !detail;
  }
  if (etaEl && options.eta !== undefined) {
    etaEl.textContent = options.eta || "";
    etaEl.hidden = !options.eta;
  }
  if (statusEl && !options.mirrorStatus) {
    statusEl.textContent = "";
    statusEl.hidden = true;
  }
  if (options.mirrorStatus && statusEl && label) {
    statusEl.hidden = false;
    statusEl.textContent = label;
  }
}

function resetAiGenProgress() {
  stopAiGenProgressTicker();
  stopAiGenEtaTicker();
  stopMaterialExtractPhaseTimer();
  const wrap = $("#cms-ai-gen-progress");
  const bar = $("#cms-ai-gen-progress-bar");
  const labelEl = $("#cms-ai-gen-progress-label");
  const detailEl = $("#cms-ai-gen-progress-detail");
  const etaEl = $("#cms-ai-gen-progress-eta");
  const pctEl = $("#cms-ai-gen-progress-pct");
  const track = wrap?.querySelector("[role=progressbar]");
  if (bar) setAiGenBarScale(bar, 0);
  track?.setAttribute("aria-valuenow", "0");
  track?.setAttribute("aria-valuetext", "0%");
  if (pctEl) pctEl.textContent = "0%";
  if (labelEl) labelEl.textContent = "";
  if (detailEl) {
    detailEl.textContent = "";
    detailEl.hidden = true;
  }
  if (etaEl) {
    etaEl.textContent = "";
    etaEl.hidden = true;
  }
  if (wrap) {
    wrap.hidden = true;
    wrap.classList.remove("is-complete");
  }
  const bgOption = $("#cms-ai-gen-progress-bg");
  if (bgOption) bgOption.hidden = true;
}

function startAiGenProgressTicker(from, to, durationMs = 60000) {
  stopAiGenProgressTicker();
  const start = Date.now();
  aiGenProgressTicker = setInterval(() => {
    const t = Math.min(1, (Date.now() - start) / durationMs);
    const value = Math.round(from + (to - from) * t);
    const bar = $("#cms-ai-gen-progress-bar");
    const track = $("#cms-ai-gen-progress")?.querySelector("[role=progressbar]");
    const pctEl = $("#cms-ai-gen-progress-pct");
    if (bar) setAiGenBarScale(bar, value);
    track?.setAttribute("aria-valuenow", String(value));
    track?.setAttribute("aria-valuetext", `${value}%`);
    if (pctEl) pctEl.textContent = `${value}%`;
    if (t >= 1) stopAiGenProgressTicker();
  }, 120);
}

function updateAiWizardSummary() {
  const el = $("#cms-ai-wizard-summary");
  if (!el) return;
  const section = state.sections[state.editingSectionIndex];
  const parts = [
    state.aiCourseMode ? "" : currentAiFormatLabel(),
    state.aiCourseMode ? cmsT("cms.ai.summaryFullCourse") : section?.title?.trim() || cmsT("cms.ai.summaryThisSection"),
  ];
  const file = getAiSelectedFiles()[0];
  const fileCount = getAiSelectedFiles().length;
  if (fileCount > 1) parts.push(`${fileCount} files`);
  else if (file) parts.push(file.name);
  else if (state.aiMaterialText) parts.push(`${state.aiMaterialText.length.toLocaleString()} chars`);
  if (getAiInstructions()) parts.push("Focused");
  if (state.aiWizardStep === 3 && state.aiDraftExercises?.length && !state.aiCourseMode) {
    parts.push(
      `Est. ${formatSectionDuration(estimateSectionDurationSeconds(state.aiDraftExercises))}`
    );
  }
  el.textContent = parts.filter(Boolean).join(" · ");
}

function syncAiMaterialState() {
  const el = $("#cms-ai-material-state");
  if (!el) return;
  const files = getAiSelectedFiles();
  const file = files[0];
  const pasted = $("#cms-ai-paste")?.value.trim();
  const videoUrl = $("#cms-ai-video-url")?.value.trim();
  const prepared = !!(state.aiMaterialText || $("#cms-ai-material-preview")?.value.trim());
  const hasSource = !!(files.length || pasted || videoUrl);

  if (!hasSource && !prepared) {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }

  const chips = [];
  if (files.length === 1) {
    const name = file.name.length > 22 ? `${file.name.slice(0, 19)}…` : file.name;
    chips.push(`<span class="cms-ai-status-chip is-done">${escapeHtml(name)}</span>`);
  } else if (files.length > 1) {
    chips.push(`<span class="cms-ai-status-chip is-done">${escapeHtml(cmsT("wiz.chip.files", { n: files.length }))}</span>`);
  } else if (pasted) {
    chips.push(`<span class="cms-ai-status-chip is-done">${escapeHtml(cmsT("wiz.chip.text"))}</span>`);
  } else if (videoUrl) {
    chips.push(`<span class="cms-ai-status-chip is-done">${escapeHtml(cmsT("wiz.chip.link"))}</span>`);
  }
  if (prepared) {
    chips.push(
      `<span class="cms-ai-status-chip is-done">${escapeHtml(
        cmsT("wiz.chip.chars", { n: (state.aiMaterialText || "").length.toLocaleString() })
      )}</span>`
    );
  } else if (hasSource) {
    chips.push(
      `<span class="cms-ai-status-chip">${escapeHtml(
        state.aiCourseMode ? cmsT("wiz.chip.readyOutline") : cmsT("wiz.chip.readyGenerate")
      )}</span>`
    );
  }

  el.hidden = false;
  el.innerHTML = chips.join("");
}

function isImageMaterialFile(file) {
  if (!file) return false;
  return /^image\//i.test(file.type || "") || MATERIAL_IMAGE_EXT.test(file.name || "");
}

function isVideoMaterialFile(file) {
  if (!file) return false;
  return /^video\//i.test(file.type || "") || MATERIAL_VIDEO_EXT.test(file.name || "");
}

function materialFileMaxBytes(file) {
  return isVideoMaterialFile(file) ? MATERIAL_VIDEO_MAX_BYTES : MATERIAL_UPLOAD_MAX_BYTES;
}

function isHeicMaterialFile(file) {
  return /heic|heif/i.test(file.type || "") || /\.hei[cf]$/i.test(file.name || "");
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}

async function compressImageMaterialFile(file, maxBytes = MATERIAL_IMAGE_TARGET_BYTES) {
  if (!file || file.size <= maxBytes) return file;
  if (isHeicMaterialFile(file)) return file;

  let bitmap = null;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    if (file.size > maxBytes) {
      throw new Error(
        cmsT("cms.ai.imageCompressFailed", {
          name: file.name,
          maxMb: Math.round(maxBytes / (1024 * 1024)),
        })
      );
    }
    return file;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height, 1));
  let bestBlob = null;

  for (let round = 0; round < 10; round += 1) {
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(bitmap, 0, 0, width, height);

    for (let quality = 0.82; quality >= 0.38; quality -= 0.06) {
      const blob = await canvasToJpegBlob(canvas, quality);
      if (!blob) continue;
      if (blob.size <= maxBytes) {
        bestBlob = blob;
        break;
      }
      if (!bestBlob || blob.size < bestBlob.size) bestBlob = blob;
    }
    if (bestBlob && bestBlob.size <= maxBytes) break;
    scale *= 0.68;
    if (scale < 0.18) break;
  }

  bitmap.close?.();

  if (!bestBlob || bestBlob.size > maxBytes) {
    throw new Error(
      cmsT("cms.ai.imageCompressFailed", {
        name: file.name,
        maxMb: Math.round(maxBytes / (1024 * 1024)),
      })
    );
  }

  const baseName = String(file.name || "image").replace(/\.[^.]+$/, "");
  return new File([bestBlob], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

async function prepareMaterialFileForUpload(file) {
  if (!file) return file;
  if (isImageMaterialFile(file)) {
    const targetBytes =
      file.size > MATERIAL_UPLOAD_MAX_BYTES
        ? MATERIAL_UPLOAD_MAX_BYTES - 256 * 1024
        : MATERIAL_IMAGE_TARGET_BYTES;
    const prepared = await compressImageMaterialFile(file, targetBytes);
    if (prepared.size > MATERIAL_UPLOAD_MAX_BYTES) {
      throw new Error(
        cmsT("cms.ai.imageCompressFailed", {
          name: file.name,
          maxMb: Math.round(MATERIAL_UPLOAD_MAX_BYTES / (1024 * 1024)),
        })
      );
    }
    return prepared;
  }
  if (isVideoMaterialFile(file)) {
    if (file.size > MATERIAL_VIDEO_MAX_BYTES) {
      throw new Error(
        cmsT("cms.ai.fileTooLarge", {
          name: file.name,
          maxMb: MATERIAL_VIDEO_MAX_BYTES / (1024 * 1024),
        })
      );
    }
    if (file.size > MATERIAL_VIDEO_COMPRESS_MIN_BYTES) {
      const prepared = await compressVideoMaterialFile(file);
      return prepared;
    }
    return file;
  }
  const maxBytes = materialFileMaxBytes(file);
  if (file.size > maxBytes) {
    throw new Error(
      cmsT("cms.ai.fileTooLarge", {
        name: file.name,
        maxMb: maxBytes / (1024 * 1024),
      })
    );
  }
  return file;
}

async function compressVideoMaterialFile(file, targetBytes = MATERIAL_VIDEO_TARGET_BYTES) {
  if (!file || file.size <= targetBytes) return file;

  const form = new FormData();
  form.append("file", file);
  const headers = { Accept: "video/mp4,*/*" };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");

  const res = await fetch("/api/cms/compress-material-video", { method: "POST", headers, body: form });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.message || cmsT("cms.ai.videoCompressFailed", { name: file.name }));
  }
  const blob = await res.blob();
  const outName = String(file.name || "video").replace(/\.[^.]+$/, "") + ".mp4";
  const compressed = new File([blob], outName, { type: "video/mp4", lastModified: Date.now() });
  return compressed;
}

async function prepareMaterialFilesForUpload(files, { onProgress } = {}) {
  const prepared = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    if (typeof onProgress === "function") onProgress(file, index, files.length);
    prepared.push(await prepareMaterialFileForUpload(file));
  }
  return prepared;
}

async function ingestAiSelectedFiles(fileList) {
  const incoming = Array.from(fileList || []).filter((file) => file instanceof File);
  if (!incoming.length) return 0;

  const errorEl = $("#cms-ai-error");
  setCmsError(errorEl, "");
  setAiMaterialIngestBusy(true);

  try {
    const needsCompress = incoming.some(
      (file) =>
        (isImageMaterialFile(file) && file.size > MATERIAL_IMAGE_TARGET_BYTES) ||
        (isVideoMaterialFile(file) && file.size > MATERIAL_VIDEO_COMPRESS_MIN_BYTES)
    );
    if (needsCompress) {
      setAiUploadStatus(cmsT("cms.ai.compressingFiles"));
    } else {
      setAiUploadStatus(cmsT("cms.ai.preparingFiles"));
    }
    const prepared = await prepareMaterialFilesForUpload(incoming, {
      onProgress: (file) => {
        setAiUploadStatus(
          isImageMaterialFile(file)
            ? cmsT("cms.ai.compressingFile", { name: file.name })
            : isVideoMaterialFile(file)
              ? cmsT("cms.ai.compressingVideo", { name: file.name })
              : cmsT("cms.ai.addingFile", { name: file.name })
        );
      },
    });
    const added = addAiSelectedFiles(prepared);
    if (!added) {
      const message = cmsT("cms.ai.fileAlreadyAdded");
      setCmsError(errorEl, message);
      setAiUploadStatus(message, { isError: true });
      return 0;
    }
    setAiUploadStatus(
      prepared.length === 1
        ? cmsT("cms.ai.fileReady", { name: prepared[0].name })
        : cmsT("cms.ai.filesReady", { count: prepared.length })
    );
    return added;
  } catch (err) {
    const message = err.message || String(err);
    setCmsError(errorEl, message);
    setAiUploadStatus(message, { isError: true });
    return 0;
  } finally {
    setAiMaterialIngestBusy(false);
  }
}

function aiFileKey(file) {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

function getAiSelectedFiles() {
  return state.aiSelectedFiles || [];
}

function hasAiUploadFiles() {
  return getAiSelectedFiles().length > 0;
}

function addAiSelectedFiles(fileList) {
  const incoming = Array.from(fileList || []).filter((file) => file instanceof File);
  if (!incoming.length) return 0;
  const seen = new Set(getAiSelectedFiles().map(aiFileKey));
  const added = [];
  for (const file of incoming) {
    const key = aiFileKey(file);
    if (seen.has(key)) continue;
    seen.add(key);
    added.push(file);
  }
  if (added.length) state.aiSelectedFiles = [...getAiSelectedFiles(), ...added];
  return added.length;
}

function removeAiSelectedFile(index) {
  const files = getAiSelectedFiles();
  if (index < 0 || index >= files.length) return;
  state.aiSelectedFiles = files.filter((_, i) => i !== index);
}

function clearAiSelectedFiles() {
  state.aiSelectedFiles = [];
}

function getHomeUploadFiles() {
  return state.homeUploadFiles || [];
}

function getHomeUploadVideoUrl() {
  return String(state.homeUploadVideoUrl || "").trim();
}

function getHomeUploadTotalBytes() {
  return getHomeUploadFiles().reduce((sum, file) => sum + (Number(file.size) || 0), 0);
}

function hasHomeUploadMaterial() {
  return getHomeUploadFiles().length > 0 || !!getHomeUploadVideoUrl();
}

function clearHomeUploadMaterial() {
  state.homeUploadFiles = [];
  state.homeUploadVideoUrl = "";
  const urlInput = $("#home-upload-url");
  if (urlInput) urlInput.value = "";
  const fileInput = $("#home-upload-input");
  if (fileInput) fileInput.value = "";
  renderHomeUploadUi();
}

function addHomeUploadFiles(fileList) {
  const incoming = Array.from(fileList || []).filter((file) => file instanceof File);
  if (!incoming.length) return 0;
  const seen = new Set(getHomeUploadFiles().map(aiFileKey));
  const added = [];
  let totalBytes = getHomeUploadTotalBytes();
  for (const file of incoming) {
    const key = aiFileKey(file);
    if (seen.has(key)) continue;
    if (totalBytes + file.size > HOME_UPLOAD_MAX_BYTES) {
      setHomeUploadStatus(`Total upload size cannot exceed 100 MB.`, true);
      break;
    }
    seen.add(key);
    added.push(file);
    totalBytes += file.size;
  }
  if (added.length) {
    state.homeUploadFiles = [...getHomeUploadFiles(), ...added];
    renderHomeUploadUi();
    setHomeUploadStatus("");
  }
  return added.length;
}

function removeHomeUploadFile(index) {
  const files = getHomeUploadFiles();
  if (index < 0 || index >= files.length) return;
  state.homeUploadFiles = files.filter((_, i) => i !== index);
  renderHomeUploadUi();
}

function setHomeUploadStatus(message, isError = false) {
  const el = $("#home-upload-status");
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    el.classList.remove("is-error");
    return;
  }
  el.hidden = false;
  el.textContent = message;
  el.classList.toggle("is-error", isError);
}

function renderHomeUploadCourseSelect() {
  const select = $("#home-upload-course");
  if (!select) return;
  const previous = select.value || "__new__";
  const courses = state.courses || [];
  select.disabled = false;
  select.innerHTML = [
    `<option value="__new__">${escapeHtml(cmsT("cms.ui.newCourseHere"))}</option>`,
    ...courses.map(
      (course) =>
        `<option value="${escapeHtml(String(course.id))}">${escapeHtml(course.name || `Course ${course.id}`)}</option>`
    ),
  ].join("");
  const stillThere = previous === "__new__" || courses.some((course) => String(course.id) === previous);
  select.value = stillThere ? previous : "__new__";
}

function renderHomeUploadUi() {
  const list = $("#home-upload-list");
  const sizeEl = $("#home-upload-size");
  const assign = $("#home-upload-assign");
  const files = getHomeUploadFiles();
  const videoUrl = getHomeUploadVideoUrl();
  const totalBytes = getHomeUploadTotalBytes();

  if (list) {
    const items = [];
    for (const [index, file] of files.entries()) {
      const name = file.name.length > 36 ? `${file.name.slice(0, 33)}…` : file.name;
      items.push(`
        <li class="home-upload-item">
          <span>${escapeHtml(name)} <span class="hint">${formatAiFileSize(file.size)}</span></span>
          <button type="button" class="btn ghost home-upload-remove" data-home-file-index="${index}" aria-label="Remove ${escapeHtml(file.name)}">Remove</button>
        </li>`);
    }
    if (videoUrl) {
      items.push(`
        <li class="home-upload-item">
          <span>Video link <span class="hint">${escapeHtml(videoUrl.length > 48 ? `${videoUrl.slice(0, 45)}…` : videoUrl)}</span></span>
          <button type="button" class="btn ghost" id="home-upload-url-remove">Remove</button>
        </li>`);
    }
    if (items.length) {
      list.hidden = false;
      list.innerHTML = items.join("");
    } else {
      list.hidden = true;
      list.innerHTML = "";
    }
  }

  if (sizeEl) {
    if (files.length) {
      sizeEl.textContent = `${files.length} file(s) · ${formatAiFileSize(totalBytes)} / 100 MB`;
    } else if (videoUrl) {
      sizeEl.textContent = "Video link added";
    } else {
      sizeEl.textContent = "";
    }
  }

  if (assign) {
    assign.hidden = !hasHomeUploadMaterial();
  }
  if (hasHomeUploadMaterial()) {
    renderHomeUploadCourseSelect();
  }
}

async function startHomeUploadGenerate() {
  if (!hasHomeUploadMaterial()) {
    setHomeUploadStatus("Add files or a video link first.", true);
    return;
  }
  const choice = $("#home-upload-course")?.value || "__new__";
  const creating = choice === "__new__" || !Number(choice);
  let courseId = creating ? 0 : Number(choice);

  const seedFiles = [...getHomeUploadFiles()];
  const seedVideoUrl = getHomeUploadVideoUrl();
  setHomeUploadStatus(cmsT("cms.ui.openingCourse"));

  try {
    if (!courseId) {
      const data = await api("/api/cms/courses", {
        method: "POST",
        body: { name: "New course", description: "", banner: "" },
      });
      courseId = data.course?.id;
      if (!courseId) throw new Error("Could not open the course.");
      state.courses = [data.course, ...(state.courses || [])];
    }
    await openCourseEditor(courseId, { mode: creating ? "create" : "edit" });
    if (Number(state.editingCourse?.id) !== Number(courseId)) {
      throw new Error("Could not open the course.");
    }
    switchTab("sections");
    const index = ensureBlankSectionIndex();
    renderSectionEditors();
    openSectionExercises(index, {
      ai: true,
      skipMetaSync: true,
      seedFiles,
      seedVideoUrl,
    });
    clearHomeUploadMaterial();
  } catch (err) {
    setHomeUploadStatus(err.message || "Could not open course.", true);
  }
}

function wireHomeUploadWorkflow() {
  const dropzone = $("#home-dropzone");
  const fileInput = $("#home-upload-input");
  const urlInput = $("#home-upload-url");
  const urlAdd = $("#home-upload-url-add");
  const urlRemove = () => {
    state.homeUploadVideoUrl = "";
    if (urlInput) urlInput.value = "";
    renderHomeUploadUi();
    setHomeUploadStatus("");
  };

  dropzone?.addEventListener("click", () => fileInput?.click());
  dropzone?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput?.click();
    }
  });
  dropzone?.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    dropzone.classList.add("dragover");
  });
  dropzone?.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone?.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
    const added = addHomeUploadFiles(event.dataTransfer?.files);
    if (added) setHomeUploadStatus(cmsT("cms.ui.filesAddedContinue", { n: added }));
  });

  fileInput?.addEventListener("change", (event) => {
    const added = addHomeUploadFiles(event.target.files);
    event.target.value = "";
    if (added) setHomeUploadStatus(cmsT("cms.ui.filesAddedContinue", { n: added }));
  });

  urlAdd?.addEventListener("click", () => {
    const url = $("#home-upload-url")?.value.trim() || "";
    if (!url) {
      setHomeUploadStatus("Paste a direct video link first.", true);
      urlInput?.focus();
      return;
    }
    try {
      new URL(url);
    } catch {
      setHomeUploadStatus("Enter a valid URL.", true);
      return;
    }
    state.homeUploadVideoUrl = url;
    renderHomeUploadUi();
    setHomeUploadStatus(cmsT("cms.ui.linkAddedContinue"));
  });

  urlInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      urlAdd?.click();
    }
  });

  $("#home-upload-list")?.addEventListener("click", (event) => {
    if (event.target.closest("#home-upload-url-remove")) {
      urlRemove();
      return;
    }
    const btn = event.target.closest("[data-home-file-index]");
    if (!btn) return;
    removeHomeUploadFile(Number(btn.dataset.homeFileIndex));
    setHomeUploadStatus("");
  });

  $("#home-upload-clear")?.addEventListener("click", () => {
    clearHomeUploadMaterial();
    setHomeUploadStatus("");
  });

  $("#home-upload-continue")?.addEventListener("click", () => {
    void startHomeUploadGenerate();
  });

  renderHomeUploadUi();
}

function formatAiFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function renderAiFileList() {
  const list = $("#cms-ai-file-list");
  if (!list) return;
  const files = getAiSelectedFiles();
  if (!files.length) {
    list.hidden = true;
    list.innerHTML = "";
    return;
  }
  list.hidden = false;
  list.innerHTML = files
    .map((file, index) => {
      const name = file.name.length > 36 ? `${file.name.slice(0, 33)}…` : file.name;
      return `
        <li class="cms-ai-file-item">
          <span class="cms-ai-file-item-name">${escapeHtml(name)}</span>
          <span class="cms-ai-file-item-meta">${formatAiFileSize(file.size)}</span>
          <button type="button" class="cms-ai-file-item-remove" data-ai-file-index="${index}" aria-label="Remove ${escapeHtml(file.name)}">×</button>
        </li>`;
    })
    .join("");
}

function showAiGenSummary(text) {
  state.aiGenSummary = text || null;
  const el = $("#cms-ai-gen-summary");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = text;
}

function buildAiGenSummaryFromExercises(exercises, extra = "") {
  const included = (exercises || []).filter((exercise) => exercise.included !== false);
  const questions = included.reduce((total, exercise) => total + (exercise.items?.length || 0), 0);
  const line = cmsT("cms.ai.readySummary", { n: questions });
  return extra ? `${line} ${extra}` : line;
}

function buildAiGenSummaryFromCourseResults(results, stats = {}) {
  const exerciseCount = (results || []).reduce((total, entry) => total + (entry.exercises?.length || 0), 0);
  const sections = (results || []).filter((entry) => entry.ok).length;
  const failed = Number(stats.failed) || 0;
  return `${cmsT("wiz.summary.counts", {
    exercises: cmsCount("wiz.n.exercises", exerciseCount),
    sections: cmsCount("wiz.n.sections", sections),
  })}${
    failed ? cmsT("wiz.summary.failed", { n: failed }) : ""
  }`;
}

function renderAiPreviewNav(groups) {
  const toolbar = $("#cms-ai-preview-toolbar");
  const nav = $("#cms-ai-preview-nav");
  if (!toolbar || !nav) return;
  if (!groups || groups.length <= 1) {
    toolbar.hidden = groups.length <= 0;
    nav.innerHTML = "";
    return;
  }
  toolbar.hidden = false;
  nav.innerHTML = groups
    .map(
      (group, index) =>
        `<a class="cms-ai-preview-nav-link" href="#cms-ai-preview-group-${index}">${escapeHtml(group.title || `Section ${index + 1}`)}</a>`
    )
    .join("");
}

function setAiPreviewGroupsCollapsed(collapsed) {
  document.querySelectorAll(".cms-ai-preview-group-body").forEach((body) => {
    body.hidden = collapsed;
  });
  document.querySelectorAll(".cms-ai-preview-group-toggle").forEach((btn) => {
    btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
  });
}

function renderAiPreviewGrouped(groups) {
  const container = $("#cms-ai-preview");
  if (!container) return;
  if (!groups?.length) {
    container.innerHTML = `<div class="cms-empty"><p class="cms-empty-title">${escapeHtml(cmsT("wiz.review.none"))}</p><p class="cms-empty-copy">${escapeHtml(cmsT("wiz.review.noneHelp"))}</p></div>`;
    renderAiPreviewNav([]);
    return;
  }

  let questionOffset = 0;
  const numberingPlan = [];
  container.innerHTML = groups
    .map((group, groupIndex) => {
      const { html, questionCount } = renderAiReviewGroupContent(group.items || [], questionOffset);
      (group.items || []).forEach(({ exercise, index }) => {
        const itemCount = isSideCardExercise(exercise) ? 0 : (exercise.items || []).length;
        numberingPlan.push({
          exerciseIndex: index,
          type: exercise?.type,
          title: exercise?.title,
          itemCount,
          labelStart: itemCount ? questionOffset + 1 : null,
          labelEnd: itemCount ? questionOffset + itemCount : null,
        });
      });
      questionOffset += questionCount;
      const solo = groups.length === 1;
      const groupExercises = (group.items || []).map(({ exercise }) => exercise).filter(Boolean);
      const groupMinutes = cmsT("wiz.duration", {
        n: Math.max(1, Math.round(estimateSectionDurationSeconds(groupExercises) / 60)),
      });
      return `
        <section class="cms-ai-course-preview-group${solo ? " is-solo" : ""}" id="cms-ai-preview-group-${groupIndex}" data-course-group="${groupIndex}" data-course-key="${escapeHtml(group.key || String(groupIndex))}">
          ${solo ? "" : `<button type="button" class="cms-ai-preview-group-toggle" aria-expanded="${groupIndex === 0 ? "true" : "false"}" data-group-index="${groupIndex}">
            <span class="cms-ai-preview-group-title">${escapeHtml(group.title || cmsT("wiz.outline.sectionN", { n: groupIndex + 1 }))}</span>
            <span class="cms-ai-preview-group-meta">
              <span class="cms-ai-preview-group-count">${escapeHtml(cmsT("wiz.review.meta", { questions: cmsCount("wiz.n.questions", questionCount), time: groupMinutes }))}</span>
            </span>
          </button>`}
          <div class="cms-ai-preview-group-body" data-group-index="${groupIndex}"${solo || groupIndex === 0 ? "" : " hidden"}>
            ${html}
          </div>
        </section>`;
    })
    .join("");
  wireAiVideoPreviews();
  wireAiSlidesCards();
  wireAiQuestionLists();
  initQuestionImageFields(container);
  syncCmsQuestionTtsButtons();
  renderAiPreviewNav(groups);
  if (state.aiWizardStep === 3) {
    scheduleAiPreviewScrollToStart("render-preview");
  }
}

// A class ID as the class list gives it: a positive number, or text such as
// "Demo" for schools that name their classes. null when there is none.
function dashboardClassIdOf(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const id = Number(text);
  if (!Number.isFinite(id)) return text;
  return id > 0 ? id : null;
}

// Admin "View as": admin.html parks the teacher's profile in sessionStorage (this tab
// only). It is used instead of the saved login and never written to localStorage, so
// the real teacher/admin session on this browser is untouched. The Worker enforces
// read-only because the token is the admin's own.
function readViewAs() {
  try {
    const data = JSON.parse(sessionStorage.getItem("lango_view_as") || "null");
    return data?.token && data?.user?.id ? data : null;
  } catch {
    return null;
  }
}

function exitViewAs() {
  sessionStorage.removeItem("lango_view_as");
  location.href = "/admin.html";
}

function showViewAsBanner() {
  if (!state.viewAs || document.getElementById("view-as-banner")) return;
  const user = state.viewAs.user || {};
  const name = user.name_zh || user.name_en || user.username || user.id;
  const bar = document.createElement("div");
  bar.id = "view-as-banner";
  bar.setAttribute("role", "status");
  bar.innerHTML = `<span>${escapeHtml(cmsT("cms.viewAs.banner", { name }))}</span><button type="button" class="btn small">${escapeHtml(cmsT("cms.viewAs.exit"))}</button>`;
  bar.querySelector("button").addEventListener("click", exitViewAs);
  document.body.prepend(bar);
  document.body.classList.add("view-as-active");
}

function loadPrefs() {
  const viewAs = readViewAs();
  if (viewAs) {
    state.viewAs = viewAs;
    state.token = viewAs.token;
    state.user = viewAs.user;
    return;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.loginUsername) state.loginUsername = data.loginUsername;
    if (data.loginSchoolCode) state.loginSchoolCode = data.loginSchoolCode;
    if (data.token && data.user) {
      state.token = data.token;
      state.user = data.user;
    }
    if (data.dashboardClassId != null) state.dashboardClassId = dashboardClassIdOf(data.dashboardClassId);
  } catch {
    /* ignore */
  }
}

function savePrefs() {
  if (state.viewAs) return;
  const loginUsername =
    $("#cms-login-username")?.value.trim().toLowerCase() || state.loginUsername || "";
  if (loginUsername) state.loginUsername = loginUsername;
  const schoolInput = $("#cms-login-school-code");
  if (schoolInput) state.loginSchoolCode = schoolInput.value.trim();

  const existing = localStorage.getItem(STORAGE_KEY);
  let data = {};
  try {
    data = existing ? JSON.parse(existing) : {};
  } catch {
    data = {};
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...data,
      loginUsername: state.loginUsername,
      loginSchoolCode: state.loginSchoolCode,
      token: state.token,
      user: state.user,
      dashboardClassId: state.dashboardClassId,
    })
  );
}

function systemCmsTheme() {
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}

function applyCmsTheme() {
  document.documentElement.dataset.cmsTheme = "light";
  try {
    localStorage.setItem(CMS_THEME_KEY, "light");
  } catch {
    /* ignore */
  }
  window.LangoGsap?.playCmsTabGlider?.();
}

function initCmsTheme() {
  applyCmsTheme();
}

const CMS_TEXT_SIZE_KEY = "lango.cms.textSize";
const CMS_TEXT_SIZES = ["md", "lg", "xl"];

function applyCmsTextSize(size) {
  const next = CMS_TEXT_SIZES.includes(size) ? size : CMS_TEXT_SIZE_DEFAULT;
  document.documentElement.dataset.cmsTextSize = next;
  document.querySelectorAll("[data-text-size]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.textSize === next));
  });
  return next;
}

function initCmsTextSize() {
  let saved = "";
  try {
    saved = localStorage.getItem(CMS_TEXT_SIZE_KEY) || "";
  } catch {
    /* ignore */
  }
  applyCmsTextSize(saved);
  document.querySelectorAll("[data-text-size]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const size = applyCmsTextSize(btn.dataset.textSize);
      try {
        localStorage.setItem(CMS_TEXT_SIZE_KEY, size);
      } catch {
        /* ignore */
      }
    });
  });
}

function teacherDisplayName() {
  if (!state.user) return "";
  const u = state.user;
  if (u.firstName || u.lastName) {
    return [u.firstName, u.lastName].filter(Boolean).join(" ");
  }
  return u.username || u.email || `User #${u.id}`;
}

async function api(path, options = {}) {
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  // Any write to a course makes prefetched course details stale.
  if ((options.method || "GET") !== "GET" && path.startsWith("/api/cms/courses")) {
    clearCoursePrefetch();
  }

  const res = await fetch(path, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || res.statusText };
  }

  if (!res.ok) {
    const htmlMessage = String(data?.message || text || "");
    if (/Cannot POST \/api\/cms\/revise-exercises/i.test(htmlMessage)) {
      throw new Error("Review assistant is unavailable. Restart the CMS server and try again.");
    }
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

function slugifyFilename(name) {
  return (
    String(name || "course")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "course"
  );
}

async function downloadCourseExport(path, fallbackFilename) {
  const headers = { Accept: "application/zip" };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");

  const res = await fetch(path, { headers });
  if (!res.ok) {
    const text = await res.text();
    let message = `Export failed (${res.status})`;
    try {
      const data = text ? JSON.parse(text) : null;
      if (data?.message) message = data.message;
    } catch {
      if (text) message = text;
    }
    throw new Error(message);
  }

  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match?.[1] || fallbackFilename;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function exportAllCourses() {
  const btn = $("#btn-export-all-courses");
  const status = $("#cms-list-status");
  const error = $("#cms-list-error");
  error.textContent = "";
  btn.disabled = true;
  status.textContent = "Preparing export…";

  try {
    await downloadCourseExport("/api/cms/courses/export-all", `langoclass-courses-${Date.now()}.zip`);
    status.textContent = "Export downloaded.";
  } catch (err) {
    status.textContent = "";
    error.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

function triggerImportOneCourse() {
  const input = $("#import-one-file");
  if (!input) return;
  input.value = "";
  if (typeof input.showPicker === "function") {
    try {
      input.showPicker();
      return;
    } catch {
      /* fall through to click() */
    }
  }
  input.click();
}

const IMPORT_CHUNK_BYTES = 512 * 1024;

function cmsImportHeaders() {
  const headers = {};
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");
  return headers;
}

function parseImportResponseError(res, text, data) {
  const raw = String(data?.message || text || "");
  if (res.status === 413 || /413|Request Entity Too Large/i.test(raw)) {
    return new Error(
      "Upload rejected by the server (file too large). Reload the page and retry — imports now upload in small chunks."
    );
  }
  if (/^\s*<html[\s>]/i.test(raw)) {
    return new Error(`Import failed (${res.status}). The server returned an error page instead of JSON.`);
  }
  return new Error(data?.message || `Import failed (${res.status})`);
}

async function readImportResponse(res) {
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || res.statusText };
  }
  if (!res.ok) {
    throw parseImportResponseError(res, text, data);
  }
  return data;
}

function setImportDockProgress(percent, label, options = {}) {
  const dock = $("#cms-import-dock");
  const bar = $("#cms-import-dock-bar");
  const track = $("#cms-import-dock-track");
  const pctEl = $("#cms-import-dock-pct");
  const labelEl = $("#cms-import-dock-label");
  const titleEl = $("#cms-import-dock-title");
  if (!dock || !bar) return;
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  dock.hidden = false;
  bar.style.width = `${value}%`;
  track?.setAttribute("aria-valuenow", String(value));
  track?.setAttribute("aria-valuetext", `${value}%`);
  if (pctEl) pctEl.textContent = `${value}%`;
  if (labelEl && label !== undefined) labelEl.textContent = label || "";
  if (titleEl && options.title) titleEl.textContent = options.title;
  dock.classList.toggle("is-complete", value >= 100);
}

function scrollToImportProgress() {
  $("#cms-list-import-anchor")?.scrollIntoView({ behavior: "smooth", block: "end" });
  window.requestAnimationFrame(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  });
}

function showImportDock(fileName) {
  const safeName = String(fileName || "course backup").trim();
  const shortName = safeName.length > 42 ? `${safeName.slice(0, 39)}…` : safeName;
  setImportDockProgress(0, "Preparing import…", { title: `Importing ${shortName}` });
  scrollToImportProgress();
}

function hideImportDock(delayMs = 0) {
  const hide = () => {
    const dock = $("#cms-import-dock");
    const bar = $("#cms-import-dock-bar");
    if (bar) bar.style.width = "0%";
    if (dock) {
      dock.hidden = true;
      dock.classList.remove("is-complete");
    }
    const labelEl = $("#cms-import-dock-label");
    if (labelEl) labelEl.textContent = "";
  };
  if (delayMs > 0) window.setTimeout(hide, delayMs);
  else hide();
}

async function importOneCourseChunked(file, onProgress) {
  const totalBytes = file.size;
  const totalChunks = Math.ceil(totalBytes / IMPORT_CHUNK_BYTES);

  onProgress?.(4, "Starting upload…");

  const initData = await readImportResponse(
    await fetch("/api/cms/courses/import-one/init", {
      method: "POST",
      headers: { ...cmsImportHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ totalBytes, totalChunks, fileName: file.name }),
    })
  );

  const uploadId = initData.uploadId;

  for (let i = 0; i < totalChunks; i++) {
    const start = i * IMPORT_CHUNK_BYTES;
    const end = Math.min(start + IMPORT_CHUNK_BYTES, totalBytes);
    const formData = new FormData();
    formData.append("uploadId", uploadId);
    formData.append("chunkIndex", String(i));
    formData.append("chunk", file.slice(start, end), `chunk-${i}`);

    const uploadPct = 8 + Math.round(((i + 1) / totalChunks) * 78);
    onProgress?.(uploadPct, `Uploading course backup… ${i + 1}/${totalChunks}`);

    await readImportResponse(
      await fetch("/api/cms/courses/import-one/chunk", {
        method: "POST",
        headers: cmsImportHeaders(),
        body: formData,
      })
    );
  }

  onProgress?.(90, "Importing course…");

  const result = await readImportResponse(
    await fetch("/api/cms/courses/import-one/complete", {
      method: "POST",
      headers: { ...cmsImportHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ uploadId }),
    })
  );

  onProgress?.(100, "Import complete");
  return result;
}

async function importOneCourse(file) {
  const btn = $("#btn-import-one-course");
  const status = $("#cms-list-status");
  const error = $("#cms-list-error");
  error.textContent = "";
  const input = $("#import-one-file");
  if (input) input.value = "";

  if (
    !confirm(
      "Import one course from this ZIP file?\n\nYour existing courses will stay unchanged. If the ZIP contains multiple courses, only the first one is imported."
    )
  ) {
    return;
  }

  btn.disabled = true;
  showImportDock(file.name);
  status.textContent = "Preparing import…";

  try {
    const data = await importOneCourseChunked(file, (percent, label) => {
      setImportDockProgress(percent, label);
      status.textContent = label;
    });
    const importedCourse = data?.courses?.[0];
    const doneLabel = importedCourse?.name
      ? `Imported "${importedCourse.name}".`
      : "Course imported.";
    setImportDockProgress(100, doneLabel);
    status.textContent = doneLabel;
    hideImportDock(1800);
    if (importedCourse?.id) {
      await openCourseEditor(importedCourse.id);
    } else {
      await enterCourseList();
    }
  } catch (err) {
    status.textContent = "";
    error.textContent = err.message;
    hideImportDock();
  } finally {
    btn.disabled = false;
    if (input) input.value = "";
  }
}

async function exportCurrentCourse() {
  if (!state.editingCourse) return;

  const btn = $("#btn-export-course");
  const status = $("#cms-details-status");
  const error = $("#cms-details-error");
  error.textContent = "";
  btn.disabled = true;
  status.textContent = "Preparing export…";

  try {
    const course = state.editingCourse;
    const fallback = `course-${course.id}-${slugifyFilename(course.name)}.zip`;
    await downloadCourseExport(`/api/cms/courses/${course.id}/export`, fallback);
    status.textContent = "Export downloaded.";
  } catch (err) {
    status.textContent = "";
    error.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

function cmsMotion() {
  return window.LangoGsap?.ready ? window.LangoGsap : null;
}

let cmsToastHideTimer = null;

function showCmsToast(message, { variant = "success", durationMs = 4200 } = {}) {
  const toast = $("#cms-toast");
  const messageEl = $("#cms-toast-message");
  if (!toast || !messageEl || !message) return;

  if (cmsToastHideTimer) {
    clearTimeout(cmsToastHideTimer);
    cmsToastHideTimer = null;
  }

  messageEl.textContent = message;
  toast.classList.remove("cms-toast--success", "cms-toast--error", "cms-toast--info");
  toast.classList.add(`cms-toast--${variant}`);
  toast.classList.remove("is-visible");
  toast.hidden = false;

  requestAnimationFrame(() => {
    toast.classList.add("is-visible");
  });

  cmsToastHideTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
    cmsToastHideTimer = setTimeout(() => {
      toast.hidden = true;
      cmsToastHideTimer = null;
    }, 240);
  }, durationMs);
}

let cmsConfirmResolver = null;

function closeCmsConfirm(result) {
  const overlay = $("#cms-confirm");
  if (overlay) overlay.hidden = true;
  const resolve = cmsConfirmResolver;
  cmsConfirmResolver = null;
  resolve?.(Boolean(result));
}

function openCmsConfirm({
  title,
  body,
  confirmLabel,
  cancelLabel,
  danger = true,
  hideCancel = false,
} = {}) {
  const overlay = $("#cms-confirm");
  const titleEl = $("#cms-confirm-title");
  const bodyEl = $("#cms-confirm-body");
  const okBtn = $("#btn-cms-confirm-ok");
  const cancelBtn = $("#btn-cms-confirm-cancel");
  if (!overlay || !titleEl || !bodyEl || !okBtn || !cancelBtn) {
    return Promise.resolve(window.confirm(body || title || ""));
  }

  if (cmsConfirmResolver) cmsConfirmResolver(false);

  titleEl.textContent = title || "";
  bodyEl.textContent = body || "";
  okBtn.textContent = confirmLabel || cmsT("cms.confirm.ok");
  okBtn.classList.toggle("cms-danger", danger);
  okBtn.classList.toggle("primary", !danger);
  cancelBtn.textContent = cancelLabel || cmsT("cms.confirm.cancel");
  cancelBtn.hidden = Boolean(hideCancel);

  overlay.hidden = false;
  (hideCancel ? okBtn : cancelBtn).focus();

  return new Promise((resolve) => {
    cmsConfirmResolver = resolve;
  });
}

function getActiveCmsScreenId() {
  const active = document.querySelector(".cms-app .screen.active");
  if (!active) return "login";
  return active.id.replace("screen-cms-", "");
}

function getActiveCmsTabId() {
  const tab = document.querySelector(".cms-tab.active");
  return tab?.dataset?.tab || "details";
}

function getGlobalAgentMode() {
  if (state.aiWizardActive && state.aiWizardStep === 3 && hasAiPreviewReady()) return "ai-review";
  if (isExercisesSubpageOpen() && getOpenExerciseCard()) return "exercise-edit";
  return "general";
}

function getGlobalAgentContextKey() {
  const mode = getGlobalAgentMode();
  if (mode === "ai-review") return "ai-review";
  if (mode === "exercise-edit") {
    const card = getOpenExerciseCard();
    const index = card ? Number(card.dataset.exerciseIndex) : state.expandedExerciseIndex;
    return `exercise-edit:${Number.isFinite(index) ? index : "x"}`;
  }
  const screen = getActiveCmsScreenId();
  const tab = getActiveCmsTabId();
  const courseId = state.editingCourse?.id || "none";
  return `general:${screen}:${screen === "edit" ? tab : ""}:${courseId}`;
}

function getGlobalAgentPageHeading() {
  const active = document.querySelector(".cms-app .screen.active");
  if (!active) return null;
  if (active.id === "screen-cms-edit" && isExercisesSubpageOpen()) {
    return $("#cms-exercises-section-title")?.textContent?.trim() || "Section exercises";
  }
  const h1 = active.querySelector("h1");
  return h1?.textContent?.trim() || null;
}

function getGlobalAgentContext() {
  const mode = getGlobalAgentMode();
  const screen = getActiveCmsScreenId();
  const tab = getActiveCmsTabId();
  const section =
    state.editingSectionIndex != null ? state.sections[state.editingSectionIndex] : null;
  const card = getOpenExerciseCard();
  const exercise =
    card && state.editingSectionIndex != null
      ? state.sections[state.editingSectionIndex]?.exercises?.[Number(card.dataset.exerciseIndex)] ||
        collectExerciseFromCard(card)
      : null;
  const exercises = section?.exercises || [];
  return {
    mode,
    screen,
    tab,
    pageHeading: getGlobalAgentPageHeading(),
    subview: isExercisesSubpageOpen()
      ? "exercises"
      : getActiveTabId() === "sections"
        ? "sections"
        : "details",
    wizardStep: state.aiWizardActive ? state.aiWizardStep : null,
    selection: String(state.globalAgentSelection || "").trim() || null,
    course: state.editingCourse
      ? {
          id: state.editingCourse.id,
          name: state.editingCourse.name || "",
          langCode: state.editingCourse.langCode || "en",
          description: state.editingCourse.description || "",
          sectionCount: state.sections.length,
        }
      : null,
    section: section
      ? {
          title: section.title || "",
          exerciseCount: exercises.length,
          estimatedLabel: exercises.length
            ? formatSectionDuration(estimateSectionDurationSeconds(exercises))
            : null,
        }
      : null,
    exercise: exercise
      ? {
          type: exercise.type || "",
          title: exercise.title || "",
          itemCount: (exercise.items || []).length,
        }
      : null,
    sections: state.sections.map((entry, index) => ({
      title: entry.title || `Section ${index + 1}`,
      exerciseCount: (entry.exercises || []).length,
    })),
  };
}

function clearGlobalAgentSelectionState() {
  state.globalAgentSelection = "";
  state.globalAgentSelectionQuestion = null;
  state.globalAgentPendingSelection = "";
  state.globalAgentPendingQuestionNumber = null;
  hideGlobalSelectionAddButton();
}

function resetGlobalAgentSession({ clearHistory = true } = {}) {
  if (clearHistory) state.globalAgentHistory = [];
  state.globalAgentUndo = [];
  clearGlobalAgentSelectionState();
  const input = $("#cms-global-agent-input");
  if (input) input.value = "";
  renderGlobalAgent();
}

function ensureGlobalAgentContextSession() {
  const key = getGlobalAgentContextKey();
  if (state.globalAgentContextKey === key) return;
  const historyLength = (state.globalAgentHistory || []).length;
  state.globalAgentContextKey = key;
  state.globalAgentUndo = [];
  clearGlobalAgentSelectionState();
  syncGlobalAgentSelectionUi();
  renderGlobalAgent();
}

function syncGlobalAgentUi() {
  ensureGlobalAgentContextSession();
  const mode = getGlobalAgentMode();
  const titleEl = $("#cms-global-agent-title");
  const leadEl = $("#cms-global-agent-lead");
  const modeEl = $("#cms-global-agent-mode");
  const input = $("#cms-global-agent-input");
  const meta = {
    general: {
      kicker: cmsT("cms.agent.kicker"),
      title: cmsT("cms.agent.title"),
      lead: cmsT("cms.agent.leadGeneral"),
      placeholder: cmsT("cms.agent.placeholderGeneral"),
    },
    "exercise-edit": {
      kicker: cmsT("cms.agent.kickerExercise"),
      title: cmsT("cms.agent.titleExercise"),
      lead: cmsT("cms.agent.leadExercise"),
      placeholder: cmsT("cms.agent.placeholderExercise"),
    },
    "ai-review": {
      kicker: cmsT("cms.agent.kickerReview"),
      title: cmsT("cms.agent.titleReview"),
      lead: cmsT("cms.agent.leadReview"),
      placeholder: cmsT("cms.agent.placeholderReview"),
    },
  }[mode];
  if (modeEl) modeEl.textContent = meta.kicker;
  if (titleEl) titleEl.textContent = meta.title;
  if (leadEl) leadEl.textContent = meta.lead;
  if (input && document.activeElement !== input) input.placeholder = meta.placeholder;
  syncGlobalAgentSelectionUi();
  renderGlobalAgent();
}

function syncGlobalAgentSelectionUi() {
  const wrap = $("#cms-global-agent-selection");
  const textEl = $("#cms-global-agent-selection-text");
  const selection = String(state.globalAgentSelection || "").trim();
  if (wrap) wrap.hidden = !selection;
  if (textEl) textEl.textContent = selection;
}

function buildGlobalAgentRequest(rawRequest) {
  const message = String(rawRequest || "").trim();
  const selection = String(state.globalAgentSelection || "").trim();
  if (!selection) return message;
  const quoted = selection.length > 280 ? `${selection.slice(0, 280)}…` : selection;
  if (!message) return `Revise the selected text:\n"${quoted}"`;
  return `Regarding this selected text:\n"${quoted}"\n\n${message}`;
}

// The teacher's message joins the chat as soon as it is sent; the reply, or
// the error marked failed, follows when the request finishes.
function pushGlobalAgentTurn(role, content, extra = {}) {
  state.globalAgentHistory = [...(state.globalAgentHistory || []), { role, content, ...extra }].slice(-8);
  renderGlobalAgent();
}

function sendGlobalAgentTurn(content) {
  const input = $("#cms-global-agent-input");
  if (input) input.value = "";
  pushGlobalAgentTurn("user", content);
}

function globalAgentHistoryForApi() {
  return (state.globalAgentHistory || [])
    .filter((turn) => !turn.failed)
    .map(({ role, content }) => ({ role, content }))
    .slice(-8);
}

// Undo drops the turns of the revision it reverts, even after a failed send.
function dropLastRevisionTurns() {
  const history = state.globalAgentHistory || [];
  const index = history.findLastIndex((turn) => turn.undoable);
  if (index < 0) return;
  const start = index > 0 && history[index - 1].role === "user" ? index - 1 : index;
  state.globalAgentHistory = [...history.slice(0, start), ...history.slice(index + 1)];
}

function setGlobalAgentSelection(text, questionNumber) {
  const next = String(text || "").trim();
  if (!next) return;
  state.globalAgentSelection = next;
  const parsedNumber = Number(questionNumber);
  state.globalAgentSelectionQuestion =
    Number.isFinite(parsedNumber) && parsedNumber > 0 ? parsedNumber : null;
  syncGlobalAgentSelectionUi();
  openGlobalAgent();
  $("#cms-global-agent-input")?.focus();
}

function clearGlobalAgentSelection() {
  state.globalAgentSelection = "";
  state.globalAgentSelectionQuestion = null;
  syncGlobalAgentSelectionUi();
  hideGlobalSelectionAddButton();
}

function hideGlobalSelectionAddButton() {
  const btn = $("#cms-global-selection-add");
  if (btn) {
    btn.hidden = true;
    btn.style.top = "";
    btn.style.left = "";
  }
  state.globalAgentPendingSelection = "";
  state.globalAgentPendingQuestionNumber = null;
}

function positionGlobalSelectionAddButtonAtPoint(clientX, clientY) {
  const btn = $("#cms-global-selection-add");
  if (!btn) return;
  btn.style.top = `${Math.max(8, clientY + 8)}px`;
  btn.style.left = `${Math.max(8, clientX - 48)}px`;
  btn.hidden = false;
}

function positionGlobalSelectionAddButton(selection) {
  const btn = $("#cms-global-selection-add");
  if (!btn || !selection?.rangeCount) return;
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  if (!rect.width && !rect.height) {
    hideGlobalSelectionAddButton();
    return;
  }
  btn.style.top = `${Math.max(8, rect.bottom + 6)}px`;
  btn.style.left = `${Math.max(8, rect.left + rect.width / 2 - 48)}px`;
  btn.hidden = false;
}

// Question and option text boxes grow with what is typed, so a long question
// is all visible instead of cut off at the edge of a one-line field.
function growCmsTextarea(el) {
  if (!el || !el.scrollHeight) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
}

function growCmsTextareas(root = document) {
  root.querySelectorAll?.("textarea.cms-autogrow").forEach(growCmsTextarea);
}

document.addEventListener("input", (event) => {
  if (event.target instanceof HTMLTextAreaElement && event.target.classList.contains("cms-autogrow")) {
    growCmsTextarea(event.target);
  }
});

new MutationObserver((records) => {
  const added = records.some((record) => [...record.addedNodes].some((node) => node.nodeType === 1));
  if (added) requestAnimationFrame(() => growCmsTextareas());
}).observe(document.body, { childList: true, subtree: true });

// Fields inside tabs or cards that were hidden when they were drawn have no height yet.
document.addEventListener("click", () => requestAnimationFrame(() => growCmsTextareas()), true);

function isGlobalAgentSelectableField(field) {
  if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return false;
  return field.matches(
    ".cms-ai-item-input, .cms-ai-item-textarea, .cms-ai-item-question, .cms-ai-opt-text, .cms-q-text, .cms-opt-text, .cms-buzzin-topic, .cms-buzzin-correct-answer, .cms-exercise-title, [data-field='subTitle'], #course-name, #course-description, .cms-section-title"
  );
}

function getGlobalSelectionQuestionNumberFromNode(node) {
  const element = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  const aiBlock = element?.closest?.(".cms-ai-item-block");
  if (aiBlock) {
    const number = Number(aiBlock.dataset?.questionNumber);
    return Number.isFinite(number) && number > 0 ? number : null;
  }
  const block = element?.closest?.(".cms-question-block, .cms-buzzin-topic-block");
  const qIdx = Number(block?.dataset?.q);
  return Number.isFinite(qIdx) && qIdx >= 0 ? qIdx + 1 : null;
}

function getGlobalAgentRevisionMaterial(card) {
  const aiMaterial = getAiMaterialText();
  if (aiMaterial) return aiMaterial;
  const section = state.sections[state.editingSectionIndex];
  const exercise = card ? collectExerciseFromCard(card) : null;
  const parts = [
    section?.title ? `Section: ${section.title}` : "",
    state.editingCourse?.name ? `Course: ${state.editingCourse.name}` : "",
    state.editingCourse?.description ? `Course description: ${state.editingCourse.description}` : "",
    exercise ? `Current exercise JSON:\n${JSON.stringify(exercise, null, 2)}` : "",
  ].filter(Boolean);
  return parts.join("\n\n");
}

function syncGlobalAgentDockVisibility() {
  const dock = $("#cms-global-agent-dock");
  if (!dock) return;
  const loggedIn = !!(state.token && state.user);
  const onLogin = getActiveCmsScreenId() === "login";
  dock.hidden = !loggedIn || onLogin;
}

const CMS_REVIEW_AGENT_GAP_PX = 16;

function clearAiReviewWizardInlineLayout(wizard) {
  if (!wizard) return;
  wizard.style.maxWidth = "";
  wizard.style.width = "";
  wizard.style.marginLeft = "";
  wizard.style.marginRight = "";
}

function measureAiReviewWizardWidth(wizard, agentPanel) {
  const agentRect = agentPanel?.getBoundingClientRect?.();
  const anchorRect = wizard?.parentElement?.getBoundingClientRect?.();
  if (!agentRect || !anchorRect) return null;
  return Math.max(320, Math.floor(agentRect.left - anchorRect.left - CMS_REVIEW_AGENT_GAP_PX));
}

function applyAiReviewWizardLayout() {
  const onReview = Boolean(state.aiWizardActive && state.aiWizardStep === 3);
  const agentOpen = onReview && Boolean(state.globalAgentOpen);
  const wizard = $("#cms-ai-wizard");
  const agentPanel = $("#cms-global-agent");

  document.body.classList.toggle("cms-ai-review-active", onReview);
  document.body.classList.toggle("cms-review-agent-open", agentOpen);
  wizard?.classList.toggle("is-review-agent-open", agentOpen);

  if (!wizard) return;

  if (agentOpen) {
    wizard.style.marginLeft = "0";
    wizard.style.marginRight = "0";
    wizard.style.width = "100%";
    const targetWidth = measureAiReviewWizardWidth(wizard, agentPanel);
    if (targetWidth != null) wizard.style.maxWidth = `${targetWidth}px`;
  } else {
    clearAiReviewWizardInlineLayout(wizard);
  }
}

function syncAiReviewAgentLayout() {
  applyAiReviewWizardLayout();
  if (state.aiWizardActive && state.aiWizardStep === 3 && state.globalAgentOpen) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        applyAiReviewWizardLayout();
      });
    });
  }
}

function scrollAiPreviewToStart({ smooth = false, reason = "" } = {}) {
  if (state.aiWizardStep !== 3) return;
  const preview = $("#cms-ai-preview");
  if (!preview) return;
  const anchor =
    document.querySelector("#cms-ai-wizard .cms-ai-steps") ||
    $("#cms-ai-review-intro") ||
    preview.querySelector(".cms-ai-item-block");
  if (!anchor) return;
  const topbar = document.querySelector(".cms-topbar");
  const stickyOffset = (topbar?.offsetHeight || 0) + 16;
  const targetY = anchor.getBoundingClientRect().top + window.scrollY - stickyOffset;
  window.scrollTo({ top: Math.max(0, targetY), behavior: smooth ? "smooth" : "auto" });
}

function scheduleAiPreviewScrollToStart(reason) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      scrollAiPreviewToStart({ reason });
    });
  });
}

function openGlobalAgent() {
  const dock = $("#cms-global-agent-dock");
  const panel = $("#cms-global-agent");
  const toggle = $("#btn-cms-global-agent-toggle");
  if (!dock || !panel) return;
  syncGlobalAgentUi();
  dock.hidden = false;
  dock.classList.add("is-open");
  panel.hidden = false;
  panel.removeAttribute("aria-hidden");
  toggle?.setAttribute("aria-expanded", "true");
  state.globalAgentOpen = true;
  renderGlobalAgent();
  syncAiReviewAgentLayout();
}

function closeGlobalAgent() {
  const dock = $("#cms-global-agent-dock");
  const panel = $("#cms-global-agent");
  const toggle = $("#btn-cms-global-agent-toggle");
  if (!dock || !panel) return;
  dock.classList.remove("is-open");
  panel.hidden = true;
  panel.setAttribute("aria-hidden", "true");
  toggle?.setAttribute("aria-expanded", "false");
  state.globalAgentOpen = false;
  hideGlobalSelectionAddButton();
  syncGlobalAgentDockVisibility();
  syncAiReviewAgentLayout();
}

function renderGlobalAgent() {
  const log = $("#cms-global-agent-log");
  const undo = $("#btn-cms-global-agent-undo");
  const history = state.globalAgentHistory || [];
  const busy = Boolean(state.globalAgentBusy || state.aiWizardBusy);
  const mode = getGlobalAgentMode();
  if (log) {
    const turns = history
      .map(
        (turn) => `
        <div class="cms-ai-agent-turn cms-ai-agent-turn--${turn.role === "assistant" ? "assistant" : "user"}">
          <div class="cms-ai-agent-avatar" aria-hidden="true">${turn.role === "assistant" ? "AI" : "You"}</div>
          <div class="cms-ai-agent-bubble">
            <p>${escapeHtml(turn.content || "")}</p>
          </div>
        </div>`
      )
      .join("");
    const welcomeCopy =
      mode === "exercise-edit"
        ? "Hi — highlight any question or answer on the left and click <strong>Add to chat</strong>, or type a revision here."
        : mode === "ai-review"
          ? "Hi — highlight any question text on the left and click <strong>Add to chat</strong>, or type a revision here."
          : "Hi — I can help with courses, sections, AI generation, publishing, and hosting. What do you need?";
    const welcome =
      turns ||
      `<div class="cms-ai-agent-turn cms-ai-agent-turn--assistant cms-ai-agent-turn--welcome">
        <div class="cms-ai-agent-avatar" aria-hidden="true">AI</div>
        <div class="cms-ai-agent-bubble"><p>${welcomeCopy}</p></div>
      </div>`;
    const typing = busy
      ? `<div class="cms-ai-agent-turn cms-ai-agent-turn--assistant cms-ai-agent-turn--typing" aria-live="polite">
          <div class="cms-ai-agent-avatar" aria-hidden="true">AI</div>
          <div class="cms-ai-agent-bubble"><span class="cms-ai-agent-typing">${escapeHtml(state.globalAgentStatus || "Thinking…")}</span></div>
        </div>`
      : "";
    log.innerHTML = welcome + typing;
    log.scrollTop = log.scrollHeight;
  }
  if (undo) undo.hidden = !(state.globalAgentUndo || []).length || mode === "general";
}

function syncGlobalAgentBusy() {
  const busy = Boolean(state.globalAgentBusy || state.aiWizardBusy);
  const panel = $("#cms-global-agent");
  const apply = $("#btn-cms-global-agent-apply");
  const input = $("#cms-global-agent-input");
  const undo = $("#btn-cms-global-agent-undo");
  panel?.classList.toggle("is-busy", busy);
  if (apply) {
    apply.disabled = busy;
    apply.classList.toggle("is-loading", busy);
    apply.setAttribute("aria-busy", busy ? "true" : "false");
  }
  if (input) input.disabled = busy;
  if (undo) undo.disabled = busy || !(state.globalAgentUndo || []).length;
  renderGlobalAgent();
}

async function applyGlobalRevisionMessage(rawRequest, { draftExercises, onApplied }) {
  const errorEl =
    getGlobalAgentMode() === "exercise-edit" ? $("#cms-exercises-error") : $("#cms-ai-error");
  const statusEl = $("#cms-ai-generate-status");
  const revision = buildGlobalAgentRequest(rawRequest);
  if (!revision) {
    if (errorEl) errorEl.textContent = "Describe the change you want.";
    return false;
  }
  if (state.globalAgentBusy || state.aiWizardBusy) return false;

  const regenIntent = parseAiRegenIntent(revision, state.globalAgentSelectionQuestion);
  state.globalAgentStatus = regenIntent
    ? `Regenerating question ${regenIntent.questionNumber}…`
    : "Thinking…";

  const material =
    getGlobalAgentMode() === "exercise-edit"
      ? getGlobalAgentRevisionMaterial(getOpenExerciseCard())
      : getAiMaterialText();
  if (!material) {
    if (errorEl) errorEl.textContent = "Source material or exercise content is required to revise.";
    return false;
  }

  const settings = getAiGenerationSettings();
  const snapshot = cloneAiDraft(draftExercises);
  if (errorEl) setCmsError(errorEl, "");
  const history = globalAgentHistoryForApi();
  sendGlobalAgentTurn(
    String(rawRequest || "").trim() || (state.globalAgentSelection ? "Revise selected text" : revision)
  );
  state.globalAgentBusy = true;
  syncGlobalAgentBusy();
  try {
    const data = await api("/api/cms/revise-exercises", {
      method: "POST",
      body: {
        material,
        langCode: settings.langCode || state.editingCourse?.langCode || "en",
        difficulty: settings.difficulty,
        instructions: getAiInstructions() || undefined,
        revision,
        exercises: draftExercises,
        history,
        imageAssets: state.aiMaterialAssets?.length ? state.aiMaterialAssets : undefined,
        questionNumber: state.globalAgentSelectionQuestion || undefined,
      },
    });
    if (data.revisionMode === "reply") {
      pushGlobalAgentTurn("assistant", data.summary);
      return true;
    }
    let next = data.exercises || [];
    if (!next.length) throw new Error("The assistant returned no questions.");
    const convertIntent = parseAiConvertIntent(revision, state.globalAgentSelectionQuestion);
    if (convertIntent && data.revisionMode !== "convert-in-place") {
      next = applyInPlaceQuestionReplacement(draftExercises, next, convertIntent);
    }
    state.globalAgentUndo = [...(state.globalAgentUndo || []), snapshot].slice(-8);
    if (data.revisionMode === "regen-in-place" && data.stats?.questionNumber) {
      invalidateAiReviewQuestionTtsByNumber(data.stats.questionNumber);
    }
    onApplied(next, data, convertIntent);
    pushGlobalAgentTurn("assistant", data.summary || "Updated the exercises.", { undoable: true });
    clearGlobalAgentSelection();
    return true;
  } catch (err) {
    pushGlobalAgentTurn("assistant", String(err?.message || "Revision failed."), { failed: true });
    if (errorEl) setCmsError(errorEl, err.message);
    if (statusEl && getGlobalAgentMode() === "ai-review") statusEl.textContent = "";
    return false;
  } finally {
    state.globalAgentBusy = false;
    state.globalAgentStatus = "";
    syncGlobalAgentBusy();
  }
}

async function applyGlobalAgentMessage(rawRequest) {
  openGlobalAgent();
  const mode = getGlobalAgentMode();
  if (mode === "ai-review") {
    collectAiDraftFromDom();
    const draft = state.aiDraftExercises || [];
    if (!draft.some((exercise) => (exercise.items || []).length && !isSideCardExercise(exercise))) {
      $("#cms-ai-error").textContent = "Generate questions first, then ask the assistant to edit them.";
      return false;
    }
    return applyGlobalRevisionMessage(rawRequest, {
      draftExercises: draft,
      onApplied: (next, data, convertIntent) => {
        state.aiDraftExercises = next;
        renderAiPreview(state.aiDraftExercises);
        const regenNumber = data.revisionMode === "regen-in-place" ? data.stats?.questionNumber : null;
        showAiGenSummary(
          regenNumber
            ? `Regenerated question ${regenNumber}.`
            : convertIntent
              ? `Moved the new question to position ${convertIntent.questionNumber}.`
              : data.summary || buildAiGenSummaryFromExercises(next)
        );
        $("#cms-ai-generate-status").textContent = regenNumber
          ? `Question ${regenNumber} regenerated.`
          : convertIntent
            ? `Question ${convertIntent.questionNumber} updated in place.`
            : data.summary || "Questions updated.";
      },
    });
  }
  if (mode === "exercise-edit") {
    const card = getOpenExerciseCard();
    if (!card) return false;
    syncExercisesFromDomIfRendered();
    const sectionIndex = state.editingSectionIndex;
    const exerciseIndex = Number(card.dataset.exerciseIndex);
    const section = state.sections[sectionIndex];
    const exercise = section?.exercises?.[exerciseIndex] || collectExerciseFromCard(card);
    return applyGlobalRevisionMessage(rawRequest, {
      draftExercises: [exercise],
      onApplied: (next, data) => {
        const nextExercise = next[0];
        if (section?.exercises?.[exerciseIndex]) {
          section.exercises[exerciseIndex] = {
            ...section.exercises[exerciseIndex],
            ...nextExercise,
            id: section.exercises[exerciseIndex].id,
            order: section.exercises[exerciseIndex].order,
          };
        }
        card.querySelector('[data-field="title"]').value = nextExercise.title || exercise.title || "";
        card.querySelector('[data-field="subTitle"]').value =
          nextExercise.subTitle || exerciseSubTitleForType(nextExercise.type || exercise.type);
        const typeSelect = card.querySelector(".cms-exercise-type-select");
        if (typeSelect && nextExercise.type) typeSelect.value = nextExercise.type;
        renderExerciseBody(card, section.exercises[exerciseIndex] || nextExercise);
        $("#cms-exercises-status").textContent = data.summary || "Exercise updated.";
        updateExercisesViewDurationEstimate();
        markCmsDirty();
      },
    });
  }

  const message = String(rawRequest || "").trim();
  if (!message) {
    const screen = getActiveCmsScreenId();
    const err =
      screen === "home"
        ? null
        : screen === "dashboard"
          ? $("#cms-dashboard-error")
          : screen === "list"
            ? $("#cms-list-error")
            : getActiveTabId() === "sections"
              ? $("#cms-sections-error")
              : $("#cms-details-error");
    if (err) err.textContent = "Enter a message for the assistant.";
    return false;
  }

  const history = globalAgentHistoryForApi();
  sendGlobalAgentTurn(message);
  state.globalAgentBusy = true;
  syncGlobalAgentBusy();
  try {
    const data = await api("/api/cms/assistant", {
      method: "POST",
      body: {
        message,
        history,
        context: getGlobalAgentContext(),
      },
    });
    pushGlobalAgentTurn("assistant", data.reply || "Done.");
    clearGlobalAgentSelection();
    return true;
  } catch (err) {
    const errText = String(err?.message || "Assistant request failed.");
    pushGlobalAgentTurn("assistant", errText, { failed: true });
    const errEl =
      getActiveCmsScreenId() === "dashboard"
        ? $("#cms-dashboard-error")
        : getActiveCmsScreenId() === "list"
          ? $("#cms-list-error")
          : getActiveTabId() === "sections"
            ? $("#cms-sections-error")
            : getActiveCmsScreenId() === "home"
              ? null
              : $("#cms-details-error");
    if (errEl) errEl.textContent = errText;
    return false;
  } finally {
    state.globalAgentBusy = false;
    state.globalAgentStatus = "";
    syncGlobalAgentBusy();
    renderGlobalAgent();
  }
}

function undoGlobalAgentRevision() {
  const mode = getGlobalAgentMode();
  const snapshot = (state.globalAgentUndo || []).pop();
  if (!snapshot) return;
  if (mode === "ai-review") {
    state.aiDraftExercises = snapshot;
    dropLastRevisionTurns();
    renderAiPreview(state.aiDraftExercises);
    showAiGenSummary(buildAiGenSummaryFromExercises(snapshot));
    renderGlobalAgent();
    return;
  }
  if (mode === "exercise-edit") {
    const card = getOpenExerciseCard();
    if (!card) return;
    const sectionIndex = state.editingSectionIndex;
    const exerciseIndex = Number(card.dataset.exerciseIndex);
    const section = state.sections[sectionIndex];
    if (section?.exercises?.[exerciseIndex]) {
      section.exercises[exerciseIndex] = {
        ...section.exercises[exerciseIndex],
        ...snapshot,
        id: section.exercises[exerciseIndex].id,
        order: section.exercises[exerciseIndex].order,
      };
    }
    card.querySelector('[data-field="title"]').value = snapshot.title || "";
    card.querySelector('[data-field="subTitle"]').value = snapshot.subTitle || "";
    const typeSelect = card.querySelector(".cms-exercise-type-select");
    if (typeSelect && snapshot.type) typeSelect.value = snapshot.type;
    renderExerciseBody(card, snapshot);
    dropLastRevisionTurns();
    renderGlobalAgent();
    updateExercisesViewDurationEstimate();
    markCmsDirty();
  }
}

function initGlobalAgentSelection() {
  document.addEventListener("mouseup", (event) => {
    if (!state.globalAgentOpen || getGlobalAgentMode() === "general") return;
    const targetRoot =
      getGlobalAgentMode() === "ai-review"
        ? $(".cms-ai-review-main")
        : $("#cms-exercise-edit-main");
    if (!targetRoot || !targetRoot.contains(event.target)) return;
    const clientX = event.clientX;
    const clientY = event.clientY;
    requestAnimationFrame(() => {
      const field = event.target.closest(
        "textarea, input.cms-ai-item-question, input.cms-ai-opt-text, input.cms-q-text, input.cms-opt-text, input.cms-buzzin-topic, input.cms-buzzin-correct-answer, .cms-exercise-title, [data-field='subTitle']"
      );
      if (field && targetRoot.contains(field) && isGlobalAgentSelectableField(field)) {
        const fieldText = getReviewFieldSelectionText(field);
        if (fieldText.length >= 2) {
          state.globalAgentPendingSelection = fieldText;
          state.globalAgentPendingQuestionNumber = getGlobalSelectionQuestionNumberFromNode(field);
          positionGlobalSelectionAddButtonAtPoint(clientX, clientY);
          return;
        }
      }
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount < 1) {
        hideGlobalSelectionAddButton();
        return;
      }
      if (!targetRoot.contains(selection.anchorNode) || !targetRoot.contains(selection.focusNode)) {
        hideGlobalSelectionAddButton();
        return;
      }
      const text = selection.toString().trim();
      if (text.length < 2) {
        hideGlobalSelectionAddButton();
        return;
      }
      state.globalAgentPendingSelection = text;
      state.globalAgentPendingQuestionNumber =
        getGlobalSelectionQuestionNumberFromNode(selection.anchorNode) ||
        getGlobalSelectionQuestionNumberFromNode(selection.focusNode) ||
        parseQuestionNumberFromSelectionLabel(text);
      positionGlobalSelectionAddButton(selection);
    });
  });

  document.addEventListener("selectionchange", () => {
    if (!state.globalAgentOpen || getGlobalAgentMode() === "general") return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) hideGlobalSelectionAddButton();
  });

  $("#cms-global-selection-add")?.addEventListener("click", () => {
    if (state.globalAgentPendingSelection) {
      setGlobalAgentSelection(
        state.globalAgentPendingSelection,
        state.globalAgentPendingQuestionNumber
      );
    }
    hideGlobalSelectionAddButton();
    window.getSelection()?.removeAllRanges();
  });

  $("#btn-cms-global-agent-clear-selection")?.addEventListener("click", clearGlobalAgentSelection);
  $("#btn-cms-global-agent-toggle")?.addEventListener("click", () => {
    if (state.globalAgentOpen) closeGlobalAgent();
    else openGlobalAgent();
  });
  $("#btn-cms-global-agent-close")?.addEventListener("click", closeGlobalAgent);
  $("#cms-global-agent-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    applyGlobalAgentMessage($("#cms-global-agent-input")?.value);
  });
  $("#cms-global-agent-input")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    applyGlobalAgentMessage($("#cms-global-agent-input")?.value);
  });
  $("#btn-cms-global-agent-undo")?.addEventListener("click", () => {
    if (state.globalAgentBusy || state.aiWizardBusy) return;
    undoGlobalAgentRevision();
  });
}

function showCmsScreen(id) {
  const isLogin = id === "login";
  const loginScreen = document.querySelector("#screen-cms-login");
  const appShell = document.querySelector("#app-shell");
  if (loginScreen) {
    loginScreen.classList.toggle("active", isLogin);
    loginScreen.hidden = !isLogin;
  }
  if (appShell) appShell.hidden = isLogin;

  document.querySelectorAll(".cms-app .screen, .app-main > section.screen").forEach((s) => {
    s.classList.remove("active");
  });
  const screen = document.querySelector(`#screen-cms-${id}`);
  if (!screen) return;
  screen.classList.add("active");
  cmsMotion()?.playCmsScreenEnter?.(screen);
  syncGlobalAgentDockVisibility();
  if (state.globalAgentOpen) syncGlobalAgentUi();
  if (typeof window.syncSidebarNav === "function") window.syncSidebarNav(id);
}

function updateAuthUi() {
  const loggedIn = !!(state.token && state.user);
  $("#cms-teacher-label").hidden = !loggedIn;
  $("#btn-cms-logout").hidden = !loggedIn;
  if (loggedIn) {
    const name = teacherDisplayName();
    const label = $("#cms-teacher-label");
    label.textContent = name;
    label.title = cmsT("cms.loggedInAs", { name });
  }
  syncGlobalAgentDockVisibility();
  window.state = state;
}

async function handleLogin() {
  const username = $("#cms-login-username").value.trim().toLowerCase();
  const password = $("#cms-login-password").value;
  const schoolCode = $("#cms-login-school-code")?.value.trim() || "";
  $("#cms-login-error").textContent = "";

  if (!username || !password) {
    $("#cms-login-error").textContent = cmsT("login.enterCredentials");
    return;
  }

  const btn = $("#btn-cms-login");
  btn.disabled = true;
  try {
    const data = await api("/api/lango/login", {
      method: "POST",
      headers: await window.LangoTurnstile?.headers?.(),
      body: { login: username, username, password, ...(schoolCode ? { school_id: schoolCode } : {}) },
    });
    const token = data.token || data.user?.token;
    if (!token || !data.user?.id) throw new Error("Login succeeded but no token returned.");

    state.user = { ...data.user, token };
    state.token = token;
    state.loginUsername = username;
    state.loginSchoolCode = schoolCode;
    savePrefs();
    updateAuthUi();
    await enterHome();
  } catch (err) {
    $("#cms-login-error").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

function applyCmsLoginDefaults() {
  applyTeacherLoginDefaults(
    $("#cms-login-username"),
    $("#cms-login-password"),
    state.loginUsername
  );
  const schoolInput = $("#cms-login-school-code");
  if (schoolInput) schoolInput.value = state.loginSchoolCode || "";
}

function handleLogout() {
  if (state.viewAs) return exitViewAs();
  state.token = null;
  state.user = null;
  state.editingCourse = null;
  state.cmsEditorMode = "edit";
  state.sections = [];
  // Drop cached screen data so the next teacher never sees this teacher's data.
  state.courses = [];
  state.coursesLoaded = false;
  clearCoursePrefetch();
  state.classes = [];
  state.communityLoaded = false;
  state.dashboardCourses = [];
  state.dashboardCoursesClassId = null;
  state.homeCourseProgress = null;
  savePrefs();
  updateAuthUi();
  resetGlobalAgentSession({ clearHistory: true });
  closeGlobalAgent();
  closeCommunityPreview();
  applyCmsLoginDefaults();
  showCmsScreen("login");
}

function assignedClassesLabel(course) {
  const ids = course.classIds || [];
  if (!ids.length) return cmsT("cms.list.allClasses");
  if (ids.length === 1) {
    const match = state.classes.find((c) => c.id === ids[0]);
    return match?.name || cmsT("cms.list.classN", { id: ids[0] });
  }
  return cmsT("cms.list.nClasses", { n: ids.length });
}

function courseBannerUrl(course) {
  return (course?.banner || "").trim();
}

function renderCmsMediaEmptyThumb(
  extraClass = "",
  { variant = "tile", label = "No image yet", hint = "" } = {}
) {
  const variantClass = variant === "compact" ? " cms-media-empty-thumb--compact" : " cms-media-empty-thumb--tile";
  const extra = extraClass ? ` ${extraClass}` : "";
  const hintMarkup = hint ? `<span class="cms-q-image-empty-hint">${escapeHtml(hint)}</span>` : "";
  return `<span class="cms-media-empty cms-media-empty-thumb${variantClass}${extra}" aria-hidden="true">
    <span class="cms-q-image-empty-art" aria-hidden="true"></span>
    <span class="cms-q-image-empty-label">${escapeHtml(label)}</span>
    ${hintMarkup}
  </span>`;
}

function updateBannerPreview(url) {
  const preview = $("#cover-preview");
  const removeBtn = $("#btn-remove-banner");
  const bannerUrl = (url || "").trim();
  if (preview) {
    preview.innerHTML = bannerUrl ? `<img alt="" src="${escapeHtml(bannerUrl)}" />` : "";
    if (removeBtn) removeBtn.hidden = !bannerUrl;
    return;
  }

  const legacyPreview = $("#course-banner-preview");
  const imagePreview = $("#course-banner-image-preview");
  const img = $("#course-banner-img");
  const empty = $("#course-banner-empty");
  if (!legacyPreview || !img) return;

  if (!bannerUrl) {
    img.removeAttribute("src");
    if (imagePreview) imagePreview.hidden = true;
    if (empty) empty.hidden = false;
    legacyPreview.hidden = false;
    if (removeBtn) removeBtn.hidden = true;
    return;
  }

  if (empty) empty.hidden = true;
  if (imagePreview) imagePreview.hidden = true;
  legacyPreview.hidden = false;
  img.onload = () => {
    if (imagePreview) imagePreview.hidden = false;
    if (empty) empty.hidden = true;
    if (removeBtn) removeBtn.hidden = false;
  };
  img.onerror = () => {
    img.removeAttribute("src");
    if (imagePreview) imagePreview.hidden = true;
    if (empty) empty.hidden = false;
    if (removeBtn) removeBtn.hidden = true;
    const valueInput = $("#course-banner");
    if (valueInput) valueInput.value = "";
  };
  img.src = bannerUrl;
}

function uploadAuthHeaders() {
  const headers = { Accept: "application/json" };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");
  return headers;
}

function parseUploadResponse(text, status) {
  if (!text) return { message: `Upload failed (${status})` };
  try {
    return JSON.parse(text);
  } catch {
    const pre = text.match(/<pre>([^<]+)<\/pre>/i)?.[1]?.trim();
    if (pre?.includes("Cannot POST")) {
      return { message: "Image upload is unavailable. Restart the server and try again." };
    }
    if (pre) return { message: pre };
    return { message: `Upload failed (${status})` };
  }
}

function updateSectionIntroVideoPreview(sectionCard, url) {
  const input = sectionCard.querySelector(".cms-section-intro-url");
  const wrap = sectionCard.querySelector(".cms-section-intro-preview-wrap");
  const video = sectionCard.querySelector(".cms-section-intro-preview");
  const removeBtn = sectionCard.querySelector(".cms-remove-section-intro");
  const trimmed = String(url || "").trim();
  if (input && input.value !== trimmed) input.value = trimmed;
  if (removeBtn) removeBtn.hidden = !trimmed;
  if (!wrap || !video) return;
  if (!trimmed) {
    wrap.hidden = true;
    video.removeAttribute("src");
    video.load();
    return;
  }
  wrap.hidden = false;
  if (video.getAttribute("src") !== trimmed) {
    video.src = trimmed;
    video.load();
  }
}

async function uploadSectionIntroVideoFile(sectionId, file) {
  if (!state.editingCourse) throw new Error("No course selected.");
  if (!sectionId) throw new Error("Save the section before uploading.");
  if (!file) throw new Error("No file selected.");

  const formData = new FormData();
  formData.append("video", file);

  const res = await fetch(
    `/api/cms/courses/${state.editingCourse.id}/sections/${sectionId}/intro-video`,
    {
      method: "POST",
      headers: uploadAuthHeaders(),
      body: formData,
    }
  );

  const data = parseUploadResponse(await res.text(), res.status);
  if (!res.ok) {
    throw new Error(data?.message || `Upload failed (${res.status})`);
  }
  return data;
}

async function uploadBannerFile(file) {
  if (!state.editingCourse) throw new Error("No course selected.");
  if (!file) throw new Error("No file selected.");
  assertCmsImageFileWithinLimit(file);

  const formData = new FormData();
  formData.append("banner", file);

  const res = await fetch(`/api/cms/courses/${state.editingCourse.id}/banner`, {
    method: "POST",
    headers: uploadAuthHeaders(),
    body: formData,
  });

  const data = parseUploadResponse(await res.text(), res.status);
  if (!res.ok) {
    throw new Error(data?.message || `Upload failed (${res.status})`);
  }

  return data;
}

async function loadClasses() {
  const data = await api("/api/lango/classList");
  state.classes = extractClassList(data);
  return state.classes;
}

function normalizeClientClassId(id) {
  if (id == null || id === "") return null;
  const text = String(id).trim();
  if (!text) return null;
  const num = Number(text);
  if (Number.isFinite(num) && String(num) === text) return num;
  return text;
}

function classIdListEqual(a, b) {
  const left = (a || []).map((id) => String(id));
  const right = (b || []).map((id) => String(id));
  if (left.length !== right.length) return false;
  return left.every((id, index) => id === right[index]);
}

function getSelectedClassIds() {
  return [...document.querySelectorAll("#course-class-list input[type=checkbox]:checked")]
    .map((el) => normalizeClientClassId(el.value))
    .filter((id) => id != null);
}

function renderAssignedClasses() {
  const container = $("#course-class-list");
  const statusEl = $("#cms-classes-status");
  if (!container) return;

  const assigned = new Set((state.editingCourse?.classIds || []).map((id) => String(id)));

  if (!state.classes.length) {
    container.innerHTML = "";
    if (statusEl) statusEl.textContent = cmsT("cms.details.noClasses");
    return;
  }

  if (statusEl) {
    if (assigned.size) {
      statusEl.hidden = false;
      statusEl.textContent = cmsCountOneMany(
        assigned.size,
        "cms.details.selectedOne",
        "cms.details.selectedMany"
      );
    } else {
      statusEl.textContent = "";
      statusEl.hidden = true;
    }
  }

  container.innerHTML = state.classes
    .map((classItem) => {
      const checked = assigned.has(String(classItem.id)) ? " checked" : "";
      const title = classItem.name || `Class ${classItem.id}`;
      return `<label><input type="checkbox" value="${classItem.id}"${checked} /> ${escapeHtml(title)}</label>`;
    })
    .join("");
}


function formatDashboardRelativeTime(iso) {
  if (!iso) return "";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const diffMs = Date.now() - then;
  if (diffMs < 0) return cmsT("cms.dash.justNow");
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return cmsT("cms.dash.justNow");
  if (mins < 60) return cmsT("cms.dash.minAgo", { n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return cmsT("cms.dash.hrAgo", { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? cmsT("cms.dash.dayAgo", { n: days }) : cmsT("cms.dash.daysAgo", { n: days });
  return new Date(then).toLocaleDateString();
}

function renderDashboardClassPicker() {
  const select = $("#cms-dashboard-class");
  if (!select) return;

  if (!state.classes.length) {
    select.innerHTML = `<option value="">${escapeHtml(cmsT("cms.dash.noClasses"))}</option>`;
    select.disabled = true;
    return;
  }

  select.disabled = false;
  const options = [`<option value="">${escapeHtml(cmsT("cms.dash.pickClass"))}</option>`];
  for (const section of groupClassesByLevel(state.classes)) {
    if (section.label) {
      options.push(`<optgroup label="${escapeHtml(section.label)}">`);
    }
    for (const classItem of section.items) {
      const selected = String(state.dashboardClassId) === String(classItem.id) ? " selected" : "";
      const label = classItem.name || `Class ${classItem.id}`;
      options.push(`<option value="${classItem.id}"${selected}>${escapeHtml(label)}</option>`);
    }
    if (section.label) options.push("</optgroup>");
  }
  select.innerHTML = options.join("");
  if (state.dashboardClassId) select.value = String(state.dashboardClassId);
}

function dashboardSelectedClass() {
  return (state.classes || []).find((item) => String(item.id) === String(state.dashboardClassId)) || null;
}

function dashboardStudentCount() {
  const classItem = dashboardSelectedClass();
  if (!classItem) return null;
  if (classItem.studentCount != null) return Number(classItem.studentCount);
  if (Array.isArray(classItem.studentList) && classItem.studentList.length) {
    return classItem.studentList.length;
  }
  return null;
}

function formatInsightsSessionDate(iso) {
  if (!iso) return cmsT("cms.dash.noActivity");
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return cmsT("cms.dash.noActivity");
  return date.toLocaleString("en-HK", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function insightsHostLink(course) {
  const params = new URLSearchParams({ course: String(course.courseId) });
  if (course.lastSectionId) params.set("section", String(course.lastSectionId));
  return `/host.html?${params.toString()}`;
}

function insightsAssignedThumb(course) {
  const banner = (course.banner || "").trim();
  if (banner) return `<img class="insights-assigned-thumb" src="${escapeHtml(banner)}" alt="" />`;
  return `<div class="insights-assigned-thumb cover alt" aria-hidden="true"></div>`;
}

function insightsStatusBadge(course) {
  const status = course.status || (course.started ? "in_progress" : "not_started");
  if (status === "completed") {
    return `<span class="badge status-completed">${escapeHtml(cmsT("cms.dash.completed"))}</span>`;
  }
  if (status === "in_progress") {
    return `<span class="badge status-in_progress">${escapeHtml(cmsT("cms.dash.inProgress"))}</span>`;
  }
  return `<span class="badge status-not_started">${escapeHtml(cmsT("cms.dash.notStarted"))}</span>`;
}

function renderInsightsSessions(courses) {
  const container = $("#class-sessions");
  const statusEl = $("#cms-dashboard-status");
  const assignedBlock = $("#cms-dashboard-assigned-block");
  if (!container) return;

  if (!state.dashboardClassId) {
    container.innerHTML = `
      <div class="cms-empty cms-dashboard-empty">
        <p class="cms-empty-title">${escapeHtml(cmsT("cms.dash.chooseClass"))}</p>
        <p class="cms-empty-copy">${escapeHtml(cmsT("cms.dash.chooseClassCopy"))}</p>
      </div>`;
    if (assignedBlock) assignedBlock.hidden = true;
    if ($("#progress-assigned")) $("#progress-assigned").innerHTML = "";
    if (statusEl) statusEl.textContent = "";
    return;
  }

  const recentSessions = courses
    .filter((course) => course.started)
    .sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0))
    .slice(0, 2);
  const studentCount = dashboardStudentCount();

  if (!recentSessions.length) {
    container.innerHTML = `
      <div class="cms-empty cms-dashboard-empty">
        <p class="cms-empty-title">${escapeHtml(cmsT("cms.dash.noSessions"))}</p>
        <p class="cms-empty-copy">${escapeHtml(cmsT("cms.dash.noSessionsCopy"))}</p>
        <a class="btn primary" href="/host.html">${escapeHtml(cmsT("cms.dash.hostNow"))}</a>
      </div>`;
  } else {
    container.innerHTML = recentSessions
      .map((course) => {
        const engagement = course.engagementScore != null ? `${course.engagementScore}%` : "—";
        const subtitle = course.description || course.lastSectionTitle || "";
        const metaParts = [formatInsightsSessionDate(course.updatedAt)];
        if (studentCount != null) {
          metaParts.push(cmsT("cms.dash.students", { n: studentCount }));
        }
        const struggle = course.topStruggle
          ? cmsT("cms.dash.topStruggle", { label: course.topStruggle })
          : "";

        return `<article class="paper session-card insights-session-card" data-id="${course.courseId}">
          <div class="insights-session-head">
            <div>
              <h2>${escapeHtml(course.name)}</h2>
              ${subtitle ? `<p class="hint">${escapeHtml(subtitle)}</p>` : ""}
            </div>
            <span class="score">${escapeHtml(engagement)}</span>
          </div>
          <p class="hint insights-session-meta">${escapeHtml(metaParts.join(" · "))}</p>
          <div class="eng-row">
            <span class="badge">${escapeHtml(cmsT("cms.dash.engagementScore"))}</span>
            ${struggle ? `<span class="hint">${escapeHtml(struggle)}</span>` : ""}
          </div>
          <div class="row insights-session-actions">
            <button type="button" class="btn ghost small insights-view-dashboard" data-id="${course.courseId}">${escapeHtml(cmsT("cms.dash.viewDashboard"))}</button>
            <a class="btn primary small" href="${escapeHtml(insightsHostLink(course))}">${escapeHtml(cmsT("cms.dash.host"))}</a>
          </div>
        </article>`;
      })
      .join("");
  }

  container.querySelectorAll(".insights-view-dashboard").forEach((btn) => {
    btn.addEventListener("click", () => openCourseEditor(Number(btn.dataset.id)));
  });

  renderInsightsAssignedCourses(courses);

  const activeCount = courses.filter((course) => course.started).length;
  if (statusEl) {
    statusEl.textContent = activeCount
      ? cmsCountOneMany(activeCount, "cms.dash.activityOne", "cms.dash.activityMany")
      : cmsT("cms.dash.noProgress");
  }
}

function renderInsightsAssignedCourses(courses) {
  const container = $("#progress-assigned");
  const assignedBlock = $("#cms-dashboard-assigned-block");
  if (!container || !assignedBlock) return;

  if (!state.dashboardClassId) {
    assignedBlock.hidden = true;
    container.innerHTML = "";
    return;
  }

  assignedBlock.hidden = false;
  if (!courses.length) {
    container.innerHTML = `
      <div class="cms-empty cms-dashboard-empty">
        <p class="cms-empty-title">${escapeHtml(cmsT("cms.dash.noCourses"))}</p>
        <p class="cms-empty-copy">${escapeHtml(cmsT("cms.dash.noCoursesCopy"))}</p>
        <button type="button" class="btn secondary" id="btn-dashboard-go-courses">${escapeHtml(cmsT("cms.dash.goCourses"))}</button>
      </div>`;
    $("#btn-dashboard-go-courses")?.addEventListener("click", () => enterCourseList());
    return;
  }

  container.innerHTML = courses
    .map((course) => {
      const pctLabel = `${course.percent ?? 0}%`;
      return `<article class="paper insights-assigned-card" data-id="${course.courseId}">
        ${insightsAssignedThumb(course)}
        <div class="insights-assigned-body">
          <div class="insights-assigned-card-head">
            <h3>${escapeHtml(course.name)}</h3>
            <span class="insights-assigned-pct">${escapeHtml(pctLabel)}</span>
          </div>
          <div class="insights-assigned-meta">
            ${insightsStatusBadge(course)}
          </div>
          <button type="button" class="btn ghost small insights-view-dashboard" data-id="${course.courseId}">${escapeHtml(cmsT("cms.dash.viewDashboard"))}</button>
        </div>
      </article>`;
    })
    .join("");

  container.querySelectorAll(".insights-view-dashboard").forEach((btn) => {
    btn.addEventListener("click", () => openCourseEditor(Number(btn.dataset.id)));
  });
}

function fetchDashboardProgress(classId) {
  return api(`/api/cms/dashboard/progress?classId=${encodeURIComponent(classId)}`);
}

// `pending` is a progress request already started for the selected class.
async function loadDashboardProgress(pending) {
  $("#cms-dashboard-error").textContent = "";
  if (!state.dashboardClassId) {
    state.dashboardCourses = [];
    renderInsightsSessions([]);
    window.renderClassDetail?.(null, []);
    return;
  }

  const classId = state.dashboardClassId;
  const data = await (pending || fetchDashboardProgress(classId));
  if (String(classId) !== String(state.dashboardClassId)) return; // class changed meanwhile
  state.dashboardCourses = data.courses || [];
  state.dashboardCoursesClassId = classId;
  renderInsightsSessions(state.dashboardCourses);
  window.renderClassDetail?.(classId, state.dashboardCourses);
}

async function enterHome() {
  showCmsScreen("home");
  syncCmsNavScreen("home");
  const hello = $("#home-hello");
  const school = $("#home-school");
  const name = teacherDisplayName();
  if (hello) hello.textContent = name ? `Hi, ${name}` : "Hi";
  if (school) school.textContent = "... · ... · ...";
  try {
    // Independent requests: fetch in parallel instead of one after another.
    window.state = state;
    const classesReady = loadClasses();
    // Progress only needs the class list, so start it as soon as classes arrive.
    const progressReady =
      typeof window.loadHomeCourseProgressMap === "function"
        ? classesReady.then(() => window.loadHomeCourseProgressMap())
        : null;
    progressReady?.catch(() => {});
    const [, data] = await Promise.all([
      classesReady,
      api("/api/cms/courses"),
      loadCommunityCourses(),
    ]);
    state.courses = data.courses || [];
    state.coursesLoaded = true;
    if (typeof window.renderCmsHomeWidgets === "function") {
      await window.renderCmsHomeWidgets(progressReady);
    }
    renderHomeUploadCourseSelect();
    renderHomeUploadUi();
  } catch {
    /* home widgets are optional */
  }
}

async function handleHomeAction(action) {
  if (!state.token || !state.user) return;
  switch (action) {
    case "new-course":
      await createNewCourse();
      break;
    case "courses":
      await enterCourseList();
      break;
    case "community":
      await enterCommunity();
      break;
    case "progress":
      await enterDashboard();
      break;
    default:
      break;
  }
}

async function enterDashboard() {
  showCmsScreen("dashboard");
  syncCmsNavScreen("dashboard");
  $("#cms-dashboard-error").textContent = "";
  $("#cms-dashboard-status").textContent = "";
  const hasCachedProgress =
    state.dashboardClassId != null &&
    String(state.dashboardCoursesClassId) === String(state.dashboardClassId);
  if (state.classes?.length) renderDashboardClassPicker();
  if (hasCachedProgress) {
    // Show the last insights for this class now; the fetch below refreshes them.
    renderInsightsSessions(state.dashboardCourses || []);
  } else {
    $("#class-sessions").innerHTML = `
    <div class="cms-list-loading" aria-hidden="true">
      <div class="cms-skeleton-card"></div>
      <div class="cms-skeleton-card"></div>
    </div>`;
    if ($("#cms-dashboard-assigned-block")) $("#cms-dashboard-assigned-block").hidden = true;
    if ($("#progress-assigned")) $("#progress-assigned").innerHTML = "";
  }

  // The saved class is known before the class list arrives, so fetch its
  // progress at the same time instead of after.
  const pendingProgress = state.dashboardClassId ? fetchDashboardProgress(state.dashboardClassId) : null;
  pendingProgress?.catch(() => {});
  try {
    await loadClasses();
    renderDashboardClassPicker();
    await loadDashboardProgress(pendingProgress);
  } catch (err) {
    $("#class-sessions").innerHTML = "";
    if ($("#progress-assigned")) $("#progress-assigned").innerHTML = "";
    $("#cms-dashboard-error").textContent = err.message;
  }
}

function syncCmsNavScreen(screenId) {
  document.querySelectorAll(".cms-link-nav").forEach((link) => {
    const active = link.dataset.screen === screenId;
    link.classList.toggle("is-active", active);
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (typeof window.syncSidebarNav === "function") window.syncSidebarNav(screenId);
}


const LEGACY_COMMUNITY_LANG_LABELS = {
  yue: "Cantonese",
  es: "Spanish",
};

function communityLangLabel(code) {
  const key = String(code || "en").trim();
  const lower = key.toLowerCase();
  const match = cmsQuestionLanguageList().find((entry) => entry.code.toLowerCase() === lower);
  if (match) return match.label;
  if (LEGACY_COMMUNITY_LANG_LABELS[lower]) return LEGACY_COMMUNITY_LANG_LABELS[lower];
  return key.toUpperCase();
}

function cmsQuestionLanguageList() {
  if (Array.isArray(state.cmsQuestionLanguages) && state.cmsQuestionLanguages.length) {
    return state.cmsQuestionLanguages;
  }
  return state.cmsSpeakLanguages;
}

function isHkElderlyCmsContext() {
  return (
    state.cmsAppVariant === "hk-elderly" ||
    state.cmsTtsProvider === "openrouter"
  );
}

/** HK elderly Grok TTS supports Cantonese; ensure it appears even if the server is stale. */
function patchElderlySpeakLanguages(languages) {
  const list = Array.isArray(languages) ? languages.slice() : [];
  if (!isHkElderlyCmsContext()) return list;
  if (list.some((entry) => String(entry.code).toLowerCase() === "yue")) return list;
  const enIdx = list.findIndex((entry) => String(entry.code).toLowerCase() === "en");
  list.splice(enIdx >= 0 ? enIdx + 1 : 0, 0, { code: "yue", label: "Cantonese" });
  return list;
}

function normalizeCmsSpeakLangCode(code) {
  const raw = String(code || state.aiSpeakLangCode || state.cmsDefaultSpeakLangCode || "en")
    .trim()
    .toLowerCase();
  const list = cmsQuestionLanguageList();
  const match = list.find((entry) => entry.code.toLowerCase() === raw);
  if (match) return match.code;
  if (raw === "yue" && isHkElderlyCmsContext()) return "yue";
  if (raw === "es") {
    const es = list.find((entry) => /^es-/i.test(entry.code));
    if (es) return es.code;
  }
  if (raw === "zh" || raw === "zh-hant" || raw === "zh-tw") {
    const zh = list.find((entry) => entry.code.toLowerCase() === "zh");
    if (zh) return zh.code;
  }
  return state.cmsDefaultSpeakLangCode || "en";
}

function renderCmsSpeakLangSelect() {
  const el = $("#cms-ai-speak-lang");
  if (!el) return;
  el.innerHTML = cmsQuestionLanguageList()
    .map(
      (entry) =>
        `<option value="${escapeHtml(entry.code)}">${escapeHtml(entry.label)}</option>`
    )
    .join("");
  syncAiSpeakLangSelect();
}

async function loadCmsAppContext() {
  try {
    const res = await fetch("/api/cms/app-context");
    if (!res.ok) throw new Error("Could not load CMS app context.");
    const data = await res.json();
    state.cmsAppVariant = String(data.appVariant || "");
    state.cmsTtsProvider = String(data.ttsProvider || "inworld");
    state.cmsTtsAvailable = Boolean(data.ttsAvailable);
    state.cmsSpeakLanguages = patchElderlySpeakLanguages(
      Array.isArray(data.speakLanguages) && data.speakLanguages.length
        ? data.speakLanguages
        : CMS_FALLBACK_SPEAK_LANGUAGES.slice()
    );
    state.cmsQuestionLanguages = Array.isArray(data.questionLanguages) && data.questionLanguages.length
      ? data.questionLanguages
      : CMS_FALLBACK_SPEAK_LANGUAGES.slice();
    state.cmsDefaultSpeakLangCode = String(
      data.defaultSpeakLangCode || (isHkElderlyCmsContext() ? "yue" : "en")
    );
  } catch (err) {
    state.cmsSpeakLanguages = CMS_FALLBACK_SPEAK_LANGUAGES.slice();
    state.cmsQuestionLanguages = CMS_FALLBACK_SPEAK_LANGUAGES.slice();
    state.cmsDefaultSpeakLangCode = "en";
    state.cmsTtsProvider = "inworld";
    state.cmsTtsAvailable = false;
  }
  renderCmsSpeakLangSelect();
  updateCmsSpeakLangHint();
}

function updateCmsSpeakLangHint() {
  const hint = document.querySelector(".cms-ai-speak-lang-hint");
  if (!hint) return;
  if (state.cmsTtsProvider === "openrouter") {
    hint.textContent = cmsT("cms.ai.speakHintGrok");
  } else {
    hint.textContent = cmsT("cms.ai.speakHintInworld");
  }
}

function getAiSpeakLangCode() {
  return normalizeCmsSpeakLangCode(
    $("#cms-ai-speak-lang")?.value || state.aiSpeakLangCode || state.editingCourse?.langCode
  );
}

function syncAiSpeakLangSelect() {
  const el = $("#cms-ai-speak-lang");
  if (!el) return;
  const preferred = normalizeCmsSpeakLangCode(
    state.aiSpeakLangCode || el.value || state.editingCourse?.langCode
  );
  el.value = preferred;
  state.aiSpeakLangCode = preferred;
}

function cmsSpeakLangOptionsHtml(selectedCode) {
  const selected = normalizeCmsSpeakLangCode(selectedCode || getAiSpeakLangCode());
  const languages = state.cmsSpeakLanguages?.length
    ? state.cmsSpeakLanguages
    : CMS_FALLBACK_SPEAK_LANGUAGES;
  return languages
    .map((entry) => {
      const code = normalizeCmsSpeakLangCode(entry.code);
      return `<option value="${escapeHtml(code)}"${code === selected ? " selected" : ""}>${escapeHtml(entry.label || code)}</option>`;
    })
    .join("");
}

function flattenAiPreviewGroupItems(groupItems) {
  const flat = [];
  (groupItems || []).forEach(({ exercise }) => {
    if (!exercise || exercise.type === "video" || exercise.type === "slides") return;
    (exercise.items || []).forEach((item) => {
      flat.push({
        type: exercise.type || "mcquiz",
        item,
        exercise,
      });
    });
  });
  return flat;
}

function collectCmsTtsItemsForAiDraft(exercises, defaultSpeakLangCode) {
  const items = [];
  const pushFlatItems = (flat, questionOffset, resolveExercise) => {
    flat.forEach((entry, index) => {
      const exercise = resolveExercise(entry);
      const speakLangCode = normalizeCmsSpeakLangCode(
        exercise?.speakLangCode || defaultSpeakLangCode
      );
      const speaksTopic = entry.type === "buzzin" || entry.type === "openanswer";
      const text = speaksTopic
        ? String(entry.item?.topic || "").trim()
        : String(entry.item?.title || "").trim();
      const purpose = speaksTopic ? "topic" : "question";
      if (!text) return;
      items.push({
        key: `flat:${questionOffset + index}`,
        text,
        speakLangCode,
        purpose,
      });
    });
  };

  if (state.aiCourseMode) {
    const groupMap = new Map();
    (exercises || []).forEach((exercise, index) => {
      const key = exercise._courseKey || `g-${exercise._courseGroup ?? 0}`;
      if (!groupMap.has(key)) groupMap.set(key, []);
      groupMap.get(key).push({ exercise, index });
    });
    let questionOffset = 0;
    for (const groupItems of groupMap.values()) {
      const flat = flattenAiPreviewGroupItems(groupItems);
      pushFlatItems(flat, questionOffset, (entry) => entry.exercise);
      questionOffset += flat.length;
    }
    return items;
  }

  const groupItems = (exercises || []).map((exercise, index) => ({ exercise, index }));
  pushFlatItems(flattenAiPreviewGroupItems(groupItems), 0, (entry) => entry.exercise);
  return items;
}

function renderAiQuestionTtsControls(flatIndex, speakLangCode) {
  if (!state.cmsTtsAvailable) return "";
  const key = `flat:${flatIndex}`;
  const entry = state.aiQuestionTts?.[key];
  const selectedLang = entry?.speakLangCode || speakLangCode || getAiSpeakLangCode();
  return `
    <div class="cms-ai-tts-controls">
      <button type="button" class="btn ghost small cms-row-btn cms-ai-tts-preview${entry?.cacheKey ? " is-ready" : ""}" data-tts-key="${escapeHtml(key)}" ${entry?.cacheKey ? "" : "disabled"} aria-label="Play speech preview">${entry?.cacheKey ? "▶ Speech" : "…"}</button>
      <select class="cms-ai-tts-lang" data-tts-key="${escapeHtml(key)}" aria-label="Speech language">${cmsSpeakLangOptionsHtml(selectedLang)}</select>
      <button type="button" class="btn ghost small cms-row-btn cms-ai-tts-regen" data-tts-key="${escapeHtml(key)}" aria-label="Regenerate speech">↻ Regen</button>
    </div>`;
}

function syncCmsQuestionTtsButtons() {
  document.querySelectorAll(".cms-ai-tts-preview").forEach((btn) => {
    const key = btn.dataset.ttsKey;
    const entry = key ? state.aiQuestionTts?.[key] : null;
    btn.disabled = !entry?.cacheKey;
    btn.classList.toggle("is-ready", !!entry?.cacheKey);
    btn.textContent = entry?.cacheKey ? "▶ Speech" : "…";
  });
}

async function fetchCmsQuestionTtsBlobUrl(cacheKey, rev = 0) {
  const headers = { Accept: "audio/mpeg" };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");
  const bust = rev ? `?v=${encodeURIComponent(String(rev))}` : "";
  const res = await fetch(`/api/cms/question-tts/${cacheKey}.mp3${bust}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not load speech preview.");
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

async function playCmsQuestionTts(key) {
  const entry = state.aiQuestionTts?.[key];
  if (!entry?.cacheKey) return;
  const rev = entry.rev || 0;
  const needsFetch = !entry.blobUrl || entry._playRev !== rev;
  if (needsFetch) {
    if (entry.blobUrl) URL.revokeObjectURL(entry.blobUrl);
    entry.blobUrl = await fetchCmsQuestionTtsBlobUrl(entry.cacheKey, rev || Date.now());
    entry._playRev = rev || entry._playRev;
  }
  if (entry.audioEl) entry.audioEl.pause();
  const audio = new Audio(entry.blobUrl);
  entry.audioEl = audio;
  await audio.play();
}

function invalidateCmsQuestionTts(key) {
  const entry = state.aiQuestionTts?.[key];
  if (entry?.blobUrl) URL.revokeObjectURL(entry.blobUrl);
  if (entry?.audioEl) entry.audioEl.pause();
  delete state.aiQuestionTts?.[key];
  syncCmsQuestionTtsButtons();
}

async function prefetchExerciseQuestionTts(exercises, speakLangCode, options = {}) {
  const { statusEl, label = "Generating speech previews…", silent = false, useDraftKeys = false } =
    options;
  if (!state.cmsTtsAvailable) return { ok: true, skipped: true, count: 0 };

  const items = useDraftKeys
    ? collectCmsTtsItemsForAiDraft(exercises, speakLangCode)
    : collectCmsTtsItemsFromExercises(exercises, speakLangCode);
  if (!items.length) return { ok: true, count: 0 };

  if (statusEl && !silent) statusEl.textContent = label;
  try {
    const data = await api("/api/cms/prefetch-question-tts", {
      method: "POST",
      body: { items, speakLangCode },
    });
    if (!state.aiQuestionTts) state.aiQuestionTts = {};
    for (const result of data.results || []) {
      if (result.ok && result.cacheKey) {
        const item = items.find((entry) => entry.key === result.key);
        state.aiQuestionTts[result.key] = {
          cacheKey: result.cacheKey,
          cached: result.cached,
          speakLangCode: item?.speakLangCode || speakLangCode,
          text: item?.text || "",
          purpose: item?.purpose || "question",
        };
      }
    }
    syncCmsQuestionTtsButtons();
    if (statusEl && !silent) {
      const generated = data.generated || 0;
      const cached = data.cached || 0;
      if (generated || cached) {
        statusEl.textContent = `Speech ready (${cached} cached${generated ? `, ${generated} new` : ""}).`;
      }
    }
    return data;
  } catch (err) {
    if (statusEl && !silent) {
      statusEl.textContent = `Speech preview skipped: ${err.message}`;
    }
    return { ok: false, error: err.message };
  }
}

function collectCmsTtsItemsFromExercises(exercises, defaultSpeakLangCode) {
  const items = [];
  (exercises || []).forEach((exercise, exerciseIndex) => {
    const speakLangCode = normalizeCmsSpeakLangCode(exercise.speakLangCode || defaultSpeakLangCode);
    (exercise.items || []).forEach((item, itemIndex) => {
      if (exercise.type === "video" || exercise.type === "slides") return;
      const speaksTopic = exercise.type === "buzzin" || exercise.type === "openanswer";
      const text = speaksTopic ? String(item.topic || "").trim() : String(item.title || "").trim();
      const purpose = speaksTopic ? "topic" : "question";
      if (!text) return;
      items.push({
        key: `${exerciseIndex}:${itemIndex}`,
        text,
        speakLangCode,
        purpose,
      });
    });
  });
  return items;
}

async function regenerateCmsQuestionTts(key) {
  collectAiDraftFromDom();
  const speakLangCodeDefault = getAiSpeakLangCode();
  const items = collectCmsTtsItemsForAiDraft(state.aiDraftExercises, speakLangCodeDefault);
  const item = items.find((entry) => entry.key === key);
  if (!item) throw new Error("Question text not found.");

  const langSelect = document.querySelector(`.cms-ai-tts-lang[data-tts-key="${CSS.escape(key)}"]`);
  const speakLangCode = normalizeCmsSpeakLangCode(langSelect?.value || item.speakLangCode);
  invalidateCmsQuestionTts(key);

  const data = await api("/api/cms/prefetch-question-tts", {
    method: "POST",
    body: {
      items: [{ ...item, speakLangCode, force: true }],
      speakLangCode,
    },
  });
  const result = (data.results || [])[0];
  if (!result?.ok) throw new Error(result?.error || "Speech regeneration failed.");
  if (!state.aiQuestionTts) state.aiQuestionTts = {};
  const rev = Date.now();
  state.aiQuestionTts[key] = {
    cacheKey: result.cacheKey,
    cached: false,
    regenerated: Boolean(result.regenerated),
    speakLangCode,
    text: item.text,
    purpose: item.purpose,
    rev,
  };
  syncCmsQuestionTtsButtons();
  return key;
}

function communityCopiedInLibrary(listingId) {
  return (state.courses || []).some(
    (course) => Number(course.sourceCommunityId) === Number(listingId)
  );
}

function formatCommunityDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function courseCopiedFromCommunity(course) {
  return course?.sourceCommunityId != null && Number(course.sourceCommunityId) > 0;
}

function syncCommunityShareUi() {
  const shareBtn = $("#btn-community-share");
  const unshareBtn = $("#btn-community-unshare");
  const status = $("#cms-community-share-status");
  const listingId = state.editingCourse?.communityListingId;
  const published = listingId != null;
  const fromCommunity = courseCopiedFromCommunity(state.editingCourse);
  if (shareBtn) {
    shareBtn.hidden = fromCommunity;
    shareBtn.disabled = fromCommunity;
    if (!fromCommunity) {
      shareBtn.textContent = published ? cmsT("cms.details.updateShare") : cmsT("cms.details.share");
    }
  }
  if (unshareBtn) unshareBtn.hidden = !published || fromCommunity;
  if (status) {
    status.hidden = isCreatingCourse();
    status.textContent = fromCommunity
      ? cmsT("cms.details.shareCopiedHint")
      : published
        ? cmsT("cms.details.sharePublishedHint", {
            date: formatCommunityDate(state.editingCourse.communityPublishedAt) || cmsT("cms.details.shareRecently"),
          })
        : cmsT("cms.details.shareHint");
  }
  syncCourseEditorChrome();
}

async function enterCommunity() {
  showCmsScreen("community");
  syncCmsNavScreen("community");
  $("#cms-community-error").textContent = "";
  $("#cms-community-status").textContent = "";
  const search = $("#cms-community-search");
  const lang = $("#cms-community-lang");
  const sort = $("#cms-community-sort");
  if (search && document.activeElement !== search) search.value = state.communityQuery || "";
  if (lang) lang.value = state.communityLang || "all";
  if (sort) sort.value = state.communitySort || "featured";
  if (state.communityLoaded) {
    // Show the templates we already have now; the fetch below refreshes them.
    renderCommunityLangOptions();
    renderCommunityLevelOptions();
    renderCommunityList();
  } else {
    $("#cms-community-list").innerHTML = `
    <div class="cms-list-loading" aria-hidden="true">
      <div class="cms-skeleton-card"></div>
      <div class="cms-skeleton-card"></div>
      <div class="cms-skeleton-card"></div>
    </div>`;
  }
  await loadCommunityCourses();
}

async function loadCommunityCourses() {
  try {
    const params = new URLSearchParams();
    if (state.communityQuery) params.set("q", state.communityQuery);
    if (state.communityLang && state.communityLang !== "all") params.set("langCode", state.communityLang);
    if (state.communitySort) params.set("sort", state.communitySort);
    const data = await api(`/api/cms/community/courses?${params.toString()}`);
    state.communityCourses = data.courses || [];
    state.communityLanguages = data.languages || [];
    state.communityLoaded = true;
    renderCommunityLangOptions();
    renderCommunityLevelOptions();
    renderCommunityList();
    $("#cms-community-error").textContent = "";
    $("#cms-community-status").textContent = state.communityCourses.length
      ? cmsCountOneMany(state.communityCourses.length, "cms.community.publicOne", "cms.community.publicMany")
      : "";
  } catch (err) {
    $("#cms-community-list").innerHTML = "";
    $("#cms-community-status").textContent = "";
    $("#cms-community-error").textContent = err.message;
  }
}

function renderCommunityLangOptions() {
  const select = $("#cms-community-lang");
  if (!select) return;
  const current = state.communityLang || "all";
  const codes = ["all", ...state.communityLanguages.filter((code) => code && code !== "all")];
  select.innerHTML = codes
    .map((code) => {
      const label = code === "all" ? cmsT("cms.community.allLangs") : communityLangLabel(code);
      return `<option value="${escapeHtml(code)}">${escapeHtml(label)}</option>`;
    })
    .join("");
  select.value = codes.includes(current) ? current : "all";
}

function communityCourseLevel(course) {
  const m = String(course?.name || "").trim().match(/^([PS])\s?(\d)\b/i);
  return m ? `${m[1].toUpperCase()}${m[2]}` : "";
}

function renderCommunityLevelOptions() {
  const select = $("#cms-community-level");
  if (!select) return;
  const levels = [...new Set(state.communityCourses.map(communityCourseLevel).filter(Boolean))].sort();
  if (state.communityLevel !== "all" && !levels.includes(state.communityLevel)) levels.push(state.communityLevel);
  select.innerHTML =
    `<option value="all">${escapeHtml(cmsT("cms.community.allLevels"))}</option>` +
    levels.map((l) => `<option value="${l}">${l}</option>`).join("");
  select.value = state.communityLevel || "all";
  const field = select.closest(".field");
  if (field) field.hidden = levels.length === 0;
}

function renderCommunityList() {
  const container = $("#community-catalog") || $("#cms-community-list");
  if (!container) return;
  const emptyEl = $("#community-empty");
  const level = state.communityLevel || "all";
  const visible = level === "all" ? state.communityCourses : state.communityCourses.filter((c) => communityCourseLevel(c) === level);
  if (!visible.length) {
    if (emptyEl) emptyEl.hidden = false;
    container.innerHTML = "";
    cmsMotion()?.playCmsListReveal?.(container);
    return;
  }
  if (emptyEl) emptyEl.hidden = true;

  container.innerHTML = `<div class="community-grid">${visible
    .map((course) => {
      const banner = courseBannerUrl(course);
      const cover = banner
        ? `<div class="cover"><img alt="" src="${escapeHtml(banner)}" /></div>`
        : `<div class="cover alt"></div>`;
      const copied = course.alreadyCopied || communityCopiedInLibrary(course.id);
      const featured = course.featured ? `<span class="badge">${escapeHtml(cmsT("cms.community.featured"))}</span>` : "";
      const owner = course.isOwner ? `<span class="badge">${escapeHtml(cmsT("cms.community.yours"))}</span>` : "";
      return `<article class="paper community-card" data-id="${course.id}">
        ${cover}
        <div class="card-body">
          <h2>${escapeHtml(course.name)}</h2>
          <p class="hint">${escapeHtml(course.description || "")}</p>
          <div class="badges">
            <span class="badge">${escapeHtml(communityLangLabel(course.langCode))}</span>
            ${featured}${owner}
          </div>
          <p class="hint community-card-meta">${escapeHtml(cmsCountOneMany(course.exerciseCount || 0, "cms.count.exerciseOne", "cms.count.exerciseMany"))}${course.copyCount ? ` · ${escapeHtml(cmsT("cms.community.addedBy", { n: course.copyCount }))}` : ""}</p>
          <div class="card-actions">
            <button type="button" class="btn small cms-community-preview-btn">${escapeHtml(cmsT("cms.community.preview"))}</button>
            <button type="button" class="btn small primary cms-community-add-btn"${copied ? " disabled" : ""}>${escapeHtml(copied ? cmsT("cms.community.inLibrary") : cmsT("cms.community.add"))}</button>
            ${
              course.isOwner
                ? `<button type="button" class="btn small ghost cms-community-unshare-btn">${escapeHtml(cmsT("cms.community.unshare"))}</button>`
                : `<button type="button" class="btn small ghost cms-community-report-btn">${escapeHtml(cmsT("cms.community.report"))}</button>`
            }
          </div>
        </div>
      </article>`;
    })
    .join("")}</div>`;
  cmsMotion()?.playCmsListReveal?.(container);
}

function closeCommunityPreview() {
  const overlay = $("#cms-community-preview");
  if (overlay) overlay.hidden = true;
  state.communityPreviewId = null;
}

async function openCommunityPreview(listingId) {
  const overlay = $("#cms-community-preview");
  if (!overlay) return;
  $("#cms-community-preview-error").textContent = "";
  overlay.hidden = false;
  state.communityPreviewId = listingId;
  $("#cms-community-preview-title").textContent = cmsT("cms.community.loading");
  $("#cms-community-preview-copy").textContent = "";
  $("#cms-community-preview-meta").textContent = "";
  $("#cms-community-preview-sections").innerHTML = "";
  try {
    const data = await api(`/api/cms/community/courses/${listingId}`);
    const course = data.course || {};
    state.communityPreviewId = course.id;
    $("#cms-community-preview-kicker").textContent = course.featured
      ? cmsT("cms.community.kickerFeatured")
      : cmsT("cms.community.kicker");
    $("#cms-community-preview-title").textContent = course.name || cmsT("cms.community.untitled");
    $("#cms-community-preview-meta").textContent = [
      course.authorName || cmsT("cms.community.teacher"),
      communityLangLabel(course.langCode),
      cmsCountOneMany(course.sectionCount || 0, "cms.count.sectionOne", "cms.count.sectionMany"),
      cmsCountOneMany(course.exerciseCount || 0, "cms.count.exerciseOne", "cms.count.exerciseMany"),
      course.publishedAt ? cmsT("cms.community.sharedOn", { date: formatCommunityDate(course.publishedAt) }) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    $("#cms-community-preview-copy").textContent = course.description || cmsT("cms.community.noDescription");
    $("#cms-community-preview-sections").innerHTML = (course.sections || [])
      .map(
        (section) =>
          `<li><strong>${escapeHtml(section.title || cmsT("cms.community.sectionFallback"))}</strong> — ${escapeHtml(cmsCountOneMany(section.exerciseCount || 0, "cms.count.exerciseOne", "cms.count.exerciseMany"))}${
            section.types?.length ? ` (${escapeHtml(section.types.join(", "))})` : ""
          }</li>`
      )
      .join("");
    const copied = course.alreadyCopied || communityCopiedInLibrary(course.id);
    const addBtn = $("#btn-community-preview-add");
    const addLabel = addBtn?.querySelector("span");
    if (addBtn) addBtn.disabled = copied;
    if (addLabel) addLabel.textContent = copied ? cmsT("cms.community.inLibrary") : cmsT("cms.community.add");
    const reportBtn = $("#btn-community-preview-report");
    if (reportBtn) reportBtn.hidden = Boolean(course.isOwner);
  } catch (err) {
    $("#cms-community-preview-error").textContent = err.message;
  }
}

const communityAdding = new Set();

// Copying a course also copies its pictures and audio, so it can take a while. The
// button must say so at once, or teachers think nothing happened and press it again.
async function addCommunityCourse(listingId, { fromPreview = false, button = null } = {}) {
  if (communityAdding.has(listingId)) return;
  communityAdding.add(listingId);
  const errorEl = fromPreview ? $("#cms-community-preview-error") : $("#cms-community-error");
  const statusEl = fromPreview ? $("#cms-community-preview-error") : $("#cms-community-status");
  if (errorEl) errorEl.textContent = "";
  const label = button?.querySelector("span") || button;
  const originalLabel = label ? label.textContent : "";
  if (button) {
    button.disabled = true;
    button.classList.add("is-busy");
    button.setAttribute("aria-busy", "true");
    if (label) label.textContent = cmsT("cms.community.adding");
  }
  if (statusEl && !fromPreview) statusEl.textContent = cmsT("cms.community.addingHint");
  let ok = false;
  try {
    const data = await api(`/api/cms/community/courses/${listingId}/copy`, { method: "POST", body: {} });
    ok = true;
    if (data.alreadyCopied) {
      showCmsToast(cmsT("cms.community.alreadyIn"));
    } else {
      showCmsToast(cmsT("cms.community.added", { name: data.course?.name || "" }));
    }
    closeCommunityPreview();
    if (data.course?.id && !data.alreadyCopied) {
      await openCourseEditor(data.course.id);
    } else {
      await loadCommunityCourses();
    }
  } catch (err) {
    if (errorEl) errorEl.textContent = err.message;
  } finally {
    communityAdding.delete(listingId);
    if (statusEl && !fromPreview && !errorEl?.textContent) statusEl.textContent = "";
    if (button?.isConnected && !ok) {
      button.disabled = false;
      button.classList.remove("is-busy");
      button.removeAttribute("aria-busy");
      if (label) label.textContent = originalLabel;
    }
  }
}

async function reportCommunityCourse(listingId) {
  const reason = window.prompt("Why are you reporting this community course? (optional)") || "";
  try {
    const data = await api(`/api/cms/community/courses/${listingId}/report`, {
      method: "POST",
      body: { reason },
    });
    showCmsToast(data.hidden ? "Reported. This listing is now hidden." : "Reported. Thanks for the review.");
    closeCommunityPreview();
    await loadCommunityCourses();
  } catch (err) {
    $("#cms-community-error").textContent = err.message;
  }
}

async function shareEditingCourseToCommunity() {
  if (!state.editingCourse) return;
  if (courseCopiedFromCommunity(state.editingCourse)) {
    $("#cms-details-error").textContent = "Courses copied from Community cannot be shared again.";
    return;
  }
  $("#cms-details-error").textContent = "";
  try {
    const data = await api(`/api/cms/courses/${state.editingCourse.id}/community/publish`, {
      method: "POST",
      body: {
        authorName: teacherDisplayName(),
        featured: Boolean(state.editingCourse?.communityFeatured),
      },
    });
    state.editingCourse = { ...state.editingCourse, ...data.course };
    syncCommunityShareUi();
    showCmsToast("Shared to Community.");
    $("#cms-details-status").textContent = "Shared to Community.";
  } catch (err) {
    $("#cms-details-error").textContent = err.message;
  }
}

async function unshareEditingCourseFromCommunity() {
  if (!state.editingCourse?.communityListingId) return;
  if (!window.confirm("Unshare this course from Community? Other teachers will no longer see the public listing.")) {
    return;
  }
  $("#cms-details-error").textContent = "";
  try {
    const data = await api(`/api/cms/courses/${state.editingCourse.id}/community/unpublish`, {
      method: "POST",
      body: {},
    });
    state.editingCourse = { ...state.editingCourse, ...data.course };
    syncCommunityShareUi();
    showCmsToast("Removed from Community.");
  } catch (err) {
    $("#cms-details-error").textContent = err.message;
  }
}

async function unshareCommunityListing(listingId) {
  if (!window.confirm("Unshare this course from Community?")) return;
  try {
    await api(`/api/cms/community/courses/${listingId}/unpublish`, { method: "POST", body: {} });
    if (Number(state.editingCourse?.communityListingId) === Number(listingId)) {
      state.editingCourse.communityListingId = null;
      state.editingCourse.communityPublishedAt = null;
      syncCommunityShareUi();
    }
    showCmsToast("Removed from Community.");
    await loadCommunityCourses();
  } catch (err) {
    $("#cms-community-error").textContent = err.message;
  }
}

let courseListLoadId = 0;

async function enterCourseList() {
  state.cmsEditorMode = "edit";
  showCmsScreen("list");
  syncCmsNavScreen("list");
  $("#cms-list-error").textContent = "";
  $("#cms-list-status").textContent = "";
  const grid = $("#courses-grid");
  if (state.coursesLoaded) {
    // Show the courses we already have now; the fetch below refreshes them.
    renderCourseList();
  } else if (grid) {
    grid.hidden = false;
    grid.innerHTML = `<p class="hint">Loading courses…</p>`;
  }

  const loadId = ++courseListLoadId;
  try {
    // The class list and the courses do not depend on each other. Progress is
    // one request per class and reads every course again, so the list is shown
    // first and the progress tabs fill in when it arrives.
    const [, data] = await Promise.all([loadClasses(), api("/api/cms/courses")]);
    state.courses = data.courses || [];
    state.coursesLoaded = true;
    renderCourseList();
    $("#cms-list-status").textContent = "";
    if (typeof window.loadHomeCourseProgressMap === "function") {
      void window
        .loadHomeCourseProgressMap()
        .then((map) => {
          if (loadId !== courseListLoadId) return;
          state.homeCourseProgress = map;
          renderCourseList();
        })
        .catch(() => {
          /* progress only drives the Completed / In progress tabs */
        });
    }
  } catch (err) {
    if (grid && !state.coursesLoaded) grid.innerHTML = "";
    $("#cms-list-status").textContent = "";
    $("#cms-list-error").textContent = err.message;
  }
}

function courseListProgress(courseId) {
  const map = state.homeCourseProgress;
  if (map instanceof Map) return map.get(Number(courseId)) || null;
  return null;
}

function isCourseListComplete(course) {
  const p = courseListProgress(course.id);
  if (!p) return false;
  return p.totalExercises > 0 && p.completedCount >= p.totalExercises;
}

function courseMatchesListTab(course, tab) {
  if (tab === "completed") return isCourseListComplete(course);
  if (tab === "in_progress") return !isCourseListComplete(course);
  return true;
}

function courseAssignedClasses(course) {
  const ids = course.classIds || [];
  return ids
    .map((id) => state.classes.find((c) => String(c.id) === String(id)))
    .filter(Boolean);
}

function courseClassUsageForList(course) {
  const matches = courseAssignedClasses(course);
  const classNames = matches.map((item) => item.name).filter(Boolean);
  let studentCount = 0;
  let known = matches.length > 0;
  for (const item of matches) {
    const count = classStudentCount(item);
    if (count == null) known = false;
    else studentCount += count;
  }
  return { classNames, studentCount: known ? studentCount : null };
}

function courseSectionProgressStatsForList(course) {
  const total = Number(course.sectionCount) || 0;
  const p = courseListProgress(course.id);
  const percent = p?.percent ?? 0;
  let completed = 0;
  if (total > 0) {
    if (isCourseListComplete(course)) completed = total;
    else completed = Math.min(total, Math.floor((percent / 100) * total));
  }
  return { total, completed, percent };
}

function courseProgressMarkupForList(course) {
  const { total, completed, percent } = courseSectionProgressStatsForList(course);
  const complete = isCourseListComplete(course);
  const label =
    total > 0 ? `${completed} of ${total} sections completed` : "No sections yet";
  return `
    <div class="course-progress ${complete ? "is-complete" : ""}">
      <div class="row course-progress-head">
        <span class="hint">${escapeHtml(label)}</span>
        <div class="course-progress-meta row">
          ${complete ? `<span class="badge status-completed">Completed</span>` : ""}
          <span class="course-progress-pct ${complete ? "is-complete" : ""}">${total > 0 ? `${percent}%` : "..."}</span>
        </div>
      </div>
      <div class="bar ${complete ? "is-complete" : ""}" aria-hidden="true"><span style="width:${total > 0 ? percent : 0}%"></span></div>
    </div>`;
}

function courseUsageMarkupForList(course) {
  const usage = courseClassUsageForList(course);
  const status = !usage.classNames.length
    ? `<p class="hint">Not assigned to a class yet</p>`
    : `<p class="course-usage-classes hint"><strong>Classes:</strong> ${escapeHtml(usage.classNames.join(", "))}</p>
       <p class="course-usage-students hint">${usage.studentCount == null ? "..." : usage.studentCount} students using this course</p>`;
  const chips = (state.classes || [])
    .map((classItem) => {
      const on = (course.classIds || []).some((id) => String(id) === String(classItem.id));
      const title = classItem.name || `Class ${classItem.id}`;
      return `<button type="button" class="course-class-chip${on ? " is-on" : ""}" data-assign-class="${escapeHtml(String(classItem.id))}" aria-pressed="${on ? "true" : "false"}">${escapeHtml(title)}</button>`;
    })
    .join("");
  const picker = chips
    ? `<div class="course-class-chips" role="group" aria-label="Assign to class">${chips}</div>`
    : `<p class="hint">No classes found for this teacher.</p>`;
  return `<div class="course-usage-meta course-assign">${status}${picker}</div>`;
}

async function persistCourseClassIds(course) {
  if (!course) return;
  if (course._classSaveFlight) {
    await course._classSaveFlight;
    return persistCourseClassIds(course);
  }
  const snapshot = [...(course.classIds || [])];
  course._classSaveFlight = (async () => {
    const data = await api(`/api/cms/courses/${course.id}`, {
      method: "PUT",
      body: { classIds: snapshot },
    });
    const saved = data.course?.classIds || snapshot;
    if (!classIdListEqual(course.classIds, snapshot)) return;
    course.classIds = saved;
    if (state.editingCourse && String(state.editingCourse.id) === String(course.id)) {
      state.editingCourse.classIds = saved;
    }
  })().finally(() => {
    course._classSaveFlight = null;
  });
  return course._classSaveFlight;
}

async function toggleCourseClassAssignment(courseId, classId) {
  const course = (state.courses || []).find((item) => String(item.id) === String(courseId));
  const normalized = normalizeClientClassId(classId);
  if (!course || normalized == null) return;
  const current = Array.isArray(course.classIds) ? course.classIds : [];
  const has = current.some((id) => String(id) === String(normalized));
  course.classIds = has
    ? current.filter((id) => String(id) !== String(normalized))
    : [...current, normalized];
  if (state.editingCourse && String(state.editingCourse.id) === String(course.id)) {
    state.editingCourse.classIds = course.classIds;
  }
  $("#cms-list-error").textContent = "";
  renderCourseList();
  try {
    await persistCourseClassIds(course);
  } catch (err) {
    $("#cms-list-error").textContent = err.message || "Could not assign this course to the class.";
    await enterCourseList();
  }
}

function renderCourseListCover(course) {
  const banner = courseBannerUrl(course);
  if (banner) return `<div class="cover"><img alt="" src="${escapeHtml(banner)}" /></div>`;
  return `<div class="cover alt"></div>`;
}

function renderCourseList() {
  const grid = $("#courses-grid");
  const tab = state.coursesTab === "completed" || state.coursesTab === "in_progress" ? state.coursesTab : "all";
  state.coursesTab = tab;
  document.querySelectorAll("#courses-tabs .courses-tab").forEach((btn) => {
    const active = btn.getAttribute("data-courses-tab") === tab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  const allCourses = state.courses || [];
  const filtered = allCourses.filter((c) => courseMatchesListTab(c, tab));
  const empty = !allCourses.length;
  const filteredEmpty = !empty && !filtered.length;

  if ($("#courses-empty")) $("#courses-empty").hidden = !empty;
  if ($("#courses-filter-empty")) $("#courses-filter-empty").hidden = !filteredEmpty;
  if (!grid) return;
  grid.hidden = empty || filteredEmpty;
  if (empty || filteredEmpty) {
    grid.innerHTML = "";
    return;
  }

  grid.innerHTML = filtered
    .map((course) => {
      const complete = isCourseListComplete(course);
      return `<article class="paper course-card${complete ? " is-completed" : ""}" data-id="${course.id}" tabindex="0">
        ${renderCourseListCover(course)}
        <div class="card-body">
          <div class="course-card-title-row row">
            <h2>${escapeHtml(course.name)}</h2>
            ${complete ? `<span class="course-complete-mark">Completed</span>` : ""}
          </div>
          <p class="hint">${escapeHtml(course.description || "")}</p>
          <div class="badges">
            ${course.communityListingId ? `<span class="badge">Shared</span>` : ""}
            ${course.sourceCommunityId ? `<span class="badge">From Community</span>` : ""}
          </div>
          ${courseProgressMarkupForList(course)}
          ${courseUsageMarkupForList(course)}
        </div>
      </article>`;
    })
    .join("");

  grid.querySelectorAll(".course-card").forEach((card) => {
    const courseId = Number(card.dataset.id);
    // Hovering or focusing a card is a strong hint it is about to be opened.
    card.addEventListener("pointerenter", () => prefetchCourse(courseId), { once: true });
    card.addEventListener("focus", () => prefetchCourse(courseId), { once: true });
    const open = async () => {
      if (card.classList.contains("is-opening")) return;
      card.classList.add("is-opening");
      card.setAttribute("aria-busy", "true");
      try {
        await openCourseEditor(courseId);
      } finally {
        card.classList.remove("is-opening");
        card.removeAttribute("aria-busy");
      }
    };
    card.addEventListener("click", (event) => {
      if (event.target.closest("[data-assign-class]")) return;
      open();
    });
    card.addEventListener("keydown", (e) => {
      if (e.target.closest("[data-assign-class]")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
    card.querySelectorAll("[data-assign-class]").forEach((chip) => {
      chip.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleCourseClassAssignment(card.dataset.id, chip.dataset.assignClass);
      });
    });
  });
  cmsMotion()?.playCmsListReveal?.(grid);
}

function isSeededEmptySection(section) {
  const title = String(section?.title || "").trim();
  const untitled = !title || /^section\s*\d+$/i.test(title);
  const noExercises = !(section.exercises || []).length;
  const noBanner = !String(section?.banner || "").trim();
  return untitled && noExercises && noBanner;
}

function stripSeededEmptySections(sections) {
  const list = Array.isArray(sections) ? sections : [];
  if (!list.length) return [];
  if (list.every(isSeededEmptySection)) return [];
  return list;
}

function cleanupSectionsAfterAiPublish(publishedSectionIndex) {
  const published = state.sections[publishedSectionIndex];
  if (!published) return;
  const publishedId = published.id;
  state.sections = state.sections.filter((section) => {
    if (publishedId != null && section.id === publishedId) return true;
    if (publishedId == null && section === published) return true;
    return !isSeededEmptySection(section);
  });
  state.sections = sortSectionsByOrder(state.sections);
  if (publishedId != null) {
    const nextIndex = state.sections.findIndex((section) => section.id === publishedId);
    if (nextIndex >= 0) state.editingSectionIndex = nextIndex;
  } else if (publishedSectionIndex < state.sections.length) {
    state.editingSectionIndex = publishedSectionIndex;
  }
}

// Course details fetched ahead of a click (hover / focus on a course card), so
// opening the editor usually does not wait on the network. Entries are used
// once and only while fresh, so the editor never opens on stale content.
const COURSE_PREFETCH_TTL_MS = 15_000;
const coursePrefetch = new Map();

function prefetchCourse(courseId) {
  const key = String(courseId);
  const entry = coursePrefetch.get(key);
  if (entry && Date.now() - entry.at < COURSE_PREFETCH_TTL_MS) return;
  const promise = api(`/api/cms/courses/${courseId}`);
  promise.catch(() => coursePrefetch.delete(key));
  coursePrefetch.set(key, { promise, at: Date.now() });
}

function takeCourseFetch(courseId) {
  const key = String(courseId);
  const entry = coursePrefetch.get(key);
  coursePrefetch.delete(key);
  if (entry && Date.now() - entry.at < COURSE_PREFETCH_TTL_MS) return entry.promise;
  return api(`/api/cms/courses/${courseId}`);
}

function clearCoursePrefetch() {
  coursePrefetch.clear();
}

async function openCourseEditor(courseId, options = {}) {
  state.cmsEditorMode = options.mode === "create" ? "create" : "edit";
  $("#cms-details-error").textContent = "";
  $("#cms-sections-error").textContent = "";
  $("#cms-exercises-error").textContent = "";
  $("#cms-details-status").textContent = "";
  $("#cms-sections-status").textContent = "";
  $("#cms-exercises-status").textContent = "";

  try {
    // Classes are loaded on Home and the course list; only fetch them here when
    // missing, and then alongside the course rather than before it.
    const [, data] = await Promise.all([
      state.classes?.length ? null : loadClasses(),
      takeCourseFetch(courseId),
    ]);
    state.editingCourse = data.course;
    state.editingSectionIndex = null;
    const loaded = sortSectionsByOrder(
      (data.sections || []).map((section) => ({
        ...section,
        exercises: (section.exercises || []).map((exercise) => ({ ...exercise })),
      }))
    );
    state.sections = stripSeededEmptySections(loaded);
    state.sections.forEach((section, index) => {
      if (isPlaceholderSectionTitle(section.title) && summarizeSectionContent(section)) {
        maybeAutoFillSectionTitle(index, null, { markDirty: false });
      }
    });
    if (loaded.length && !state.sections.length) {
      api(`/api/cms/courses/${courseId}/sections`, {
        method: "PUT",
        body: { sections: [] },
      }).catch(() => {});
    }
    populateDetailsForm();
    renderAssignedClasses();
    closeSectionExercises({ reRender: false });
    renderSectionEditors();
    resetBatchAiPanel();
    showCmsScreen("edit");
    switchTab("details");
    clearCmsDirty();
    updateCmsAutosaveStatus();
    maybeStartCmsTour();
  } catch (err) {
    $("#cms-list-error").textContent = err.message;
  }
}

async function createNewCourse() {
  try {
    const data = await api("/api/cms/courses", {
      method: "POST",
      body: { name: "New course", description: "", banner: "" },
    });
    await enterCourseList();
    await openCourseEditor(data.course.id, { mode: "create" });
  } catch (err) {
    $("#cms-list-error").textContent = err.message;
  }
}

function populateDetailsForm() {
  const c = state.editingCourse;
  if (!c) return;
  const nameInput = $("#course-name");
  const rawName = c.name || "";
  const untitled = !rawName.trim() || rawName.trim() === "New course";
  nameInput.value = state.cmsEditorMode === "create" && untitled ? "" : rawName;
  nameInput.placeholder = cmsT("cms.details.nameExample");
  $("#course-description").value = c.description || "";
  $("#course-banner").value = c.banner || "";
  $("#course-level") && ($("#course-level").value = c.level || "");
  $("#course-minutes") && ($("#course-minutes").value = c.estimatedMinutes || "");
  $("#course-objectives") &&
    ($("#course-objectives").value = (c.objectives || []).join("\n"));
  $("#course-author-notes") && ($("#course-author-notes").value = c.authorNotes || "");
  $("#course-start") && ($("#course-start").value = c.plannedStart || "");
  $("#course-end") && ($("#course-end").value = c.plannedEnd || "");
  $("#cms-banner-status").textContent = "";
  updateBannerPreview(c.banner || "");
  if ($("#course-banner-file")) $("#course-banner-file").value = "";
  syncCommunityShareUi();
  syncCourseEditorChrome();
}

function getActiveTabId() {
  return document.querySelector("#screen-cms-edit .tab.active, .cms-tab.active")?.dataset.tab || "details";
}

function sortSectionsByOrder(sections) {
  return [...(sections || [])]
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((section, index) => ({ ...section, order: index + 1 }));
}

function findSectionFromCard(sectionCard) {
  const idRaw = sectionCard.dataset.sectionId;
  if (idRaw != null) {
    const byId = state.sections.find((section) => String(section.id) === idRaw);
    if (byId) return byId;
  }
  const idx = Number(sectionCard.dataset.sectionIndex);
  return Number.isFinite(idx) ? state.sections[idx] : null;
}

function syncSectionsMetadataFromDom() {
  const container = $("#cms-section-list");
  if (!container?.children.length) return;

  const updated = [];
  container.querySelectorAll(".cms-section-card").forEach((sectionCard) => {
    const section = findSectionFromCard(sectionCard);
    if (!section) return;

    const idRaw = sectionCard.dataset.sectionId;
    updated.push({
      ...section,
      id: idRaw != null ? Number(idRaw) : section.id,
      title: sectionCard.querySelector(".cms-section-title")?.value.trim() || section.title || "",
      banner: sectionCard.querySelector(".cms-section-banner-value")?.value.trim() || "",
      introVideoUrl: sectionCard.querySelector(".cms-section-intro-url")?.value.trim() || "",
      order: Number(sectionCard.querySelector(".cms-section-order")?.value) || section.order || 1,
      exercises: section.exercises || [],
    });
  });

  state.sections = sortSectionsByOrder(updated);
}

function applySectionOrderFromDom() {
  syncSectionsMetadataFromDom();
  renderSectionEditors();
}

function exerciseSubTitleForType(type) {
  return exerciseTypeShortLabel(type);
}

function exerciseTypeShortLabel(type) {
  if (type === "video") return cmsT("cms.type.video");
  if (type === "slides") return cmsT("cms.type.slides");
  if (type === "buzzin") return cmsT("cms.type.buzzin");
  if (type === "openanswer") return cmsT("cms.type.openanswer");
  if (type === "fastmcquiz") return cmsT("cms.type.fastmcquiz");
  if (type === "autoclass") return cmsT("cms.type.autoclass");
  return cmsT("cms.type.mcquiz");
}

function ensureSingleCorrectOption(options) {
  if (!Array.isArray(options) || !options.length) return [];
  const firstCorrectIdx = options.findIndex((o) => o.isCorrect);
  const correctIdx = firstCorrectIdx >= 0 ? firstCorrectIdx : 0;
  return options.map((o, i) => ({ ...o, isCorrect: i === correctIdx }));
}

function collectExerciseFromCard(card) {
  const typeSelect = card.querySelector(".cms-exercise-type-select");
  const type = typeSelect?.value || card.dataset.type || "mcquiz";
  card.dataset.type = type;
  const body = card.querySelector(".cms-exercise-body");
  const items = body?._collectItems ? body._collectItems() : [];
  const exerciseIdRaw = card.dataset.exerciseId;
  const order = Number(card.querySelector(".cms-exercise-order")?.value) || 1;

  return {
    id: exerciseIdRaw != null ? Number(exerciseIdRaw) : undefined,
    type,
    title: card.querySelector('[data-field="title"]')?.value.trim() || "Untitled",
    subTitle: card.querySelector('[data-field="subTitle"]')?.value.trim() || "",
    order,
    items,
    ...(body?._collectMeta ? body._collectMeta() : {}),
  };
}

function syncExercisesFromDom() {
  const sectionIndex = state.editingSectionIndex;
  if (sectionIndex == null) return;

  const container = $("#cms-exercise-list");
  if (!container) return;

  const section = state.sections[sectionIndex];
  if (!section) return;

  const exercises = [];
  container.querySelectorAll(".cms-exercise-card").forEach((card) => {
    exercises.push(collectExerciseFromCard(card));
  });

  section.exercises = exercises
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((exercise, exerciseIndex) => ({
      ...exercise,
      order: exerciseIndex + 1,
    }));
  updateExercisesViewDurationEstimate();
}

function syncExercisesFromDomIfRendered() {
  const container = $("#cms-exercise-list");
  if (!container?.querySelector(".cms-exercise-card")) return false;
  syncExercisesFromDom();
  return true;
}

function syncSectionsFromDom() {
  if (state.editingSectionIndex != null) {
    syncExercisesFromDomIfRendered();
  } else {
    syncSectionsMetadataFromDom();
  }
}

function syncAllFromDom() {
  if (getActiveTabId() === "sections") syncSectionsFromDom();
}

function isExercisesSubpageOpen() {
  return state.editingSectionIndex != null || state.aiCourseWorkspace;
}

function syncPlaylistScreenChrome() {
  const view = $("#cms-exercises-view");
  const open = Boolean(view && !view.hidden);
  document.getElementById("screen-cms-edit")?.classList.toggle("is-playlist-open", open);
  document.getElementById("cms-tab-sections")?.classList.toggle("is-exercises-open", open);
  if (open) {
    document.getElementById("cms-tab-sections")?.classList.add("active");
    document.getElementById("cms-tab-details")?.classList.remove("active");
  }
}

const AI_TEMPLATES = {
  vocab: { types: { mcquiz: 4 }, difficulty: "easy" },
  reading: { types: { mcquiz: 3, buzzin: 1 }, difficulty: "medium" },
  speaking: { types: { fastmcquiz: 1, buzzin: 3 }, difficulty: "medium" },
  mixed: { types: { mcquiz: 2, fastmcquiz: 1, buzzin: 1 }, difficulty: "medium" },
  video: { types: { mcquiz: 2, video: 1 }, difficulty: "medium" },
  slides: { types: { slides: 5, mcquiz: 3 }, difficulty: "medium" },
};

// Course mode only: each section gets its own mix, picked from what its
// material looks like (the server suggests it), and the teacher can override it.
const AI_AUTO_TEMPLATE = "auto";

function isAiAutoFormat() {
  return state.aiCourseMode && state.aiTemplate === AI_AUTO_TEMPLATE;
}

function sameAiTypeCounts(a, b) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  return [...keys].every((key) => (Number(a?.[key]) || 0) === (Number(b?.[key]) || 0));
}

// What a plan card's mix is right now: the teacher's pick if any, else the suggestion.
function aiPlanSectionTypes(section) {
  const own = section?.types || {};
  return Object.keys(own).length ? { ...own } : { ...(section?.suggestedTypes || {}) };
}

function aiTemplateName(id) {
  return cmsT(`cms.ai.tpl.${id}`);
}

function aiPlanSectionFormatChoice(types, suggested) {
  if (sameAiTypeCounts(types, suggested)) return AI_AUTO_TEMPLATE;
  const preset = Object.keys(AI_TEMPLATES).find((id) => sameAiTypeCounts(AI_TEMPLATES[id].types, types));
  return preset || "keep";
}

const AI_CUSTOM_TEMPLATE_COUNTS = { mcquiz: 2, fastmcquiz: 1, buzzin: 1, openanswer: 0, slides: 0, video: 0 };

const AI_CUSTOM_TYPE_KEYS = ["mcquiz", "fastmcquiz", "buzzin", "openanswer", "slides", "video"];

// Buzz In and Everyone Answers items are the same shape: a spoken prompt and an expected answer.
function isTopicExerciseType(type) {
  return type === "buzzin" || type === "openanswer";
}

function syncCustomTypeCountInputs(prefix = "cms-ai") {
  for (const key of AI_CUSTOM_TYPE_KEYS) {
    const checked = !!$(`#${prefix}-type-${key}`)?.checked;
    const countEl = $(`#${prefix}-count-${key}`);
    const row = countEl?.closest(".cms-ai-type-row");
    if (countEl) countEl.disabled = !checked;
    if (row) row.classList.toggle("is-disabled", !checked);
  }
  syncAiTemplateCards();
  if (prefix === "cms-ai") syncAiTypeMoveButtons();
}

function aiTypeOrderRows() {
  return [...document.querySelectorAll("#cms-ai-custom-settings .cms-ai-type-row[data-type]")];
}

// Custom mix chip order (left to right) decides where each type sits in a section.
function getAiTypeOrder() {
  const order = aiTypeOrderRows().map((row) => row.dataset.type);
  return order.length ? order : [...AI_CUSTOM_TYPE_KEYS];
}

// Teach first, then check: slides lead unless the teacher set their own order.
function orderSlidesFirst(exercises) {
  if (state.aiTemplate === "custom") return exercises;
  return [...exercises].sort((a, b) => Number(b?.type === "slides") - Number(a?.type === "slides"));
}

function sortExercisesByAiTypeOrder(exercises) {
  if (state.aiTemplate !== "custom") return exercises;
  const order = getAiTypeOrder();
  const rank = (type) => {
    const index = order.indexOf(type);
    return index === -1 ? order.length : index;
  };
  return exercises
    .map((exercise, index) => ({ exercise, index }))
    .sort((a, b) => rank(a.exercise?.type) - rank(b.exercise?.type) || a.index - b.index)
    .map(({ exercise }) => exercise);
}

function aiMixItemPhrase(type, count) {
  const name = cmsT(`cms.type.${type}`);
  const key = type === "slides" ? "cms.ai.mixSlides" : "cms.ai.mixItem";
  return cmsT(key, { n: count, name });
}

function syncAiTypeSummary() {
  const el = $("#cms-ai-type-summary");
  if (!el) return;
  const parts = [];
  for (const row of aiTypeOrderRows()) {
    if (!row.querySelector('input[type="checkbox"]')?.checked) continue;
    const count = Math.max(1, Math.min(10, Number(row.querySelector(".cms-ai-type-count")?.value) || 1));
    parts.push(aiMixItemPhrase(row.dataset.type, count));
  }
  el.textContent = parts.length
    ? cmsT("cms.ai.mixSummary", { list: parts.join(" → ") })
    : cmsT("cms.ai.mixEmpty");
}

function syncAiTypeMoveButtons() {
  const rows = aiTypeOrderRows();
  rows.forEach((row, index) => {
    const earlier = row.querySelector('[data-move="-1"]');
    const later = row.querySelector('[data-move="1"]');
    if (earlier) earlier.disabled = index === 0;
    if (later) later.disabled = index === rows.length - 1;
    const pos = row.querySelector(".cms-ai-type-pos");
    if (pos) pos.textContent = String(index + 1);
    const checked = !!row.querySelector('input[type="checkbox"]')?.checked;
    const input = row.querySelector(".cms-ai-type-count");
    const fewer = row.querySelector('[data-step="-1"]');
    const more = row.querySelector('[data-step="1"]');
    if (input && fewer && more) {
      const value = Number(input.value) || 1;
      const min = Number(input.min) || 1;
      const max = Number(input.max) || 10;
      fewer.disabled = !checked || value <= min;
      more.disabled = !checked || value >= max;
    }
  });
  syncAiTypeSummary();
}

function moveAiTypeRow(row, delta) {
  const rows = aiTypeOrderRows();
  const index = rows.indexOf(row);
  const target = rows[index + delta];
  if (index === -1 || !target) return false;
  if (delta < 0) target.before(row);
  else target.after(row);
  syncAiTypeMoveButtons();
  return true;
}

function aiTemplateTypeCounts(templateId) {
  if (templateId === "custom") {
    if (state.aiTemplate === "custom") return getAiTypeCounts("cms-ai");
    return { ...AI_CUSTOM_TEMPLATE_COUNTS };
  }
  const preset = AI_TEMPLATES[templateId];
  if (!preset) return {};
  return AI_CUSTOM_TYPE_KEYS.reduce((counts, key) => {
    counts[key] = preset.types[key] || 0;
    return counts;
  }, {});
}

// The same per-question and per-exercise timings as the section estimate shown
// after generating (exercise-utils.js), so a template promises what the section
// then shows. A count is questions (or prompts) of that type, not exercises.
function estimateAiTemplateMinutes(counts) {
  const questions = (n) => Array.from({ length: n }, () => ({ title: "q", options: [{ text: "a" }, { text: "b" }] }));
  const exercises = [];
  for (const key of AI_CUSTOM_TYPE_KEYS) {
    const n = counts[key] || 0;
    if (!n) continue;
    if (isTopicExerciseType(key)) exercises.push({ type: key, items: Array.from({ length: n }, () => ({ topic: "t" })) });
    else if (key === "video") for (let i = 0; i < n; i += 1) exercises.push({ type: "video", items: [{}] });
    else if (key === "slides") {
      exercises.push({ type: "slides", items: Array.from({ length: n }, () => ({ title: "s", bullets: ["a"] })) });
    }
    else exercises.push({ type: key, items: questions(n) });
  }
  return Math.max(1, Math.round(estimateSectionDurationSeconds(exercises) / 60));
}

function aiTemplateChipLabels(counts) {
  const names = {
    mcquiz: "MC Quiz",
    fastmcquiz: "Lightning round",
    buzzin: "Buzz in Question",
    openanswer: cmsT("cms.type.openanswer"),
    video: "Video",
    slides: cmsT("cms.type.slides"),
  };
  return AI_CUSTOM_TYPE_KEYS.filter((key) => (counts[key] || 0) > 0).map(
    (key) => `${names[key]} ${counts[key]}`
  );
}

function syncAiTemplateCards() {
  document.querySelectorAll(".cms-ai-template").forEach((btn) => {
    const templateId = btn.dataset.template;
    if (!templateId) return;
    const counts = aiTemplateTypeCounts(templateId);
    const chips = btn.querySelector(".cms-ai-template-chips");
    const meta = btn.querySelector(".cms-ai-template-meta");
    if (chips) {
      chips.innerHTML = aiTemplateChipLabels(counts)
        .map((label) => `<span class="chip">${escapeHtml(label)}</span>`)
        .join("");
      chips.removeAttribute("aria-hidden");
    }
    if (meta) {
      const questions = (counts.mcquiz || 0) + (counts.fastmcquiz || 0) + (counts.buzzin || 0) + (counts.openanswer || 0);
      const parts = [];
      if (questions) parts.push(cmsT("cms.ai.templateQuestionCount", { n: questions }));
      if (counts.slides) parts.push(cmsT("cms.ai.templateSlidesCount", { n: counts.slides }));
      if (counts.video) parts.push(cmsT("cms.ai.templateVideoCount", { n: counts.video }));
      parts.push(cmsT("cms.ai.templateEstTime", { n: estimateAiTemplateMinutes(counts) }));
      meta.textContent = parts.join(" · ");
      meta.removeAttribute("aria-hidden");
    }
  });
}

function aiWantsVideo(prefix = "cms-ai") {
  if (prefix === "cms-ai" && state.aiTemplate === "video") return true;
  return getAiTypeCounts(prefix).video > 0;
}

function aiLlmTypeCounts(prefix = "cms-ai") {
  const types = { ...getAiTypeCounts(prefix) };
  delete types.video;
  return types;
}

function isAiVideoOnly(prefix = "cms-ai") {
  return aiWantsVideo(prefix) && !Object.keys(aiLlmTypeCounts(prefix)).length;
}

function syncAiWizardCopy() {
  const formatIntro = $("#cms-ai-format-intro");
  if (formatIntro) {
    formatIntro.textContent = state.aiCourseMode
      ? cmsT("cms.ai.formatIntroCourse")
      : cmsT("cms.ai.formatIntro");
  }

  const materialIntro = $("#cms-ai-material-intro");
  if (materialIntro) {
    materialIntro.hidden = false;
    materialIntro.textContent = state.aiCourseMode
      ? cmsT("cms.ai.materialIntroCourse")
      : cmsT("cms.ai.materialIntro");
  }

  const planIntro = $("#cms-ai-plan-intro");
  if (planIntro) {
    planIntro.hidden = false;
    planIntro.textContent = cmsT("cms.ai.planIntroLive");
  }

  const reviewIntro = $("#cms-ai-review-intro");
  if (reviewIntro) {
    reviewIntro.textContent = state.aiCourseMode
      ? cmsT("cms.ai.reviewIntroCourse")
      : cmsT("cms.ai.reviewIntro");
  }

  const publishIntro = $("#cms-ai-publish-intro");
  if (publishIntro) {
    publishIntro.hidden = false;
    publishIntro.textContent = state.aiCourseMode
      ? cmsT("cms.ai.publishIntroCourse")
      : cmsT("cms.ai.publishIntroSection");
  }

  const publishLabel = $("#cms-ai-publish-label");
  if (publishLabel) {
    publishLabel.textContent = state.aiCourseMode ? cmsT("cms.ai.publishCourse") : cmsT("cms.ai.publishSection");
  }
  syncAiCourseModeUi();
}

function resetAiGeneratePanel({ openChooser = true, keepCourseDetails = false } = {}) {
  state.aiMaterialText = "";
  state.aiMaterialAssets = [];
  state.aiDraftExercises = [];
  state.aiWizardStep = 1;
  state.aiWizardMaxStep = 1;
  state.aiWizardBusy = false;
  state.aiWizardActive = false;
  state.aiPlanGenerateArmed = false;
  state.aiTemplate = "vocab";
  state.aiCourseMode = false;
  state.aiCoursePlan = null;
  state.aiCourseResults = [];
  state.aiCourseFailed = [];
  state.aiGenSummary = null;
  state.aiPublishStagedCount = 0;
  resetAiReviewAgent();
  const preview = $("#cms-ai-material-preview");
  if (preview) {
    preview.value = "";
    preview.hidden = true;
  }
  if ($("#cms-ai-paste")) $("#cms-ai-paste").value = "";
  if ($("#cms-ai-instructions")) $("#cms-ai-instructions").value = "";
  if ($("#cms-ai-video-url")) $("#cms-ai-video-url").value = "";
  $("#cms-ai-extract-status") && ($("#cms-ai-extract-status").textContent = "");
  $("#cms-ai-generate-status") && ($("#cms-ai-generate-status").textContent = "");
  resetAiGenProgress();
  if (!keepCourseDetails) cancelCourseDetails();
  $("#cms-ai-error") && ($("#cms-ai-error").textContent = "");
  $("#cms-ai-preview") && ($("#cms-ai-preview").innerHTML = "");
  $("#cms-ai-plan-list") && ($("#cms-ai-plan-list").innerHTML = "");
  $("#cms-ai-plan-meta") && ($("#cms-ai-plan-meta").innerHTML = "");
  const videoLog = $("#cms-ai-video-log");
  if (videoLog) {
    videoLog.textContent = "";
    videoLog.hidden = true;
  }
  const fileInput = $("#cms-ai-file");
  if (fileInput) fileInput.value = "";
  clearAiSelectedFiles();
  renderAiFileList();
  syncAiFileNameLabel();
  applyAiTemplate("vocab");
  syncAiSpeakLangSelect();
  showAiGenSummary(null);
  const planConfirm = $("#cms-ai-plan-confirm");
  if (planConfirm) planConfirm.textContent = "";
  disarmAiPlanGenerate();
  placeAiFormatExtras();
  const wizard = $("#cms-ai-wizard");
  if (wizard) wizard.hidden = true;
  $("#cms-exercises-view")?.classList.remove("is-ai-wizard-active");
  if (openChooser) showAiEntryChooser();
  else syncAiIdleUi();
  syncAiMaterialState();
  renderMaterialAssetLibrary();
}

function mergeAiMaterialAssets(incoming) {
  const list = Array.isArray(incoming) ? incoming : [];
  if (!list.length) return;
  const byId = new Map((state.aiMaterialAssets || []).map((asset) => [asset.id, asset]));
  for (const asset of list) {
    if (asset?.id && asset?.url) byId.set(asset.id, asset);
  }
  state.aiMaterialAssets = Array.from(byId.values());
}

function renderMaterialAssetLibrary() {
  const materialEl = $("#cms-ai-material-assets");
  const reviewEl = $("#cms-ai-review-assets");
  const assets = state.aiMaterialAssets || [];
  const markup =
    assets.length === 0
      ? ""
      : `
    <div class="cms-ai-asset-library">
      <div class="cms-ai-asset-library-head">
        <h4 class="cms-ai-asset-library-title">Material images (${assets.length})</h4>
        <p class="hint cms-ai-asset-library-lead">Extracted from your uploads. Worksheet photos are auto-cropped into separate figures. Click a thumbnail to preview. Images attach to questions when the AI is at least 70% confident of a match. If a question still has no image, the AI may auto-generate one when it is at least 70% confident an illustration would help — otherwise leave blank and pick manually.</p>
      </div>
      <div class="cms-ai-asset-grid" role="list">
        ${assets
          .map(
            (asset) => `
          <button type="button" class="cms-ai-asset-thumb" role="listitem" data-asset-id="${escapeHtml(asset.id)}" data-asset-url="${escapeHtml(asset.url)}" data-asset-label="${escapeHtml(asset.label || asset.id)}" title="${escapeHtml(asset.label || asset.id)}">
            <img src="${escapeHtml(asset.url)}" alt="" loading="lazy" />
            <span class="cms-ai-asset-thumb-label">${escapeHtml(asset.label || asset.id)}</span>
          </button>`
          )
          .join("")}
      </div>
    </div>`;

  if (materialEl) {
    materialEl.innerHTML = markup;
    materialEl.hidden = !assets.length;
  }
  if (reviewEl) {
    reviewEl.innerHTML = markup;
    reviewEl.hidden = !assets.length;
  }
}

function attachMaterialAssetToQuestionBlock(block, url) {
  if (!block || !url) return;
  const valueInput = block.querySelector(".cms-ai-q-image-value");
  if (valueInput) valueInput.value = url;
  updateQuestionImagePreview(block, url, "cms-ai-q");
  const statusEl = block.querySelector(".cms-ai-q-image-status");
  if (statusEl) statusEl.textContent = "Image attached from material library.";
}

function openMaterialAssetPreview({ url, label, attachTarget = null, variant = "" } = {}) {
  const overlay = $("#cms-asset-preview");
  const img = $("#cms-asset-preview-img");
  const title = $("#cms-asset-preview-title");
  const attachBtn = $("#btn-cms-asset-preview-attach");
  if (!overlay || !img || !title) return;

  img.src = url || "";
  img.alt = label || "Material image preview";
  title.textContent = label || "Material image";
  overlay.hidden = false;
  overlay.classList.toggle("cms-asset-preview--island", variant === "island");
  img.classList.toggle("cms-asset-preview-img--island", variant === "island");
  document.body.classList.add("cms-asset-preview-open");
  state.materialAssetPreviewTarget = attachTarget || null;
  if (attachBtn) attachBtn.hidden = !attachTarget;
  $("#btn-cms-asset-preview-close")?.focus();
}

function openSectionPathTilePreview(sectionCard) {
  if (!sectionCard) return;
  const url =
    sectionCard.querySelector(".cms-section-banner-value")?.value.trim() ||
    sectionCard.querySelector(".cms-section-banner-img")?.getAttribute("src")?.trim() ||
    "";
  if (!url) return;
  const title = sectionCard.querySelector(".cms-section-title")?.value.trim() || "";
  openMaterialAssetPreview({
    url,
    label: title ? `${cmsT("cms.sections.pathTile")} · ${title}` : cmsT("cms.sections.previewTileTitle"),
    variant: "island",
  });
}

function openQuestionImagePreview(block, prefix = "cms-q") {
  if (!block) return;
  const url =
    block.querySelector(`.${prefix}-image-value`)?.value.trim() ||
    block.querySelector(`.${prefix}-image-img`)?.getAttribute("src")?.trim() ||
    "";
  if (!url) return;
  const title =
    block.querySelector('[data-field="title"]')?.value.trim() ||
    block.querySelector(".cms-q-text")?.value.trim() ||
    block.querySelector('[data-field="topic"]')?.value.trim() ||
    "";
  openMaterialAssetPreview({
    url,
    label: title ? `Question image · ${title}` : "Question image",
  });
}

let slidesPreviewPlayer = null;
let slidesPreviewOpener = null;

function openSlidesPreview(exercise, opener = null) {
  const overlay = $("#cms-slides-preview");
  const stage = $("#cms-slides-preview-stage");
  if (!overlay || !stage || typeof LangoSlidesPlayer === "undefined") return;
  closeSlidesPreview();
  $("#cms-slides-preview-title").textContent = exercise.title || cmsT("cms.type.slides");
  overlay.hidden = false;
  document.body.classList.add("cms-asset-preview-open");
  slidesPreviewOpener = opener;
  slidesPreviewPlayer = LangoSlidesPlayer.mount(stage, exercise, {});
  $("#btn-cms-slides-preview-close")?.focus();
}

function closeSlidesPreview() {
  slidesPreviewPlayer?.destroy();
  slidesPreviewPlayer = null;
  const overlay = $("#cms-slides-preview");
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  document.body.classList.remove("cms-asset-preview-open");
  slidesPreviewOpener?.focus?.();
  slidesPreviewOpener = null;
}

function closeMaterialAssetPreview() {
  const overlay = $("#cms-asset-preview");
  const img = $("#cms-asset-preview-img");
  if (!overlay) return;
  overlay.hidden = true;
  overlay.classList.remove("cms-asset-preview--island");
  document.body.classList.remove("cms-asset-preview-open");
  state.materialAssetPreviewTarget = null;
  $("#cms-asset-preview-img")?.classList.remove("cms-asset-preview-img--island");
  if (img) {
    img.removeAttribute("src");
    img.alt = "";
  }
}

function attachMaterialAssetFromPreview() {
  const target = state.materialAssetPreviewTarget;
  const url = $("#cms-asset-preview-img")?.getAttribute("src") || "";
  if (!target || !url) return;
  attachMaterialAssetToQuestionBlock(target, url);
  target.classList.remove("is-asset-pick-target");
  closeMaterialAssetPreview();
}

const IMAGE_REF_MIN_CONFIDENCE = 0.7;

function tokenizeMatchText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function labelMatchConfidence(questionText, label) {
  const labelWords = tokenizeMatchText(label);
  if (!labelWords.length) return 0;
  const textWords = new Set(tokenizeMatchText(questionText));
  const overlap = labelWords.filter((word) => textWords.has(word)).length;
  return overlap / labelWords.length;
}

function questionTextFromItem(item) {
  return String(item?.title || item?.topic || item?.question || "").trim();
}

function inferCatalogRefFromValue(value, byId) {
  const text = String(value || "").trim();
  if (!text) return null;
  if (byId.has(text)) return text;
  const fromUrl = text.match(/\/uploads\/material\/(mat-[A-Za-z0-9-]+)/i);
  if (fromUrl && byId.has(fromUrl[1])) return fromUrl[1];
  return null;
}

function parseImageRefConfidence(item) {
  const raw =
    item?.imageRefConfidence ??
    item?.imageConfidence ??
    item?.imageMatchConfidence ??
    item?.confidence;
  if (raw == null || raw === "") return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    const pct = trimmed.match(/^(\d+(?:\.\d+)?)\s*%$/);
    if (pct) {
      const value = Number(pct[1]);
      if (Number.isFinite(value)) return Math.max(0, Math.min(1, value / 100));
    }
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  const normalized = value > 1 ? value / 100 : value;
  return Math.max(0, Math.min(1, normalized));
}

function hasPendingImageMeta(item) {
  return Boolean(String(item?.imageRef || "").trim()) || parseImageRefConfidence(item) != null;
}

function resolveItemImageMatchClient(item, assets) {
  const list = Array.isArray(assets) ? assets : [];
  if (!list.length) return { image: null, method: "no-assets" };

  const byId = new Map(list.filter((asset) => asset?.id).map((asset) => [asset.id, asset]));
  const byUrl = new Map(list.filter((asset) => asset?.url).map((asset) => [asset.url, asset]));
  const catalogUrls = new Set(list.map((asset) => asset.url));
  const current = String(item?.image || item?.imageUrl || "").trim();
  let ref = String(item?.imageRef || "").trim();
  if (!ref) ref = inferCatalogRefFromValue(current, byId) || "";
  const aiConfidence = parseImageRefConfidence(item);
  const questionText = questionTextFromItem(item);
  const pendingMeta = hasPendingImageMeta(item);

  if (ref && byId.has(ref) && aiConfidence != null && aiConfidence >= IMAGE_REF_MIN_CONFIDENCE) {
    return { image: byId.get(ref).url, method: "ai-ref" };
  }

  if (pendingMeta && aiConfidence != null && aiConfidence < IMAGE_REF_MIN_CONFIDENCE) {
    return { image: null, method: "skipped-low-confidence" };
  }

  if (ref && byId.has(ref) && aiConfidence == null) {
    return { image: byId.get(ref).url, method: "ai-ref-implicit" };
  }

  if (current && catalogUrls.has(current) && aiConfidence != null && aiConfidence >= IMAGE_REF_MIN_CONFIDENCE) {
    return { image: current, method: "ai-catalog-url" };
  }

  if (current && catalogUrls.has(current)) {
    const asset = byUrl.get(current);
    if (asset && questionText) {
      const score = labelMatchConfidence(questionText, asset.label || asset.description || "");
      if (score >= IMAGE_REF_MIN_CONFIDENCE) {
        return { image: current, method: "url-label-match" };
      }
    }
  }

  if (questionText) {
    let best = null;
    for (const asset of list) {
      const score = labelMatchConfidence(questionText, asset.label || asset.description || "");
      if (!best || score > best.score) best = { asset, score };
    }
    if (best && best.score >= IMAGE_REF_MIN_CONFIDENCE) {
      return { image: best.asset.url, method: "label-match" };
    }
  }

  if (current && catalogUrls.has(current) && !pendingMeta) {
    return { image: current, method: "kept-ai-catalog-url" };
  }

  if (current && catalogUrls.has(current) && pendingMeta) {
    return { image: null, method: "cleared-catalog-url" };
  }

  return { image: current || null, method: current ? "kept-non-catalog" : "blank" };
}

function stripImageRefMeta(item) {
  const next = { ...item };
  delete next.imageRef;
  delete next.imageRefConfidence;
  delete next.imageConfidence;
  delete next.imageMatchConfidence;
  return next;
}

function autoApplyMaterialImagesToExercises(exercises, assets) {
  const list = (Array.isArray(assets) ? assets : []).filter((asset) => asset?.url);
  if (!list.length) return exercises;
  let attached = 0;
  let cleared = 0;
  let labelMatched = 0;

  const nextExercises = (Array.isArray(exercises) ? exercises : []).map((exercise) => {
    if (exercise?.type === "video") return exercise;
    return {
      ...exercise,
      items: (exercise.items || []).map((item) => {
        const match = resolveItemImageMatchClient(item, list);
        if (
          match.method === "ai-ref" ||
          match.method === "ai-ref-implicit" ||
          match.method === "ai-catalog-url" ||
          match.method === "url-label-match" ||
          match.method === "kept-ai-catalog-url"
        ) {
          attached += 1;
        }
        if (match.method === "label-match") {
          attached += 1;
          labelMatched += 1;
        }
        if (match.method === "cleared-catalog-url") cleared += 1;
        return { ...stripImageRefMeta(item), image: match.image };
      }),
    };
  });


  return nextExercises;
}

function autoApplyMaterialImagesToDraft() {
  if (!state.aiMaterialAssets?.length || !state.aiDraftExercises?.length) {
    return 0;
  }
  const before = state.aiDraftExercises.reduce(
    (count, exercise) => count + (exercise.items || []).filter((item) => item?.image).length,
    0
  );
  state.aiDraftExercises = autoApplyMaterialImagesToExercises(
    state.aiDraftExercises,
    state.aiMaterialAssets
  );
  const after = state.aiDraftExercises.reduce(
    (count, exercise) => count + (exercise.items || []).filter((item) => item?.image).length,
    0
  );
  return after - before;
}

function applyAiTemplate(templateId) {
  const id = AI_TEMPLATES[templateId]
    ? templateId
    : templateId === "custom" || templateId === AI_AUTO_TEMPLATE
      ? templateId
      : "vocab";
  state.aiTemplate = id;
  document.querySelectorAll(".cms-ai-template").forEach((btn) => {
    btn.classList.toggle("is-selected", btn.dataset.template === id);
  });
  const custom = $("#cms-ai-custom-settings");
  if (custom) custom.hidden = id !== "custom";

  const preset = AI_TEMPLATES[id];
  if (!preset) {
    syncCustomTypeCountInputs();
    syncAiWizardCopy();
    syncAiPlanFormatSelect();
    syncAiPlanCardFormatLabels();
    disarmAiPlanGenerate();
    syncAiPlanGenerateUi();
    syncAiTemplateCards();
    return;
  }
  for (const key of AI_CUSTOM_TYPE_KEYS) {
    const typeEl = $(`#cms-ai-type-${key}`);
    const countEl = $(`#cms-ai-count-${key}`);
    if (typeEl) typeEl.checked = (preset.types[key] || 0) > 0;
    if (countEl) countEl.value = String(preset.types[key] || (key === "video" ? 1 : key === "slides" ? 5 : 3));
  }
  if ($("#cms-ai-difficulty")) $("#cms-ai-difficulty").value = preset.difficulty;
  syncCustomTypeCountInputs();
  syncAiWizardCopy();
  syncAiPlanFormatSelect();
  syncAiPlanCardFormatLabels();
  disarmAiPlanGenerate();
  syncAiPlanGenerateUi();
  syncAiTemplateCards();
}

function hasAiPreviewReady() {
  return (state.aiDraftExercises || []).some((exercise) => (exercise.items || []).length > 0);
}

function cloneAiDraft(exercises) {
  try {
    return JSON.parse(JSON.stringify(exercises || []));
  } catch {
    return [];
  }
}

const AI_CONVERT_VERB_PATTERN =
  "(?:make|convert|change|turn|replace|swap|rewrite|switch)";
const AI_TARGET_TYPE_PATTERN =
  "(lightning(?:\\s*round)?|fast\\s*mc(?:\\s*quiz)?|fastmcquiz|mc\\s*quiz|mcquiz|buzz\\s*in(?:\\s+question)?|buzzin|everyone\\s*answers?|open\\s*answer|openanswer)";
const AI_TARGET_CONNECTOR_PATTERN = "(?:to|into|with|as|for)";

function resolveAiQuestionTargetType(typeRaw) {
  const normalized = String(typeRaw || "").toLowerCase().replace(/\s+/g, "");
  if (normalized.includes("lightning") || normalized.includes("fast")) return "fastmcquiz";
  if (normalized.includes("buzz")) return "buzzin";
  if (normalized.includes("everyone") || normalized.includes("openanswer")) return "openanswer";
  return "mcquiz";
}

function parseAiRegenIntent(revision, contextQuestionNumber) {
  const text = String(revision || "").trim();
  const lower = text.toLowerCase();
  if (
    !/\b(?:regen(?:erate)?|redo|remake|try\s+again|another\s+one|new\s+one|fresh\s+one)\b/i.test(
      lower
    ) &&
    !/重新生成|再生成|重做/.test(text)
  ) {
    return null;
  }
  if (parseAiConvertIntent(text, contextQuestionNumber)) return null;
  const contextNumber =
    Number.isFinite(Number(contextQuestionNumber)) && Number(contextQuestionNumber) > 0
      ? Number(contextQuestionNumber)
      : null;
  const questionMatch = text.match(/question\s*(\d+)/i);
  const qMatch = text.match(/\bq\s*(\d+)\b/i);
  const cnMatch = text.match(/問題\s*(\d+)/);
  const questionNumber =
    (questionMatch && Math.max(1, Number.parseInt(questionMatch[1], 10) || 1)) ||
    (qMatch && Math.max(1, Number.parseInt(qMatch[1], 10) || 1)) ||
    (cnMatch && Math.max(1, Number.parseInt(cnMatch[1], 10) || 1)) ||
    contextNumber;
  return questionNumber ? { questionNumber } : null;
}

function invalidateAiReviewQuestionTtsByNumber(questionNumber) {
  const flatIndex = Number(questionNumber) - 1;
  if (!Number.isFinite(flatIndex) || flatIndex < 0) return;
  invalidateCmsQuestionTts(`flat:${flatIndex}`);
}

function parseAiConvertIntent(revision, contextQuestionNumber) {
  const text = String(revision || "").trim();
  const contextNumber =
    Number.isFinite(Number(contextQuestionNumber)) && Number(contextQuestionNumber) > 0
      ? Number(contextQuestionNumber)
      : null;

  const direct = text.match(
    new RegExp(
      `${AI_CONVERT_VERB_PATTERN}\\s+(?:the\\s+)?(?:q(?:uestion)?\\s*)?(\\d+)\\s+${AI_TARGET_CONNECTOR_PATTERN}\\s*(?:a\\s+|an\\s+)?(${AI_TARGET_TYPE_PATTERN})`,
      "i"
    )
  );
  if (direct) {
    return {
      questionNumber: Math.max(1, Number.parseInt(direct[1], 10) || 1),
      targetType: resolveAiQuestionTargetType(direct[2]),
    };
  }

  const referent = text.match(
    new RegExp(
      `${AI_CONVERT_VERB_PATTERN}\\s+(?:this|it)\\s+${AI_TARGET_CONNECTOR_PATTERN}\\s*(?:a\\s+|an\\s+)?(${AI_TARGET_TYPE_PATTERN})`,
      "i"
    )
  );
  const bare = text.match(
    new RegExp(
      `${AI_CONVERT_VERB_PATTERN}\\s+${AI_TARGET_CONNECTOR_PATTERN}\\s*(?:a\\s+|an\\s+)?(${AI_TARGET_TYPE_PATTERN})`,
      "i"
    )
  );
  const targetMatch = referent || bare;
  const questionNumber =
    (text.match(/question\s*(\d+)/i) &&
      Math.max(1, Number.parseInt(text.match(/question\s*(\d+)/i)[1], 10) || 1)) ||
    contextNumber;
  if (targetMatch && questionNumber) {
    return {
      questionNumber,
      targetType: resolveAiQuestionTargetType(targetMatch[1]),
    };
  }

  const looseType = text.match(new RegExp(`\\b(${AI_TARGET_TYPE_PATTERN})\\b`, "i"));
  if (
    looseType &&
    questionNumber &&
    new RegExp(`\\b${AI_CONVERT_VERB_PATTERN}\\b`, "i").test(text)
  ) {
    return {
      questionNumber,
      targetType: resolveAiQuestionTargetType(looseType[1]),
    };
  }

  return null;
}

function flattenDraftExercisesForReplace(exercises) {
  const flat = [];
  (exercises || []).forEach((exercise) => {
    if (!exercise || isSideCardExercise(exercise)) return;
    const meta = {
      title: exercise.title,
      subTitle: exercise.subTitle,
      _courseGroup: exercise._courseGroup,
      _courseKey: exercise._courseKey,
      _sectionTitle: exercise._sectionTitle,
    };
    (exercise.items || []).forEach((item) => {
      flat.push({
        type: exercise.type,
        item,
        included: exercise.included !== false,
        meta,
      });
    });
  });
  return flat;
}

function applyInPlaceQuestionReplacement(previousExercises, nextExercises, convertIntent) {
  if (!convertIntent) return nextExercises;
  const { questionNumber, targetType } = convertIntent;
  const targetIdx = questionNumber - 1;
  if (targetIdx < 0) return nextExercises;

  const quizPrevious = (previousExercises || []).filter((exercise) => !isSideCardExercise(exercise));
  const videos = (nextExercises || []).filter((exercise) => isSideCardExercise(exercise));
  const nextFlat = flattenDraftExercisesForReplace(nextExercises);
  if (!nextFlat.length || targetIdx >= nextFlat.length) return nextExercises;

  if (nextFlat[targetIdx]?.type === targetType) {
    let duplicateIdx = -1;
    for (let i = nextFlat.length - 1; i >= 0; i -= 1) {
      if (nextFlat[i].type === targetType && i !== targetIdx) {
        duplicateIdx = i;
        break;
      }
    }
    if (duplicateIdx < 0) return nextExercises;
    const deduped = nextFlat
      .filter((_, index) => index !== duplicateIdx)
      .map((entry) => ({
        ...entry,
        item: { ...(entry.item || {}) },
        meta: { ...(entry.meta || {}) },
      }));
    return [...rebuildAiDraftFromFlatQuestions(deduped, quizPrevious), ...videos];
  }

  let sourceIdx = -1;
  for (let i = nextFlat.length - 1; i >= 0; i -= 1) {
    if (nextFlat[i].type === targetType) {
      sourceIdx = i;
      break;
    }
  }
  if (sourceIdx < 0 || sourceIdx === targetIdx) return nextExercises;

  const replacement = {
    ...nextFlat[sourceIdx],
    item: { ...(nextFlat[sourceIdx].item || {}) },
    meta: { ...(nextFlat[sourceIdx].meta || {}) },
  };
  const withoutSource = nextFlat
    .filter((_, index) => index !== sourceIdx)
    .map((entry) => ({
      ...entry,
      item: { ...(entry.item || {}) },
      meta: { ...(entry.meta || {}) },
    }));
  withoutSource.splice(targetIdx, 0, replacement);

  return [...rebuildAiDraftFromFlatQuestions(withoutSource, quizPrevious), ...videos];
}

function getReviewFieldSelectionText(field) {
  if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return "";
  const start = field.selectionStart;
  const end = field.selectionEnd;
  if (start == null || end == null || start === end) return "";
  return String(field.value || "").slice(start, end).trim();
}

function parseQuestionNumberFromSelectionLabel(text) {
  const match = String(text || "").match(/question\s*(\d+)/i);
  if (!match) return null;
  const number = Number(match[1]);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function getOpenExerciseCard() {
  return document.querySelector("#cms-exercise-list .cms-exercise-card.is-open");
}

function resetAiReviewAgent() {
  resetGlobalAgentSession({ clearHistory: false });
}

function renderAiReviewAgent() {
  syncGlobalAgentUi();
}

function syncAiReviewAgentBusy() {
  syncGlobalAgentBusy();
}

async function applyAiReviewRevision(rawRequest) {
  return applyGlobalAgentMessage(rawRequest);
}

function undoAiReviewRevision() {
  undoGlobalAgentRevision();
}

function resetExerciseAgent() {
  resetGlobalAgentSession({ clearHistory: false });
}

function syncExerciseAgentPanel(show, card) {
  if (show && card) {
    openGlobalAgent();
    syncGlobalAgentUi();
    return;
  }
  if (!getOpenExerciseCard()) closeGlobalAgent();
}

async function applyExerciseAgentRevision(rawRequest) {
  return applyGlobalAgentMessage(rawRequest);
}

function undoExerciseAgentRevision() {
  undoGlobalAgentRevision();
}

function initAiReviewSelection() {}
function initExerciseAgentSelection() {}

function renderAiPreviewStep() {
  const drafts = state.aiDraftExercises || [];
  if (!drafts.length) {
    if (state.aiCourseMode && state.aiCourseResults?.length) {
      renderAiCoursePreview(state.aiCourseResults);
    } else {
      renderAiPreviewGrouped([]);
    }
    renderAiReviewAgent();
    renderMaterialAssetLibrary();
    return;
  }
  if (state.aiCourseMode && drafts.some((d) => d._courseKey != null || d._sectionTitle)) {
    const map = new Map();
    const keyOrder = [];
    drafts.forEach((exercise, index) => {
      const key = exercise._courseKey || String(exercise._courseGroup ?? index);
      if (!map.has(key)) {
        map.set(key, { key, title: exercise._sectionTitle || `Section ${keyOrder.length + 1}`, items: [] });
        keyOrder.push(key);
      }
      map.get(key).items.push({ exercise, index });
    });
    renderAiPreviewGrouped(keyOrder.map((key) => map.get(key)));
    renderAiReviewAgent();
    renderMaterialAssetLibrary();
    return;
  }
  renderAiPreviewGrouped([
    {
      key: "section",
      title: state.sections[state.editingSectionIndex]?.title?.trim() || "Generated exercises",
      items: drafts.map((exercise, index) => ({ exercise, index })),
    },
  ]);
  renderAiReviewAgent();
  renderMaterialAssetLibrary();
}

// Full-course drafts only need a separate "Publish" step when a section title is
// already in the course (the teacher then picks "make new" or "add to existing").
// Otherwise the Check step can save straight away, so the course flow has 3 steps.
function aiCourseHasTitleConflicts() {
  return (state.aiDraftExercises || []).some(
    (exercise) => exercise.included !== false && existingSectionIndexByTitle(exercise._sectionTitle) >= 0
  );
}

function aiCourseSavesFromCheckStep(step = state.aiWizardStep) {
  return state.aiCourseMode && step === 3 && !aiCourseHasTitleConflicts();
}

// A single section has nothing left to decide after review, so the button on
// that step saves. The old fourth step only swapped in the playlist editor.
function sectionReviewCanSave(step = state.aiWizardStep) {
  return !state.aiCourseMode && step === 3 && hasAiPreviewReady();
}

function setAiWizardStep(step) {
  if (state.aiWizardBusy && step !== state.aiWizardStep) return;
  const next = Math.max(1, Math.min(4, Number(step) || 1));
  const prev = state.aiWizardStep;
  if (prev === 4 && next !== 4 && !state.aiCourseMode) undoAiPublishStaging();
  if (prev === 3 && next !== 3) collectAiDraftFromDom();
  if (next !== 2) disarmAiPlanGenerate();
  state.aiWizardStep = next;
  state.aiWizardMaxStep = Math.max(state.aiWizardMaxStep || 1, next);
  document.querySelectorAll(".cms-ai-step").forEach((btn) => {
    const n = Number(btn.dataset.step);
    const isCurrent = n === next;
    const isDone = n < next;
    const isUpcoming = n > next;
    btn.classList.toggle("is-current", isCurrent);
    btn.classList.toggle("is-done", isDone);
    btn.classList.toggle("is-upcoming", isUpcoming);
    btn.disabled = n > state.aiWizardMaxStep;
    btn.setAttribute("aria-current", isCurrent ? "step" : "false");
    const numEl = btn.querySelector(".cms-ai-step-num");
    if (numEl) numEl.textContent = isDone ? "✓" : String(n);
  });
  document.querySelectorAll(".cms-ai-step").forEach((btn) => {
    if (Number(btn.dataset.step) !== 4) return;
    const wrap = btn.closest(".cms-ai-step-wrap") || btn;
    wrap.hidden = !(state.aiCourseMode && next === 4);
  });
  document.querySelector("#cms-ai-wizard .cms-ai-steps")?.classList.toggle("is-three-steps", !(state.aiCourseMode && next === 4));
  const kinds = aiActivePanelKinds(next);
  document.querySelectorAll("[data-step-kind]").forEach((panel) => {
    const active = kinds.includes(panel.dataset.stepKind);
    panel.hidden = !active;
    panel.classList.toggle("is-active", active);
  });
  const back = $("#btn-cms-ai-back");
  const nextBtn = $("#btn-cms-ai-next");
  const publish = $("#btn-cms-ai-publish");
  const previewReady = hasAiPreviewReady();
  if (back) back.hidden = next === 1;
  if (back) back.disabled = state.aiWizardBusy;
  const saveFromCheck = aiCourseSavesFromCheckStep(next);
  const saveFromReview = sectionReviewCanSave(next);
  if (publish) publish.hidden = !(next === 4 || saveFromCheck || saveFromReview);
  if (nextBtn) {
    nextBtn.hidden = next === 4 || saveFromCheck || saveFromReview;
    nextBtn.classList.remove("small");
    if (state.aiCourseMode) {
      if (next === 1) nextBtn.textContent = cmsT("cms.ai.nextBuildOutline");
      else if (next === 2) {
        nextBtn.hidden = !previewReady;
        nextBtn.textContent = cmsT("cms.ai.nextReview");
      } else if (next === 3) nextBtn.textContent = cmsT("wiz.next.looksGood");
      else nextBtn.textContent = cmsT("cms.ai.continue");
    } else if (next === 1) {
      nextBtn.textContent = cmsT("cms.ai.continue");
    } else if (next === 2) {
      nextBtn.textContent = previewReady ? cmsT("cms.ai.continue") : cmsT("cms.ai.nextGenerate");
    } else if (next === 3) {
      nextBtn.textContent = cmsT("cms.ai.nextPublish");
    } else {
      nextBtn.textContent = cmsT("cms.ai.continue");
    }
  }
  const summary = $("#cms-ai-wizard-summary");
  if (summary) summary.hidden = !state.aiCourseMode && (next === 1 || next === 2);
  if (next === 1 || next === 2 || next === 3) syncAiWizardCopy();
  if (!state.aiCourseMode && next === 1) syncAiMaterialState();
  if (state.aiCourseMode && next === 1) syncAiMaterialState();
  if (
    (next === 2 && prev !== 2 && !state.aiCourseMode) ||
    (next === 1 && prev !== 1 && state.aiCourseMode) ||
    // The finished "Outline ready" / "All done" bar is not needed on the next step.
    (state.aiCourseMode && next > prev && next >= 2)
  ) {
    resetAiGenProgress();
  }
  if (next === 2 && state.aiCourseMode && prev !== 2) renderAiCoursePlan();
  if (next === 3) renderAiPreviewStep();
  if (next === 4) {
    if (!state.aiCourseMode) {
      stageAiExercisesForPublish();
      $("#cms-exercises-view")?.classList.add("is-ai-publish-playlist");
      $("#cms-exercises-view")?.classList.remove("is-ai-wizard-active");
      if ($("#cms-ai-wizard")) $("#cms-ai-wizard").hidden = true;
      syncAiIdleUi();
    } else {
      renderAiPublishSummary();
    }
  } else {
    $("#cms-exercises-view")?.classList.remove("is-ai-publish-playlist");
    if (state.aiWizardActive && !state.aiCourseMode) {
      $("#cms-exercises-view")?.classList.add("is-ai-wizard-active");
      if ($("#cms-ai-wizard")) $("#cms-ai-wizard").hidden = false;
    }
  }
  syncAiPublishPlaylistUi(next);
  placeAiFormatExtras();
  syncAiPlanFormatSelect();
  syncAiPlanGenerateUi();
  updateAiWizardSummary();
  syncAiTemplateCards();
  syncGlobalAgentUi();
  syncAiReviewAgentLayout();
  if (next === 3 && prev !== 3) {
    resetAiGenProgress();
    const statusEl = $("#cms-ai-generate-status");
    if (statusEl) {
      statusEl.textContent = "";
      statusEl.hidden = true;
    }
    scheduleAiPreviewScrollToStart("enter-review-step");
  }
}

function getAiInstructions() {
  return $("#cms-ai-instructions")?.value.trim() || "";
}

function hasAiMaterialSource() {
  return !!(
    getAiMaterialText() ||
    getAiSelectedFiles().length ||
    $("#cms-ai-paste")?.value.trim() ||
    $("#cms-ai-video-url")?.value.trim()
  );
}

function getAiMaterialText() {
  return (
    state.aiMaterialText ||
    $("#cms-ai-material-preview")?.value.trim() ||
    $("#cms-ai-paste")?.value.trim() ||
    ""
  );
}

function readAiTypeCount(prefix, typeKey) {
  const perType = $(`#${prefix}-count-${typeKey}`);
  if (perType) {
    return Math.max(1, Math.min(10, Number(perType.value) || 1));
  }
  return Math.max(1, Math.min(10, Number($(`#${prefix}-count`)?.value) || 3));
}

function getAiTypeCounts(prefix = "cms-ai") {
  if (prefix === "cms-ai" && state.aiTemplate && AI_TEMPLATES[state.aiTemplate]) {
    const presetTypes = { ...AI_TEMPLATES[state.aiTemplate].types };
    return presetTypes;
  }
  const hasPerTypeInputs = !!$(`#${prefix}-count-mcquiz`);
  const types = {};
  if (hasPerTypeInputs) {
    const keys = prefix === "cms-ai" ? getAiTypeOrder() : AI_CUSTOM_TYPE_KEYS;
    for (const key of keys) {
      if ($(`#${prefix}-type-${key}`)?.checked) types[key] = readAiTypeCount(prefix, key);
    }
  } else {
    const count = Math.max(1, Math.min(10, Number($(`#${prefix}-count`)?.value) || 3));
    if ($(`#${prefix}-type-mcquiz`)?.checked) types.mcquiz = count;
    if ($(`#${prefix}-type-fastmcquiz`)?.checked) types.fastmcquiz = count;
    if ($(`#${prefix}-type-buzzin`)?.checked) types.buzzin = count;
    if ($(`#${prefix}-type-openanswer`)?.checked) types.openanswer = count;
    if ($(`#${prefix}-type-video`)?.checked) types.video = count;
  }
  return types;
}

function getAiGenerationSettings(prefix = "cms-ai") {
  const preset = prefix === "cms-ai" ? AI_TEMPLATES[state.aiTemplate] : null;
  const speakLangCode = prefix === "cms-ai" ? getAiSpeakLangCode() : state.editingCourse?.langCode || "en";
  return {
    langCode: speakLangCode,
    speakLangCode,
    difficulty:
      preset?.difficulty ||
      (prefix === "cms-ai" && isAiAutoFormat() ? "medium" : $(`#${prefix}-difficulty`)?.value) ||
      "medium",
    types: getAiTypeCounts(prefix),
    template: state.aiTemplate || "custom",
  };
}

function aiFormatLabel(types, difficulty, speakLangCode) {
  const parts = Object.entries(types || {})
    .filter(([, count]) => count > 0)
    .map(([type, count]) => `${count} ${cmsT(`cms.type.${type}`)}`);
  if (difficulty) parts.push(cmsT(`wiz.diff.${difficulty}`));
  if (speakLangCode) parts.push(communityLangLabel(speakLangCode));
  return parts.join(" · ") || "—";
}

function collectAiCoursePlanFromDom() {
  if (!state.aiCoursePlan) return null;
  const settings = getAiGenerationSettings();
  const cards = [...document.querySelectorAll(".cms-ai-plan-card")];
  const auto = isAiAutoFormat();
  const sections = cards.map((card, index) => {
    const excerpt = card.querySelector(".cms-ai-plan-excerpt")?.value.trim() || "";
    const planned = state.aiCoursePlan.sections?.[Number(card.dataset.planIndex)] || {};
    return {
      key: card.dataset.planKey || String(index),
      title: card.querySelector(".cms-ai-plan-title")?.value.trim() || cmsT("wiz.outline.sectionN", { n: index + 1 }),
      summary: card.querySelector(".cms-ai-plan-summary")?.value.trim() || "",
      materialExcerpt: excerpt,
      kind: planned.kind,
      warningCode: planned.warningCode,
      suggestedTypes: planned.suggestedTypes,
      types: auto ? aiPlanCardTypes(card) : { ...settings.types },
      difficulty: settings.difficulty,
      included: Boolean(card.querySelector(".cms-ai-plan-include")?.checked) && !!excerpt,
      warning: card.querySelector(".cms-ai-plan-warning")?.textContent || "",
    };
  });
  state.aiCoursePlan = {
    ...state.aiCoursePlan,
    formatSource: auto ? "auto" : "outline",
    appliedTemplate: settings.template,
    appliedTypes: { ...settings.types },
    appliedDifficulty: settings.difficulty,
    appliedSpeakLangCode: settings.speakLangCode,
    formatLabel: currentAiFormatLabel(),
    courseTitle:
      $("#cms-ai-plan-course-title")?.value.trim() ||
      state.aiCoursePlan.courseTitle ||
      "Course",
    sections,
  };
  return state.aiCoursePlan;
}

function renderAiCoursePlan() {
  const list = $("#cms-ai-plan-list");
  const meta = $("#cms-ai-plan-meta");
  if (!list || !meta) return;

  const plan = state.aiCoursePlan;
  if (!plan?.sections?.length) {
    meta.innerHTML = "";
    list.innerHTML = `<div class="cms-empty"><p class="cms-empty-title">${escapeHtml(cmsT("wiz.outline.none"))}</p><p class="cms-empty-copy">${escapeHtml(cmsT("wiz.outline.noneHelp"))}</p></div>`;
    return;
  }

  const plannerName = plan.planner === "llm" ? cmsT("wiz.outline.ai") : cmsT("wiz.outline.headings");
  const attr = (value) => escapeHtml(value).replace(/"/g, "&quot;");
  meta.innerHTML = `
    <label class="field cms-ai-field">
      <span>${escapeHtml(cmsT("wiz.outline.courseTitle"))}</span>
      <input type="text" id="cms-ai-plan-course-title" value="${attr(plan.courseTitle || "")}" />
    </label>
    <p class="cms-ai-plan-stats">${escapeHtml(plannerName)}</p>`;

  list.innerHTML = plan.sections
    .map((section, index) => {
      const chars = String(section.materialExcerpt || "").length;
      const auto = isAiAutoFormat();
      const cardTypes = aiPlanSectionTypes(section);
      const choice = aiPlanSectionFormatChoice(cardTypes, section.suggestedTypes || {});
      const cardFormat = aiPlainFormatSummary(auto ? cardTypes : getAiGenerationSettings().types);
      const kindName = section.kind ? cmsT(`wiz.kind.${section.kind}`) : "";
      const pickOptions = [
        [AI_AUTO_TEMPLATE, kindName ? cmsT("wiz.format.autoKind", { kind: kindName }) : cmsT("wiz.format.auto")],
        ...Object.keys(AI_TEMPLATES).map((id) => [id, aiTemplateName(id)]),
        ["keep", cmsT("wiz.format.custom")],
      ]
        .map(([value, text]) => `<option value="${value}" ${value === choice ? "selected" : ""}>${escapeHtml(text)}</option>`)
        .join("");
      const warning = section.warningCode ? cmsT(`wiz.warn.${section.warningCode}`) : section.warning || "";
      return `
      <article class="cms-ai-plan-card ${section.included === false ? "is-excluded" : ""}" data-plan-index="${index}" data-plan-key="${escapeHtml(section.key || String(index))}" data-types="${encodeURIComponent(JSON.stringify(cardTypes))}">
        <div class="cms-ai-plan-card-head">
          <input type="checkbox" class="cms-ai-plan-include" ${section.included === false ? "" : "checked"} aria-label="${attr(cmsT("wiz.outline.include"))}" />
          <input type="text" class="cms-ai-plan-title" value="${attr(section.title || "")}" placeholder="${attr(cmsT("wiz.outline.titlePlaceholder"))}" aria-label="${attr(cmsT("wiz.outline.titleLabel"))}" />
        </div>
        <div class="cms-ai-plan-card-format">
          <span class="cms-ai-plan-format">${escapeHtml(cardFormat)}</span>
          <button type="button" class="cms-ai-plan-change" ${auto ? "" : "hidden"}>${escapeHtml(cmsT("wiz.card.change"))}</button>
          <select class="cms-ai-plan-section-format" aria-label="${attr(cmsT("wiz.format.perSection"))}" hidden>${pickOptions}</select>
        </div>
        <input type="text" class="cms-ai-plan-summary" value="${attr(section.summary || "")}" placeholder="${attr(cmsT("wiz.outline.summaryPlaceholder"))}" aria-label="${attr(cmsT("wiz.outline.summaryLabel"))}" />
        <textarea class="cms-ai-textarea cms-ai-plan-excerpt" rows="5" placeholder="${attr(cmsT("wiz.outline.materialPlaceholder"))}" aria-label="${attr(cmsT("wiz.outline.materialLabel"))}">${escapeHtml(section.materialExcerpt || "")}</textarea>
        <div class="cms-ai-plan-card-foot">
          <p class="hint">${escapeHtml(cmsT("wiz.outline.chars", { n: chars.toLocaleString() }))}</p>
          ${warning ? `<p class="cms-ai-plan-warning">${escapeHtml(warning)}</p>` : ""}
        </div>
      </article>`;
    })
    .join("");
  syncAiPlanFormatSelect();
  syncAiPlanGenerateUi();
}

async function analyzeAiCoursePlan(options = {}) {
  const statusEl = options.statusEl || $("#cms-ai-generate-status");
  const errorEl = $("#cms-ai-error");
  const btn = $("#btn-cms-ai-next");
  if (!statusEl || !errorEl) return false;

  let material = getAiMaterialText();
  const settings = getAiGenerationSettings();
  errorEl.textContent = "";

  if (!material) {
    const files = getAiSelectedFiles();
    const pasted = $("#cms-ai-paste")?.value.trim();
    const videoUrl = $("#cms-ai-video-url")?.value.trim();
    if (files.length || pasted || videoUrl) {
      const prepared = await extractAiMaterial({
        forCourse: true,
        manageBusy: false,
        showProgress: true,
        silentStatus: true,
        statusEl,
      });
      if (!prepared) return false;
      material = getAiMaterialText();
    }
  }
  if (!material) {
    setCmsError(errorEl, cmsT("wiz.needMaterial"));
    return false;
  }

  if (!options.silentStatus && statusEl) statusEl.textContent = cmsT("wiz.progress.buildingOutline");
  if (options.manageBusy !== false) setAiWizardBusy(true, cmsT("wiz.progress.buildingOutline"));
  const signal = startAiAbortable();
  try {
    const data = await api("/api/cms/analyze-course-material", {
      method: "POST",
      signal,
      body: {
        material,
        langCode: settings.langCode,
        instructions: getAiInstructions() || undefined,
      },
    });
    state.aiCoursePlan = data.plan;
    state.aiCourseResults = [];
    renderAiCoursePlan();
    statusEl.textContent = cmsT("wiz.status.planReady", { sections: cmsCount("wiz.n.sections", data.plan.sections.length) });
    showAiGenSummary(cmsT("wiz.planSummary", { sections: cmsCount("wiz.n.sections", data.plan.sections.length) }));
    return true;
  } catch (err) {
    statusEl.textContent = "";
    setCmsError(errorEl, isAbortError(err) ? cmsT("wiz.stopped") : friendlyCourseError(err));
    return false;
  } finally {
    if (options.manageBusy !== false) setAiWizardBusy(false);
  }
}

function resolveAiCoursePlan() {
  if (document.querySelectorAll(".cms-ai-plan-card").length) {
    return collectAiCoursePlanFromDom();
  }
  if (!state.aiCoursePlan?.sections?.length) return null;
  const settings = getAiGenerationSettings();
  return {
    ...state.aiCoursePlan,
    formatSource: "outline",
    appliedTemplate: settings.template,
    appliedTypes: { ...settings.types },
    appliedDifficulty: settings.difficulty,
    appliedSpeakLangCode: settings.speakLangCode,
    formatLabel: currentAiFormatLabel(),
    sections: state.aiCoursePlan.sections.map((section) => ({
      ...section,
      types: isAiAutoFormat() ? aiPlanSectionTypes(section) : { ...settings.types },
      difficulty: settings.difficulty,
      included: section.included !== false && !!(section.materialExcerpt || section.material || "").trim(),
    })),
  };
}

// One section per request, so the progress is real and a section that fails
// does not lose the others. A failed section is tried once more on its own.
async function generateOneCourseSection(plan, section, settings) {
  const attempt = async () => {
    try {
      const data = await api("/api/cms/generate-course-from-plan", {
        method: "POST",
        signal: state.aiAbort?.signal,
        body: {
          plan: { ...plan, sections: [section] },
          langCode: settings.langCode,
          difficulty: settings.difficulty,
          types: settings.types,
          template: settings.template,
          instructions: getAiInstructions() || undefined,
        },
      });
      return (
        data.results?.[0] || {
          key: section.key,
          sectionTitle: section.title,
          material: section.materialExcerpt,
          ok: false,
          exercises: [],
          message: "No result for this section.",
        }
      );
    } catch (err) {
      if (isAbortError(err)) throw err;
      const message = String(err?.message || err);
      return {
        key: section.key,
        sectionTitle: section.title,
        material: section.materialExcerpt,
        ok: false,
        exercises: [],
        message,
        // Problems that every section would hit: stop instead of trying them all.
        fatal:
          /log in again|unauthori[sz]ed|\b401\b/i.test(message) ||
          (/openrouter|inworld|api key/i.test(message) && /not configured|missing|configure/i.test(message)),
      };
    }
  };
  let entry = await attempt();
  const needsAi = Object.keys(section.types || {}).some((type) => type !== "video");
  if (needsAi && !entry.fatal && !(entry.ok && entry.exercises?.length)) entry = await attempt();
  return entry;
}

async function makeCourseSectionVideos(entry, sectionNumber, settings, statusEl) {
  const videoCount = Number(entry.videoCount ?? entry.types?.video ?? 0) || 0;
  const videos = [];
  if (!entry.ok || videoCount <= 0) return videos;
  const sectionName = entry.sectionTitle || cmsT("wiz.outline.lesson");
  for (let v = 0; v < videoCount; v++) {
    if (statusEl) statusEl.textContent = cmsT("wiz.status.video", { i: sectionNumber, v: v + 1, n: videoCount });
    try {
      const videoExercise = await createAiVideoExercise(entry.material || "", {
        onUpdate: (job) => {
          if (job.status && statusEl) {
            statusEl.textContent = cmsT("wiz.status.videoJob", {
              i: sectionNumber,
              v: v + 1,
              n: videoCount,
              status: job.status,
            });
          }
        },
      });
      videoExercise.title =
        videoCount > 1 ? `${sectionName} ${cmsT("cms.type.video")} ${v + 1}` : `${sectionName} ${cmsT("cms.type.video")}`;
      videoExercise.included = true;
      if (settings.speakLangCode) videoExercise.speakLangCode = settings.speakLangCode;
      videos.push(videoExercise);
    } catch (videoErr) {
      entry.message = entry.message ? `${entry.message}; video: ${videoErr.message}` : `video: ${videoErr.message}`;
    }
  }
  return videos;
}

function courseSectionExercises(entry, videos, settings) {
  const exercises = (entry.exercises || []).map((exercise) => ({
    ...exercise,
    included: true,
    ...(settings.speakLangCode ? { speakLangCode: settings.speakLangCode } : {}),
  }));
  return orderSlidesFirst(sortExercisesByAiTypeOrder([...exercises, ...videos]));
}

async function generateCourseFromPlan(options = {}) {
  const statusEl = $("#cms-ai-generate-status");
  const errorEl = $("#cms-ai-error");
  if (!statusEl || !errorEl) return false;

  const settings = getAiGenerationSettings();
  const plan = resolveAiCoursePlan();
  errorEl.textContent = "";

  const sections = (plan?.sections || []).filter((section) => section.included);
  if (!sections.length) {
    errorEl.textContent = cmsT("wiz.needSection");
    return false;
  }

  if (!options.silentStatus && statusEl) statusEl.textContent = cmsT("wiz.status.generating");
  if (options.manageBusy !== false) setAiWizardBusy(true, cmsT("wiz.status.generating"));
  startAiAbortable();

  let detailsTask = null;
  try {
    state.aiCoursePlan = plan;
    detailsTask = beginCourseDetails(sectionsFromCoursePlan(plan));
    const results = [];
    const failed = [];
    let stopped = false;

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      const title = section.title || cmsT("wiz.outline.untitled");
      if (stopped || state.aiAbort?.signal.aborted) {
        // Stopped by the teacher: keep what is done and offer "try again" for the rest.
        stopped = true;
        failed.push({ key: section.key, title, planIndex: i, section, message: "" });
        continue;
      }
      const label = cmsT("wiz.status.sectionOf", { i: i + 1, n: sections.length, title });
      setAiGenProgress(Math.round(5 + (i / sections.length) * 85), label);
      if (!options.silentStatus) statusEl.textContent = label;

      let entry;
      try {
        entry = await generateOneCourseSection(plan, section, settings);
      } catch (err) {
        if (!isAbortError(err)) throw err;
        stopped = true;
        failed.push({ key: section.key, title, planIndex: i, section, message: "" });
        continue;
      }
      if (entry.fatal) throw new Error(entry.message);
      const videos = await makeCourseSectionVideos(entry, i + 1, settings, statusEl);
      const exercises = courseSectionExercises(entry, videos, settings);
      const result = { ...entry, planIndex: i, exercises, ok: entry.ok || exercises.length > 0 };
      results.push(result);
      if (!(result.ok && exercises.length)) {
        failed.push({ key: entry.key ?? section.key, title, planIndex: i, section, message: entry.message || "" });
      }
    }

    state.aiCourseResults = results;
    state.aiCourseFailed = failed;
    if (stopped && !results.length) {
      statusEl.textContent = "";
      if (detailsTask && courseDetailsTask === detailsTask) cancelCourseDetails();
      setCmsError(errorEl, cmsT("wiz.stopped"));
      return false;
    }
    if (failed.length === results.length) {
      if (detailsTask && courseDetailsTask === detailsTask) cancelCourseDetails();
      setCmsError(errorEl, friendlyCourseError({ message: failed[0]?.message }));
      return false;
    }
    renderAiCoursePreview(results);
    renderAiFailedSections();
    if (state.cmsTtsAvailable) {
      setAiGenProgress(92, cmsT("wiz.progress.speech"), {
        detail: cmsT("wiz.progress.speechDetail"),
        eta: "",
      });
      state.aiQuestionTts = {};
      await prefetchExerciseQuestionTts(state.aiDraftExercises, settings.speakLangCode, {
        statusEl,
        useDraftKeys: true,
        silent: true,
      });
    }
    if (detailsTask || emptyCourseDetailFields().estimatedMinutes) {
      setAiGenProgress(96, cmsT("cms.ai.fillingDetails"));
      if (statusEl) statusEl.textContent = cmsT("cms.ai.fillingDetails");
      await maybeAutoFillCourseDetails({ task: detailsTask, includeDrafts: true });
    }
    statusEl.textContent = cmsT("wiz.status.done", {
      ok: results.length - failed.length,
      sections: cmsCount("wiz.n.sections", results.length),
    });
    showAiGenSummary(buildAiGenSummaryFromCourseResults(results, { failed: failed.length }));
    return true;
  } catch (err) {
    statusEl.textContent = "";
    if (detailsTask && courseDetailsTask === detailsTask) cancelCourseDetails();
    setCmsError(errorEl, friendlyCourseError(err));
    return false;
  } finally {
    if (options.manageBusy !== false) setAiWizardBusy(false);
  }
}

// Sections that could not be made, listed on the check step with a way to try
// them again on their own. What already worked (and any edits) is kept.
function renderAiFailedSections() {
  const box = $("#cms-ai-review-failed");
  if (!box) return;
  const failed = state.aiCourseFailed || [];
  box.hidden = !failed.length;
  if (!failed.length) {
    box.innerHTML = "";
    return;
  }
  box.innerHTML = `
    <p class="cms-ai-failed-title">${escapeHtml(cmsT("wiz.failed.title"))}</p>
    <p class="hint">${escapeHtml(cmsT("wiz.failed.help"))}</p>
    <ul class="cms-ai-failed-list">
      ${failed
        .map(
          (item) => `<li><span>${escapeHtml(item.title)}</span>
            <button type="button" class="btn small" data-retry-section="${escapeHtml(String(item.key))}">${escapeHtml(cmsT("wiz.failed.retry"))}</button></li>`
        )
        .join("")}
    </ul>`;
}

function buildAiGroupedFromFlat(flat) {
  const groups = new Map();
  (flat || []).forEach((exercise, index) => {
    const key = exercise._courseKey ?? `g-${exercise._courseGroup ?? 0}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        title: exercise._sectionTitle || "",
        order: Number(exercise._courseGroup) || 0,
        items: [],
      });
    }
    groups.get(key).items.push({ exercise, index });
  });
  return [...groups.values()].sort((a, b) => a.order - b.order);
}

async function retryCourseSection(key) {
  if (state.aiWizardBusy) return;
  const item = (state.aiCourseFailed || []).find((entry) => String(entry.key) === String(key));
  if (!item) return;
  const errorEl = $("#cms-ai-error");
  const statusEl = $("#cms-ai-generate-status");
  setCmsError(errorEl, "");
  collectAiDraftFromDom();
  setAiWizardBusy(true, cmsT("wiz.failed.working"));
  setAiGenProgress(30, cmsT("wiz.failed.working"));
  try {
    const settings = getAiGenerationSettings();
    const entry = await generateOneCourseSection(state.aiCoursePlan, item.section, settings);
    if (entry.fatal) throw new Error(entry.message);
    const videos = await makeCourseSectionVideos(entry, item.planIndex + 1, settings, statusEl);
    const exercises = courseSectionExercises(entry, videos, settings);
    if (!exercises.length) {
      item.message = entry.message || "";
      setCmsError(errorEl, friendlyCourseError({ message: entry.message }));
      return;
    }
    const flat = state.aiDraftExercises || [];
    exercises.forEach((exercise) =>
      flat.push({
        ...exercise,
        included: true,
        _courseGroup: item.planIndex,
        _courseKey: item.key,
        _sectionTitle: item.title,
      })
    );
    state.aiDraftExercises = flat;
    state.aiCourseFailed = state.aiCourseFailed.filter((entryItem) => entryItem !== item);
    const grouped = buildAiGroupedFromFlat(flat);
    renderAiPreviewGrouped(grouped);
    renderAiFailedSections();
    const failedCount = state.aiCourseFailed.length;
    showAiGenSummary(
      `${cmsT("wiz.summary.counts", {
        exercises: cmsCount("wiz.n.exercises", flat.length),
        sections: cmsCount("wiz.n.sections", grouped.length),
      })}${
        failedCount ? cmsT("wiz.summary.failed", { n: failedCount }) : ""
      }`
    );
  } catch (err) {
    setCmsError(errorEl, friendlyCourseError(err));
  } finally {
    resetAiGenProgress();
    setAiWizardBusy(false);
  }
}

function armAiCourseGenerate() {
  const errorEl = $("#cms-ai-error");
  if (state.aiWizardBusy) return;
  const types = getAiTypeCounts();
  if (!isAiAutoFormat() && !Object.keys(types).length) {
    setCmsError(errorEl, cmsT("wiz.needFormat"));
    return;
  }
  const planCount = includedAiPlanCount();
  if (!planCount) {
    setCmsError(errorEl, cmsT("wiz.needSection"));
    return;
  }
  setCmsError(errorEl, "");
  // Making questions changes nothing that is saved, so there is no second
  // "are you sure" click: the note above the button already says so.
  state.aiPlanGenerateArmed = true;
  confirmAiCourseGenerate();
}

function cancelAiCourseGenerate() {
  disarmAiPlanGenerate();
  syncAiPlanGenerateUi();
}

async function confirmAiCourseGenerate() {
  if (state.aiWizardBusy) return;
  const errorEl = $("#cms-ai-error");
  if (!state.aiPlanGenerateArmed) {
    armAiCourseGenerate();
    return;
  }
  const types = getAiTypeCounts();
  if (!isAiAutoFormat() && !Object.keys(types).length) {
    setCmsError(errorEl, cmsT("wiz.needFormat"));
    return;
  }
  const planCount = includedAiPlanCount();
  if (!planCount) {
    setCmsError(errorEl, cmsT("wiz.needSection"));
    return;
  }
  disarmAiPlanGenerate();
  resetAiGenProgress();
  setAiGenProgress(0, cmsT("wiz.progress.starting"));
  setAiWizardBusy(true, cmsT("wiz.progress.starting"));
  let generated = false;
  try {
    generated = await generateCourseFromPlan({ manageBusy: false, silentStatus: true });
    if (generated) setAiGenProgress(100, cmsT("wiz.progress.done"));
    else resetAiGenProgress();
  } finally {
    setAiWizardBusy(false);
  }
  // setAiWizardStep ignores changes while busy, so move on only after it is cleared.
  if (generated) setAiWizardStep(3);
}

function renderAiCoursePreview(results) {
  const groups = (results || []).filter((entry) => entry.ok && entry.exercises?.length);
  if (!groups.length) {
    renderAiPreviewGrouped([]);
    state.aiDraftExercises = [];
    return;
  }

  let globalIndex = 0;
  const flat = [];
  const grouped = groups.map((entry, groupIndex) => {
    const items = (entry.exercises || []).map((exercise) => {
      const index = globalIndex++;
      flat.push({
        ...exercise,
        included: exercise.included !== false,
        _courseGroup: entry.planIndex ?? groupIndex,
        _courseKey: entry.key,
        _sectionTitle: entry.sectionTitle,
      });
      return { exercise, index };
    });
    return {
      key: entry.key || String(groupIndex),
      title: entry.sectionTitle || cmsT("wiz.outline.sectionN", { n: groupIndex + 1 }),
      items,
    };
  });
  state.aiDraftExercises = flat;
  resetAiReviewAgent();
  renderAiPreviewGrouped(grouped);
}

function selectedAiCourseGroups() {
  collectAiDraftFromDom();
  const groups = new Map();
  (state.aiDraftExercises || []).forEach((exercise, index) => {
    if (exercise.included === false) return;
    const valid =
      exercise.type === "slides"
        ? exercise.items.some((item) => item.title || (item.bullets || []).length)
        : exercise.type === "video"
        ? exercise.items.some((item) => item.videoUrl)
        : isTopicExerciseType(exercise.type)
          ? exercise.items.some((item) => item.topic)
          : exercise.items.some((item) => item.title && (item.options || []).length >= 2);
    if (!valid) return;
    const key = exercise._courseKey || `g-${exercise._courseGroup ?? 0}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        sectionTitle: exercise._sectionTitle || cmsT("wiz.outline.sectionN", { n: (exercise._courseGroup ?? 0) + 1 }),
        exercises: [],
      });
    }
    const { included: _included, _courseGroup, _courseKey, _sectionTitle, ...rest } = exercise;
    groups.get(key).exercises.push(rest);
  });
  groups.forEach((group) => {
    group.exercises = orderSlidesFirst(group.exercises);
  });
  return [...groups.values()];
}

async function publishAiCourse() {
  // Saving straight from the Check step: ignore any leftover Publish-step markup.
  if (aiCourseSavesFromCheckStep()) {
    const leftover = $("#cms-ai-publish-summary");
    if (leftover) leftover.innerHTML = "";
  }
  const errorEl = $("#cms-ai-error");
  const statusEl = $("#cms-ai-generate-status");
  const btn = $("#btn-cms-ai-publish");
  if (!errorEl || !statusEl || !btn) return;

  errorEl.textContent = "";
  const groups = selectedAiCourseGroups();
  if (!groups.length) {
    errorEl.textContent = cmsT("wiz.publish.keepOne");
    return;
  }

  syncSectionsMetadataFromDom();
  let applied = 0;
  let created = 0;
  let appended = 0;
  let skipped = 0;
  groups.forEach((group, index) => {
    const match = existingSectionIndexByTitle(group.sectionTitle);
    const action = readAiCoursePublishAction(index, match >= 0);
    if (action === "skip") {
      skipped += 1;
      return;
    }
    let sectionIndex = -1;
    if (action === "append" && match >= 0) {
      sectionIndex = match;
      appended += 1;
    } else {
      state.sections.push(defaultSection(group.sectionTitle));
      sectionIndex = state.sections.length - 1;
      created += 1;
    }
    const section = state.sections[sectionIndex];
    if (!section.exercises) section.exercises = [];
    group.exercises.forEach((exercise) => {
      section.exercises.push({
        ...exercise,
        order: section.exercises.length + 1,
      });
      applied += 1;
    });
  });
  if (!applied) {
    errorEl.textContent = cmsT("wiz.publish.pickOne");
    return;
  }

  await saveCourseStructure({
    errorEl,
    statusEl,
    btn,
    successMessage: cmsT("wiz.publish.saved", { sections: cmsCount("wiz.n.sections", created + appended) }),
  });
    if (!errorEl.textContent) {
    if (Object.values(emptyCourseDetailFields()).some(Boolean) && statusEl) {
      statusEl.textContent = cmsT("cms.ai.fillingDetails");
    }
    await maybeAutoFillCourseDetails();
    clearAiDraft();
    showCmsToast(cmsT("wiz.publish.saved", { sections: cmsCount("wiz.n.sections", created + appended) }));
    $("#cms-exercises-status").textContent = cmsT("wiz.publish.saved", { sections: cmsCount("wiz.n.sections", created + appended) });
    state.editingSectionIndex = null;
    state.aiCourseWorkspace = false;
    $("#cms-sections-view").hidden = false;
    $("#cms-exercises-view").hidden = true;
    syncPlaylistScreenChrome();
    renderSectionEditors();
    resetAiGeneratePanel();
  }
}

function downloadJsonFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function extractMaterialRequest({ files, file, pasted, videoUrl, language, maxChars, onPrepareFile }) {
  const uploadFiles = files?.length ? files : file ? [file] : [];
  if (uploadFiles.length) {
    const preparedFiles = await prepareMaterialFilesForUpload(uploadFiles, { onProgress: onPrepareFile });
    const form = new FormData();
    for (const uploadFile of preparedFiles) {
      form.append("files", uploadFile);
    }
    form.append("language", language || getAiSpeakLangCode());
    const materialHint = getAiInstructions();
    if (materialHint) form.append("materialHint", materialHint);
    if (maxChars) form.append("maxChars", String(maxChars));
    const headers = { Accept: "application/json" };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    headers["X-Teacher-Id"] = String(state.user?.id || "");
    const res = await fetch("/api/cms/extract-material", { method: "POST", headers, body: form });
    const text = await res.text();
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = { message: text || res.statusText };
    }
    if (!res.ok) {
      const detail = parsed?.message || `Request failed (${res.status})`;
      if (parsed?.needsOpenRouterKey && parsed?.visionModel) {
        throw new Error(`${detail} Current vision model: ${parsed.visionModel}.`);
      }
      throw new Error(detail);
    }
    return parsed;
  }

  return api("/api/cms/extract-material", {
    method: "POST",
    body: {
      text: pasted || undefined,
      videoUrl: videoUrl || undefined,
      language: language || getAiSpeakLangCode(),
      maxChars: maxChars || undefined,
    },
  });
}

function summarizeAiItem(item, type) {
  if (isTopicExerciseType(type)) return String(item?.topic || "").trim();
  return String(item?.title || "").trim();
}

function renderAiPreviewCard(exercise, index, { selectClass = "cms-ai-select", indexAttr = "data-ai-index", extraAttrs = {} } = {}) {
  const extra = Object.entries(extraAttrs)
    .map(([key, value]) => `${key}="${escapeHtml(String(value))}"`)
    .join(" ");
  const items = (exercise.items || [])
    .map((item) => `<li>${escapeHtml(summarizeAiItem(item, exercise.type))}</li>`)
    .join("");
  return `
    <article class="cms-ai-preview-card" ${indexAttr}="${index}">
      <div class="cms-ai-preview-head">
        <input type="checkbox" class="${selectClass}" ${indexAttr}="${index}" ${extra} checked aria-label="Include ${escapeHtml(exercise.title || "exercise")}" />
        <div class="cms-ai-preview-meta">
          <p class="cms-ai-preview-title">${escapeHtml(exercise.title || "Exercise")}</p>
          <p class="cms-ai-preview-sub">${escapeHtml(exercise.subTitle || exercise.type)} · ${(exercise.items || []).length} item(s)</p>
        </div>
      </div>
      <ol class="cms-ai-preview-items">${items}</ol>
    </article>`;
}

function getSelectedExerciseIndexes(selector) {
  return new Set(
    [...document.querySelectorAll(`${selector}:checked`)].map((el) => Number(el.dataset.aiIndex))
  );
}

async function exportExercisesJson({ mode = "section", exercises, sectionIndex, batchResults }) {
  let payload;
  if (mode === "batch") {
    const sections = (batchResults || [])
      .filter((entry) => entry.ok && entry.exercises?.length)
      .map((entry) => ({
        sectionId: entry.sectionId ?? null,
        sectionTitle: entry.sectionTitle || "",
        sectionIndex: entry.sectionIndex ?? null,
        exercises: entry.exercises,
      }));
    if (!sections.length) throw new Error("Nothing to export yet.");
    const data = await api("/api/cms/export-exercises-json", {
      method: "POST",
      body: {
        mode: "batch",
        course: state.editingCourse,
        sections,
      },
    });
    payload = data.payload;
  } else {
    const list = exercises || state.aiDraftExercises || [];
    if (!list.length) throw new Error("Nothing to export yet.");
    const section = state.sections[state.editingSectionIndex];
    const data = await api("/api/cms/export-exercises-json", {
      method: "POST",
      body: {
        mode: "section",
        course: state.editingCourse,
        section,
        sectionIndex: state.editingSectionIndex,
        exercises: list,
      },
    });
    payload = data.payload;
  }

  const slug = slugifyFilename(state.editingCourse?.name || "course");
  downloadJsonFile(`${slug}-exercises-${Date.now()}.json`, payload);
}

async function importExercisesJsonFromFile(file, { applyTarget = "preview" } = {}) {
  const text = await file.text();
  let raw = null;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Import file is not valid JSON.");
  }

  const data = await api("/api/cms/import-exercises-json", {
    method: "POST",
    body: raw,
  });

  if (applyTarget === "preview") {
    const first = data.sections?.[0];
    state.aiDraftExercises = first?.exercises || [];
    resetAiReviewAgent();
    renderAiPreview(state.aiDraftExercises);
    setAiWizardStep(3);
    $("#cms-ai-generate-status").textContent = `Imported ${state.aiDraftExercises.length} exercise(s). Review before publishing.`;
    $("#cms-ai-error").textContent = "";
    return data;
  }

  applyImportedSections(data, { replace: false });
  $("#cms-batch-generate-status").textContent = `Imported exercises into ${data.sections.length} section(s). Save sections when ready.`;
  $("#cms-batch-error").textContent = "";
  return data;
}

function resolveImportSectionIndex(entry) {
  if (entry.sectionId != null) {
    const byId = state.sections.findIndex((section) => section.id === entry.sectionId);
    if (byId >= 0) return byId;
  }
  if (entry.sectionIndex != null && state.sections[entry.sectionIndex]) {
    return entry.sectionIndex;
  }
  const title = String(entry.sectionTitle || "").trim();
  if (title) {
    const byTitle = state.sections.findIndex((section) => String(section.title || "").trim() === title);
    if (byTitle >= 0) return byTitle;
  }
  return -1;
}

function applyImportedSections(parsed, { replace = false } = {}) {
  syncSectionsMetadataFromDom();
  let appliedSections = 0;
  let appliedExercises = 0;

  for (const entry of parsed.sections || []) {
    const sectionIndex = resolveImportSectionIndex(entry);
    if (sectionIndex < 0) continue;
    const section = state.sections[sectionIndex];
    if (!section) continue;
    if (replace) section.exercises = [];
    if (!section.exercises) section.exercises = [];
    for (const exercise of entry.exercises || []) {
      section.exercises.push({
        ...exercise,
        order: section.exercises.length + 1,
      });
      appliedExercises += 1;
    }
    appliedSections += 1;
  }

  if (!appliedExercises) {
    throw new Error("No matching sections found for this import file.");
  }

  if (isExercisesSubpageOpen()) {
    renderExerciseEditors({ skipReveal: true });
  } else {
    renderSectionEditors();
  }

  return { appliedSections, appliedExercises };
}

function resetBatchAiPanel() {
  state.batchDraftResults = [];
  state.batchPreparedMaterials = {};
  $("#cms-batch-generate-status") && ($("#cms-batch-generate-status").textContent = "");
  $("#cms-batch-error") && ($("#cms-batch-error").textContent = "");
  $("#cms-batch-drafts") && ($("#cms-batch-drafts").innerHTML = "");
  $("#cms-batch-preview") && ($("#cms-batch-preview").innerHTML = "");
}

function renderBatchAiRows() {
  /* Legacy hook — batch UI now uses a shared material textarea. */
}

function renderBatchPreview(results) {
  const container = $("#cms-batch-drafts") || $("#cms-batch-preview");
  if (!container) return;

  const okResults = (results || []).filter((entry) => entry.ok && entry.exercises?.length);
  if (!okResults.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = okResults
    .map((result, resultIndex) => {
      const cards = (result.exercises || [])
        .map((exercise, exerciseIndex) =>
          renderAiPreviewCard(exercise, exerciseIndex, {
            selectClass: "cms-batch-select",
            indexAttr: "data-batch-exercise-index",
            extraAttrs: {
              "data-batch-result-index": resultIndex,
              "data-ai-index": exerciseIndex,
            },
          })
        )
        .join("");
      const title = result.sectionTitle || `Section ${Number(result.sectionIndex) + 1}`;
      return `
        <section class="cms-batch-preview-group" data-batch-result-index="${resultIndex}">
          <p class="cms-batch-preview-group-title">${escapeHtml(title)}</p>
          <div class="cms-ai-preview-list">${cards}</div>
        </section>`;
    })
    .join("");

}

async function prepareBatchRowMaterial(sectionIndex) {
  const row = document.querySelector(`.cms-batch-row[data-section-index="${sectionIndex}"]`);
  if (!row) return "";

  const statusEl = row.querySelector(`.cms-batch-row-status[data-section-index="${sectionIndex}"]`);
  const pasted = row.querySelector(".cms-batch-paste")?.value.trim();
  const file = row.querySelector(".cms-batch-file")?.files?.[0];

  if (pasted) {
    state.batchPreparedMaterials[sectionIndex] = pasted;
    if (statusEl) statusEl.textContent = `Ready (${pasted.length} chars).`;
    return pasted;
  }

  if (!file) {
    throw new Error("Paste material or upload a file for this section.");
  }

  if (statusEl) statusEl.textContent = "Preparing…";
  const data = await extractMaterialRequest({ file, language: state.editingCourse?.langCode || "en" });
  const text = data.text || "";
  state.batchPreparedMaterials[sectionIndex] = text;
  const textarea = row.querySelector(".cms-batch-paste");
  if (textarea) textarea.value = text;
  if (statusEl) {
    statusEl.textContent = data.truncated
      ? `Ready (${data.originalLength} chars, truncated).`
      : `Ready (${text.length} chars).`;
  }
  return text;
}

async function batchGenerateAllSections() {
  const statusEl = $("#cms-batch-generate-status");
  const errorEl = $("#cms-batch-error");
  const btn = $("#btn-cms-batch-generate");
  if (!statusEl || !errorEl || !btn) return;

  syncSectionsMetadataFromDom();
  errorEl.textContent = "";
  const settings = getAiGenerationSettings("cms-batch");
  if (!Object.keys(settings.types).length) {
    errorEl.textContent = "Select at least one exercise type.";
    return;
  }

  if (!state.sections.length) {
    errorEl.textContent = "Add at least one section first.";
    return;
  }

  const sharedMaterial = $("#cms-batch-material")?.value.trim() || "";
  const jobs = [];
  state.sections.forEach((section, sectionIndex) => {
    const material =
      sharedMaterial ||
      section.title?.trim() ||
      `Section ${sectionIndex + 1}`;

    jobs.push({
      key: String(sectionIndex),
      sectionIndex,
      sectionId: section.id ?? null,
      sectionTitle: section.title || `Section ${sectionIndex + 1}`,
      material,
    });
  });

  if (!jobs.length) {
    errorEl.textContent = "Add at least one section first.";
    return;
  }

  statusEl.textContent = `Generating ${jobs.length} section(s)…`;
  btn.disabled = true;

  try {
    const data = await api("/api/cms/batch-generate-exercises", {
      method: "POST",
      body: {
        ...settings,
        sections: jobs,
      },
    });

    state.batchDraftResults = data.results || [];
    renderBatchPreview(state.batchDraftResults);
    const stats = data.stats || {};
    statusEl.textContent = `Done: ${stats.succeeded || 0} succeeded, ${stats.failed || 0} failed. Review and apply below.`;
    if ((stats.failed || 0) > 0) {
      const failed = state.batchDraftResults.filter((entry) => !entry.ok).map((entry) => entry.sectionTitle).join(", ");
      errorEl.textContent = failed ? `Failed: ${failed}` : "";
    }
  } catch (err) {
    statusEl.textContent = "";
    errorEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

function applyBatchResultsToSections() {
  syncSectionsMetadataFromDom();
  const selected = new Map();

  document.querySelectorAll(".cms-batch-select:checked").forEach((input) => {
    const resultIndex = Number(input.dataset.batchResultIndex);
    const exerciseIndex = Number(input.dataset.batchExerciseIndex);
    if (!selected.has(resultIndex)) selected.set(resultIndex, new Set());
    selected.get(resultIndex).add(exerciseIndex);
  });

  if (!selected.size) {
    $("#cms-batch-error").textContent = "Select at least one generated exercise.";
    return;
  }

  let appliedExercises = 0;
  const touchedSectionIndexes = new Set();
  for (const [resultIndex, exerciseIndexes] of selected.entries()) {
    const result = state.batchDraftResults[resultIndex];
    if (!result?.ok) continue;
    const sectionIndex =
      result.sectionIndex != null && state.sections[result.sectionIndex]
        ? result.sectionIndex
        : resolveImportSectionIndex(result);
    if (sectionIndex < 0) continue;
    touchedSectionIndexes.add(sectionIndex);

    const section = state.sections[sectionIndex];
    if (!section.exercises) section.exercises = [];
    (result.exercises || []).forEach((exercise, exerciseIndex) => {
      if (!exerciseIndexes.has(exerciseIndex)) return;
      section.exercises.push({
        ...exercise,
        order: section.exercises.length + 1,
      });
      appliedExercises += 1;
    });
  }

  if (!appliedExercises) {
    $("#cms-batch-error").textContent = "Could not apply selected exercises.";
    return;
  }

  renderSectionEditors();
  $("#cms-batch-error").textContent = "";
  $("#cms-batch-generate-status").textContent = `Applied ${appliedExercises} exercise(s). Save sections when ready.`;
  state.batchDraftResults = [];
  renderBatchPreview([]);
  for (const sectionIndex of touchedSectionIndexes) {
    maybeAutoFillSectionTitle(sectionIndex);
  }
  const sectionIndexes = [...touchedSectionIndexes].filter((index) => {
    const section = state.sections[index];
    return section && !String(section.banner || "").trim() && sectionHasPathTileSource(section);
  });
  if (sectionIndexes.length) {
    void autoGenerateMissingPathTilesForSections(sectionIndexes, { silent: true }).then((generated) => {
      if (generated > 0) {
        const statusEl = $("#cms-batch-generate-status");
        if (statusEl) {
          statusEl.textContent += ` · ${generated} path tile${generated === 1 ? "" : "s"} generated`;
        }
      }
    });
  }
}

function renderAiPreview(exercises) {
  renderAiPreviewGrouped([
    {
      key: "section",
      title: state.sections[state.editingSectionIndex]?.title?.trim() || "Generated exercises",
      items: (exercises || []).map((exercise, index) => ({ exercise, index })),
    },
  ]);
}

function aiDragHandleMarkup(label = "Drag to reorder question") {
  return `<span class="cms-drag-handle" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="5" cy="4" r="1.25" fill="currentColor"/><circle cx="11" cy="4" r="1.25" fill="currentColor"/><circle cx="5" cy="8" r="1.25" fill="currentColor"/><circle cx="11" cy="8" r="1.25" fill="currentColor"/><circle cx="5" cy="12" r="1.25" fill="currentColor"/><circle cx="11" cy="12" r="1.25" fill="currentColor"/></svg></span>`;
}

function flattenGroupItemsForReview(groupItems) {
  const flat = [];
  const videos = [];
  const slides = [];
  (groupItems || []).forEach(({ exercise, index: exerciseIndex }) => {
    if (!exercise) return;
    if (exercise.type === "video") {
      videos.push({ exercise, exerciseIndex });
      return;
    }
    if (exercise.type === "slides") {
      slides.push({ exercise, exerciseIndex });
      return;
    }
    const meta = {
      title: exercise.title,
      subTitle: exercise.subTitle,
      _courseGroup: exercise._courseGroup,
      _courseKey: exercise._courseKey,
      _sectionTitle: exercise._sectionTitle,
    };
    (exercise.items || []).forEach((item, itemIndex) => {
      flat.push({
        type: exercise.type || "mcquiz",
        item,
        exerciseIndex,
        itemIndex,
        included: exercise.included !== false,
        meta,
      });
    });
  });
  return { flat, videos, slides };
}

function rebuildAiDraftFromFlatQuestions(flatEntries, previousExercises) {
  const segments = [];
  for (const entry of flatEntries || []) {
    const last = segments[segments.length - 1];
    if (last && last.type === entry.type && last.included === entry.included) {
      last.items.push(entry.item);
    } else {
      segments.push({
        type: entry.type,
        included: entry.included,
        items: [entry.item],
        meta: entry.meta || {},
      });
    }
  }

  const priorPool = (Array.isArray(previousExercises) ? previousExercises : []).filter(
    (exercise) => exercise?.type && !isSideCardExercise(exercise)
  );
  const usedPrior = new Set();

  return segments.map((segment) => {
    let priorIndex = priorPool.findIndex(
      (exercise, index) => !usedPrior.has(index) && exercise.type === segment.type
    );
    if (priorIndex < 0) {
      priorIndex = priorPool.findIndex((exercise) => exercise.type === segment.type);
    }
    const prior = priorIndex >= 0 ? priorPool[priorIndex] : null;
    if (priorIndex >= 0) usedPrior.add(priorIndex);
    const fallback = priorPool[0] || segment.meta;
    return {
      type: segment.type,
      title: prior?.title || segment.meta?.title || exerciseTypeShortLabel(segment.type),
      subTitle: prior?.subTitle || segment.meta?.subTitle || exerciseSubTitleForType(segment.type),
      included: segment.included,
      items: segment.items,
      _courseGroup: prior?._courseGroup ?? segment.meta?._courseGroup ?? fallback?._courseGroup,
      _courseKey: prior?._courseKey ?? segment.meta?._courseKey ?? fallback?._courseKey,
      _sectionTitle: prior?._sectionTitle ?? segment.meta?._sectionTitle ?? fallback?._sectionTitle,
    };
  });
}

function readFlatQuestionBlockFromDom(block) {
  const type = block.dataset.itemType || "mcquiz";
  const included = Boolean(block.querySelector(".cms-ai-select")?.checked);
  if (isTopicExerciseType(type)) {
    return {
      type,
      included,
      item: {
        topic: block.querySelector('[data-field="topic"]')?.value.trim() || "",
        correctAnswer:
          block.querySelector('[data-field="correctAnswer"]')?.value.trim() ||
          "Any clear, relevant spoken answer is acceptable.",
        image: block.querySelector(".cms-ai-q-image-value")?.value.trim() || null,
      },
    };
  }
  const options = [...block.querySelectorAll(".cms-ai-option-row")]
    .map((row) => ({
      text: row.querySelector(".cms-ai-opt-text")?.value.trim() || "",
      isCorrect: Boolean(row.querySelector('input[type="radio"]')?.checked),
    }))
    .filter((opt) => opt.text);
  return {
    type,
    included,
    item: {
      title: block.querySelector('[data-field="title"]')?.value.trim() || "",
      options: ensureSingleCorrectOption(options),
      timeLimit:
        Number(block.querySelector(".cms-ai-item-time")?.value) ||
        (type === "fastmcquiz" ? 10 : 15),
      image: block.querySelector(".cms-ai-q-image-value")?.value.trim() || null,
    },
  };
}

function readAiVideoExerciseFromDom(card, previous) {
  const exerciseIndex = Number(card.dataset.aiIndex);
  const previousExercise = Number.isFinite(exerciseIndex) ? previous?.[exerciseIndex] : null;
  const included = Boolean(card.querySelector(".cms-ai-select")?.checked);
  const title =
    card.querySelector(".cms-ai-edit-title")?.value.trim() ||
    previousExercise?.title?.trim() ||
    exerciseTypeShortLabel("video");
  const videoUrl = card.querySelector(".cms-ai-video-url")?.value.trim() || "";
  return {
    type: "video",
    title,
    subTitle: exerciseSubTitleForType("video"),
    included,
    items: [{ videoUrl }],
    _courseGroup: previousExercise?._courseGroup,
    _courseKey: previousExercise?._courseKey,
    _sectionTitle: previousExercise?._sectionTitle,
  };
}

function readAiSlidesExerciseFromDom(card, previous) {
  const exerciseIndex = Number(card.dataset.aiIndex);
  const previousExercise = Number.isFinite(exerciseIndex) ? previous?.[exerciseIndex] : null;
  const body = card.querySelector(".cms-ai-slides-body");
  const items = body?._collectItems ? body._collectItems() : previousExercise?.items || [];
  return {
    type: "slides",
    title:
      card.querySelector(".cms-ai-edit-title")?.value.trim() ||
      previousExercise?.title?.trim() ||
      exerciseTypeShortLabel("slides"),
    subTitle: exerciseSubTitleForType("slides"),
    included: Boolean(card.querySelector(".cms-ai-select")?.checked),
    items,
    ...(body?._collectMeta
      ? body._collectMeta()
      : typeof previousExercise?.narrate === "boolean"
        ? { narrate: previousExercise.narrate }
        : {}),
    ...(previousExercise?.speakLangCode ? { speakLangCode: previousExercise.speakLangCode } : {}),
    _courseGroup: previousExercise?._courseGroup,
    _courseKey: previousExercise?._courseKey,
    _sectionTitle: previousExercise?._sectionTitle,
  };
}

function collectAiReviewGroupFromDom(groupEl, previous) {
  const exercises = [];
  const list = groupEl.querySelector(".cms-ai-question-list");
  if (list) {
    const indices = (list.dataset.exerciseIndices || "")
      .split(",")
      .map((value) => Number(value))
      .filter(Number.isFinite);
    const groupPrevious = indices.map((index) => previous?.[index]).filter(Boolean);
    const sourceMeta = groupPrevious[0] || {};
    const flatEntries = [...list.querySelectorAll(".cms-ai-item-block")].map((block) => {
      const entry = readFlatQuestionBlockFromDom(block);
      entry.meta = {
        title: sourceMeta.title,
        subTitle: sourceMeta.subTitle,
        _courseGroup: sourceMeta._courseGroup,
        _courseKey: sourceMeta._courseKey,
        _sectionTitle: sourceMeta._sectionTitle,
      };
      return entry;
    });
    exercises.push(...rebuildAiDraftFromFlatQuestions(flatEntries, groupPrevious));
  }
  groupEl.querySelectorAll(".cms-ai-edit-card[data-type='video']").forEach((card) => {
    exercises.push(readAiVideoExerciseFromDom(card, previous));
  });
  groupEl.querySelectorAll(".cms-ai-edit-card[data-type='slides']").forEach((card) => {
    exercises.push(readAiSlidesExerciseFromDom(card, previous));
  });
  return exercises;
}

function renderAiAddQuestionRow() {
  return `
    <div class="cms-ai-add-question-row" role="group" aria-label="Add question">
      <button type="button" class="btn small cms-ai-add-question" data-add-type="mcquiz">Add MC</button>
      <button type="button" class="btn small cms-ai-add-question" data-add-type="fastmcquiz">Add Lightning round</button>
      <button type="button" class="btn small cms-ai-add-question" data-add-type="buzzin">Add Buzz In</button>
      <button type="button" class="btn small cms-ai-add-question" data-add-type="openanswer">Add Everyone Answers</button>
    </div>`;
}

function renderAiQuestionBlock(type, item, questionNumber, flatIndex, included = true) {
  const blockType = type || "mcquiz";
  const ttsControls = renderAiQuestionTtsControls(flatIndex, getAiSpeakLangCode());
  const head = `
    <div class="cms-ai-item-block-head">
      <div class="cms-ai-item-block-head-start">
        ${aiDragHandleMarkup()}
        <label class="cms-ai-include-toggle cms-ai-include-toggle--compact">
          <input type="checkbox" class="cms-ai-select" ${included ? "checked" : ""} aria-label="Include question ${questionNumber}" />
          <span class="visually-hidden">Include</span>
        </label>
        ${aiTypeBadge(blockType)}
        <span class="cms-ai-item-number">Question ${questionNumber}</span>
      </div>
      <div class="cms-ai-item-block-actions">
        ${ttsControls}
        <button type="button" class="btn ghost small cms-ai-remove-item">Remove</button>
      </div>
    </div>`;

  if (isTopicExerciseType(blockType)) {
    return `
      <div class="cms-ai-item-block cms-ai-buzzin-block" data-item-type="${blockType}" data-flat-index="${flatIndex}" data-question-number="${questionNumber}">
        ${head}
        <label class="field cms-ai-field">
          <textarea class="cms-ai-item-input cms-ai-item-textarea" data-field="topic" rows="2" placeholder="What should the student answer aloud?" aria-label="Question">${escapeHtml(item.topic || "")}</textarea>
        </label>
        ${renderAiQuestionImageField(item)}
        <label class="field cms-ai-field">
          <span>Expected answer</span>
          <textarea class="cms-ai-item-input cms-ai-item-textarea" data-field="correctAnswer" rows="2" placeholder="Acceptable answer rubric for AI scoring">${escapeHtml(item.correctAnswer || "")}</textarea>
        </label>
      </div>`;
  }

  const options = (item.options || [])
    .map(
      (opt, optIndex) => `
        <div class="cms-ai-option-row">
          <input type="radio" name="cms-ai-correct-${flatIndex}" ${opt.isCorrect ? "checked" : ""} aria-label="Correct option" />
          <textarea class="cms-ai-opt-text cms-autogrow" rows="1" placeholder="Option ${optIndex + 1}">${escapeHtml(opt.text || "")}</textarea>
        </div>`
    )
    .join("");

  return `
    <div class="cms-ai-item-block cms-ai-quiz-block" data-item-type="${escapeHtml(blockType)}" data-flat-index="${flatIndex}" data-question-number="${questionNumber}">
      ${head}
      <textarea class="cms-ai-item-input cms-ai-item-question cms-autogrow" data-field="title" rows="1" placeholder="Question text">${escapeHtml(item.title || "")}</textarea>
      ${renderAiQuestionImageField(item)}
      <label class="cms-ai-field field cms-ai-time-field">
        <span>Time (sec)</span>
        <input type="number" class="cms-ai-item-time" min="5" max="60" value="${escapeHtml(String(item.timeLimit || (blockType === "fastmcquiz" ? 10 : 15)))}" />
      </label>
      <div class="cms-ai-options-stack" aria-label="Answer options">
        ${options}
      </div>
      <div class="cms-ai-item-toolbar">
        <button type="button" class="btn ghost small cms-ai-add-option">Add option</button>
      </div>
    </div>`;
}

function renderAiVideoCard(exercise, index) {
  const included = exercise.included !== false;
  const videoUrl = exercise.items?.[0]?.videoUrl || "";
  return `
    <article class="cms-ai-preview-card cms-ai-edit-card" data-ai-index="${index}" data-type="video">
      <div class="cms-ai-preview-head">
        <label class="cms-ai-include-toggle">
          <input type="checkbox" class="cms-ai-select" data-ai-index="${index}" ${included ? "checked" : ""} aria-label="Include ${escapeHtml(exercise.title || "exercise")}" />
          <span>Include</span>
        </label>
        ${aiTypeBadge("video")}
        <div class="cms-ai-preview-meta">
          <input type="text" class="cms-ai-edit-title" value="${escapeHtml(exercise.title || "")}" placeholder="Exercise title" />
        </div>
      </div>
      <div class="cms-ai-edit-card-body">
        <label class="field">
          <span>Video URL</span>
          <input type="url" class="cms-ai-video-url" value="${escapeHtml(videoUrl)}" placeholder="https://..." />
        </label>
        ${cmsVideoPreviewMarkup(videoUrl)}
      </div>
    </article>`;
}

function renderAiSlidesCard(exercise, index) {
  const included = exercise.included !== false;
  return `
    <article class="cms-ai-preview-card cms-ai-edit-card cms-ai-slides-card" data-ai-index="${index}" data-type="slides">
      <div class="cms-ai-preview-head">
        <label class="cms-ai-include-toggle">
          <input type="checkbox" class="cms-ai-select" data-ai-index="${index}" ${included ? "checked" : ""} aria-label="${escapeHtml(cmsT("wiz.outline.include"))}" />
          <span class="visually-hidden">${escapeHtml(cmsT("wiz.outline.include"))}</span>
        </label>
        ${aiTypeBadge("slides")}
        <div class="cms-ai-preview-meta">
          <input type="text" class="cms-ai-edit-title" value="${escapeHtml(exercise.title || "").replace(/"/g, "&quot;")}" placeholder="${escapeHtml(cmsT("cms.ex.titlePlaceholder"))}" />
        </div>
      </div>
      <div class="cms-ai-edit-card-body cms-ai-slides-body" data-ai-index="${index}"></div>
    </article>`;
}

// The slide editor is the same one used in the exercise editor, mounted into each card.
function wireAiSlidesCards() {
  $("#cms-ai-preview")?.querySelectorAll('.cms-ai-edit-card[data-type="slides"]').forEach((card) => {
    const body = card.querySelector(".cms-ai-slides-body");
    const exercise = (state.aiDraftExercises || [])[Number(card.dataset.aiIndex)];
    if (body && exercise) renderSlidesBody(body, exercise);
  });
}

function renderAiReviewGroupContent(groupItems, questionOffset = 0) {
  const { flat, videos, slides } = flattenGroupItemsForReview(groupItems);
  const exerciseIndices = (groupItems || []).map(({ index }) => index).join(",");
  const questions = flat
    .map((entry, index) =>
      renderAiQuestionBlock(
        entry.type,
        entry.item,
        questionOffset + index + 1,
        questionOffset + index,
        entry.included
      )
    )
    .join("");
  const videoCards = videos.map(({ exercise, exerciseIndex }) => renderAiVideoCard(exercise, exerciseIndex)).join("");
  const slideCards = slides.map(({ exercise, exerciseIndex }) => renderAiSlidesCard(exercise, exerciseIndex)).join("");
  const hasQuestions = flat.length > 0 || (!videos.length && !slides.length);
  return {
    html: `
      ${slideCards}
      <div class="cms-ai-question-list" data-exercise-indices="${escapeHtml(exerciseIndices)}">
        ${questions || (hasQuestions ? `<p class="hint cms-ai-question-empty">No questions yet. Add one below.</p>` : "")}
      </div>
      ${videoCards}
      ${renderAiAddQuestionRow()}`,
    questionCount: flat.length,
  };
}

function collectAiDraftFromDom() {
  const container = $("#cms-ai-preview");
  if (!container) return state.aiDraftExercises || [];
  const previous = state.aiDraftExercises || [];

  const groups = container.querySelectorAll(".cms-ai-course-preview-group");
  if (groups.length) {
    const rebuilt = [];
    groups.forEach((groupEl) => {
      rebuilt.push(...collectAiReviewGroupFromDom(groupEl, previous));
    });
    state.aiDraftExercises = rebuilt;
    return rebuilt;
  }

  const list = container.querySelector(".cms-ai-question-list");
  if (list) {
    const indices = (list.dataset.exerciseIndices || "")
      .split(",")
      .map((value) => Number(value))
      .filter(Number.isFinite);
    const groupPrevious = indices.map((index) => previous?.[index]).filter(Boolean);
    const flatEntries = [...list.querySelectorAll(".cms-ai-item-block")].map(readFlatQuestionBlockFromDom);
    flatEntries.forEach((entry) => {
      const source = groupPrevious[0];
      if (source) {
        entry.meta = {
          title: source.title,
          subTitle: source.subTitle,
          _courseGroup: source._courseGroup,
          _courseKey: source._courseKey,
          _sectionTitle: source._sectionTitle,
        };
      }
    });
    const rebuilt = rebuildAiDraftFromFlatQuestions(flatEntries, groupPrevious);
    container.querySelectorAll(".cms-ai-edit-card[data-type='video']").forEach((card) => {
      rebuilt.push(readAiVideoExerciseFromDom(card, previous));
    });
    container.querySelectorAll(".cms-ai-edit-card[data-type='slides']").forEach((card) => {
      rebuilt.push(readAiSlidesExerciseFromDom(card, previous));
    });
    state.aiDraftExercises = rebuilt;
    return rebuilt;
  }

  state.aiDraftExercises = previous;
  return previous;
}

// The handle itself is the draggable element and the whole card is the drag
// picture. Making only the card draggable while a press is on the handle works in
// Chrome but not reliably in Safari or Firefox, which decide at the press.
function wireDragHandle(card, selector, { draggingClass, payload, onEnd, all = false }) {
  const handles = all ? [...card.querySelectorAll(selector)] : [card.querySelector(selector)];
  handles.filter(Boolean).forEach((handle) => {
    handle.draggable = true;
    handle.addEventListener("dragstart", (event) => {
      event.stopPropagation();
      card.classList.add(draggingClass);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", payload());
      event.dataTransfer.setDragImage(card, 24, 24);
    });
    handle.addEventListener("dragend", () => {
      card.classList.remove(draggingClass);
      onEnd();
    });
  });
}

function setupAiQuestionDrag(block, container) {
  wireDragHandle(block, ".cms-drag-handle", {
    draggingClass: "dragging-ai-question",
    payload: () => block.dataset.flatIndex || "",
    onEnd: () => {
      collectAiDraftFromDom();
      renderAiPreviewStep();
    },
  });

  block.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const dragging = container.querySelector(".dragging-ai-question");
    if (!dragging || dragging === block) return;
    const rect = block.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    container.insertBefore(dragging, after ? block.nextSibling : block);
  });
}

function wireAiQuestionLists() {
  document.querySelectorAll(".cms-ai-question-list").forEach((list) => {
    list.querySelectorAll(".cms-ai-item-block").forEach((block) => {
      setupAiQuestionDrag(block, list);
    });
  });
}

function existingSectionIndexByTitle(title) {
  const needle = String(title || "").trim();
  if (!needle) return -1;
  return state.sections.findIndex((section) => section.title?.trim() === needle);
}

function readAiCoursePublishAction(index, hasMatch) {
  const include = document.querySelector(`.cms-ai-publish-include[data-publish-index="${index}"]`);
  if (include && !include.checked) return "skip";
  const checked = document.querySelector(`input[name="cms-ai-publish-dest-${index}"]:checked`);
  return hasMatch && checked?.value === "append" ? "append" : "create";
}

function renderAiPublishSummary() {
  const summary = $("#cms-ai-publish-summary");
  if (!summary) return;

  if (state.aiCourseMode) {
    const groups = selectedAiCourseGroups();
    const countQuestions = (group) =>
      group.exercises.reduce((n, exercise) => (isSideCardExercise(exercise) ? n : n + (exercise.items?.length || 0)), 0);
    if (!groups.length) {
      summary.innerHTML = `<p>${escapeHtml(cmsT("wiz.publish.none"))}</p>`;
      return;
    }
    const totalQuestions = groups.reduce((sum, group) => sum + countQuestions(group), 0);
    const rows = groups
      .map((group, index) => {
        const match = existingSectionIndexByTitle(group.sectionTitle);
        const title = escapeHtml(group.sectionTitle);
        const choice =
          match >= 0
            ? `<fieldset class="cms-ai-publish-choice">
                <legend>${escapeHtml(cmsT("wiz.publish.exists", { title: group.sectionTitle }))}</legend>
                <label><input type="radio" name="cms-ai-publish-dest-${index}" value="create" checked /> ${escapeHtml(cmsT("wiz.publish.makeNew"))}</label>
                <label><input type="radio" name="cms-ai-publish-dest-${index}" value="append" /> ${escapeHtml(cmsT("wiz.publish.addTo"))}</label>
              </fieldset>`
            : "";
        return `
          <li class="cms-ai-publish-row">
            <label class="cms-ai-publish-save">
              <input type="checkbox" class="cms-ai-publish-include" data-publish-index="${index}" checked />
              <span><strong>${title}</strong><small>${escapeHtml(cmsCount("wiz.n.questions", countQuestions(group)))}</small></span>
            </label>
            ${choice}
          </li>`;
      })
      .join("");
    summary.innerHTML = `
      <p class="cms-ai-publish-lead">${escapeHtml(cmsT("wiz.publish.lead", {
          sections: cmsCount("wiz.n.sections", groups.length),
          questions: cmsCount("wiz.n.questions", totalQuestions),
        }))}</p>
      <ul class="cms-ai-publish-list">${rows}</ul>`;
    return;
  }

  const drafts = collectAiDraftFromDom();
  const selected = drafts.filter((exercise) => exercise.included !== false);
  const itemCount = selected.reduce((sum, exercise) => sum + (exercise.items?.length || 0), 0);
  if (!selected.length) {
    summary.innerHTML = `<p>No exercises selected. Go back to Review and include at least one.</p>`;
    return;
  }
  const lines = selected
    .map(
      (exercise) =>
        `<li>${escapeHtml(exercise.title)} - ${escapeHtml(exercise.subTitle || exercise.type)} (${exercise.items.length})</li>`
    )
    .join("");
  summary.innerHTML = `
    <p>${selected.length} exercise(s), ${itemCount} item(s) will be saved into this section.</p>
    <ul>${lines}</ul>`;
}

function syncAiFileNameLabel() {
  const input = $("#cms-ai-file");
  const dropLabel = $("#cms-ai-file-drop-label");
  const meta = $("#cms-ai-file-name");
  const dropZone = $("#cms-ai-file-drop");
  const files = getAiSelectedFiles();
  renderAiFileList();
  if (!dropLabel) return;
  if (!files.length) {
    dropLabel.textContent = cmsT("wiz.file.choose");
    if (meta) {
      meta.hidden = true;
      meta.textContent = "";
    }
    dropZone?.classList.remove("has-file");
    if (input) input.value = "";
    syncAiMaterialState();
    return;
  }
  if (files.length === 1) {
    const file = files[0];
    dropLabel.textContent = file.name.length > 30 ? `${file.name.slice(0, 27)}…` : file.name;
    if (meta) {
      meta.hidden = false;
      meta.textContent = formatAiFileSize(file.size);
    }
  } else {
    dropLabel.textContent = cmsT("wiz.file.selected", { n: files.length });
    if (meta) {
      meta.hidden = false;
      const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
      meta.textContent = formatAiFileSize(totalBytes);
    }
  }
  dropZone?.classList.add("has-file");
  syncAiMaterialState();
}

async function extractAiMaterial(options = {}) {
  const statusEl = options.statusEl || $("#cms-ai-extract-status") || $("#cms-ai-generate-status");
  const errorEl = $("#cms-ai-error");
  const previewEl = $("#cms-ai-material-preview");
  const manageBusy = options.manageBusy !== false;
  if (!errorEl || !previewEl) return false;

  setCmsError(errorEl, "");

  try {
    const files = getAiSelectedFiles();
    const pasted = $("#cms-ai-paste")?.value.trim();
    const videoUrl = $("#cms-ai-video-url")?.value.trim();
    if (!files.length && !pasted && !videoUrl) {
      throw new Error(cmsT("wiz.needMaterial"));
    }

    if (options.showProgress !== false) {
      beginMaterialExtractProgress(files, pasted, videoUrl);
    } else if (statusEl && !options.silentStatus) {
      statusEl.hidden = false;
      statusEl.textContent = cmsT("wiz.material.preparing");
    }
    if (manageBusy) setAiWizardBusy(true);

    const data = await extractMaterialRequest({
      files,
      pasted,
      videoUrl,
      language: getAiSpeakLangCode(),
      maxChars: options.forCourse || state.aiCourseMode ? 40000 : undefined,
      onPrepareFile: (uploadFile) => {
        if (statusEl && uploadFile.size > MATERIAL_IMAGE_TARGET_BYTES && isImageMaterialFile(uploadFile)) {
          statusEl.hidden = false;
          statusEl.textContent = cmsT("cms.ai.compressingFile", { name: uploadFile.name });
        }
      },
    });

    state.aiMaterialText = data.text || "";
    if (Array.isArray(data.imageAssets)) {
      state.aiMaterialAssets = data.imageAssets;
    }
    previewEl.value = state.aiMaterialText;
    previewEl.hidden = true;
    if (options.showProgress !== false) {
      finishMaterialExtractProgress(data, { keepForGenerate: options.keepForGenerate });
    } else if (statusEl && !options.silentStatus) {
      const filePrefix = data.fileCount > 1 ? cmsT("wiz.extract.filesPrefix", { n: data.fileCount }) : "";
      const assetSuffix =
        data.imageAssetCount > 0 ? cmsT("wiz.extract.figuresExtra", { n: data.imageAssetCount }) : "";
      statusEl.hidden = false;
      statusEl.textContent = data.truncated
        ? cmsT("wiz.extract.statusTruncated", { prefix: filePrefix, n: data.originalLength, extra: assetSuffix })
        : cmsT("wiz.extract.statusReady", { prefix: filePrefix, n: state.aiMaterialText.length, extra: assetSuffix });
      if (data.source === "video") {
        statusEl.textContent += data.captionUrl ? cmsT("wiz.extract.videoTranscribed") : cmsT("wiz.extract.videoUploaded");
      } else if (data.source === "audio") {
        statusEl.textContent += cmsT("wiz.extract.audioTranscribed");
      } else if (data.source === "image") {
        statusEl.textContent += cmsT("wiz.extract.imageConverted");
      }
    }
    syncAiMaterialState();
    renderMaterialAssetLibrary();
    return true;
  } catch (err) {
    abortMaterialExtractProgress();
    if (statusEl) {
      statusEl.textContent = "";
      statusEl.hidden = true;
    }
    setCmsError(errorEl, friendlyCourseError(err));
    return false;
  } finally {
    if (manageBusy) setAiWizardBusy(false);
  }
}

// ---- Generation that keeps running while the teacher works elsewhere ----
// A job is one section's generation. It reports into the wizard's progress card
// until "Keep working while this runs" detaches it; after that it reports into
// the tray at the bottom right and keeps its result for Review.
function reportAiJob(job, pct, label, options = {}) {
  job.pct = pct;
  if (label !== undefined) job.label = label;
  if (options.detail !== undefined) job.detail = options.detail;
  if (job.detached) renderAiJobTray();
  else setAiGenProgress(pct, label, options);
}

function startAiJobTicker(job, from, to, durationMs) {
  job.ticker = { from, to, durationMs, startedAt: Date.now() };
  if (job.detached) return;
  startAiGenEtaCountdown(durationMs);
  startAiGenProgressTicker(from, to, durationMs);
}

function stopAiJobTicker(job) {
  job.ticker = null;
  if (job.detached) return;
  stopAiGenProgressTicker();
  stopAiGenEtaTicker();
}

function createAiJob(details) {
  if (!state.aiJobs) state.aiJobs = [];
  const section = state.sections[state.editingSectionIndex];
  const job = {
    id: `ai-job-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
    courseId: state.editingCourse?.id ?? null,
    courseName: state.editingCourse?.name || "",
    sectionIndex: state.editingSectionIndex,
    sectionId: section?.id ?? null,
    sectionTitle: section?.title?.trim() || "",
    detached: false,
    status: "running",
    pct: 0,
    label: "",
    detail: "",
    ticker: null,
    startedAt: Date.now(),
    result: null,
    error: "",
    ...details,
  };
  state.aiJobs.push(job);
  state.aiActiveJob = job;
  const bgOption = $("#cms-ai-gen-progress-bg");
  if (bgOption) bgOption.hidden = false;
  return job;
}

function finishAiJob(job, patch) {
  Object.assign(job, patch, { ticker: null, finishedAt: Date.now() });
  if (state.aiActiveJob === job) state.aiActiveJob = null;
  const bgOption = $("#cms-ai-gen-progress-bg");
  if (bgOption && !job.detached) bgOption.hidden = true;
  renderAiJobTray();
}

function runAiGenerationInBackground() {
  const job = state.aiActiveJob;
  if (!job || job.detached || job.status !== "running") return;
  job.detached = true;
  state.aiActiveJob = null;
  stopAiGenProgressTicker();
  stopAiGenEtaTicker();
  setAiWizardBusy(false);
  resetAiGeneratePanel({ openChooser: true, keepCourseDetails: true });
  renderAiJobTray();
  showCmsToast("Generating in the background. Follow it at the bottom right.", { variant: "info" });
}

function aiJobDisplayPct(job) {
  if (job.status !== "running") return job.status === "done" ? 100 : job.pct || 0;
  if (!job.ticker) return job.pct || 0;
  const t = Math.min(1, (Date.now() - job.ticker.startedAt) / job.ticker.durationMs);
  return Math.max(job.pct || 0, job.ticker.from + (job.ticker.to - job.ticker.from) * t);
}

let aiJobTrayTimer = null;

function renderAiJobTray() {
  const jobs = (state.aiJobs || []).filter((job) => job.detached);
  let tray = $("#cms-ai-job-tray");
  if (!jobs.length) {
    tray?.remove();
    clearInterval(aiJobTrayTimer);
    aiJobTrayTimer = null;
    return;
  }
  if (!tray) {
    tray = document.createElement("div");
    tray.id = "cms-ai-job-tray";
    tray.className = "cms-ai-job-tray";
    tray.setAttribute("aria-live", "polite");
    document.body.appendChild(tray);
    tray.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-job-action]");
      if (!button) return;
      const job = (state.aiJobs || []).find((entry) => entry.id === button.dataset.jobId);
      if (!job) return;
      if (button.dataset.jobAction === "dismiss") {
        state.aiJobs = state.aiJobs.filter((entry) => entry !== job);
        renderAiJobTray();
      } else if (button.dataset.jobAction === "review") {
        void openAiJobResult(job);
      }
    });
  }
  tray.innerHTML = jobs
    .map((job) => {
      const where = [job.courseName, job.sectionTitle].filter(Boolean).join(" · ") || "New section";
      const pct = Math.round(aiJobDisplayPct(job));
      const running = job.status === "running";
      const headline = running
        ? job.label || "Generating…"
        : job.status === "done"
          ? `Ready · ${job.result?.exercises?.length || 0} exercise(s)`
          : "Generation failed";
      const note = running
        ? `Elapsed ${formatElapsed(Date.now() - job.startedAt)}`
        : job.status === "error"
          ? job.error
          : "";
      const actions = running
        ? ""
        : `<div class="cms-ai-job-actions">${
            job.status === "done"
              ? `<button type="button" class="btn primary small" data-job-action="review" data-job-id="${escapeHtml(job.id)}">Review</button>`
              : ""
          }<button type="button" class="btn ghost small" data-job-action="dismiss" data-job-id="${escapeHtml(job.id)}">Dismiss</button></div>`;
      return `<section class="cms-ai-job is-${job.status}">
        <p class="cms-ai-job-where">${escapeHtml(where)}</p>
        <p class="cms-ai-job-label">${escapeHtml(headline)}</p>
        <div class="cms-ai-job-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div class="cms-ai-job-bar" style="width:${pct}%"></div></div>
        ${note ? `<p class="cms-ai-job-note">${escapeHtml(note)}</p>` : ""}
        ${actions}
      </section>`;
    })
    .join("");
  if (!aiJobTrayTimer) aiJobTrayTimer = setInterval(renderAiJobTray, 1000);
  if (!jobs.some((job) => job.status === "running")) {
    clearInterval(aiJobTrayTimer);
    aiJobTrayTimer = null;
  }
}

// Takes the teacher back to the section the job was started from, at the review step.
async function openAiJobResult(job) {
  if (!job.result) return;
  if (
    state.aiWizardActive &&
    (state.aiDraftExercises?.length || state.aiMaterialText) &&
    !confirm("Close the generation you have open and review this one instead?")
  ) {
    return;
  }
  const onEditScreen = Boolean(document.querySelector("#screen-cms-edit.active"));
  if (!(onEditScreen && state.editingCourse?.id === job.courseId)) {
    await openCourseEditor(job.courseId);
    if (state.editingCourse?.id !== job.courseId) return;
  }
  switchTab("sections");
  let index = job.sectionId != null ? state.sections.findIndex((section) => section.id === job.sectionId) : -1;
  if (index < 0 && job.sectionId == null && state.sections[job.sectionIndex]?.title?.trim() === job.sectionTitle) {
    index = job.sectionIndex;
  }
  if (index < 0) {
    index = ensureBlankSectionIndex();
    renderSectionEditors();
  }
  openSectionExercises(index, { ai: true, skipMetaSync: true });

  state.aiMaterialText = job.material;
  state.aiMaterialAssets = job.imageAssets || [];
  state.aiDraftExercises = job.result.exercises;
  if (AI_TEMPLATES[job.settings.template]) applyAiTemplate(job.settings.template);
  resetAiReviewAgent();
  renderAiPreview(state.aiDraftExercises);
  renderMaterialAssetLibrary();
  showAiGenSummary(job.result.summary);
  setAiWizardStep(3);
  state.aiJobs = (state.aiJobs || []).filter((entry) => entry !== job);
  renderAiJobTray();
  if (state.cmsTtsAvailable && job.result.exercises.length) {
    state.aiQuestionTts = {};
    void prefetchExerciseQuestionTts(state.aiDraftExercises, job.settings.speakLangCode, {
      statusEl: $("#cms-ai-generate-status"),
      useDraftKeys: true,
      silent: true,
    });
  }
}

document.addEventListener("click", (event) => {
  if (event.target.closest("#btn-cms-ai-run-background")) runAiGenerationInBackground();
  if (event.target.closest("#btn-cms-ai-stop")) state.aiAbort?.abort();
});

window.addEventListener("beforeunload", (event) => {
  if ((state.aiJobs || []).some((job) => job.status === "running")) {
    event.preventDefault();
    event.returnValue = "";
  }
});

// Where a video job is, in words and as a share of the bar. Phases with no
// count of their own creep forward while they last, so the bar keeps moving.
function aiVideoPhase(job) {
  const status = String(job?.status || "").toLowerCase();
  const done = Number(job?.segmentsDone) || 0;
  const total = Number(job?.segmentCount) || 0;
  const part = total > 0 ? Math.min(1, done / total) : null;
  switch (status) {
    case "queued":
      return { at: 0.02, room: 0.02, creepSec: 60, label: "Waiting for a free video renderer…", detail: "Other videos are being made. Yours starts by itself." };
    case "planning":
      return { at: 0.05, room: 0.1, creepSec: 40, label: "Writing the lesson plan…", detail: "Uncle Tommy is planning the scenes." };
    case "voicing":
      return part == null
        ? { at: 0.15, room: 0.05, creepSec: 20, label: "Recording the voice…", detail: "Uncle Tommy is reading the script aloud." }
        : { at: 0.15 + 0.3 * part, room: 0, creepSec: 1, label: `Recording the voice (${done} of ${total})…`, detail: "Uncle Tommy is reading the script aloud." };
    case "rendering":
      return part == null
        ? { at: 0.45, room: 0.1, creepSec: 60, label: "Rendering the video…", detail: "This is the slowest step." }
        : { at: 0.45 + 0.5 * part, room: 0, creepSec: 1, label: `Rendering the video (${Math.round(part * 100)}%)…`, detail: "This is the slowest step." };
    case "saving":
      return { at: 0.96, room: 0.03, creepSec: 10, label: "Saving the video…", detail: "Almost there." };
    case "completed":
      return { at: 1, room: 0, creepSec: 1, label: "Video ready", detail: "" };
    default:
      return { at: 0.03, room: 0.02, creepSec: 20, label: "Starting the video…", detail: "" };
  }
}

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// Drives the generation bar from `start` to `end` percent while one video is
// made, with the phase in words and the time so far so it never looks stuck.
function startAiVideoProgress({ aiJob, start, end, prefix = "" }) {
  const startedAt = Date.now();
  let job = null;
  let status = "";
  let phaseSince = startedAt;
  let shown = start;
  const render = () => {
    const phase = aiVideoPhase(job);
    const creep = phase.room * (1 - Math.exp(-(Date.now() - phaseSince) / (phase.creepSec * 1000)));
    const pct = Math.max(shown, start + (end - start) * Math.min(1, phase.at + creep));
    shown = pct;
    reportAiJob(aiJob, pct, `${prefix}${phase.label}`, {
      detail: phase.detail ? `${phase.detail} Keep this page open until it finishes.` : "",
      eta: `Elapsed ${formatElapsed(Date.now() - startedAt)} · videos usually take a few minutes`,
    });
  };
  const timer = setInterval(render, 1000);
  render();
  return {
    update(next) {
      job = next;
      const nextStatus = String(next?.status || "").toLowerCase();
      if (nextStatus !== status) {
        status = nextStatus;
        phaseSince = Date.now();
      }
      render();
    },
    stop() {
      clearInterval(timer);
    },
  };
}

async function createAiVideoExercise(script, { onUpdate, onLog, sectionTitle = "Lesson", quiet = () => false } = {}) {
  const trimmed = String(script || "").trim();
  if (!trimmed) {
    throw new Error("Prepare or paste a script first.");
  }

  const renderLog = (logs) => {
    const videoLog = $("#cms-ai-video-log");
    if (!videoLog || quiet()) return;
    const lines = Array.isArray(logs) ? logs.filter(Boolean) : [];
    if (!lines.length) {
      videoLog.hidden = true;
      videoLog.textContent = "";
      return;
    }
    videoLog.hidden = false;
    videoLog.textContent = lines.join("\n");
    videoLog.scrollTop = videoLog.scrollHeight;
    if (typeof onLog === "function") onLog(lines);
  };

  renderLog(["Queued."]);
  const started = await api("/api/video", {
    method: "POST",
    body: { text: trimmed },
  });

  const finished = await pollVideoGenerationJob(started.jobId, {
    onUpdate: (data) => {
      renderLog(data.logs);
      if (typeof onUpdate === "function") onUpdate(data);
    },
  });

  if (!finished.videoUrl) {
    throw new Error("Video job completed, but no video URL was returned.");
  }

  return {
    type: "video",
    title: `${sectionTitle} video`,
    subTitle: exerciseSubTitleForType("video"),
    items: [{ videoUrl: finished.videoUrl }],
    included: true,
  };
}

async function generateAiExercises(options = {}) {
  const statusEl = $("#cms-ai-generate-status");
  const errorEl = $("#cms-ai-error");
  const btn = $("#btn-cms-ai-next");
  if (!statusEl || !errorEl) return false;

  let material = getAiMaterialText();
  const llmTypes = aiLlmTypeCounts();
  const wantsVideo = aiWantsVideo();
  const settings = getAiGenerationSettings();
  const manageBusy = options.manageBusy !== false;
  let job = null;
  let detailsTask = null;

  errorEl.textContent = "";
  if (manageBusy) setAiWizardBusy(true);

  try {
    if (!material) {
      const files = getAiSelectedFiles();
      const pasted = $("#cms-ai-paste")?.value.trim();
      const videoUrl = $("#cms-ai-video-url")?.value.trim();
      if (files.length || pasted || videoUrl) {
        const prepared = await extractAiMaterial({
          manageBusy: false,
          showProgress: true,
          keepForGenerate: true,
          forCourse: state.aiCourseMode,
          silentStatus: true,
        });
        if (!prepared) {
          resetAiGenProgress();
          return false;
        }
        material = getAiMaterialText();
      }
    } else {
      resetAiGenProgress();
      setAiGenProgress(20, "Material ready", {
        detail: `${material.length.toLocaleString()} characters loaded from your source.`,
        eta: "",
      });
    }
    if (!material) {
      resetAiGenProgress();
      setCmsError(
        errorEl,
        isAiVideoOnly() ? "Paste or upload a lesson script first." : "Add source material first."
      );
      return false;
    }
    if (!Object.keys(llmTypes).length && !wantsVideo) {
      resetAiGenProgress();
      setCmsError(errorEl, "Select at least one exercise type.");
      return false;
    }

    detailsTask = beginCourseDetails([
      {
        title: state.sections?.[state.editingSectionIndex]?.title?.trim() || "",
        content: String(material).slice(0, 1200),
      },
    ]);

    const generatingLabel =
      wantsVideo && !Object.keys(llmTypes).length
        ? "Generating video…"
        : getAiInstructions()
          ? "Applying your prompt, then generating exercises…"
          : "Generating exercises…";
    const genDurationMs = estimateExerciseGenerationMs(material, llmTypes);
    // Everything the run needs is read now: once it is detached the wizard is reset.
    job = createAiJob({
      material,
      settings,
      imageAssets: [...(state.aiMaterialAssets || [])],
    });
    const instructions = getAiInstructions();
    const videoCount = getAiTypeCounts().video || 1;
    const sectionTitle = job.sectionTitle || "Lesson";
    const foreground = () => !job.detached;
    reportAiJob(job, 45, generatingLabel, {
      detail: describeExerciseGenerationDetail(material, llmTypes),
    });
    // With a video the exercises only get the first part of the bar: the video takes minutes.
    const hasLlmTypes = Object.keys(llmTypes).length > 0;
    const exerciseEnd = wantsVideo ? 62 : 88;
    if (hasLlmTypes) startAiJobTicker(job, 45, exerciseEnd, genDurationMs);

    let exercises = [];

    if (hasLlmTypes) {
      const data = await api("/api/cms/generate-exercises", {
        method: "POST",
        body: {
          material,
          langCode: settings.langCode,
          difficulty: settings.difficulty,
          types: llmTypes,
          instructions: instructions || undefined,
          imageAssets: job.imageAssets.length ? job.imageAssets : undefined,
        },
      });
      exercises = data.exercises || [];
      exercises = autoApplyMaterialImagesToExercises(exercises, job.imageAssets);
      const stats = data.stats || {};
      const autoImageStats = data.autoImageStats || {};
      stopAiJobTicker(job);
      reportAiJob(job, wantsVideo ? 64 : 90, "Finishing…", {
        detail: `Generated ${stats.generated || exercises.length} item(s). Attaching images and preparing preview.`,
        eta: "",
      });
      if (!options.silentStatus && foreground()) {
        if (autoImageStats.generated > 0) {
          statusEl.textContent = `Generated exercises with ${autoImageStats.generated} auto image${
            autoImageStats.generated === 1 ? "" : "s"
          }.`;
        } else if (stats.partial) {
          statusEl.textContent = `Generated ${stats.generated || exercises.length} item(s) (partial).`;
        }
      }
    }

    if (wantsVideo) {
      const videoFrom = hasLlmTypes ? 64 : 45;
      const videoTo = 95;
      for (let i = 0; i < videoCount; i++) {
        const slice = (videoTo - videoFrom) / videoCount;
        const videoProgress = startAiVideoProgress({
          aiJob: job,
          start: videoFrom + slice * i,
          end: videoFrom + slice * (i + 1),
          prefix: videoCount > 1 ? `Video ${i + 1} of ${videoCount}: ` : "",
        });
        let videoExercise;
        try {
          videoExercise = await createAiVideoExercise(material, {
            sectionTitle,
            quiet: () => job.detached,
            onUpdate: (data) => videoProgress.update(data),
          });
        } finally {
          videoProgress.stop();
        }
        if (videoCount > 1) videoExercise.title = `${sectionTitle} video ${i + 1}`;
        if (settings.speakLangCode) videoExercise.speakLangCode = settings.speakLangCode;
        exercises.push(videoExercise);
      }
    }

    if (settings.speakLangCode) {
      exercises = exercises.map((exercise) => ({ ...exercise, speakLangCode: settings.speakLangCode }));
    }
    exercises = sortExercisesByAiTypeOrder(exercises);

    if (job.detached) {
      // The wizard has moved on: keep the result for Review instead of drawing it.
      finishAiJob(job, {
        status: "done",
        result: { exercises, summary: buildAiGenSummaryFromExercises(exercises) },
      });
      await maybeAutoFillCourseDetails({
        task: detailsTask,
        includeDrafts: true,
        draftExercises: exercises,
      });
      showCmsToast(
        exercises.length
          ? `Generation finished for ${job.sectionTitle || "your section"}. Open Review at the bottom right.`
          : "Generation finished but nothing was generated.",
        { variant: exercises.length ? "success" : "info", durationMs: 8000 }
      );
      return false;
    }

    finishAiJob(job, { status: "done", result: null });
    state.aiJobs = (state.aiJobs || []).filter((entry) => entry !== job);
    state.aiDraftExercises = exercises;
    resetAiReviewAgent();
    renderAiPreview(state.aiDraftExercises);
    renderMaterialAssetLibrary();
    stopAiGenProgressTicker();
    stopAiGenEtaTicker();
    if (state.cmsTtsAvailable && exercises.length) {
      setAiGenProgress(wantsVideo ? 96 : 92, "Generating speech previews…", {
        detail: "Creating voice audio for each question.",
      });
      state.aiQuestionTts = {};
      await prefetchExerciseQuestionTts(state.aiDraftExercises, settings.speakLangCode, {
        statusEl,
        useDraftKeys: true,
        silent: true,
      });
    }
    if (detailsTask || emptyCourseDetailFields().estimatedMinutes) {
      setAiGenProgress(96, cmsT("cms.ai.fillingDetails"));
      await maybeAutoFillCourseDetails({ task: detailsTask, includeDrafts: true });
    }
    setAiGenProgress(100, "Done", { detail: "Exercises are ready to review.", eta: "" });
    if (!options.silentStatus) {
      const withImages = exercises.reduce(
        (count, exercise) => count + (exercise.items || []).filter((item) => item?.image).length,
        0
      );
      const imageNote = withImages ? ` · ${withImages} question image(s) attached` : "";
      statusEl.textContent = exercises.length
        ? `Ready with ${exercises.length} exercise(s)${imageNote}. Edit, then continue.`
        : "Nothing was generated.";
    }
    showAiGenSummary(buildAiGenSummaryFromExercises(exercises));
    return exercises.length > 0;
  } catch (err) {
    if (job?.detached) {
      finishAiJob(job, { status: "error", error: err.message });
      showCmsToast(`Generation failed: ${err.message}`, { variant: "error", durationMs: 8000 });
      return false;
    }
    if (job) {
      finishAiJob(job, { status: "error", error: err.message });
      state.aiJobs = (state.aiJobs || []).filter((entry) => entry !== job);
    }
    stopAiGenProgressTicker();
    stopAiGenEtaTicker();
    resetAiGenProgress();
    if (detailsTask && courseDetailsTask === detailsTask) cancelCourseDetails();
    statusEl.textContent = "";
    statusEl.hidden = true;
    setCmsError(errorEl, err.message);
    return false;
  } finally {
    if (manageBusy && !job?.detached) setAiWizardBusy(false);
  }
}

function selectedAiExercises() {
  return orderSlidesFirst(collectAiDraftFromDom()).filter((exercise) => {
    if (exercise.included === false) return false;
    if (exercise.type === "slides") return exercise.items.some((item) => item.title || (item.bullets || []).length);
    if (exercise.type === "video") return exercise.items.some((item) => item.videoUrl);
    if (isTopicExerciseType(exercise.type)) return exercise.items.some((item) => item.topic);
    return exercise.items.some((item) => item.title && (item.options || []).length >= 2);
  });
}

function addAiExercisesToSection() {
  const sectionIndex = state.editingSectionIndex;
  if (sectionIndex == null) return 0;

  syncExercisesFromDomIfRendered();
  const section = state.sections[sectionIndex];
  if (!section) return 0;

  const picks = selectedAiExercises();
  if (!picks.length) {
    $("#cms-ai-error").textContent = "Select at least one generated exercise.";
    return 0;
  }

  if (!section.exercises) section.exercises = [];
  const beforeCount = section.exercises.length;
  picks.forEach((exercise) => {
    const { included: _included, ...rest } = exercise;
    section.exercises.push({
      ...rest,
      order: section.exercises.length + 1,
    });
  });

  state.expandedExerciseIndex = null;
  renderExerciseEditors({ skipReveal: true });
  const added = picks.length;
  maybeAutoFillSectionTitle(sectionIndex, section.exercises);
  void maybeAutoGenerateSectionPathTile(sectionIndex);
  return added;
}

async function publishAiExercises() {
  if (state.aiCourseMode) {
    await publishAiCourse();
    return;
  }
  const errorEl = $("#cms-ai-error");
  const statusEl = $("#cms-ai-generate-status");
  const btn = $("#btn-cms-ai-publish");
  if (!errorEl || !statusEl || !btn) return;

  errorEl.textContent = "";
  let added = state.aiPublishStagedCount;
  if (added > 0) {
    state.aiPublishStagedCount = 0;
  } else {
    added = addAiExercisesToSection();
  }
  if (!added) return;

  const savedText = cmsT("cms.ai.savedSection", { exercises: cmsCount("wiz.n.exercises", added) });
  await saveCourseStructure({
    errorEl,
    statusEl,
    btn,
    successMessage: savedText,
  });
  if (!errorEl.innerHTML.trim()) {
    if (Object.values(emptyCourseDetailFields()).some(Boolean) && statusEl) {
      statusEl.textContent = cmsT("cms.ai.fillingDetails");
    }
    await maybeAutoFillCourseDetails();
    showCmsToast(savedText);
    $("#cms-exercises-status").textContent = savedText;
    cleanupSectionsAfterAiPublish(state.editingSectionIndex);
    state.expandedExerciseIndex = null;
    state.exercisesSaveUnlocked = true;
    syncExercisesSaveButton();
    $("#cms-exercises-view")?.classList.remove("is-ai-publish-playlist");
    resetAiGeneratePanel({ openChooser: false });
    renderExerciseEditors({ skipReveal: true });
    syncAiIdleUi();
    syncAiPublishPlaylistUi();
  }
}

async function handleAiWizardNext() {
  if (state.aiWizardBusy) return;
  const errorEl = $("#cms-ai-error");
  const step = state.aiWizardStep;

  if (step === 1) {
    if (state.aiMaterialIngestBusy) {
      setCmsError(errorEl, cmsT("cms.ai.fileStillPreparing"));
      setAiUploadStatus(cmsT("cms.ai.fileStillPreparing"), { isError: true });
      return;
    }
    if (state.aiCourseMode) {
      if (!hasAiMaterialSource()) {
        if (!errorEl?.textContent?.trim()) {
          setCmsError(errorEl, cmsT("cms.ai.needMaterialSource"));
        }
        return;
      }
      setCmsError(errorEl, "");
      resetAiGenProgress();
      setAiGenProgress(0, cmsT("wiz.progress.buildingOutline"));
      setAiWizardBusy(true, cmsT("wiz.progress.buildingOutline"));
      let analyzed = false;
      try {
        analyzed = await analyzeAiCoursePlan({ manageBusy: false, silentStatus: true });
        if (analyzed) setAiGenProgress(100, cmsT("wiz.progress.outlineReady"));
        else resetAiGenProgress();
      } finally {
        setAiWizardBusy(false);
      }
      // setAiWizardStep ignores changes while busy, so move on only after it is cleared.
      if (analyzed) {
        setAiWizardStep(2);
        resetAiGenProgress();
      }
      return;
    }
    if (!hasAiMaterialSource()) {
      if (!errorEl?.textContent?.trim()) {
        setCmsError(errorEl, cmsT("cms.ai.needMaterialSource"));
      }
      return;
    }
    setCmsError(errorEl, "");
    setAiWizardStep(2);
    return;
  }

  if (errorEl) setCmsError(errorEl, "");

  if (step === 2) {
    if (state.aiCourseMode) {
      if (hasAiPreviewReady()) {
        renderAiPreviewStep();
        setAiWizardStep(3);
        return;
      }
      setCmsError(errorEl, cmsT("wiz.reviewOutlineFirst"));
      return;
    }
    const types = getAiTypeCounts();
    if (!Object.keys(types).length) {
      setCmsError(errorEl, "Pick a template or at least one custom exercise type.");
      return;
    }
    if (hasAiPreviewReady()) {
      autoApplyMaterialImagesToDraft();
      renderAiPreviewStep();
      setAiWizardStep(3);
      return;
    }
    const ok = await generateAiExercises();
    if (ok) {
      autoApplyMaterialImagesToDraft();
      renderAiPreviewStep();
      setAiWizardStep(3);
    }
    return;
  }

  if (step === 3) {
    if (!state.aiCourseMode) {
      await publishAiExercises();
      return;
    }
    const groups = selectedAiCourseGroups();
    if (!groups.length) {
      setCmsError(errorEl, "Keep at least one exercise, or go back and generate again.");
      return;
    }
    setAiWizardStep(4);
  }
}

function handleAiWizardBack() {
  if (state.aiWizardBusy) return;
  setCmsError($("#cms-ai-error"), "");
  disarmAiPlanGenerate();
  if (state.aiWizardStep <= 1) return;
  setAiWizardStep(state.aiWizardStep - 1);
}

function defaultAiItem(type) {
  if (isTopicExerciseType(type)) {
    return {
      topic: "Talk about this topic using words from the lesson.",
      correctAnswer: "Any clear, relevant spoken answer is acceptable.",
      image: null,
    };
  }
  return {
    title: "New question?",
    options: [
      { text: "Option A", isCorrect: true },
      { text: "Option B", isCorrect: false },
    ],
    timeLimit: type === "fastmcquiz" ? 10 : 15,
    image: null,
  };
}

function handleAiPreviewClick(event) {
  const block = event.target.closest(".cms-ai-item-block");
  const list = event.target.closest(".cms-ai-question-list");

  if (event.target.closest(".cms-ai-add-question")) {
    const addBtn = event.target.closest("[data-add-type]");
    if (!addBtn) return;
    collectAiDraftFromDom();
    const type = addBtn.dataset.addType || "mcquiz";
    const draft = state.aiDraftExercises || [];
    const anchor = draft[draft.length - 1];
    draft.push({
      type,
      title: exerciseTypeShortLabel(type),
      subTitle: exerciseSubTitleForType(type),
      included: true,
      items: [defaultAiItem(type)],
      _courseGroup: anchor?._courseGroup,
      _courseKey: anchor?._courseKey,
      _sectionTitle: anchor?._sectionTitle,
    });
    state.aiDraftExercises = draft;
    renderAiPreviewStep();
    return;
  }

  if (!block || !list) return;
  const flatIndex = Number(block.dataset.flatIndex);
  if (!Number.isFinite(flatIndex)) return;

  if (event.target.closest(".cms-ai-tts-preview")) {
    const btn = event.target.closest(".cms-ai-tts-preview");
    const key = btn?.dataset.ttsKey;
    if (!key) return;
    playCmsQuestionTts(key).catch((err) => {
      setCmsError($("#cms-ai-error"), err.message || "Could not play speech preview.");
    });
    return;
  }

  if (event.target.closest(".cms-ai-tts-regen")) {
    const btn = event.target.closest(".cms-ai-tts-regen");
    const key = btn?.dataset.ttsKey;
    if (!key) return;
    btn.disabled = true;
    regenerateCmsQuestionTts(key)
      .then((regenKey) => playCmsQuestionTts(regenKey))
      .catch((err) => {
        setCmsError($("#cms-ai-error"), err.message || "Could not regenerate speech.");
      })
      .finally(() => {
        btn.disabled = false;
      });
    return;
  }

  collectAiDraftFromDom();

  if (event.target.closest(".cms-ai-remove-item")) {
    collectAiDraftFromDom();
    const previous = state.aiDraftExercises || [];
    const quiz = previous.filter((exercise) => !isSideCardExercise(exercise));
    const videos = previous.filter((exercise) => isSideCardExercise(exercise));
    const { flat } = flattenGroupItemsForReview(quiz.map((exercise, index) => ({ exercise, index })));
    if (flat.length <= 1) {
      setCmsError($("#cms-ai-error"), "Keep at least one question.");
      return;
    }
    flat.splice(flatIndex, 1);
    state.aiDraftExercises = [...rebuildAiDraftFromFlatQuestions(flat, quiz), ...videos];
    renderAiPreviewStep();
    return;
  }

  if (event.target.closest(".cms-ai-add-option")) {
    const type = block.dataset.itemType || "mcquiz";
    if (isTopicExerciseType(type)) return;
    const rebuilt = state.aiDraftExercises || [];
    const quiz = rebuilt.filter((exercise) => !isSideCardExercise(exercise));
    const videos = rebuilt.filter((exercise) => isSideCardExercise(exercise));
    const { flat } = flattenGroupItemsForReview(quiz.map((exercise, index) => ({ exercise, index })));
    const entry = flat[flatIndex];
    if (!entry) return;
    entry.item.options = entry.item.options || [];
    if (entry.item.options.length >= 6) return;
    entry.item.options.push({ text: `Option ${entry.item.options.length + 1}`, isCorrect: false });
    flat[flatIndex] = entry;
    state.aiDraftExercises = [...rebuildAiDraftFromFlatQuestions(flat, quiz), ...videos];
    renderAiPreviewStep();
    return;
  }

  if (event.target.closest(".cms-ai-q-image-remove")) {
    const valueInput = block.querySelector(".cms-ai-q-image-value");
    if (valueInput) valueInput.value = "";
    updateQuestionImagePreview(block, "", "cms-ai-q");
    const statusEl = block.querySelector(".cms-ai-q-image-status");
    if (statusEl) statusEl.textContent = "";
    return;
  }

  if (event.target.closest(".cms-ai-q-image-generate")) {
    void generateQuestionImageForBlock(block, "cms-ai-q");
    return;
  }

  if (event.target.closest(".cms-ai-q-pick-asset")) {
    document.querySelectorAll(".cms-ai-item-block.is-asset-pick-target").forEach((el) => {
      el.classList.remove("is-asset-pick-target");
    });
    block.classList.add("is-asset-pick-target");
    const statusEl = block.querySelector(".cms-ai-q-image-status");
    if (statusEl) statusEl.textContent = "Now click an image in the material library.";
    $("#cms-ai-review-assets")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }
}

function openSectionExercises(sectionIndex, options = {}) {
  if (!options.skipMetaSync) syncSectionsMetadataFromDom();
  const section = state.sections[sectionIndex];
  if (!section) return;

  const resolvedIndex =
    section.id != null ? state.sections.findIndex((s) => s.id === section.id) : sectionIndex;
  state.editingSectionIndex = resolvedIndex >= 0 ? resolvedIndex : sectionIndex;
  state.aiCourseWorkspace = false;
  state.aiManualEntry = Boolean(options.manual);
  state.expandedExerciseIndex = null;
  state.exerciseAgentCardIndex = null;

  const activeSection = state.sections[state.editingSectionIndex];
  $("#cms-exercises-section-title").textContent =
    activeSection?.title?.trim() || cmsT("cms.sections.untitled");
  state.exercisesSaveUnlocked = (activeSection?.exercises?.length || 0) > 0;
  $("#cms-sections-view").hidden = true;
  $("#cms-exercises-view").hidden = false;
  syncPlaylistScreenChrome();
  $("#cms-exercises-error").textContent = "";
  $("#cms-exercises-status").textContent = "";
  updateCmsAutosaveStatus();
  resetAiGeneratePanel({ openChooser: !options.ai });
  if (options.ai) {
    state.aiManualEntry = false;
    openAiGeneratePath("section");
    if (options.seedFiles?.length) {
      addAiSelectedFiles(options.seedFiles);
      syncAiFileNameLabel();
    }
    if (options.seedVideoUrl && $("#cms-ai-video-url")) {
      $("#cms-ai-video-url").value = options.seedVideoUrl;
      syncAiMaterialState();
    }
    renderExerciseEditors({ skipReveal: true });
  } else if (options.manual) {
    syncAiIdleUi();
    addExercise("mcquiz");
    state.exercisesSaveUnlocked = true;
  } else {
    syncAiIdleUi();
    renderExerciseEditors({ skipReveal: true });
  }
  syncExerciseAgentPanel(false);
  updateExercisesViewDurationEstimate();
  syncExercisesSaveButton();
  cmsMotion()?.playCmsTabEnter?.($("#cms-exercises-view"));
}

// --- Unfinished course draft -------------------------------------------------
// The wizard keeps its work in memory only, so a refresh or a closed tab used to
// throw away minutes of AI generation. Save the draft in this browser and offer
// to continue next time the teacher opens "Build full course".
const AI_DRAFT_KEY_PREFIX = "lango.cms.aiDraft.";
const AI_DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function aiDraftStorageKey() {
  if (!state.editingCourse?.id) return "";
  return `${AI_DRAFT_KEY_PREFIX}${state.user?.id || "0"}.${state.editingCourse.id}`;
}

function clearAiDraft() {
  const key = aiDraftStorageKey();
  if (!key) return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function readAiDraft() {
  const key = aiDraftStorageKey();
  if (!key) return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "null");
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.draft)) return null;
    if (Date.now() - Number(parsed.savedAt || 0) > AI_DRAFT_MAX_AGE_MS) {
      clearAiDraft();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hasUnsavedAiWork() {
  return state.aiWizardActive && (hasAiPreviewReady() || !!state.aiCoursePlan?.sections?.length);
}

function saveAiDraft() {
  const key = aiDraftStorageKey();
  if (!key || !state.aiCourseMode || state.aiWizardBusy || !hasUnsavedAiWork()) return;
  try {
    if (state.aiWizardStep === 3) collectAiDraftFromDom();
    localStorage.setItem(
      key,
      JSON.stringify({
        v: 1,
        savedAt: Date.now(),
        plan: state.aiCoursePlan || null,
        draft: state.aiDraftExercises || [],
      })
    );
  } catch {
    /* storage full or unavailable: the draft just is not kept */
  }
}

async function offerRestoreAiDraft() {
  const saved = readAiDraft();
  if (!saved || !state.aiCourseMode) return;
  const when = new Date(saved.savedAt).toLocaleString();
  const keep = await openCmsConfirm({
    title: cmsT("wiz.draft.title"),
    body: cmsT("wiz.draft.body", { when }),
    confirmLabel: cmsT("wiz.draft.continue"),
    cancelLabel: cmsT("wiz.draft.discard"),
    danger: false,
  });
  if (!keep) {
    clearAiDraft();
    return;
  }
  state.aiCoursePlan = saved.plan || null;
  state.aiDraftExercises = saved.draft || [];
  const hasQuestions = hasAiPreviewReady();
  if (hasQuestions) state.aiWizardMaxStep = Math.max(state.aiWizardMaxStep || 1, 3);
  else if (state.aiCoursePlan) state.aiWizardMaxStep = Math.max(state.aiWizardMaxStep || 1, 2);
  setAiWizardStep(hasQuestions ? 3 : state.aiCoursePlan ? 2 : 1);
}

setInterval(saveAiDraft, 5000);
window.addEventListener("pagehide", saveAiDraft);

function openCourseGenerateWorkspace() {
  if (state.aiWizardBusy) return;
  syncSectionsMetadataFromDom();
  state.editingSectionIndex = null;
  state.aiCourseWorkspace = true;
  state.expandedExerciseIndex = null;
  state.exerciseAgentCardIndex = null;
  const duration = $("#cms-exercises-section-duration");
  if (duration) duration.hidden = true;
  $("#cms-sections-view").hidden = true;
  $("#cms-exercises-view").hidden = false;
  syncPlaylistScreenChrome();
  $("#cms-exercises-error").textContent = "";
  $("#cms-exercises-status").textContent = "";
  resetAiGeneratePanel({ openChooser: false });
  state.aiCourseWorkspace = true;
  openAiGeneratePath("course");
  void offerRestoreAiDraft();
  renderExerciseEditors({ skipReveal: true });
  syncExercisesSaveButton();
  cmsMotion()?.playCmsTabEnter?.($("#cms-exercises-view"));
}

function closeSectionExercises({ reRender = true } = {}) {
  if (state.editingSectionIndex != null) syncExercisesFromDom();
  if (state.aiPublishStagedCount) undoAiPublishStaging();
  state.editingSectionIndex = null;
  state.aiCourseWorkspace = false;
  state.aiManualEntry = false;
  state.expandedExerciseIndex = null;
  $("#cms-exercises-view")?.classList.remove("is-manual-entry", "is-ai-wizard-active", "is-ai-publish-playlist");
  $("#cms-sections-view").hidden = false;
  $("#cms-exercises-view").hidden = true;
  syncPlaylistScreenChrome();
  if (reRender) renderSectionEditors();
  else syncSectionsStartUi();
  syncExerciseAgentPanel(false);
}

function isCreatingCourse() {
  return state.cmsEditorMode === "create";
}

function syncCourseEditorChrome() {
  const creating = isCreatingCourse();
  const title = $("#cms-edit-title");
  if (title) title.textContent = creating ? cmsT("cms.edit.newTitle") : cmsT("cms.edit.title");
  const extra = $("#cms-editor-extra-actions");
  const deleteBtn = $("#btn-delete-course");
  if (extra) extra.hidden = creating;
  if (deleteBtn) deleteBtn.hidden = creating;
  const shareStatus = $("#cms-community-share-status");
  if (shareStatus) shareStatus.hidden = creating;
  document.getElementById("screen-cms-edit")?.classList.toggle("is-creating-course", creating);
}

function syncCmsTabCaption() {
  /* Reference editor has no step caption under tabs. */
}

function switchTab(tabId) {
  const currentTab = getActiveTabId();
  if (currentTab === "sections") {
    if (isExercisesSubpageOpen()) {
      syncExercisesFromDom();
      closeSectionExercises({ reRender: false });
    } else {
      syncSectionsMetadataFromDom();
    }
  }

  document.querySelectorAll("#screen-cms-edit .tab, .cms-tab").forEach((tab) => {
    const active = tab.dataset.tab === tabId;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelectorAll(".cms-tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `cms-tab-${tabId}`);
  });
  cmsMotion()?.playCmsTabGlider?.();
  syncCmsTabCaption();

  if (tabId === "sections") {
    renderSectionEditors();
  } else {
    const panel = document.querySelector(`#cms-tab-${tabId}`);
    if (panel?.classList.contains("active")) {
      cmsMotion()?.playCmsTabEnter?.(panel);
    }
  }
  syncGlobalAgentUi();
}

async function handleBannerFileChange() {
  const input = $("#course-banner-file");
  const file = input?.files?.[0];
  if (!file) return;

  $("#cms-banner-status").textContent = "";
  $("#cms-details-error").textContent = "";

  try {
    $("#cms-banner-status").textContent = cmsT("cms.details.uploading");
    const data = await uploadBannerFile(file);
    state.editingCourse = { ...state.editingCourse, ...data.course };
    $("#course-banner").value = data.url || "";
    updateBannerPreview(data.url || "");
    $("#cms-banner-status").textContent = cmsT("cms.details.uploaded");
  } catch (err) {
    $("#cms-details-error").textContent = err.message;
    $("#cms-banner-status").textContent = "";
  } finally {
    if (input) input.value = "";
  }
}

function handleRemoveBanner() {
  $("#course-banner").value = "";
  updateBannerPreview("");
  $("#cms-banner-status").textContent = "";
}

async function saveDetails() {
  if (!state.editingCourse) return;
  $("#cms-details-error").textContent = "";
  $("#cms-details-status").textContent = "";

  const name = $("#course-name").value.trim();
  if (!name) {
    $("#cms-details-error").textContent = "Give the course a name before saving.";
    return;
  }
  const creating = isCreatingCourse();
  const btn = $("#btn-save-details");
  btn.disabled = true;
  try {
      const data = await api(`/api/cms/courses/${state.editingCourse.id}`, {
        method: "PUT",
        body: {
          name,
          description: $("#course-description").value.trim(),
          banner: $("#course-banner").value.trim(),
          classIds: getSelectedClassIds(),
          level: $("#course-level")?.value.trim() || "",
          estimatedMinutes: Number($("#course-minutes")?.value) || null,
          objectives: ($("#course-objectives")?.value || "")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 8),
          authorNotes: $("#course-author-notes")?.value.trim() || "",
          plannedStart: $("#course-start")?.value || "",
          plannedEnd: $("#course-end")?.value || "",
        },
      });
      state.editingCourse = { ...state.editingCourse, ...data.course };
      syncCourseEditorChrome();
      updateBannerPreview(state.editingCourse.banner || "");
      renderAssignedClasses();
      $("#cms-details-status").textContent = creating
        ? "Saved. Continue to Sections to add the first lesson."
        : "Saved. Continue to Sections to add lessons.";
      clearCmsDirty();
      updateCmsAutosaveStatus();
  } catch (err) {
    $("#cms-details-error").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

async function deleteCourse() {
  if (!state.editingCourse) return;
  if (!confirm(`Delete "${state.editingCourse.name}"? This cannot be undone.`)) return;

  try {
    await api(`/api/cms/courses/${state.editingCourse.id}`, { method: "DELETE" });
    state.editingCourse = null;
    await enterCourseList();
  } catch (err) {
    $("#cms-details-error").textContent = err.message;
  }
}

const DEMO_VIDEO_URL =
  "https://s3.ap-east-1.amazonaws.com/langoappmaterial.uat/serverdev/ExerciseVideos/Story_In_the_sea/video-P1_Final.mp4";

function defaultExercise(type) {
  if (type === "autoclass") {
    return { type: "autoclass", title: cmsT("cms.type.autoclass"), subTitle: cmsT("cms.type.autoclass"), items: [] };
  }
  if (type === "slides") {
    return {
      type: "slides",
      title: cmsT("cms.type.slides"),
      subTitle: cmsT("cms.type.slides"),
      items: [
        {
          title: cmsT("wiz.slides.default.title"),
          bullets: [cmsT("wiz.slides.default.first"), cmsT("wiz.slides.default.second")],
          image: "",
          notes: "",
        },
      ],
    };
  }
  if (type === "video") {
    return {
      type: "video",
      title: "Video lesson",
      subTitle: "Video",
      items: [{ videoUrl: "" }],
    };
  }
  if (type === "buzzin") {
    return {
      type: "buzzin",
      title: "Buzz in Question",
      subTitle: "Buzz in Question",
      items: [
        {
          topic: "What is your favorite animal?",
          correctAnswer: "Any real animal with a clear reason is acceptable.",
        },
        {
          topic: "Name a place you want to visit and say why.",
          correctAnswer: "Any real place with a clear personal reason.",
        },
      ],
    };
  }
  if (type === "openanswer") {
    return {
      type: "openanswer",
      title: cmsT("cms.type.openanswer"),
      subTitle: cmsT("cms.type.openanswer"),
      items: [
        {
          topic: "What did you eat for breakfast today?",
          correctAnswer: "Any real food or drink, said in a full sentence.",
        },
        {
          topic: "Say one thing you like to do on the weekend.",
          correctAnswer: "Any real weekend activity with a clear reason.",
        },
      ],
    };
  }
  if (type === "fastmcquiz") {
    return {
      type: "fastmcquiz",
      title: "Lightning round",
      subTitle: "Lightning round",
      items: [
        {
          title: "Sample question?",
          options: [
            { text: "Option A", isCorrect: true },
            { text: "Option B", isCorrect: false },
          ],
          timeLimit: 15,
        },
      ],
    };
  }
  return {
    type: "mcquiz",
    title: "MC Quiz",
    subTitle: "MC Quiz",
    items: [
      {
        title: "Sample question?",
        options: [
          { text: "Option A", isCorrect: true },
          { text: "Option B", isCorrect: false },
        ],
        timeLimit: 15,
      },
    ],
  };
}

function demoExercise(type) {
  if (type === "video") {
    return {
      type: "video",
      title: "Demo: In the Sea",
      subTitle: "Video",
      items: [{ videoUrl: DEMO_VIDEO_URL }],
    };
  }
  if (type === "buzzin") {
    return {
      type: "buzzin",
      title: "Demo: Ocean Animals",
      subTitle: "Buzz in Question",
      items: [
        {
          topic: "Name an animal that lives in the ocean and say why you like it.",
          correctAnswer: "An ocean animal (for example dolphin, whale, turtle) with a reason.",
        },
        {
          topic: "What is the biggest ocean animal you know?",
          correctAnswer: "Blue whale (or another correctly named large ocean animal).",
        },
        {
          topic: "Would you rather swim with dolphins or turtles? Why?",
          correctAnswer: "Either dolphins or turtles, with a clear reason.",
        },
      ],
    };
  }
  if (type === "fastmcquiz") {
    return {
      type: "fastmcquiz",
      title: "Demo: Lightning round",
      subTitle: "Lightning round",
      items: [
        {
          title: "What do bees make?",
          options: [
            { text: "Honey", isCorrect: true },
            { text: "Milk", isCorrect: false },
            { text: "Bread", isCorrect: false },
          ],
          timeLimit: 10,
        },
        {
          title: "Which planet is closest to the Sun?",
          options: [
            { text: "Mercury", isCorrect: true },
            { text: "Earth", isCorrect: false },
            { text: "Mars", isCorrect: false },
          ],
          timeLimit: 10,
        },
        {
          title: "How many legs does a spider have?",
          options: [
            { text: "6", isCorrect: false },
            { text: "8", isCorrect: true },
            { text: "10", isCorrect: false },
          ],
          timeLimit: 10,
        },
        {
          title: "What gas do plants absorb?",
          options: [
            { text: "Carbon dioxide", isCorrect: true },
            { text: "Helium", isCorrect: false },
            { text: "Neon", isCorrect: false },
          ],
          timeLimit: 10,
        },
        {
          title: "Which season comes after winter?",
          options: [
            { text: "Spring", isCorrect: true },
            { text: "Autumn", isCorrect: false },
            { text: "Summer", isCorrect: false },
          ],
          timeLimit: 10,
        },
      ],
    };
  }
  return {
    type: "mcquiz",
    title: "Demo: English Basics",
    subTitle: "MC Quiz",
    items: [
      {
        title: "What color is the sky on a clear day?",
        options: [
          { text: "Blue", isCorrect: true },
          { text: "Green", isCorrect: false },
          { text: "Red", isCorrect: false },
        ],
        timeLimit: 15,
      },
      {
        title: "How many days are in a week?",
        options: [
          { text: "5", isCorrect: false },
          { text: "7", isCorrect: true },
          { text: "10", isCorrect: false },
        ],
        timeLimit: 15,
      },
      {
        title: "Which word is a noun?",
        options: [
          { text: "Run", isCorrect: false },
          { text: "Happy", isCorrect: false },
          { text: "Book", isCorrect: true },
        ],
        timeLimit: 15,
      },
    ],
  };
}

function parseNewExerciseSelection(value) {
  const raw = value || "mcquiz";
  if (raw.startsWith("demo:")) {
    return { type: raw.slice(5), demo: true };
  }
  return { type: raw, demo: false };
}

function defaultSection(title) {
  const maxId = state.sections.reduce(
    (max, section) => Math.max(max, typeof section.id === "number" ? section.id : 0),
    0
  );
  const maxOrder = state.sections.reduce((max, section) => Math.max(max, section.order || 0), 0);
  return {
    id: maxId + 1,
    title: title == null ? `Section ${state.sections.length + 1}` : title,
    banner: "",
    introVideoUrl: "",
    order: maxOrder + 1,
    exercises: [],
  };
}

function updateSectionBannerPreview(sectionCard, url) {
  const preview = sectionCard.querySelector(".cms-section-thumbnail-preview");
  const img = sectionCard.querySelector(".cms-section-banner-img");
  const empty = sectionCard.querySelector(".cms-section-cover-empty");
  const removeBtn = sectionCard.querySelector(".cms-remove-section-banner");
  const valueInput = sectionCard.querySelector(".cms-section-banner-value");
  const bannerUrl = (url || "").trim();
  if (!preview || !img) return;

  if (!bannerUrl) {
    img.removeAttribute("src");
    preview.hidden = true;
    if (empty) empty.hidden = false;
    if (removeBtn) removeBtn.hidden = true;
    return;
  }

  if (empty) empty.hidden = true;
  preview.hidden = true;
  img.onload = () => {
    preview.hidden = false;
    if (empty) empty.hidden = true;
    if (removeBtn) removeBtn.hidden = false;
  };
  img.onerror = () => {
    img.removeAttribute("src");
    preview.hidden = true;
    if (empty) empty.hidden = false;
    if (removeBtn) removeBtn.hidden = true;
    if (valueInput) valueInput.value = "";
  };
  img.src = bannerUrl;
}

async function uploadSectionBannerFile(sectionId, file) {
  if (!state.editingCourse) throw new Error("No course selected.");
  if (!sectionId) throw new Error("Save the section before uploading.");
  if (!file) throw new Error("No file selected.");
  assertCmsImageFileWithinLimit(file);

  const formData = new FormData();
  formData.append("banner", file);

  const headers = { Accept: "application/json" };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  headers["X-Teacher-Id"] = String(state.user?.id || "");

  const res = await fetch(
    `/api/cms/courses/${state.editingCourse.id}/sections/${sectionId}/banner`,
    {
      method: "POST",
      headers,
      body: formData,
    }
  );

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || res.statusText };
  }

  if (!res.ok) {
    throw new Error(data?.message || `Upload failed (${res.status})`);
  }

  return data;
}

function setSectionBannerLoading(sectionCard, active = false, label) {
  const cover = sectionCard?.querySelector(".cms-section-cover");
  const loading = sectionCard?.querySelector(".cms-section-banner-loading");
  const loadingText = loading?.querySelector(".cms-q-image-loading-text");
  const generateBtn = sectionCard?.querySelector(".cms-section-banner-generate");
  if (!cover) return;
  cover.classList.toggle("is-loading", active);
  if (loading) loading.hidden = !active;
  if (loadingText && label) loadingText.textContent = label;
  if (generateBtn) generateBtn.disabled = active;
}

function summarizeSectionContent(section) {
  const exercises = Array.isArray(section?.exercises) ? section.exercises : [];
  const snippets = [];

  for (const exercise of exercises) {
    const type = String(exercise?.type || "mcquiz").trim();
    const exerciseTitle = String(exercise?.title || "").trim();
    if (exerciseTitle && !/^(exercise|untitled)$/i.test(exerciseTitle)) {
      snippets.push(exerciseTitle);
    }

    for (const item of exercise?.items || []) {
      if (isTopicExerciseType(type)) {
        const topic = String(item?.topic || "").trim();
        if (topic) snippets.push(topic);
        continue;
      }

      if (type === "video") {
        const script = String(item?.script || item?.title || item?.description || "").trim();
        if (script) snippets.push(script.slice(0, 160));
        continue;
      }

      if (type === "slides") {
        const slideTitle = String(item?.title || "").trim();
        if (slideTitle) snippets.push(slideTitle);
        continue;
      }

      const question = String(item?.title || item?.question || item?.topic || "").trim();
      if (question) snippets.push(question);

      const correct = (item?.options || []).find((option) => option?.isCorrect)?.text;
      if (correct) snippets.push(String(correct).trim());
    }
  }

  const unique = [...new Set(snippets.map((line) => line.trim()).filter(Boolean))];
  return unique.slice(0, 14).join("; ");
}

function isPlaceholderSectionTitle(title) {
  const value = String(title || "").trim();
  if (!value) return true;
  if (/^section\s*\d+$/i.test(value)) return true;
  if (/^untitled(\s+section)?$/i.test(value)) return true;
  const localized = cmsT("cms.sections.untitled");
  if (localized && value.localeCompare(localized, undefined, { sensitivity: "accent" }) === 0) {
    return true;
  }
  return false;
}

function normalizeSectionTitleCandidate(text) {
  return String(text || "").replace(/\s+/g, " ").replace(/\?+$/g, "").trim();
}

function trimSectionTitle(text, max = 72) {
  const value = normalizeSectionTitleCandidate(text);
  if (!value) return "";
  if (value.length <= max) return value;
  const words = value.split(/\s+/);
  let out = "";
  for (const word of words) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > max) break;
    out = next;
  }
  return out || value.slice(0, max).trim();
}

function suggestSectionTitleFromExercises(exercises, options = {}) {
  const metaTitle = String(options.sectionTitle || "").trim();
  if (metaTitle && !isPlaceholderSectionTitle(metaTitle)) {
    return trimSectionTitle(metaTitle);
  }

  const candidates = [];
  for (const exercise of exercises || []) {
    const exerciseTitle = normalizeSectionTitleCandidate(exercise?.title);
    if (
      exerciseTitle &&
      !/^(untitled|mc quiz|fast mc|buzz in|buzzin|everyone answers|video|exercise|generated exercises?)$/i.test(
        exerciseTitle
      )
    ) {
      candidates.push(exerciseTitle);
    }

    const type = exercise?.type || "mcquiz";
    for (const item of exercise?.items || []) {
      if (isTopicExerciseType(type)) {
        const topic = normalizeSectionTitleCandidate(item?.topic);
        if (topic) candidates.push(topic);
        continue;
      }
      if (type === "video" || type === "slides") {
        const label = normalizeSectionTitleCandidate(item?.title || item?.script);
        if (label) candidates.push(trimSectionTitle(label, 80));
        continue;
      }
      const question = normalizeSectionTitleCandidate(item?.title || item?.question || item?.topic);
      if (question) candidates.push(question);
    }
  }

  const unique = [...new Set(candidates.filter(Boolean))];
  if (!unique.length) return "";
  if (unique.length === 1) return trimSectionTitle(unique[0]);
  const combined = unique.slice(0, 2).join(" · ");
  return trimSectionTitle(combined.length <= 72 ? combined : unique[0]);
}

function applySectionTitle(sectionIndex, title) {
  const nextTitle = trimSectionTitle(title);
  if (!nextTitle) return false;

  const section = state.sections[sectionIndex];
  if (!section) return false;

  section.title = nextTitle;

  const card = findSectionCardByIndex(sectionIndex);
  const input = card?.querySelector(".cms-section-title");
  if (input) input.value = nextTitle;

  if (state.editingSectionIndex === sectionIndex) {
    const header = $("#cms-exercises-section-title");
    if (header) header.textContent = nextTitle;
  }

  return true;
}

function maybeAutoFillSectionTitle(sectionIndex, sourceExercises, options = {}) {
  const section = state.sections[sectionIndex];
  if (!section) return null;
  if (!isPlaceholderSectionTitle(section.title) && !options.force) return section.title;

  const exercises = sourceExercises || section.exercises || [];
  const metaTitle = exercises.find((exercise) => exercise?._sectionTitle)?._sectionTitle;
  const title = suggestSectionTitleFromExercises(exercises, { sectionTitle: metaTitle });
  if (!title) return null;

  if (applySectionTitle(sectionIndex, title)) {
    if (options.markDirty !== false) markCmsDirty();
    return title;
  }
  return null;
}

function getSectionSnapshotForPathTile(sectionIndex, sectionCard) {
  syncSectionsMetadataFromDom();
  if (state.editingSectionIndex === sectionIndex) {
    syncExercisesFromDomIfRendered();
  }

  const section = state.sections[sectionIndex];
  if (!section) return null;

  const title =
    sectionCard?.querySelector(".cms-section-title")?.value.trim() ||
    String(section.title || "").trim();

  return {
    ...section,
    title,
    exercises: Array.isArray(section.exercises) ? section.exercises.map((exercise) => ({ ...exercise })) : [],
  };
}

function sectionHasPathTileSource(section) {
  const title = String(section?.title || "").trim();
  const hasMeaningfulTitle = title && !isPlaceholderSectionTitle(title);
  return hasMeaningfulTitle || Boolean(summarizeSectionContent(section));
}

function applySectionBannerToCard(sectionCard, sectionIndex, url) {
  if (!sectionCard) return;
  const bannerUrl = String(url || "").trim();
  const valueInput = sectionCard.querySelector(".cms-section-banner-value");
  if (valueInput) valueInput.value = bannerUrl;
  updateSectionBannerPreview(sectionCard, bannerUrl);
  if (state.sections[sectionIndex]) {
    state.sections[sectionIndex].banner = bannerUrl;
  }
}

async function generateSectionBannerFile({
  sectionTitle,
  sectionContent,
  courseName,
  courseId,
  sectionId,
} = {}) {
  if (!state.token || !state.user?.id) throw new Error("Please log in again.");

  const title = String(sectionTitle || "").trim();
  const content = String(sectionContent || "").trim();
  if (!title && !content) throw new Error(cmsT("cms.sections.tileNeedContent"));

  const res = await fetch("/api/cms/section-banner/generate", {
    method: "POST",
    headers: {
      ...uploadAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sectionTitle: title || "Language lesson",
      sectionContent: content || undefined,
      courseName: courseName || state.editingCourse?.name || "",
      courseId: courseId ?? state.editingCourse?.id ?? undefined,
      sectionId: sectionId ?? undefined,
    }),
  });

  const data = parseUploadResponse(await res.text(), res.status);
  if (!res.ok) {
    throw new Error(data?.message || `Generation failed (${res.status})`);
  }

  return data;
}

async function generateSectionBannerForCard(sectionCard, sectionIndex) {
  const statusEl = sectionCard?.querySelector(".cms-section-banner-status");
  const section = getSectionSnapshotForPathTile(sectionIndex, sectionCard);
  maybeAutoFillSectionTitle(sectionIndex, section?.exercises, { markDirty: false });
  const refreshed = getSectionSnapshotForPathTile(sectionIndex, sectionCard) || section;
  const title = String(refreshed?.title || "").trim();
  const sectionContent = summarizeSectionContent(refreshed);

  if (!sectionHasPathTileSource(refreshed)) {
    if (statusEl) statusEl.textContent = cmsT("cms.sections.tileNeedContent");
    return null;
  }

  const sectionId = Number(sectionCard?.dataset.sectionId) || null;
  if (statusEl) statusEl.textContent = "";
  setSectionBannerLoading(sectionCard, true, cmsT("cms.sections.generatingTile"));

  try {
    const data = await generateSectionBannerFile({
      sectionTitle: title,
      sectionContent,
      courseId: state.editingCourse?.id,
      sectionId: sectionId || undefined,
    });
    const url = data?.url || "";
    applySectionBannerToCard(sectionCard, sectionIndex, url);
    if (statusEl) statusEl.textContent = cmsT("cms.sections.tileGenerated");
    markCmsDirty();
    return url;
  } catch (err) {
    if (statusEl) statusEl.textContent = "";
    setCmsError($("#cms-sections-error"), err.message);
    throw err;
  } finally {
    setSectionBannerLoading(sectionCard, false);
  }
}

function findSectionCardByIndex(sectionIndex) {
  return document.querySelector(`.cms-section-card[data-section-index="${sectionIndex}"]`);
}

// Tiles being generated, so a list drawn again meanwhile still shows the spinner,
// and the finished tile lands on the card that is on screen then.
const pathTileInFlight = new Set();

function pathTileKey(section, sectionIndex) {
  return section?.id != null ? `id:${section.id}` : `new:${sectionIndex}`;
}

async function maybeAutoGenerateSectionPathTile(sectionIndex, options = {}) {
  const sectionCard = options.sectionCard || findSectionCardByIndex(sectionIndex);
  const section = getSectionSnapshotForPathTile(sectionIndex, sectionCard);
  if (!section || String(section.banner || "").trim()) return null;

  maybeAutoFillSectionTitle(sectionIndex, section.exercises, { markDirty: false });
  const refreshed = getSectionSnapshotForPathTile(sectionIndex, sectionCard) || section;
  if (!sectionHasPathTileSource(refreshed)) return null;

  const title = String(refreshed.title || "").trim();
  const sectionContent = summarizeSectionContent(refreshed);
  const statusEl = sectionCard?.querySelector(".cms-section-banner-status");

  const key = pathTileKey(section, sectionIndex);
  pathTileInFlight.add(key);
  if (sectionCard) setSectionBannerLoading(sectionCard, true, cmsT("cms.sections.generatingTile"));
  if (statusEl && !options.silent) statusEl.textContent = cmsT("cms.sections.generatingTile");

  // The list may have been drawn again, or the sections reordered, while this ran.
  const liveIndex = () => {
    if (section.id == null) return sectionIndex;
    const index = state.sections.findIndex((entry) => entry.id === section.id);
    return index >= 0 ? index : sectionIndex;
  };

  try {
    const data = await generateSectionBannerFile({
      sectionTitle: title,
      sectionContent,
      courseId: state.editingCourse?.id,
      sectionId: section.id ?? undefined,
    });
    const url = data?.url || "";
    const index = liveIndex();
    const liveCard = findSectionCardByIndex(index);
    if (liveCard) {
      applySectionBannerToCard(liveCard, index, url);
      const liveStatus = liveCard.querySelector(".cms-section-banner-status");
      if (liveStatus) liveStatus.textContent = cmsT("cms.sections.tileGenerated");
    } else if (state.sections[index]) {
      state.sections[index].banner = url;
    }
    markCmsDirty();
    return url;
  } catch (err) {
    if (statusEl && !options.silent) statusEl.textContent = "";
    if (!options.silent) {
      console.warn("Path tile auto-generation failed:", err.message);
    }
    return null;
  } finally {
    pathTileInFlight.delete(key);
    const liveCard = findSectionCardByIndex(liveIndex());
    if (liveCard) setSectionBannerLoading(liveCard, false);
    if (sectionCard && sectionCard !== liveCard) setSectionBannerLoading(sectionCard, false);
  }
}

// Course details (name, description, level, objectives, cover, host time) are
// requested while the lesson is still generating, then written once that
// request finishes. Fields the teacher has typed are never replaced.
let courseDetailsTask = null;
let courseDetailsTicket = 0;
let courseDetailsChain = Promise.resolve();

function emptyCourseDetailFields() {
  const course = state.editingCourse || {};
  const value = (selector, fallback) => {
    const input = $(selector);
    return String(input ? input.value : fallback ?? "").trim();
  };
  const name = value("#course-name", course.name);
  return {
    name: !name || name === "New course",
    description: !value("#course-description", course.description),
    level: !value("#course-level", course.level),
    objectives: !value("#course-objectives", (course.objectives || []).join("\n")),
    banner: !value("#course-banner", course.banner),
    estimatedMinutes: !value("#course-minutes", course.estimatedMinutes),
  };
}

function sectionsFromCoursePlan(plan) {
  return (plan?.sections || [])
    .filter((section) => section.included !== false)
    .map((section) => ({
      title: String(section.title || "").trim(),
      content: String(section.materialExcerpt || section.material || section.summary || "").trim().slice(0, 1200),
    }))
    .filter((section) => section.title || section.content)
    .slice(0, 12);
}

function sectionsForCourseDetails() {
  const fromResults = (state.aiCourseResults || [])
    .filter((result) => (result.exercises || []).length)
    .map((result) => ({
      title: String(result.sectionTitle || "").trim(),
      content: summarizeSectionContent({ exercises: result.exercises }),
    }))
    .filter((section) => section.title || section.content);
  const fromSections = (state.sections || [])
    .filter((section) => (section?.exercises || []).length)
    .map((section) => ({
      title: String(section.title || "").trim(),
      content: summarizeSectionContent(section),
    }));
  if (state.aiCourseMode && fromResults.length) {
    if (!fromSections.length) return fromResults.slice(0, 12);
    const savedTitles = new Set(fromSections.map((section) => section.title));
    return [...fromSections, ...fromResults.filter((section) => section.title && !savedTitles.has(section.title))].slice(0, 12);
  }
  const drafts = state.aiDraftExercises || [];
  if (drafts.length) {
    const title =
      state.sections?.[state.editingSectionIndex]?.title?.trim() ||
      drafts.find((exercise) => exercise._sectionTitle)?._sectionTitle ||
      "";
    const draft = { title, content: summarizeSectionContent({ exercises: drafts }) };
    const currentCount = state.sections?.[state.editingSectionIndex]?.exercises?.length || 0;
    if (currentCount < drafts.length && (draft.title || draft.content)) {
      if (!fromSections.length) return [draft];
      const withoutCurrent =
        state.editingSectionIndex == null ? fromSections : fromSections.filter((section) => section.title !== title);
      return [...withoutCurrent, draft].slice(0, 12);
    }
  }
  return fromSections.slice(0, 12);
}

function exercisesForHostMinutes(options = {}) {
  const saved = [];
  (state.sections || []).forEach((section) => saved.push(...(section.exercises || [])));
  if (!options.includeDrafts) return saved;
  const drafts = Array.isArray(options.draftExercises)
    ? options.draftExercises
    : (state.aiCourseResults || []).some((result) => (result.exercises || []).length)
      ? (state.aiCourseResults || []).flatMap((result) => result.exercises || [])
      : [...(state.aiDraftExercises || [])];
  if (!drafts.length) return saved;
  if (!saved.length) return drafts;
  if (state.aiCourseMode) return [...saved, ...drafts];
  if (state.editingSectionIndex == null) return [...saved, ...drafts];
  const merged = [];
  (state.sections || []).forEach((section, index) => {
    if (index === state.editingSectionIndex) merged.push(...drafts);
    else merged.push(...(section.exercises || []));
  });
  return merged.length ? merged : drafts;
}

function hostMinutesForDetails(options = {}) {
  if (typeof estimateSectionDurationSeconds !== "function") return null;
  const seconds = Number(estimateSectionDurationSeconds(exercisesForHostMinutes(options))) || 0;
  return seconds > 0 ? Math.min(180, Math.max(1, Math.round(seconds / 60))) : null;
}

function cancelCourseDetails() {
  courseDetailsTicket += 1;
  courseDetailsTask = null;
}

function beginCourseDetails(sections) {
  const courseId = state.editingCourse?.id;
  const list = (sections || [])
    .map((section) => ({
      title: String(section?.title || "").trim().slice(0, 160),
      content: String(section?.content || "").trim().slice(0, 1200),
    }))
    .filter((section) => section.title || section.content)
    .slice(0, 12);
  const need = emptyCourseDetailFields();
  const wantsApi = need.name || need.description || need.level || need.objectives || need.banner;
  if (courseId == null || !list.length || !wantsApi) return null;
  const ticket = ++courseDetailsTicket;
  const courseName = need.name ? "" : state.editingCourse?.name || $("#course-name")?.value || "";
  const langCode = state.editingCourse?.langCode || "en";
  const task = (async () => {
    const data = await api("/api/cms/course-details/suggest", {
      method: "POST",
      body: {
        courseName,
        langCode,
        sections: list,
        need: {
          name: need.name,
          description: need.description,
          level: need.level,
          objectives: need.objectives,
          banner: need.banner,
        },
      },
    });
    return { ticket, courseId, details: data?.details || {} };
  })().catch((err) => {
    console.warn("Course details suggest failed:", err?.message || err);
    return { ticket, courseId, details: {} };
  });
  courseDetailsTask = task;
  return task;
}

async function applyCourseDetailsNow(options = {}) {
  const courseId = state.editingCourse?.id;
  if (courseId == null) return;
  const need = emptyCourseDetailFields();
  if (!Object.values(need).some(Boolean)) return;

  let task = options.task || null;
  const wantsApi = need.name || need.description || need.level || need.objectives || need.banner;
  if (!task && wantsApi) {
    const sections = sectionsForCourseDetails();
    if (sections.length) task = courseDetailsTask || beginCourseDetails(sections);
  }

  const patch = {};
  if (need.estimatedMinutes) {
    const minutes = hostMinutesForDetails(options);
    if (minutes) patch.estimatedMinutes = minutes;
  }
  if (task) {
    const result = await task;
    if (!result || result.ticket !== courseDetailsTicket || result.courseId !== courseId) return;
    const details = result.details || {};
    if (!Object.keys(details).length && wantsApi) {
      const sections = sectionsForCourseDetails();
      const retry = sections.length ? beginCourseDetails(sections) : null;
      if (retry && retry !== task) {
        const again = await retry;
        if (again && again.ticket === courseDetailsTicket && again.courseId === courseId) {
          Object.assign(patch, again.details || {});
        }
      }
    } else {
      Object.assign(patch, details);
    }
  }
  if (state.editingCourse?.id !== courseId) return;
  const stillEmpty = emptyCourseDetailFields();
  for (const key of Object.keys(patch)) {
    if (!stillEmpty[key]) delete patch[key];
  }
  if (!Object.keys(patch).length) return;

  const saved = await api(`/api/cms/courses/${courseId}`, { method: "PUT", body: patch });
  if (state.editingCourse?.id !== courseId) return;
  state.editingCourse = { ...state.editingCourse, ...saved.course };
  const course = state.editingCourse;
  if (patch.name != null && $("#course-name")) $("#course-name").value = course.name || "";
  if (patch.description != null && $("#course-description")) $("#course-description").value = course.description || "";
  if (patch.level != null && $("#course-level")) $("#course-level").value = course.level || "";
  if (patch.objectives != null && $("#course-objectives")) {
    $("#course-objectives").value = (course.objectives || []).join("\n");
  }
  if (patch.estimatedMinutes != null && $("#course-minutes")) $("#course-minutes").value = course.estimatedMinutes || "";
  if (patch.banner != null) {
    $("#course-banner").value = course.banner || "";
    updateBannerPreview(course.banner || "");
  }
  syncCourseEditorChrome();
  showCmsToast(cmsT("cms.ai.detailsReady"));
}

function maybeAutoFillCourseDetails(options = {}) {
  const run = courseDetailsChain.then(() => applyCourseDetailsNow(options));
  courseDetailsChain = run.then(
    () => {},
    () => {}
  );
  return run;
}

async function autoGenerateMissingPathTilesForSections(sectionIndexes = [], options = {}) {
  const indexes = (Array.isArray(sectionIndexes) ? sectionIndexes : [])
    .filter((index) => {
      const section = state.sections[index];
      return section && !String(section.banner || "").trim();
    })
    .slice(0, 8);

  let generated = 0;
  for (const sectionIndex of indexes) {
    const url = await maybeAutoGenerateSectionPathTile(sectionIndex, {
      silent: options.silent !== false,
    });
    if (url) generated += 1;
  }
  return generated;
}

async function uploadQuestionImageFile(file) {
  if (!state.token || !state.user?.id) throw new Error("Please log in again.");
  if (!file) throw new Error("No file selected.");
  assertCmsImageFileWithinLimit(file);

  const formData = new FormData();
  formData.append("image", file);

  const res = await fetch("/api/cms/question-image", {
    method: "POST",
    headers: uploadAuthHeaders(),
    body: formData,
  });

  const data = parseUploadResponse(await res.text(), res.status);
  if (!res.ok) {
    throw new Error(data?.message || `Upload failed (${res.status})`);
  }

  return data;
}

const MAX_MC_OPTIONS = 6;
let mcQuizEditorInstance = 0;

function updateQuestionImagePreview(block, url, prefix = "cms-q") {
  const valueInput = block?.querySelector(`.${prefix}-image-value`);
  if (valueInput && url !== undefined) {
    valueInput.value = String(url || "").trim();
  }
  syncQuestionImageDisplay(block, prefix);
}

function setQuestionImageLoading(block, prefix = "cms-q", active = false, label = "Generating image…") {
  const slot = block?.querySelector(`.${prefix}-image-slot`);
  const loading = block?.querySelector(`.${prefix}-image-loading`);
  const loadingText = loading?.querySelector(".cms-q-image-loading-text");
  if (!slot) return;
  slot.classList.toggle("is-loading", active);
  if (loading) loading.hidden = !active;
  if (loadingText) loadingText.textContent = label;
}

function syncQuestionImageDisplay(block, prefix = "cms-q") {
  const preview = block?.querySelector(`.${prefix}-image-preview`);
  const empty = block?.querySelector(`.${prefix}-image-empty`);
  const img = block?.querySelector(`.${prefix}-image-img`);
  const slot = block?.querySelector(`.${prefix}-image-slot`);
  if (!preview || !empty || !img || !slot) return;
  if (slot.classList.contains("is-loading")) return;

  const imageUrl = block?.querySelector(`.${prefix}-image-value`)?.value.trim() || "";
  if (!imageUrl) {
    img.removeAttribute("src");
    preview.hidden = true;
    empty.hidden = false;
    setQuestionImageLoading(block, prefix, false);
    return;
  }

  empty.hidden = true;
  preview.hidden = true;
  img.onload = () => {
    if (slot.classList.contains("is-loading")) return;
    setQuestionImageLoading(block, prefix, false);
    preview.hidden = false;
    empty.hidden = true;
  };
  img.onerror = () => {
    img.removeAttribute("src");
    preview.hidden = true;
    empty.hidden = false;
    const valueInput = block?.querySelector(`.${prefix}-image-value`);
    if (valueInput) valueInput.value = "";
    const statusEl = block?.querySelector(`.${prefix}-image-status`);
    if (statusEl) {
      statusEl.textContent = "Image could not be loaded. Upload or generate again.";
    }
  };
  img.src = imageUrl;
}

function initQuestionImageFields(root = document) {
  root.querySelectorAll(".cms-q-image-field").forEach((field) => {
    const prefix = field.classList.contains("cms-ai-q-image-field") ? "cms-ai-q" : "cms-q";
    const block =
      field.closest(".cms-question-block, .cms-buzzin-topic-block, .cms-ai-item-block") || field;
    syncQuestionImageDisplay(block, prefix);
    const previewBtn = field.querySelector(".cms-q-image-preview-btn");
    if (previewBtn && !previewBtn.dataset.previewWired) {
      previewBtn.dataset.previewWired = "1";
      previewBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openQuestionImagePreview(block, prefix);
      });
    }
  });
}

function renderQuestionImageFieldMarkup(
  image,
  { prefix = "cms-q", uploadLabel = "Upload Image", label = "Question image (optional)" } = {}
) {
  const imageUrl = String(image || "").trim();
  return `
    <div class="${prefix}-image-field cms-q-image-field">
      <span class="cms-q-image-label">${escapeHtml(label)}</span>
      <div class="${prefix}-image-slot cms-q-image-slot">
        <div class="${prefix}-image-empty cms-q-image-empty cms-media-empty"${imageUrl ? " hidden" : ""}>
          <div class="cms-q-image-empty-art" aria-hidden="true"></div>
          <p class="cms-q-image-empty-label">No image yet</p>
          <p class="cms-q-image-empty-hint">Upload or generate below</p>
        </div>
        <div class="${prefix}-image-loading cms-q-image-loading" hidden>
          <span class="cms-q-image-loading-spinner" aria-hidden="true"></span>
          <span class="cms-q-image-loading-text">Generating image…</span>
        </div>
        <div class="${prefix}-image-preview cms-q-image-preview"${imageUrl ? "" : " hidden"}>
          <button type="button" class="cms-q-image-preview-btn ${prefix}-image-preview-btn" aria-label="Preview question image">
            <img class="${prefix}-image-img cms-q-image-img"${imageUrl ? ` src="${escapeHtml(imageUrl)}"` : ""} alt="" />
          </button>
          <button type="button" class="cms-icon-btn ${prefix}-image-remove cms-q-image-remove" aria-label="Remove image">×</button>
        </div>
      </div>
      <div class="cms-q-image-actions">
        <label class="cms-thumbnail-upload btn ghost small">
          <input type="file" class="${prefix}-image-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden />
          ${escapeHtml(uploadLabel)}
        </label>
        <button type="button" class="btn small ${prefix}-image-generate cms-q-image-generate">
          Generate with AI
        </button>
      </div>
      <input type="hidden" class="${prefix}-image-value" value="${escapeHtml(imageUrl)}" />
      <span class="hint ${prefix}-image-status cms-q-image-status"></span>
    </div>`;
}

function getQuestionImagePromptFromBlock(block) {
  if (!block) return "";
  return (
    block.querySelector(".cms-q-text")?.value.trim() ||
    block.querySelector(".cms-buzzin-topic")?.value.trim() ||
    block.querySelector(".cms-ai-item-question")?.value.trim() ||
    ""
  );
}

function buildQuestionImagePrompt(questionText) {
  const text = String(questionText || "").trim();
  if (!text) return "";
  return `Educational illustration for a language learning quiz: ${text}. Friendly, clear, student-appropriate. No text or lettering in the image.`;
}

async function generateQuestionImageFile(prompt) {
  if (!state.token || !state.user?.id) throw new Error("Please log in again.");

  const res = await fetch("/api/cms/question-image/generate", {
    method: "POST",
    headers: {
      ...uploadAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt }),
  });

  const data = parseUploadResponse(await res.text(), res.status);
  if (!res.ok) {
    throw new Error(data?.message || `Generation failed (${res.status})`);
  }

  return data;
}

async function generateQuestionImageForBlock(block, prefix = "cms-q") {
  const statusEl = block?.querySelector(`.${prefix}-image-status`);
  const valueInput = block?.querySelector(`.${prefix}-image-value`);
  const generateBtn = block?.querySelector(`.${prefix}-image-generate`);

  let questionText = getQuestionImagePromptFromBlock(block);
  if (!questionText) {
    questionText = window.prompt("Enter a short description for the image:")?.trim() || "";
  }
  if (!questionText) {
    if (statusEl) statusEl.textContent = "Enter question text or a description first.";
    return null;
  }

  const prompt = buildQuestionImagePrompt(questionText);
  if (statusEl) statusEl.textContent = "";
  setQuestionImageLoading(block, prefix, true);
  if (generateBtn) generateBtn.disabled = true;

  try {
    const data = await generateQuestionImageFile(prompt);
    const url = data?.url || "";
    if (valueInput) valueInput.value = url;
    setQuestionImageLoading(block, prefix, false);
    updateQuestionImagePreview(block, url, prefix);
    if (statusEl) statusEl.textContent = "Image generated.";
    return url;
  } catch (err) {
    setQuestionImageLoading(block, prefix, false);
    syncQuestionImageDisplay(block, prefix);
    if (statusEl) statusEl.textContent = err.message;
    throw err;
  } finally {
    if (generateBtn) generateBtn.disabled = false;
  }
}

async function uploadQuestionImageForBlock(block, file, prefix = "cms-q") {
  const statusEl = block?.querySelector(`.${prefix}-image-status`);
  const valueInput = block?.querySelector(`.${prefix}-image-value`);
  if (statusEl) statusEl.textContent = "";
  setQuestionImageLoading(block, prefix, true, "Uploading image…");
  try {
    const data = await uploadQuestionImageFile(file);
    const url = data?.url || "";
    if (valueInput) valueInput.value = url;
    setQuestionImageLoading(block, prefix, false);
    updateQuestionImagePreview(block, url, prefix);
    if (statusEl) statusEl.textContent = "Image uploaded.";
    return url;
  } catch (err) {
    setQuestionImageLoading(block, prefix, false);
    syncQuestionImageDisplay(block, prefix);
    if (statusEl) statusEl.textContent = err.message;
    throw err;
  }
}

function renderAiQuestionImageField(item) {
  const hasImage = Boolean(String(item?.image || "").trim());
  return `<details class="cms-ai-more cms-ai-picture"${hasImage ? " open" : ""}>
      <summary>${escapeHtml(cmsT("wiz.picture.summary"))}</summary>
      <div>${renderQuestionImageFieldMarkup(item?.image, {
        prefix: "cms-ai-q",
        uploadLabel: "Upload Image",
      })}
      <button type="button" class="btn secondary small cms-ai-q-pick-asset">${escapeHtml(cmsT("wiz.picture.library"))}</button>
      <p class="hint cms-ai-q-image-library-hint">${escapeHtml(cmsT("wiz.picture.hint"))}</p></div>
    </details>`;
}

function renderMcQuizBody(container, exercise) {
  const type = exercise.type || "mcquiz";
  const items = exercise.items?.length ? exercise.items : defaultExercise(type).items;
  const radioGroupPrefix = `correct-${++mcQuizEditorInstance}`;
  container.innerHTML = `<div class="cms-questions-list"></div>
    <button type="button" class="btn secondary small cms-add-question">+ Add question</button>`;

  const list = container.querySelector(".cms-questions-list");

  function syncQuestionFromDom(qIdx) {
    const block = list.querySelector(`.cms-question-block[data-q="${qIdx}"]`);
    if (!block || !items[qIdx]) return;

    items[qIdx].title = block.querySelector(".cms-q-text")?.value.trim() || "";
    items[qIdx].timeLimit = Number(block.querySelector(".cms-q-time")?.value) || 15;
    items[qIdx].image = block.querySelector(".cms-q-image-value")?.value.trim() || "";

    const options = [];
    block.querySelectorAll(".cms-option-row").forEach((row) => {
      const text = row.querySelector(".cms-opt-text")?.value.trim() || "";
      const isCorrect = row.querySelector('input[type="radio"]')?.checked || false;
      options.push({ text, isCorrect });
    });
    items[qIdx].options = options;
  }

  function renderQuestions() {
    list.innerHTML = items
      .map(
        (item, qIdx) => `<div class="cms-question-block" data-q="${qIdx}">
          <div class="cms-question-head">
            <span>Q${qIdx + 1}</span>
            <button type="button" class="cms-icon-btn cms-remove-question" data-q="${qIdx}">×</button>
          </div>
          <textarea class="cms-q-text cms-autogrow" data-q="${qIdx}" rows="1" placeholder="Question text">${escapeHtml(item.title || "")}</textarea>
          ${renderQuestionImageFieldMarkup(item.image)}
          <div class="cms-options-list" data-q="${qIdx}">
            <div class="cms-options-head">
              <span aria-hidden="true"></span>
              <span class="cms-option-correct-label">Correct</span>
              <span>Answer option</span>
            </div>
            ${(item.options || [])
              .map(
                (opt, oIdx) => `<label class="cms-option-row">
                  <input type="radio" name="${radioGroupPrefix}-${qIdx}" data-q="${qIdx}" data-o="${oIdx}" ${opt.isCorrect ? "checked" : ""} aria-label="Mark option ${oIdx + 1} as correct" />
                  <textarea class="cms-opt-text cms-autogrow" data-q="${qIdx}" data-o="${oIdx}" rows="1" placeholder="Option ${oIdx + 1}">${escapeHtml(opt.text || "")}</textarea>
                  ${(item.options || []).length > 2 ? `<button type="button" class="cms-icon-btn cms-remove-option" data-q="${qIdx}" data-o="${oIdx}" aria-label="Remove option">×</button>` : ""}
                </label>`
              )
              .join("")}
          </div>
          <button type="button" class="btn secondary small cms-add-option" data-q="${qIdx}"${(item.options || []).length >= MAX_MC_OPTIONS ? " disabled" : ""}>+ Add option</button>
          <label class="field cms-field-inline">
            <span>Time (sec)</span>
            <input type="number" class="cms-q-time" data-q="${qIdx}" min="5" max="60" value="${item.timeLimit || 15}" />
          </label>
        </div>`
      )
      .join("");

    list.querySelectorAll(".cms-remove-question").forEach((btn) => {
      btn.addEventListener("click", () => {
        items.splice(Number(btn.dataset.q), 1);
        renderQuestions();
      });
    });

    list.querySelectorAll(".cms-add-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.q);
        syncQuestionFromDom(qIdx);
        const options = items[qIdx]?.options || [];
        if (options.length >= MAX_MC_OPTIONS) return;
        options.push({ text: "", isCorrect: false });
        items[qIdx].options = options;
        renderQuestions();
      });
    });

    list.querySelectorAll(".cms-remove-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.q);
        syncQuestionFromDom(qIdx);
        const options = items[qIdx]?.options || [];
        if (options.length <= 2) return;
        options.splice(Number(btn.dataset.o), 1);
        if (!options.some((o) => o.isCorrect) && options.length) options[0].isCorrect = true;
        items[qIdx].options = options;
        renderQuestions();
      });
    });

    list.querySelectorAll(".cms-q-image-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".cms-question-block");
        const qIdx = Number(block?.dataset.q);
        const valueInput = block?.querySelector(".cms-q-image-value");
        if (valueInput) valueInput.value = "";
        updateQuestionImagePreview(block, "");
        if (items[qIdx]) items[qIdx].image = "";
      });
    });

    list.querySelectorAll(".cms-q-image-file").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;

        const block = input.closest(".cms-question-block");
        const qIdx = Number(block?.dataset.q);
        try {
          const url = await uploadQuestionImageForBlock(block, file);
          if (items[qIdx]) items[qIdx].image = url;
        } catch {
          /* status shown on block */
        }
      });
    });

    list.querySelectorAll(".cms-q-image-generate").forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".cms-question-block");
        void generateQuestionImageForBlock(block, "cms-q").then((url) => {
          if (!url) return;
          const qIdx = Number(block?.dataset.q);
          if (items[qIdx]) items[qIdx].image = url;
        });
      });
    });

    list.querySelectorAll(".cms-q-time").forEach((input) => {
      input.addEventListener("input", () => {
        updateExercisesViewDurationEstimate();
      });
    });

    initQuestionImageFields(list);
    updateExercisesViewDurationEstimate();
  }

  renderQuestions();

  container.querySelector(".cms-add-question").addEventListener("click", () => {
    items.push({
      title: "",
      image: "",
      options: [
        { text: "", isCorrect: true },
        { text: "", isCorrect: false },
      ],
      timeLimit: 15,
    });
    renderQuestions();
    updateExercisesViewDurationEstimate();
  });

  container._collectItems = () =>
    items.map((item, qIdx) => {
      const block = list.querySelector(`.cms-question-block[data-q="${qIdx}"]`);
      const title = block?.querySelector(".cms-q-text")?.value.trim() || "";
      const image = block?.querySelector(".cms-q-image-value")?.value.trim() || "";
      const timeLimit = Number(block?.querySelector(".cms-q-time")?.value) || 15;
      const options = [];
      block?.querySelectorAll(".cms-option-row").forEach((row) => {
        const text = row.querySelector(".cms-opt-text")?.value.trim() || "";
        const isCorrect = row.querySelector('input[type="radio"]')?.checked || false;
        if (text) options.push({ text, isCorrect });
      });
      return {
        title,
        image: image || null,
        options: ensureSingleCorrectOption(options),
        timeLimit,
      };
    });
}

function cmsVideoPreviewMarkup(url = "") {
  const trimmed = String(url || "").trim();
  const videoSrc = isLectureUrl(trimmed) ? "" : trimmed;
  return `
    <div class="cms-video-preview-wrap"${trimmed ? "" : " hidden"}>
      <p class="cms-video-preview-label">Preview</p>
      <video class="cms-video-preview" controls playsinline preload="metadata"${
        videoSrc ? ` src="${escapeHtml(videoSrc)}"` : ""
      }></video>
      <div class="cms-lecture-preview" hidden></div>
    </div>`;
}

function syncCmsVideoPreview(wrap, url) {
  if (!wrap) return;
  const trimmed = String(url || "").trim();
  const lecture = isLectureUrl(trimmed) ? trimmed : "";
  const videoSrc = lecture ? "" : trimmed;
  const video = wrap.querySelector(".cms-video-preview");
  wrap.hidden = !trimmed;
  syncCmsLecturePreview(wrap, lecture);
  if (!video) return;
  video.hidden = Boolean(lecture);
  if (!videoSrc) {
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
    return;
  }
  if (video.getAttribute("src") !== videoSrc) {
    video.src = videoSrc;
    video.load();
  }
}

/** A lecture.json URL previews in the live lecture player instead of the <video>. */
function syncCmsLecturePreview(wrap, url) {
  const holder = wrap.querySelector(".cms-lecture-preview");
  if (!holder || wrap._lectureUrl === url) return;
  wrap._lectureUrl = url;
  wrap._lecturePlayer?.destroy();
  wrap._lecturePlayer = null;
  holder.replaceChildren();
  holder.hidden = !url;
  if (!url || typeof LangoLecturePlayer === "undefined") return;
  // A fresh element per URL, so a load that finishes after the URL changed cannot touch the new preview.
  const el = document.createElement("div");
  holder.appendChild(el);
  LangoLecturePlayer.mount(el, url)
    .then((player) => {
      if (wrap._lectureUrl === url && el.isConnected) wrap._lecturePlayer = player;
      else player.destroy();
    })
    .catch(() => {
      // The player shows the load error inside the preview.
    });
}

function wireCmsVideoPreview(root, urlInput) {
  const wrap = root?.querySelector(".cms-video-preview-wrap");
  if (!root || !urlInput || !wrap) return;
  const update = () => syncCmsVideoPreview(wrap, urlInput.value);
  urlInput.addEventListener("input", update);
  urlInput.addEventListener("change", update);
  update();
}

function wireAiVideoPreviews() {
  $("#cms-ai-preview")?.querySelectorAll('.cms-ai-edit-card[data-type="video"]').forEach((card) => {
    wireCmsVideoPreview(card, card.querySelector(".cms-ai-video-url"));
  });
}

async function pollVideoGenerationJob(jobId, { onUpdate } = {}) {
  const started = Date.now();
  const timeoutMs = 60 * 60 * 1000;
  const pollMs = 5000;

  // A dropped request or two must not abandon a video that is still being made.
  let failedPolls = 0;
  while (Date.now() - started < timeoutMs) {
    let data;
    try {
      data = await api(`/api/video/${encodeURIComponent(jobId)}`);
      failedPolls = 0;
    } catch (error) {
      failedPolls += 1;
      if (failedPolls >= 6) throw error;
      await new Promise((resolve) => setTimeout(resolve, pollMs));
      continue;
    }
    if (typeof onUpdate === "function") onUpdate(data);

    const status = String(data.status || "").toLowerCase();
    if (status === "completed") {
      if (!data.videoUrl) {
        throw new Error("Job completed but no video URL was returned.");
      }
      return data;
    }
    if (status === "failed" || status === "cancelled" || status === "error") {
      throw new Error(data.error || `Video generation ${status}.`);
    }

    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }

  throw new Error("Video generation timed out. Try again or check the API server.");
}

function renderVideoBody(container, exercise) {
  const item = exercise.items?.[0] || {};
  const url = item.videoUrl || "";
  const tracks =
    typeof captionTracksFromExercise === "function"
      ? captionTracksFromExercise({ type: "video", items: [item] })
      : [];
  const primary = tracks[0] || null;
  const captionUrl = primary?.url || item.captionUrl || item.subtitleUrl || "";
  const captionLanguage = primary?.language || item.captionLanguage || "en";
  const trackSummary = tracks.length
    ? tracks.map((track) => `${track.label}: ${track.url}`).join("\n")
    : "";

  container.innerHTML = `<div class="cms-video-gen-tools">
    <label class="field">
      <span>Generate video (AI)</span>
      <textarea class="cms-video-gen-script" rows="4" placeholder="Paste lesson script or dialogue…"></textarea>
    </label>
    <div class="cms-video-gen-actions">
      <button type="button" class="btn secondary small cms-generate-video">Generate video</button>
      <p class="hint cms-video-gen-status">Starts a backend video job, then reads the job until the MP4 URL is ready.</p>
    </div>
    <pre class="cms-video-gen-log" hidden aria-live="polite"></pre>
  </div>
  <label class="field">
    <span>Video URL</span>
    <input type="url" class="cms-video-url" value="${escapeHtml(url)}" placeholder="https://..." />
  </label>
  ${cmsVideoPreviewMarkup(url)}
  <p class="hint cms-lecture-hint">Lecture: plays live in class from its lecture.json. Captions are not used.</p>
  <label class="field cms-video-caption-field">
    <span>字幕 / Caption URL (WebVTT)</span>
    <input type="url" class="cms-video-caption-url" value="${escapeHtml(captionUrl)}" placeholder="https://.../captions.vtt" />
  </label>
  <input type="hidden" class="cms-video-caption-tracks" value="${escapeHtml(JSON.stringify(tracks.map((t) => ({ language: t.language, url: t.url }))))}" />
  <input type="hidden" class="cms-video-caption-language" value="${escapeHtml(captionLanguage)}" />
  <div class="cms-video-caption-tools">
    <label class="field cms-field-inline">
      <span>Caption language</span>
      <select class="cms-video-caption-target-language" aria-label="Caption language">
        <option value="en">English (en)</option>
        <option value="zh">Mandarin 普通話 (zh)</option>
        <option value="yue">Cantonese (yue)</option>
      </select>
    </label>
    <button type="button" class="btn secondary small cms-upload-captions">Upload 字幕 (.vtt)</button>
    <input type="file" class="cms-video-caption-file" accept=".vtt,text/vtt,text/plain" hidden />
    <button type="button" class="btn secondary small cms-generate-captions">Generate 字幕 (STT)</button>
    <button type="button" class="btn secondary small cms-translate-captions">Translate 字幕 (LLM)</button>
    <p class="hint cms-caption-status">${
      tracks.length
        ? `Saved languages: ${tracks.map((t) => t.label).join(", ")}. Upload/generate/translate into another language, then Save Course.`
        : "Upload a .vtt file, generate STT captions, or translate an existing caption for the player language menu."
    }</p>
    ${trackSummary ? `<pre class="hint cms-caption-track-list">${escapeHtml(trackSummary)}</pre>` : ""}
  </div>
  <div class="cms-caption-editor"${tracks.length ? "" : " hidden"}>
    <div class="cms-caption-editor-head">
      <label class="field cms-field-inline">
        <span>Check / edit captions</span>
        <select class="cms-caption-edit-language" aria-label="Caption track to edit"></select>
      </label>
      <button type="button" class="btn secondary small cms-caption-reload">Reload</button>
      <button type="button" class="btn primary small cms-caption-save">Save VTT</button>
    </div>
    <textarea class="cms-caption-vtt-editor" rows="14" spellcheck="false" placeholder="WEBVTT&#10;&#10;00:00:00.000 --> 00:00:02.000&#10;Hello"></textarea>
    <p class="hint cms-caption-editor-status">Load a saved caption track to review or edit the WebVTT text.</p>
  </div>`;

  const languageSelect = container.querySelector(".cms-video-caption-target-language");
  if (languageSelect) languageSelect.value = captionLanguage;

  const readTracks = () => {
    try {
      const raw = container.querySelector(".cms-video-caption-tracks")?.value || "[]";
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeTracks = (nextTracks, activeLanguage) => {
    const normalized = [];
    const seen = new Set();
    for (const track of nextTracks || []) {
      const language = String(track.language || "en").trim().toLowerCase();
      const trackUrl = String(track.url || "").trim();
      if (!language || !trackUrl || seen.has(language)) continue;
      seen.add(language);
      normalized.push({ language, url: trackUrl });
    }
    container.querySelector(".cms-video-caption-tracks").value = JSON.stringify(normalized);
    const active =
      normalized.find((track) => track.language === activeLanguage) || normalized[0] || null;
    const captionInput = container.querySelector(".cms-video-caption-url");
    const languageInput = container.querySelector(".cms-video-caption-language");
    if (captionInput) captionInput.value = active?.url || "";
    if (languageInput) languageInput.value = active?.language || activeLanguage || "en";
    const status = container.querySelector(".cms-caption-status");
    if (status && normalized.length) {
      status.textContent = `Saved languages: ${normalized
        .map((track) =>
          typeof captionLanguageMeta === "function"
            ? captionLanguageMeta(track.language).label
            : track.language.toUpperCase()
        )
        .join(", ")}. Upload/generate/translate into another language, then Save Course.`;
    }
    refreshCaptionEditorTracks(activeLanguage);
  };

  const captionEditor = container.querySelector(".cms-caption-editor");
  const captionEditLanguage = container.querySelector(".cms-caption-edit-language");
  const captionVttEditor = container.querySelector(".cms-caption-vtt-editor");
  const captionEditorStatus = container.querySelector(".cms-caption-editor-status");
  let captionEditorDirty = false;
  let captionEditorLoadedUrl = "";

  const captionTrackLabel = (language) =>
    typeof captionLanguageMeta === "function"
      ? captionLanguageMeta(language).label
      : String(language || "en").toUpperCase();

  const selectedCaptionEditTrack = () => {
    const language = captionEditLanguage?.value || "";
    return readTracks().find((track) => track.language === language) || readTracks()[0] || null;
  };

  const setCaptionEditorDirty = (dirty) => {
    captionEditorDirty = Boolean(dirty);
    const saveBtn = container.querySelector(".cms-caption-save");
    if (saveBtn) saveBtn.disabled = !captionEditorDirty;
  };

  function refreshCaptionEditorTracks(preferredLanguage) {
    const tracks = readTracks();
    if (!captionEditor || !captionEditLanguage) return;

    captionEditor.hidden = !tracks.length;
    if (!tracks.length) {
      if (captionVttEditor) captionVttEditor.value = "";
      captionEditorLoadedUrl = "";
      setCaptionEditorDirty(false);
      if (captionEditorStatus) {
        captionEditorStatus.textContent = "Load a saved caption track to review or edit the WebVTT text.";
      }
      return;
    }

    const previous = captionEditLanguage.value;
    captionEditLanguage.innerHTML = tracks
      .map(
        (track) =>
          `<option value="${escapeHtml(track.language)}">${escapeHtml(captionTrackLabel(track.language))}</option>`
      )
      .join("");

    const nextLanguage =
      tracks.find((track) => track.language === preferredLanguage)?.language ||
      tracks.find((track) => track.language === previous)?.language ||
      tracks[0].language;
    captionEditLanguage.value = nextLanguage;

    if (previous !== nextLanguage || !captionEditorLoadedUrl) {
      void loadCaptionEditorTrack();
    }
  }

  async function loadCaptionEditorTrack() {
    const track = selectedCaptionEditTrack();
    if (!track?.url || !captionVttEditor) return;

    const reloadBtn = container.querySelector(".cms-caption-reload");
    if (reloadBtn) reloadBtn.disabled = true;
    if (captionEditorStatus) captionEditorStatus.textContent = `Loading ${captionTrackLabel(track.language)}…`;

    try {
      const data = await api(
        `/api/cms/video-captions?captionUrl=${encodeURIComponent(track.url)}`
      );
      captionVttEditor.value = data.text || "";
      captionEditorLoadedUrl = track.url;
      setCaptionEditorDirty(false);
      if (captionEditorStatus) {
        const editableNote = data.editable
          ? "Edit the WebVTT below, then Save VTT."
          : "This file is read-only here (external URL). Download, edit locally, then re-upload.";
        captionEditorStatus.textContent = `${captionTrackLabel(track.language)}: ${data.cueCount || 0} cues. ${editableNote}`;
      }
      const saveBtn = container.querySelector(".cms-caption-save");
      if (saveBtn) saveBtn.disabled = !data.editable;
    } catch (err) {
      captionVttEditor.value = "";
      captionEditorLoadedUrl = "";
      setCaptionEditorDirty(false);
      if (captionEditorStatus) captionEditorStatus.textContent = err.message || "Could not load captions.";
    } finally {
      if (reloadBtn) reloadBtn.disabled = false;
    }
  }

  async function saveCaptionEditorTrack() {
    const track = selectedCaptionEditTrack();
    if (!track?.url || !captionVttEditor) return;

    const saveBtn = container.querySelector(".cms-caption-save");
    if (saveBtn) saveBtn.disabled = true;
    if (captionEditorStatus) {
      captionEditorStatus.textContent = `Saving ${captionTrackLabel(track.language)}…`;
    }

    try {
      const data = await api("/api/cms/video-captions", {
        method: "PUT",
        body: { captionUrl: track.url, text: captionVttEditor.value },
      });
      captionEditorLoadedUrl = track.url;
      setCaptionEditorDirty(false);
      if (captionEditorStatus) {
        captionEditorStatus.textContent = `Saved ${captionTrackLabel(track.language)} (${data.cueCount || 0} cues). Changes apply immediately on replay.`;
      }
    } catch (err) {
      if (captionEditorStatus) captionEditorStatus.textContent = err.message || "Could not save captions.";
      setCaptionEditorDirty(true);
    } finally {
      if (saveBtn && captionEditorDirty) saveBtn.disabled = false;
    }
  }

  captionEditLanguage?.addEventListener("change", () => {
    if (captionEditorDirty) {
      const ok = confirm("You have unsaved caption edits. Switch language anyway?");
      if (!ok) {
        const track = readTracks().find((entry) => entry.url === captionEditorLoadedUrl);
        if (track) captionEditLanguage.value = track.language;
        return;
      }
    }
    void loadCaptionEditorTrack();
  });

  captionVttEditor?.addEventListener("input", () => {
    setCaptionEditorDirty(true);
  });

  container.querySelector(".cms-caption-reload")?.addEventListener("click", () => {
    if (captionEditorDirty) {
      const ok = confirm("Discard unsaved caption edits and reload?");
      if (!ok) return;
    }
    void loadCaptionEditorTrack();
  });

  container.querySelector(".cms-caption-save")?.addEventListener("click", () => {
    void saveCaptionEditorTrack();
  });

  refreshCaptionEditorTracks(captionLanguage);

  const videoGenLog = container.querySelector(".cms-video-gen-log");
  const videoGenStatus = container.querySelector(".cms-video-gen-status");
  const videoUrlInput = container.querySelector(".cms-video-url");
  wireCmsVideoPreview(container, videoUrlInput);
  const syncLectureMode = () => container.classList.toggle("is-lecture-video", isLectureUrl(videoUrlInput?.value));
  videoUrlInput?.addEventListener("input", syncLectureMode);
  videoUrlInput?.addEventListener("change", syncLectureMode);
  syncLectureMode();

  const renderVideoGenLog = (logs) => {
    if (!videoGenLog) return;
    const lines = Array.isArray(logs) ? logs.filter(Boolean) : [];
    if (!lines.length) {
      videoGenLog.hidden = true;
      videoGenLog.textContent = "";
      return;
    }
    videoGenLog.hidden = false;
    videoGenLog.textContent = lines.join("\n");
    videoGenLog.scrollTop = videoGenLog.scrollHeight;
  };

  container.querySelector(".cms-generate-video")?.addEventListener("click", async () => {
    const button = container.querySelector(".cms-generate-video");
    const script = container.querySelector(".cms-video-gen-script")?.value.trim() || "";
    if (!script) {
      if (videoGenStatus) videoGenStatus.textContent = "Paste a script first.";
      return;
    }

    if (button) button.disabled = true;
    if (videoGenStatus) videoGenStatus.textContent = "Starting video job…";
    renderVideoGenLog(["Queued."]);

    try {
      const started = await api("/api/video", {
        method: "POST",
        body: { text: script },
      });
      if (videoGenStatus) {
        videoGenStatus.textContent = `Job ${started.jobId} started. Generating… this can take a few minutes.`;
      }

      const finished = await pollVideoGenerationJob(started.jobId, {
        onUpdate: (data) => {
          renderVideoGenLog(data.logs);
          if (videoGenStatus && data.status) {
            videoGenStatus.textContent = `Status: ${data.status}${
              data.segmentsDone && data.segmentCount
                ? ` (${data.segmentsDone}/${data.segmentCount})`
                : ""
            }`;
          }
        },
      });

      if (finished.videoUrl && videoUrlInput) {
        videoUrlInput.value = finished.videoUrl;
        videoUrlInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (videoGenStatus) {
        videoGenStatus.textContent = finished.videoUrl
          ? "Video ready. URL filled in below — click Save Course."
          : "Video job completed, but no URL was returned.";
      }
    } catch (err) {
      if (videoGenStatus) videoGenStatus.textContent = err.message;
    } finally {
      if (button) button.disabled = false;
    }
  });

  const captionFileInput = container.querySelector(".cms-video-caption-file");
  container.querySelector(".cms-upload-captions")?.addEventListener("click", () => {
    captionFileInput?.click();
  });

  captionFileInput?.addEventListener("change", async () => {
    const file = captionFileInput.files?.[0];
    const status = container.querySelector(".cms-caption-status");
    const button = container.querySelector(".cms-upload-captions");
    const language = container.querySelector(".cms-video-caption-target-language")?.value || "en";
    captionFileInput.value = "";

    if (!file) return;

    if (button) button.disabled = true;
    if (status) status.textContent = `Uploading ${file.name}…`;

    try {
      const formData = new FormData();
      formData.append("caption", file);
      formData.append("language", language);

      const res = await fetch("/api/cms/upload-video-captions", {
        method: "POST",
        headers: uploadAuthHeaders(),
        body: formData,
      });
      const data = parseUploadResponse(await res.text(), res.status);
      if (!res.ok) {
        throw new Error(data?.message || `Upload failed (${res.status})`);
      }

      if (data.captionUrl) {
        const next = readTracks().filter((track) => track.language !== language);
        next.push({ language, url: data.captionUrl });
        writeTracks(next, language);
        captionEditLanguage.value = language;
        void loadCaptionEditorTrack();
      }
      if (status) {
        status.textContent = `Uploaded ${data.cueCount || 0} ${language.toUpperCase()} cues. Click Save Course, then reopen the video.`;
      }
    } catch (err) {
      if (status) status.textContent = err.message || "Caption upload failed.";
    } finally {
      if (button) button.disabled = false;
    }
  });

  container.querySelector(".cms-generate-captions")?.addEventListener("click", async () => {
    const videoUrl = container.querySelector(".cms-video-url")?.value.trim() || "";
    const status = container.querySelector(".cms-caption-status");
    const button = container.querySelector(".cms-generate-captions");
    const language = container.querySelector(".cms-video-caption-target-language")?.value || "en";

    if (!videoUrl) {
      if (status) status.textContent = "Add a video URL first.";
      return;
    }

    if (button) button.disabled = true;
    if (status) status.textContent = "Generating captions… this can take a minute for longer videos.";

    try {
      const data = await api("/api/cms/generate-video-captions", {
        method: "POST",
        body: { videoUrl, language },
      });
      if (data.captionUrl) {
        const next = readTracks().filter((track) => track.language !== language);
        next.push({ language, url: data.captionUrl });
        writeTracks(next, language);
        captionEditLanguage.value = language;
        void loadCaptionEditorTrack();
      }
      if (status) {
        status.textContent = `Generated ${data.cueCount || 0} ${language.toUpperCase()} cues. Click Save Course, then reopen the video.`;
      }
    } catch (err) {
      if (status) status.textContent = err.message || "Caption generation failed.";
    } finally {
      if (button) button.disabled = false;
    }
  });

  container.querySelector(".cms-translate-captions")?.addEventListener("click", async () => {
    const status = container.querySelector(".cms-caption-status");
    const button = container.querySelector(".cms-translate-captions");
    const targetLanguage =
      container.querySelector(".cms-video-caption-target-language")?.value || "zh";
    const sourceUrl =
      container.querySelector(".cms-video-caption-url")?.value.trim() ||
      readTracks()[0]?.url ||
      "";

    if (!sourceUrl) {
      if (status) status.textContent = "Generate or paste a source caption URL first.";
      return;
    }

    if (button) button.disabled = true;
    if (status) status.textContent = `Translating captions to ${targetLanguage.toUpperCase()}…`;

    try {
      const data = await api("/api/cms/translate-video-captions", {
        method: "POST",
        body: { captionUrl: sourceUrl, targetLanguage },
      });
      if (data.captionUrl) {
        const next = readTracks().filter((track) => track.language !== targetLanguage);
        next.push({ language: targetLanguage, url: data.captionUrl });
        writeTracks(next, targetLanguage);
        captionEditLanguage.value = targetLanguage;
        void loadCaptionEditorTrack();
      }
      if (status) {
        status.textContent = `Translated to ${targetLanguage.toUpperCase()}. Click Save Course, then use the language menu on the video page.`;
      }
    } catch (err) {
      if (status) status.textContent = err.message || "Caption translation failed.";
    } finally {
      if (button) button.disabled = false;
    }
  });

  container._collectItems = () => {
    const videoUrl = container.querySelector(".cms-video-url")?.value.trim() || "";
    if (!videoUrl) return [];
    const tracksValue = readTracks();
    const captionUrl = container.querySelector(".cms-video-caption-url")?.value.trim() || "";
    const captionLanguage =
      container.querySelector(".cms-video-caption-language")?.value.trim() ||
      tracksValue[0]?.language ||
      "en";
    if (captionUrl && !tracksValue.some((track) => track.url === captionUrl)) {
      tracksValue.unshift({ language: captionLanguage, url: captionUrl });
    }
    const primary =
      tracksValue.find((track) => track.language === captionLanguage) || tracksValue[0] || null;
    return [
      {
        videoUrl,
        ...(primary ? { captionUrl: primary.url, captionLanguage: primary.language } : {}),
        ...(tracksValue.length ? { captionTracks: tracksValue } : {}),
      },
    ];
  };
}

const MAX_BUZZIN_TOPICS = 15;

function buzzinSttLanguageOptionsHtml(selected = "") {
  const value = String(selected || "").trim().toLowerCase();
  return `
    <option value=""${value ? "" : " selected"}>Server default</option>
    <option value="en"${value === "en" ? " selected" : ""}>English (en)</option>
    <option value="yue"${value === "yue" ? " selected" : ""}>Cantonese (yue)</option>
    <option value="zh"${value === "zh" ? " selected" : ""}>Mandarin 普通話 (zh)</option>
  `;
}

const MAX_SLIDES = 30;

// A list of slides: title, one point per line, optional picture, optional note.
function renderSlidesBody(container, exercise) {
  const clean = (item) => ({
    title: String(item?.title || "").trim(),
    bullets: (Array.isArray(item?.bullets) ? item.bullets : []).map((line) => String(line || "").trim()),
    image: String(item?.image || item?.imageUrl || "").trim(),
    notes: String(item?.notes || "").trim(),
    audioUrl: String(item?.audioUrl || "").trim(),
  });
  const items = (exercise.items?.length ? exercise.items : defaultExercise("slides").items).map(clean);

  container.innerHTML = `<div class="cms-slides-voice">
      <button type="button" class="btn small cms-slides-preview-btn">${escapeHtml(cmsT("wiz.slides.preview"))}</button>
      <label class="cms-slides-voice-toggle">
        <input type="checkbox" class="cms-slides-narrate" />
        <span>${escapeHtml(cmsT("wiz.slides.voice.toggle"))}</span>
      </label>
      <button type="button" class="btn secondary small cms-slides-make-voice" hidden>${escapeHtml(cmsT("wiz.slides.voice.make"))}</button>
      <p class="hint cms-slides-voice-status" aria-live="polite"></p>
    </div>
    <div class="cms-questions-list cms-slides-list"></div>
    <button type="button" class="btn secondary small cms-add-slide">${escapeHtml(cmsT("wiz.slides.add"))}</button>
    <p class="hint">${escapeHtml(cmsT("wiz.slides.hint"))}</p>`;

  const list = container.querySelector(".cms-slides-list");
  const narrateBox = container.querySelector(".cms-slides-narrate");
  const makeVoiceBtn = container.querySelector(".cms-slides-make-voice");
  const voiceStatus = container.querySelector(".cms-slides-voice-status");
  // true: read aloud; false: silent although clips exist; undefined: never chosen.
  let narrate = typeof exercise.narrate === "boolean" ? exercise.narrate : undefined;
  const hasAnyAudio = () => items.some((item) => item.audioUrl);
  const narrateOn = () => narrate === true || (narrate !== false && hasAnyAudio());
  const speechText = (item) => item.notes || [item.title, ...item.bullets].filter(Boolean).join(". ");

  function syncVoiceUi() {
    narrateBox.checked = narrateOn();
    makeVoiceBtn.hidden = !narrateBox.checked;
  }

  async function makeVoice() {
    syncFromDom();
    const todo = items
      .map((item, key) => ({ key, text: speechText(item), item }))
      .filter((entry) => !entry.item.audioUrl && entry.text);
    voiceStatus.classList.remove("error");
    if (!todo.length) {
      voiceStatus.textContent = items.some((item) => speechText(item))
        ? cmsT("wiz.slides.voice.upToDate")
        : cmsT("wiz.slides.voice.noText");
      return;
    }
    makeVoiceBtn.disabled = true;
    voiceStatus.textContent = cmsT("wiz.slides.voice.making");
    try {
      const data = await api("/api/cms/slide-audio", {
        method: "POST",
        body: {
          speakLangCode: normalizeCmsSpeakLangCode(exercise.speakLangCode || getAiSpeakLangCode()),
          items: todo.map(({ key, text }) => ({ key, text })),
        },
      });
      let made = 0;
      for (const result of data.results || []) {
        if (result.ok && result.url && items[Number(result.key)]) {
          items[Number(result.key)].audioUrl = result.url;
          made += 1;
        }
      }
      if (!made) throw new Error((data.results || []).find((r) => r.error)?.error || "Speech failed.");
      voiceStatus.textContent = cmsT("wiz.slides.voice.done", { slides: cmsCount("wiz.n.slides", made) });
    } catch (err) {
      voiceStatus.classList.add("error");
      voiceStatus.textContent = friendlyCourseError(err);
    } finally {
      makeVoiceBtn.disabled = false;
      syncVoiceUi();
    }
  }

  narrateBox.addEventListener("change", () => {
    syncFromDom();
    narrate = narrateBox.checked;
    syncVoiceUi();
    voiceStatus.textContent = narrate ? cmsT("wiz.slides.voice.help") : "";
    if (narrate && items.some((item) => !item.audioUrl && speechText(item))) void makeVoice();
  });
  makeVoiceBtn.addEventListener("click", () => void makeVoice());

  // Plays what is on screen now (even unsaved edits) the way the host will see it.
  container.querySelector(".cms-slides-preview-btn").addEventListener("click", (event) => {
    const slides = container._collectItems();
    voiceStatus.classList.remove("error");
    if (!slides.length) {
      voiceStatus.textContent = cmsT("wiz.slides.previewEmpty");
      return;
    }
    const owner = container.closest(".cms-exercise-card, .cms-ai-edit-card");
    const title = owner?.querySelector('[data-field="title"], .cms-ai-edit-title')?.value.trim() || exercise.title;
    openSlidesPreview(
      { type: "slides", title, items: slides, ...container._collectMeta() },
      event.currentTarget
    );
  });

  function syncFromDom() {
    list.querySelectorAll(".cms-slide-block").forEach((block, idx) => {
      if (!items[idx]) return;
      const spoken = items[idx];
      const previous = `${spoken.title}\n${spoken.bullets.join("\n")}\n${spoken.notes}`;
      spoken.title = block.querySelector(".cms-slide-title")?.value.trim() || "";
      spoken.bullets = (block.querySelector(".cms-slide-bullets")?.value || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      spoken.image = block.querySelector(".cms-q-image-value")?.value.trim() || "";
      spoken.notes = block.querySelector(".cms-slide-notes")?.value.trim() || "";
      // A voice clip made for older text would be wrong now, so it goes.
      if (spoken.audioUrl && previous !== `${spoken.title}\n${spoken.bullets.join("\n")}\n${spoken.notes}`) {
        spoken.audioUrl = "";
      }
    });
  }

  function renderSlides() {
    list.innerHTML = items
      .map(
        (item, idx) => `<div class="cms-question-block cms-slide-block" data-q="${idx}">
          <div class="cms-question-head">
            <span>${escapeHtml(cmsT("wiz.slides.slideN", { n: idx + 1 }))}</span>
            <span class="cms-slide-tools">
              <button type="button" class="cms-icon-btn cms-slide-up" data-q="${idx}" aria-label="${escapeHtml(cmsT("wiz.slides.moveUp"))}"${idx === 0 ? " disabled" : ""}>↑</button>
              <button type="button" class="cms-icon-btn cms-slide-down" data-q="${idx}" aria-label="${escapeHtml(cmsT("wiz.slides.moveDown"))}"${idx === items.length - 1 ? " disabled" : ""}>↓</button>
              <button type="button" class="cms-icon-btn cms-remove-slide" data-q="${idx}" aria-label="${escapeHtml(cmsT("wiz.slides.remove"))}"${items.length <= 1 ? " disabled" : ""}>×</button>
            </span>
          </div>
          <label class="field">
            <span>${escapeHtml(cmsT("wiz.slides.title"))}</span>
            <input type="text" class="cms-slide-title" value="${escapeHtml(item.title).replace(/"/g, "&quot;")}" />
          </label>
          <label class="field">
            <span>${escapeHtml(cmsT("wiz.slides.bullets"))}</span>
            <textarea class="cms-slide-bullets" rows="4" placeholder="${escapeHtml(cmsT("wiz.slides.bulletsPlaceholder"))}">${escapeHtml(item.bullets.join("\n"))}</textarea>
          </label>
          <details class="cms-slide-picture"${item.image ? " open" : ""}>
            <summary>${escapeHtml(cmsT("wiz.slides.picture"))}</summary>
            ${renderQuestionImageFieldMarkup(item.image, { label: cmsT("wiz.slides.picture") })}
          </details>
          <label class="field">
            <span>${escapeHtml(cmsT("wiz.slides.notes"))}</span>
            <textarea class="cms-slide-notes" rows="2" placeholder="${escapeHtml(cmsT("wiz.slides.notesPlaceholder"))}">${escapeHtml(item.notes)}</textarea>
          </label>
        </div>`
      )
      .join("");

    const move = (from, to) => {
      syncFromDom();
      if (to < 0 || to >= items.length) return;
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      renderSlides();
    };
    list.querySelectorAll(".cms-slide-up").forEach((btn) =>
      btn.addEventListener("click", () => move(Number(btn.dataset.q), Number(btn.dataset.q) - 1))
    );
    list.querySelectorAll(".cms-slide-down").forEach((btn) =>
      btn.addEventListener("click", () => move(Number(btn.dataset.q), Number(btn.dataset.q) + 1))
    );
    list.querySelectorAll(".cms-remove-slide").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncFromDom();
        if (items.length <= 1) return;
        items.splice(Number(btn.dataset.q), 1);
        renderSlides();
      });
    });

    list.querySelectorAll(".cms-q-image-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".cms-slide-block");
        const valueInput = block?.querySelector(".cms-q-image-value");
        if (valueInput) valueInput.value = "";
        updateQuestionImagePreview(block, "");
      });
    });

    list.querySelectorAll(".cms-q-image-file").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        try {
          await uploadQuestionImageForBlock(input.closest(".cms-slide-block"), file);
        } catch {
          /* status shown on block */
        }
      });
    });

    list.querySelectorAll(".cms-q-image-generate").forEach((btn) => {
      btn.addEventListener("click", () => {
        void generateQuestionImageForBlock(btn.closest(".cms-slide-block"), "cms-q");
      });
    });

    initQuestionImageFields(list);
  }

  container.querySelector(".cms-add-slide")?.addEventListener("click", () => {
    syncFromDom();
    if (items.length >= MAX_SLIDES) return;
    items.push({ title: "", bullets: [], image: "", notes: "", audioUrl: "" });
    renderSlides();
  });

  // Exercise-level settings the card needs saved with the slides.
  container._collectMeta = () => {
    if (narrateBox.checked) return { narrate: true };
    return hasAnyAudio() ? { narrate: false } : {};
  };

  container._collectItems = () => {
    syncFromDom();
    return items
      .map((item) => {
        if (!item.title && !item.bullets.length && !item.image) return null;
        return {
          title: item.title,
          bullets: item.bullets,
          ...(item.image ? { image: item.image } : {}),
          ...(item.notes ? { notes: item.notes } : {}),
          ...(item.audioUrl ? { audioUrl: item.audioUrl } : {}),
        };
      })
      .filter(Boolean);
  };

  renderSlides();
  syncVoiceUi();
  if (narrateBox.checked) voiceStatus.textContent = cmsT("wiz.slides.voice.help");
}

// "Everyone Answers" (openAnswer) is edited like Buzz In, plus how long the
// whole class gets to answer each question.
const OPEN_ANSWER_TIME_MIN = 10;
const OPEN_ANSWER_TIME_MAX = 120;
const OPEN_ANSWER_TIME_DEFAULT = 30;

function renderBuzzinBody(container, exercise, { openAnswer = false } = {}) {
  const defaultType = openAnswer ? "openanswer" : "buzzin";
  const items = (exercise.items?.length ? exercise.items : defaultExercise(defaultType).items).map(
    (item) => ({
      topic: String(item.topic || item.title || "").trim(),
      correctAnswer: String(item.correctAnswer || item.answer || "").trim(),
      sttLanguage: String(item.sttLanguage || "").trim().toLowerCase(),
      image: String(item.image || item.imageUrl || "").trim(),
      timeLimit: Number(item.timeLimit) || 0,
    })
  );
  if (!items.length) items.push({ topic: "", correctAnswer: "", sttLanguage: "", image: "", timeLimit: 0 });

  container.innerHTML = `<div class="cms-questions-list cms-buzzin-topics-list"></div>
    <button type="button" class="btn secondary small cms-add-buzzin-topic">+ Add question</button>
    <p class="hint">${
      openAnswer
        ? "Every student records an answer at the same time. Each question needs a topic and correct answer. AI uses the correct answer to judge each student's Correctness."
        : "Each question needs a topic and correct answer. AI uses the correct answer to judge Correctness."
    }</p>`;

  const list = container.querySelector(".cms-buzzin-topics-list");

  function syncFromDom() {
    list.querySelectorAll(".cms-buzzin-topic-block").forEach((block, idx) => {
      if (!items[idx]) return;
      items[idx].topic = block.querySelector(".cms-buzzin-topic")?.value.trim() || "";
      items[idx].correctAnswer =
        block.querySelector(".cms-buzzin-correct-answer")?.value.trim() || "";
      items[idx].sttLanguage =
        block.querySelector(".cms-buzzin-stt-language")?.value.trim().toLowerCase() || "";
      items[idx].image = block.querySelector(".cms-q-image-value")?.value.trim() || "";
      if (openAnswer) {
        const seconds = Math.round(Number(block.querySelector(".cms-openanswer-time")?.value));
        items[idx].timeLimit = Number.isFinite(seconds) && seconds > 0
          ? Math.min(OPEN_ANSWER_TIME_MAX, Math.max(OPEN_ANSWER_TIME_MIN, seconds))
          : 0;
      }
    });
  }

  function renderTopics() {
    list.innerHTML = items
      .map(
        (item, qIdx) => `<div class="cms-question-block cms-buzzin-topic-block" data-q="${qIdx}">
          <div class="cms-question-head">
            <span>Q${qIdx + 1}</span>
            <button type="button" class="cms-icon-btn cms-remove-buzzin-topic" data-q="${qIdx}"${
              items.length <= 1 ? " disabled" : ""
            }>×</button>
          </div>
          <label class="field">
            <span>Topic</span>
            <input type="text" class="cms-buzzin-topic" data-q="${qIdx}" value="${escapeHtml(
              item.topic || ""
            )}" placeholder="What should students discuss?" />
          </label>
          ${renderQuestionImageFieldMarkup(item.image)}
          <label class="field">
            <span>Correct answer</span>
            <input type="text" class="cms-buzzin-correct-answer" data-q="${qIdx}" value="${escapeHtml(
              item.correctAnswer || ""
            )}" placeholder="Expected answer for AI Correctness scoring" />
          </label>
          <label class="field">
            <span>Speech language</span>
            <select class="cms-buzzin-stt-language" data-q="${qIdx}">
              ${buzzinSttLanguageOptionsHtml(item.sttLanguage)}
            </select>
          </label>${
            openAnswer
              ? `
          <label class="field">
            <span>Answer time (seconds)</span>
            <input type="number" class="cms-openanswer-time" data-q="${qIdx}" min="${OPEN_ANSWER_TIME_MIN}" max="${OPEN_ANSWER_TIME_MAX}" value="${
                item.timeLimit || ""
              }" placeholder="${OPEN_ANSWER_TIME_DEFAULT}" />
          </label>`
              : ""
          }
        </div>`
      )
      .join("");

    list.querySelectorAll(".cms-remove-buzzin-topic").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.q);
        syncFromDom();
        if (items.length <= 1) return;
        items.splice(qIdx, 1);
        renderTopics();
      });
    });

    list.querySelectorAll(".cms-q-image-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".cms-buzzin-topic-block");
        const qIdx = Number(block?.dataset.q);
        const valueInput = block?.querySelector(".cms-q-image-value");
        if (valueInput) valueInput.value = "";
        updateQuestionImagePreview(block, "");
        if (items[qIdx]) items[qIdx].image = "";
      });
    });

    list.querySelectorAll(".cms-q-image-file").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        const block = input.closest(".cms-buzzin-topic-block");
        const qIdx = Number(block?.dataset.q);
        try {
          const url = await uploadQuestionImageForBlock(block, file);
          if (items[qIdx]) items[qIdx].image = url;
        } catch {
          /* status shown on block */
        }
      });
    });

    list.querySelectorAll(".cms-q-image-generate").forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".cms-buzzin-topic-block");
        void generateQuestionImageForBlock(block, "cms-q").then((url) => {
          if (!url) return;
          const qIdx = Number(block?.dataset.q);
          if (items[qIdx]) items[qIdx].image = url;
        });
      });
    });

    initQuestionImageFields(list);
  }

  container.querySelector(".cms-add-buzzin-topic")?.addEventListener("click", () => {
    syncFromDom();
    if (items.length >= MAX_BUZZIN_TOPICS) return;
    items.push({
      topic: "",
      correctAnswer: "",
      sttLanguage: items[items.length - 1]?.sttLanguage || "",
      image: "",
      timeLimit: items[items.length - 1]?.timeLimit || 0,
    });
    renderTopics();
  });

  container._collectItems = () => {
    syncFromDom();
    return items
      .map((item) => {
        const topic = String(item.topic || "").trim();
        const correctAnswer = String(item.correctAnswer || "").trim();
        const sttLanguage = String(item.sttLanguage || "").trim().toLowerCase();
        if (!topic) return null;
        return {
          topic,
          ...(correctAnswer ? { correctAnswer } : {}),
          ...(sttLanguage ? { sttLanguage } : {}),
          ...(item.image ? { image: item.image } : {}),
          ...(openAnswer && item.timeLimit ? { timeLimit: item.timeLimit } : {}),
        };
      })
      .filter(Boolean)
      .slice(0, MAX_BUZZIN_TOPICS);
  };

  renderTopics();
}

// An autoclass item only names an Uncle Tommy lesson; the host plays it on the autoclass page. The
// picker offers every lesson the teacher has saved (a lesson plays from its saved script, so it needs no
// rendered video), then other teachers' lessons from the library. A lesson an admin took down is left out.
function pickableAutoclassLessons(mine, library) {
  const own = mine.filter((lesson) => !lesson.takenDown).map((lesson) => ({ ...lesson, mine: true }));
  const ownIds = new Set(mine.map((lesson) => lesson.id));
  return [...own, ...library.filter((lesson) => !ownIds.has(lesson.id))];
}

let autoclassLibraryPromise = null;
function loadAutoclassLibrary() {
  if (!autoclassLibraryPromise) {
    autoclassLibraryPromise = Promise.all([api("/api/autoclass/mine"), api("/api/autoclass/library")])
      .then(([mine, library]) => pickableAutoclassLessons(mine?.lessons || [], library?.lessons || []))
      .catch((err) => {
        autoclassLibraryPromise = null;
        throw err;
      });
  }
  return autoclassLibraryPromise;
}

function autoclassLanguageLabel(code) {
  const lang = String(code || "").toLowerCase();
  if (lang.startsWith("yue") || lang === "zh-hk") return cmsT("cms.autoclass.lang.yue");
  if (lang.startsWith("zh") || lang.startsWith("cmn")) return cmsT("cms.autoclass.lang.zh");
  if (lang.startsWith("ja")) return cmsT("cms.autoclass.lang.ja");
  if (lang.startsWith("en")) return cmsT("cms.autoclass.lang.en");
  return code || "";
}

function renderAutoclassBody(container, exercise) {
  let lessonId = String(exercise.items?.[0]?.lessonId || "");
  container.innerHTML = `<label class="field">
    <span>${escapeHtml(cmsT("cms.autoclass.pick"))}</span>
    <select class="cms-autoclass-lesson" aria-label="${escapeHtml(cmsT("cms.autoclass.pick"))}">
      <option value="">${escapeHtml(cmsT("cms.autoclass.loading"))}</option>
    </select>
  </label>
  <p class="hint cms-autoclass-hint">${escapeHtml(cmsT("cms.autoclass.hint"))}</p>`;
  container._collectItems = () => (lessonId ? [{ lessonId }] : []);
  const select = container.querySelector(".cms-autoclass-lesson");
  const hint = container.querySelector(".cms-autoclass-hint");
  let lessons = [];
  select.addEventListener("change", () => {
    lessonId = select.value;
    const card = container.closest(".cms-exercise-card");
    const titleInput = card?.querySelector('[data-field="title"]');
    const picked = lessons.find((lesson) => lesson.id === lessonId);
    // A title still at the default takes the lesson's own title.
    if (titleInput && picked?.title && [cmsT("cms.type.autoclass"), "Untitled", ""].includes(titleInput.value.trim())) {
      titleInput.value = picked.title;
      titleInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  loadAutoclassLibrary()
    .then((list) => {
      lessons = list;
      const options = list.map((lesson) => {
        const bits = [lesson.title || lesson.id, autoclassLanguageLabel(lesson.language), cmsT("cms.autoclass.scenes", { count: lesson.scenes })];
        if (lesson.mine) bits.push(cmsT("cms.autoclass.mine"));
        return `<option value="${escapeHtml(lesson.id)}">${escapeHtml(bits.filter(Boolean).join(" · "))}</option>`;
      });
      if (lessonId && !list.some((lesson) => lesson.id === lessonId)) {
        options.unshift(`<option value="${escapeHtml(lessonId)}">${escapeHtml(cmsT("cms.autoclass.unavailable", { id: lessonId }))}</option>`);
      }
      select.innerHTML = `<option value="">${escapeHtml(cmsT(list.length ? "cms.autoclass.choose" : "cms.autoclass.none"))}</option>${options.join("")}`;
      select.value = lessonId;
    })
    .catch((err) => {
      select.innerHTML = lessonId ? `<option value="${escapeHtml(lessonId)}">${escapeHtml(lessonId)}</option>` : `<option value=""></option>`;
      select.value = lessonId;
      hint.textContent = cmsT("cms.autoclass.loadFailed", { message: String(err?.message || err) });
    });
}

function renderExerciseBody(card, exercise) {
  const body = card.querySelector(".cms-exercise-body");
  const type = exercise.type || "mcquiz";
  card.dataset.type = type;

  if (type === "video") renderVideoBody(body, exercise);
  else if (type === "autoclass") renderAutoclassBody(body, exercise);
  else if (type === "slides") renderSlidesBody(body, exercise);
  else if (type === "buzzin") renderBuzzinBody(body, exercise);
  else if (type === "openanswer") renderBuzzinBody(body, exercise, { openAnswer: true });
  else if (type === "fastmcquiz" || type === "mcquiz") renderMcQuizBody(body, exercise);
  else renderMcQuizBody(body, exercise);
}

function applyExerciseTypeChange(card, newType) {
  syncExercisesFromDom();

  const sectionIndex = state.editingSectionIndex;
  if (sectionIndex == null) return;

  const exerciseIdRaw = card.dataset.exerciseId;
  const exerciseIndex = Number(card.dataset.exerciseIndex);
  const exercises = state.sections[sectionIndex]?.exercises || [];
  const exercise =
    exerciseIdRaw != null
      ? exercises.find((entry) => String(entry.id) === exerciseIdRaw)
      : exercises[exerciseIndex];
  if (!exercise) return;

  const oldType = exercise.type || "mcquiz";
  exercise.type = newType;
  exercise.subTitle = exerciseSubTitleForType(newType);

  const wasMc = isLiveMcQuizExercise({ type: oldType });
  const isMc = isLiveMcQuizExercise({ type: newType });
  if (isMc && !wasMc) {
    exercise.items = defaultExercise(newType).items;
  } else if (newType === "autoclass" && oldType !== "autoclass") {
    exercise.items = [];
  } else if (newType === "video" && oldType !== "video") {
    exercise.items = defaultExercise("video").items;
  } else if (newType === "slides" && oldType !== "slides") {
    exercise.items = defaultExercise("slides").items;
  } else if (newType === "buzzin" && oldType !== "buzzin") {
    exercise.items = defaultExercise("buzzin").items;
  } else if (newType === "openanswer" && oldType !== "openanswer") {
    // Buzz In topics carry over; only the per-question timer is new.
    exercise.items = oldType === "buzzin" && exercise.items?.length
      ? exercise.items
      : defaultExercise("openanswer").items;
  }

  card.dataset.type = newType;
  const subTitleInput = card.querySelector('[data-field="subTitle"]');
  if (subTitleInput) subTitleInput.value = exercise.subTitle;
  const chip = card.querySelector(".cms-type-chip");
  if (chip) chip.textContent = exerciseTypeShortLabel(newType);
  renderExerciseBody(card, exercise);
  syncExerciseTitleDisplay(card, exercise);

  const previewLink = card.querySelector(".cms-exercise-preview");
  if (previewLink) {
    previewLink.href = joinPreviewUrl(joinPreviewLayoutForExercise(exercise));
  }
}

function syncExerciseTitleDisplay(card, exercise) {
  const display = card?.querySelector(".cms-exercise-title-display");
  if (!display) return;
  const title = exercise?.title?.trim() || cmsT("cms.ex.newExercise");
  display.textContent = title;
}

function setExerciseExpanded(card, open) {
  const container = card.closest("#cms-exercise-list");
  if (open && container) {
    container.querySelectorAll(".cms-exercise-card.is-open").forEach((other) => {
      if (other !== card) setExerciseExpanded(other, false);
    });
  }

  card.classList.toggle("is-open", open);
  const editor = card.querySelector(".cms-exercise-editor");
  const toggle = card.querySelector(".cms-exercise-toggle");
  if (editor) editor.hidden = !open;
  if (toggle) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? cmsT("cms.ex.done") : cmsT("cms.ex.edit");
  }

  if (open) {
    const nextIndex = Number(card.dataset.exerciseIndex);
    if (state.exerciseAgentCardIndex !== nextIndex) resetExerciseAgent();
    state.expandedExerciseIndex = nextIndex;
    state.exerciseAgentCardIndex = nextIndex;
    syncExerciseAgentPanel(true, card);
  } else if (Number(card.dataset.exerciseIndex) === state.expandedExerciseIndex) {
    state.expandedExerciseIndex = null;
    syncExerciseAgentPanel(false);
  }
}

function refreshExerciseRowChrome(container) {
  const cards = container.querySelectorAll(".cms-exercise-card");
  cards.forEach((card, index) => {
    card.dataset.exerciseIndex = String(index);
    const indexEl = card.querySelector(".cms-playlist-index");
    if (indexEl) indexEl.textContent = String(index + 1);
    const up = card.querySelector(".cms-move-up");
    const down = card.querySelector(".cms-move-down");
    if (up) up.disabled = index === 0;
    if (down) down.disabled = index === cards.length - 1;
  });
  const open = container.querySelector(".cms-exercise-card.is-open");
  state.expandedExerciseIndex = open ? Number(open.dataset.exerciseIndex) : null;
}

function updateExercisesViewDurationEstimate() {
  const el = $("#cms-exercises-section-duration");
  if (!el || state.editingSectionIndex == null) return;
  const container = $("#cms-exercise-list");
  const exercises = container?.querySelector(".cms-exercise-card")
    ? [...container.querySelectorAll(".cms-exercise-card")].map((card) => collectExerciseFromCard(card))
    : state.sections[state.editingSectionIndex]?.exercises || [];
  if (!exercises.length) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  const seconds = estimateSectionDurationSeconds(exercises);
  el.hidden = false;
  el.textContent = `Estimated class time for this section: ${formatSectionDuration(seconds)}`;
}

function fillSectionOutline(sectionCard, section) {
  const outline = sectionCard.querySelector(".cms-section-outline");
  const countEl = sectionCard.querySelector(".cms-section-exercise-count");
  const durationEl = sectionCard.querySelector(".cms-section-duration-estimate");
  const exercises = section.exercises || [];
  if (countEl) {
    countEl.textContent = exercises.length
      ? cmsCountOneMany(exercises.length, "cms.count.exerciseOne", "cms.count.exerciseMany")
      : cmsT("cms.sections.noExercises");
  }
  if (durationEl) {
    if (exercises.length) {
      durationEl.hidden = false;
      durationEl.textContent = cmsT("cms.sections.est", {
        time: formatSectionDuration(estimateSectionDurationSeconds(exercises)),
      });
    } else {
      durationEl.hidden = true;
      durationEl.textContent = "";
    }
  }
  if (!outline) return;

  outline.replaceChildren();
  const max = 6;
  exercises.slice(0, max).forEach((exercise) => {
    const chip = document.createElement("span");
    chip.className = "cms-type-chip cms-type-chip--ghost";
    chip.textContent = exerciseTypeShortLabel(exercise.type);
    outline.appendChild(chip);
  });
  if (exercises.length > max) {
    const more = document.createElement("span");
    more.className = "cms-type-chip cms-type-chip--ghost";
    more.textContent = `+${exercises.length - max}`;
    outline.appendChild(more);
  }
}

function renderExerciseCard(exercise, sectionIndex, exerciseIndex, exercisesContainer) {
  const tpl = document.getElementById("tpl-exercise-editor");
  const card = tpl.content.firstElementChild.cloneNode(true);
  card.dataset.sectionIndex = String(sectionIndex);
  card.dataset.exerciseIndex = String(exerciseIndex);
  card.dataset.type = exercise.type || "mcquiz";
  if (exercise.id != null) card.dataset.exerciseId = String(exercise.id);

  const indexEl = card.querySelector(".cms-playlist-index");
  if (indexEl) indexEl.textContent = String(exerciseIndex + 1);
  const chip = card.querySelector(".cms-type-chip");
  if (chip) chip.textContent = exerciseTypeShortLabel(exercise.type);

  card.querySelector('[data-field="title"]').value = exercise.title || "";
  card.querySelector('[data-field="title"]').addEventListener("input", (event) => {
    const nextTitle = event.target.value.trim() || cmsT("cms.ex.newExercise");
    const display = card.querySelector(".cms-exercise-title-display");
    if (display) display.textContent = nextTitle;
  });
  syncExerciseTitleDisplay(card, exercise);
  card.querySelector(".cms-exercise-order").value = String(exercise.order ?? exerciseIndex + 1);
  card.querySelector('[data-field="subTitle"]').value = exercise.subTitle || exerciseSubTitleForType(exercise.type);
  const typeSelect = card.querySelector(".cms-exercise-type-select");
  if (typeSelect) {
    typeSelect.value = exercise.type || "mcquiz";
    typeSelect.addEventListener("change", () => {
      applyExerciseTypeChange(card, typeSelect.value);
    });
  }

  renderExerciseBody(card, exercise);

  const previewLink = card.querySelector(".cms-exercise-preview");
  if (previewLink) {
    previewLink.href = joinPreviewUrl(joinPreviewLayoutForExercise(exercise));
  }

  const shouldOpen = state.expandedExerciseIndex === exerciseIndex;

  card.querySelector(".cms-exercise-toggle")?.addEventListener("click", () => {
    setExerciseExpanded(card, !card.classList.contains("is-open"));
  });

  card.querySelector(".cms-move-up")?.addEventListener("click", () => {
    moveExercise(Number(card.dataset.exerciseIndex), -1);
  });
  card.querySelector(".cms-move-down")?.addEventListener("click", () => {
    moveExercise(Number(card.dataset.exerciseIndex), 1);
  });

  card.querySelector(".cms-remove-exercise").addEventListener("click", () => {
    const exerciseId = card.dataset.exerciseId;
    syncExercisesFromDom();
    const exercises = state.sections[sectionIndex]?.exercises || [];
    let removeIndex =
      exerciseId != null ? exercises.findIndex((ex) => String(ex.id) === exerciseId) : exerciseIndex;
    if (removeIndex >= 0) exercises.splice(removeIndex, 1);
    if (state.expandedExerciseIndex === removeIndex) state.expandedExerciseIndex = null;
    else if (state.expandedExerciseIndex != null && state.expandedExerciseIndex > removeIndex) {
      state.expandedExerciseIndex -= 1;
    }
    renderExerciseEditors({ skipReveal: true });
  });

  setupExerciseDrag(card, exercisesContainer);
  exercisesContainer.appendChild(card);
  if (shouldOpen) setExerciseExpanded(card, true);
}

function renderSectionEditors() {
  const container = $("#cms-section-list");
  container.innerHTML = "";

  state.sections.forEach((section, sectionIndex) => {
    const tpl = document.getElementById("tpl-section-editor");
    const sectionCard = tpl.content.firstElementChild.cloneNode(true);
    sectionCard.dataset.sectionIndex = String(sectionIndex);
    if (section.id != null) sectionCard.dataset.sectionId = String(section.id);

    sectionCard.querySelector(".cms-section-title").value = section.title || "";
    sectionCard.querySelector(".cms-section-order").value = String(section.order ?? sectionIndex + 1);
    sectionCard.querySelector(".cms-section-order").addEventListener("change", applySectionOrderFromDom);
    sectionCard.querySelector(".cms-section-banner-value").value = section.banner || "";
    updateSectionBannerPreview(sectionCard, section.banner || "");
    // A tile still being drawn keeps its spinner when the list is drawn again.
    if (pathTileInFlight.has(pathTileKey(section, sectionIndex))) {
      setSectionBannerLoading(sectionCard, true, cmsT("cms.sections.generatingTile"));
    }
    updateSectionIntroVideoPreview(sectionCard, section.introVideoUrl || "");

    sectionCard.querySelector(".cms-section-intro-upload")?.addEventListener("click", () => {
      sectionCard.querySelector(".cms-section-intro-file")?.click();
    });
    sectionCard.querySelector(".cms-section-intro-url")?.addEventListener("input", (event) => {
      updateSectionIntroVideoPreview(sectionCard, event.target.value);
      if (state.sections[sectionIndex]) {
        state.sections[sectionIndex].introVideoUrl = event.target.value.trim();
      }
      markCmsDirty();
    });
    sectionCard.querySelector(".cms-section-intro-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const statusEl = sectionCard.querySelector(".cms-section-intro-status");
      if (statusEl) statusEl.textContent = "";
      $("#cms-sections-error").textContent = "";

      const sectionId = Number(sectionCard.dataset.sectionId);
      if (!sectionId) {
        if (statusEl) statusEl.textContent = cmsT("cms.sections.needId");
        e.target.value = "";
        return;
      }

      try {
        if (statusEl) statusEl.textContent = cmsT("cms.details.uploadingVideo");
        const data = await uploadSectionIntroVideoFile(sectionId, file);
        const url = data.url || "";
        updateSectionIntroVideoPreview(sectionCard, url);
        if (state.sections[sectionIndex]) {
          state.sections[sectionIndex].introVideoUrl = url;
        }
        if (statusEl) statusEl.textContent = cmsT("cms.details.introVideoUploaded");
        markCmsDirty();
      } catch (err) {
        if (statusEl) statusEl.textContent = "";
        $("#cms-sections-error").textContent = err.message;
      } finally {
        e.target.value = "";
      }
    });
    sectionCard.querySelector(".cms-remove-section-intro")?.addEventListener("click", () => {
      updateSectionIntroVideoPreview(sectionCard, "");
      const statusEl = sectionCard.querySelector(".cms-section-intro-status");
      if (statusEl) statusEl.textContent = "";
      if (state.sections[sectionIndex]) {
        state.sections[sectionIndex].introVideoUrl = "";
      }
      markCmsDirty();
    });

    sectionCard.querySelector(".cms-section-banner-preview-btn")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openSectionPathTilePreview(sectionCard);
    });
    sectionCard.querySelector(".cms-section-banner-generate")?.addEventListener("click", () => {
      void generateSectionBannerForCard(sectionCard, sectionIndex);
    });

    sectionCard.querySelector(".cms-section-banner-file").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const statusEl = sectionCard.querySelector(".cms-section-banner-status");
      statusEl.textContent = "";

      const sectionId = Number(sectionCard.dataset.sectionId);
      if (!sectionId) {
        statusEl.textContent = "Section needs an ID. Save sections first.";
        e.target.value = "";
        return;
      }

      try {
        statusEl.textContent = "Uploading…";
        const data = await uploadSectionBannerFile(sectionId, file);
        const url = data.url || "";
        sectionCard.querySelector(".cms-section-banner-value").value = url;
        updateSectionBannerPreview(sectionCard, url);
        if (state.sections[sectionIndex]) {
          state.sections[sectionIndex].banner = url;
        }
        statusEl.textContent = "Thumbnail uploaded.";
      } catch (err) {
        statusEl.textContent = "";
        $("#cms-sections-error").textContent = err.message;
      } finally {
        e.target.value = "";
      }
    });

    sectionCard.querySelector(".cms-remove-section-banner").addEventListener("click", () => {
      sectionCard.querySelector(".cms-section-banner-value").value = "";
      updateSectionBannerPreview(sectionCard, "");
      sectionCard.querySelector(".cms-section-banner-status").textContent = "";
      if (state.sections[sectionIndex]) {
        state.sections[sectionIndex].banner = "";
      }
    });

    sectionCard.querySelector(".cms-remove-section").addEventListener("click", async () => {
      if (state.sections.length <= 1) {
        await openCmsConfirm({
          title: cmsT("cms.sections.removeBlockedTitle"),
          body: cmsT("cms.sections.removeBlockedBody"),
          confirmLabel: cmsT("cms.confirm.ok"),
          danger: false,
          hideCancel: true,
        });
        return;
      }
      const name =
        sectionCard.querySelector(".cms-section-title")?.value.trim()
        || section.title
        || cmsT("cms.sections.untitled");
      const ok = await openCmsConfirm({
        title: cmsT("cms.sections.removeTitle"),
        body: cmsT("cms.sections.removeBody", { name }),
        confirmLabel: cmsT("cms.sections.removeConfirm"),
        cancelLabel: cmsT("cms.confirm.cancel"),
        danger: true,
      });
      if (!ok) return;
      if (state.editingSectionIndex === sectionIndex) {
        closeSectionExercises({ reRender: false });
      } else if (state.editingSectionIndex != null && state.editingSectionIndex > sectionIndex) {
        state.editingSectionIndex -= 1;
      }
      state.sections.splice(sectionIndex, 1);
      renderSectionEditors();
    });

    fillSectionOutline(sectionCard, section);

    sectionCard.querySelector(".cms-manage-exercises").addEventListener("click", () => {
      openSectionExercises(sectionIndex);
    });

    setupSectionDrag(sectionCard, container);
    container.appendChild(sectionCard);
  });
  renderBatchAiRows();
  syncSectionsStartUi();
  cmsMotion()?.playCmsListReveal?.(container);
}

function renderExerciseEditors({ skipReveal = false, insertedIndex = null } = {}) {
  const container = $("#cms-exercise-list");
  if (!container) return;
  container.innerHTML = "";

  const sectionIndex = state.editingSectionIndex;
  if (sectionIndex == null) return;

  const section = state.sections[sectionIndex];
  if (!section) return;

  const exercises = section.exercises || [];
  if (!exercises.length) {
    syncAiIdleUi();
    syncExercisesSaveButton();
    return;
  }

  exercises.forEach((exercise, exerciseIndex) => {
    renderExerciseCard(exercise, sectionIndex, exerciseIndex, container);
  });
  refreshExerciseRowChrome(container);

  if (insertedIndex != null) {
    const card = container.querySelector(`[data-exercise-index="${insertedIndex}"]`);
    cmsMotion()?.playCmsInsert?.(card);
    requestAnimationFrame(() => {
      card?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      card?.querySelector(".cms-exercise-title")?.focus();
    });
    return;
  }

  if (!skipReveal) cmsMotion()?.playCmsListReveal?.(container);
  updateExercisesViewDurationEstimate();
  syncExercisesSaveButton();
  syncAiIdleUi();
  if (state.expandedExerciseIndex == null) syncExerciseAgentPanel(false);
}

function setupSectionDrag(sectionCard, container) {
  wireDragHandle(sectionCard, ".cms-drag-handle", {
    draggingClass: "dragging-section",
    payload: () => sectionCard.dataset.sectionIndex || "",
    onEnd: () => reorderSectionsFromDom(container),
  });

  sectionCard.addEventListener("dragover", (e) => {
    if (e.target.closest(".cms-exercise-card")) return;
    e.preventDefault();
    const dragging = container.querySelector(".dragging-section");
    if (!dragging || dragging === sectionCard) return;
    const rect = sectionCard.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    container.insertBefore(dragging, after ? sectionCard.nextSibling : sectionCard);
  });
}

function reorderSectionsFromDom(container) {
  container.querySelectorAll(".cms-section-card").forEach((card, index) => {
    const orderInput = card.querySelector(".cms-section-order");
    if (orderInput) orderInput.value = String(index + 1);
  });
  syncSectionsMetadataFromDom();
}

function setupExerciseDrag(card, container) {
  // The grip icon is hidden in the exercise list; the "Drag" label is what shows.
  wireDragHandle(card, ".cms-drag-handle, .cms-ex-drag-label", {
    all: true,
    draggingClass: "dragging",
    payload: () => card.dataset.exerciseIndex || "",
    onEnd: () => reorderExercisesFromDom(container),
  });

  card.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const dragging = container.querySelector(".dragging");
    if (!dragging || dragging === card) return;
    const rect = card.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    container.insertBefore(dragging, after ? card.nextSibling : card);
  });
}

function reorderExercisesFromDom(exercisesContainer) {
  exercisesContainer.querySelectorAll(".cms-exercise-card").forEach((card, index) => {
    const orderInput = card.querySelector(".cms-exercise-order");
    if (orderInput) orderInput.value = String(index + 1);
  });
  refreshExerciseRowChrome(exercisesContainer);
  syncExercisesFromDom();
}

function moveExercise(index, delta) {
  const container = $("#cms-exercise-list");
  if (!container) return;

  const cards = [...container.querySelectorAll(".cms-exercise-card")];
  const card = cards[index];
  const target = cards[index + delta];
  if (!card || !target) return;

  const mutate = () => {
    if (delta < 0) container.insertBefore(card, target);
    else container.insertBefore(card, target.nextSibling);
  };

  if (cmsMotion()?.playCmsReorder) {
    cmsMotion().playCmsReorder(container, mutate);
  } else {
    mutate();
  }
  reorderExercisesFromDom(container);
}

function buildSectionsPayload() {
  syncAllFromDom();
  return state.sections.map((section, sectionOrder) => ({
    id: section.id,
    title: section.title || "",
    banner: section.banner || "",
    introVideoUrl: section.introVideoUrl || "",
    order: sectionOrder + 1,
    exercises: (section.exercises || []).map((exercise, exerciseOrder) => ({
      ...exercise,
      order: exerciseOrder + 1,
    })),
  }));
}

async function saveCourseStructure({ errorEl, statusEl, btn, successMessage }) {
  if (!state.editingCourse) return;
  setCmsError(errorEl, "");
  statusEl.textContent = "";
  state.cmsAutosaving = true;
  updateCmsAutosaveStatus();

  btn.disabled = true;
  try {
    const sections = buildSectionsPayload();
    const data = await api(`/api/cms/courses/${state.editingCourse.id}/sections`, {
      method: "PUT",
      body: { sections },
    });
    const stayInExercises = isExercisesSubpageOpen();
    const sectionId =
      stayInExercises && state.sections[state.editingSectionIndex]
        ? state.sections[state.editingSectionIndex].id
        : null;
    const expandedIndex = state.expandedExerciseIndex;

    state.sections = sortSectionsByOrder(
      (data.sections || []).map((section) => ({
        ...section,
        exercises: (section.exercises || []).map((exercise) => ({ ...exercise })),
      }))
    );

    if (stayInExercises) {
      const nextIndex =
        sectionId != null
          ? state.sections.findIndex((section) => section.id === sectionId)
          : 0;
      state.editingSectionIndex = nextIndex >= 0 ? nextIndex : 0;
      state.expandedExerciseIndex = expandedIndex;
      const activeSection = state.sections[state.editingSectionIndex];
      const titleEl = $("#cms-exercises-section-title");
      if (titleEl) {
        titleEl.textContent =
          activeSection?.title?.trim() || `Section ${state.editingSectionIndex + 1}`;
      }
      $("#cms-sections-view").hidden = true;
      $("#cms-exercises-view").hidden = false;
      syncPlaylistScreenChrome();
      renderExerciseEditors({ skipReveal: true });
    } else {
      state.editingSectionIndex = null;
      state.expandedExerciseIndex = null;
      $("#cms-sections-view").hidden = false;
      $("#cms-exercises-view").hidden = true;
      syncPlaylistScreenChrome();
      renderSectionEditors();
    }
    statusEl.textContent = successMessage;
    clearCmsDirty();
    cmsMotion()?.playCmsSavePulse?.(btn);
  } catch (err) {
    setCmsError(errorEl, err.message);
  } finally {
    btn.disabled = false;
    state.cmsAutosaving = false;
    updateCmsAutosaveStatus();
  }
}

async function saveSections() {
  await saveCourseStructure({
    errorEl: $("#cms-sections-error"),
    statusEl: $("#cms-sections-status"),
    btn: $("#btn-save-sections"),
    successMessage: "Sections saved.",
  });
}

async function saveExercises() {
  const sectionIndex = state.editingSectionIndex;
  await saveCourseStructure({
    errorEl: $("#cms-exercises-error"),
    statusEl: $("#cms-exercises-status"),
    btn: $("#btn-save-exercises"),
    successMessage: "Exercises saved.",
  });
  if ($("#cms-exercises-error").textContent.trim()) return;
  if (sectionIndex != null) cleanupSectionsAfterAiPublish(sectionIndex);
  closeSectionExercises();
  $("#cms-sections-status").textContent = "Exercises saved.";
}

function addSection() {
  if (getActiveTabId() === "sections" && !isExercisesSubpageOpen()) syncSectionsMetadataFromDom();
  const reusableIndex = state.sections.findIndex(isSeededEmptySection);
  if (reusableIndex >= 0) {
    renderSectionEditors();
    document
      .querySelector(`[data-section-index="${reusableIndex}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }
  const nextOrder = state.sections.reduce((max, section) => Math.max(max, section.order || 0), 0) + 1;
  state.sections.push(defaultSection(""));
  state.sections[state.sections.length - 1].order = nextOrder;
  markCmsDirty();
  if (getActiveTabId() === "sections") {
    renderSectionEditors();
  } else {
    switchTab("sections");
  }
}

function addExercise(type = "mcquiz") {
  const sectionIndex = state.editingSectionIndex;
  if (sectionIndex == null) return;

  syncExercisesFromDom();
  const section = state.sections[sectionIndex];
  if (!section) return;

  if (!section.exercises) section.exercises = [];
  const exercise = defaultExercise(type);
  exercise.order = section.exercises.length + 1;
  section.exercises.push(exercise);
  state.expandedExerciseIndex = null;
  markCmsDirty();
  renderExerciseEditors({ insertedIndex: section.exercises.length - 1 });
}

const CMS_TOUR_STEPS = [
  {
    titleKey: "cms.tour.1.title",
    copyKey: "cms.tour.1.copy",
    onShow: () => switchTab("sections"),
  },
  {
    titleKey: "cms.tour.2.title",
    copyKey: "cms.tour.2.copy",
    onShow: () => {},
  },
  {
    titleKey: "cms.tour.3.title",
    copyKey: "cms.tour.3.copy",
    onShow: () => {},
  },
];

function renderCmsTourStep() {
  const step = CMS_TOUR_STEPS[state.cmsTourStep];
  const overlay = $("#cms-onboarding");
  if (!overlay || !step) {
    overlay?.setAttribute("hidden", "");
    return;
  }
  overlay.hidden = false;
  $("#cms-onboarding-kicker").textContent = cmsT("cms.tour.stepOf", {
    n: state.cmsTourStep + 1,
    total: CMS_TOUR_STEPS.length,
  });
  $("#cms-onboarding-title").textContent = cmsT(step.titleKey);
  $("#cms-onboarding-copy").textContent = cmsT(step.copyKey);
  const nextBtn = $("#btn-cms-onboarding-next");
  if (nextBtn) {
    nextBtn.textContent =
      state.cmsTourStep >= CMS_TOUR_STEPS.length - 1 ? cmsT("cms.tour.done") : cmsT("cms.tour.next");
  }
  step.onShow?.();
}

function maybeStartCmsTour() {
  try {
    if (localStorage.getItem(CMS_TOUR_KEY)) return;
  } catch {
    return;
  }
  state.cmsTourStep = 0;
  renderCmsTourStep();
}

function finishCmsTour() {
  try {
    localStorage.setItem(CMS_TOUR_KEY, "1");
  } catch {
    /* ignore */
  }
  const overlay = $("#cms-onboarding");
  if (overlay) overlay.hidden = true;
}

function advanceCmsTour() {
  if (state.cmsTourStep >= CMS_TOUR_STEPS.length - 1) {
    finishCmsTour();
    return;
  }
  state.cmsTourStep += 1;
  renderCmsTourStep();
}


$("#nav-cms-home")?.addEventListener("click", (event) => {
  event.preventDefault();
  if (!state.token || !state.user) return;
  enterHome();
});
$("#cms-home-grid")?.addEventListener("click", (event) => {
  const card = event.target.closest("[data-home-action]");
  if (!card) return;
  handleHomeAction(card.dataset.homeAction);
});
$("#nav-cms-courses")?.addEventListener("click", (event) => {
  event.preventDefault();
  if (!state.token || !state.user) return;
  enterCourseList();
});
$("#nav-cms-community")?.addEventListener("click", (event) => {
  event.preventDefault();
  if (!state.token || !state.user) return;
  enterCommunity();
});
let communitySearchTimer = 0;
$("#cms-community-search")?.addEventListener("input", () => {
  state.communityQuery = $("#cms-community-search").value.trim();
  clearTimeout(communitySearchTimer);
  communitySearchTimer = setTimeout(() => loadCommunityCourses(), 250);
});
$("#cms-community-lang")?.addEventListener("change", () => {
  state.communityLang = $("#cms-community-lang").value || "all";
  loadCommunityCourses();
});
$("#cms-community-level")?.addEventListener("change", () => {
  state.communityLevel = $("#cms-community-level").value || "all";
  renderCommunityList();
});
$("#cms-community-sort")?.addEventListener("change", () => {
  state.communitySort = $("#cms-community-sort").value || "featured";
  loadCommunityCourses();
});
function handleCommunityCatalogClick(event) {
  const card = event.target.closest(".cms-community-card, .community-card");
  if (!card) return;
  const listingId = Number(card.dataset.id);
  if (!Number.isFinite(listingId)) return;
  if (event.target.closest(".cms-community-preview-btn")) {
    openCommunityPreview(listingId);
    return;
  }
  const addBtn = event.target.closest(".cms-community-add-btn");
  if (addBtn) {
    addCommunityCourse(listingId, { button: addBtn });
    return;
  }
  if (event.target.closest(".cms-community-report-btn")) {
    reportCommunityCourse(listingId);
    return;
  }
  if (event.target.closest(".cms-community-unshare-btn")) {
    unshareCommunityListing(listingId);
  }
}
$("#cms-community-list")?.addEventListener("click", handleCommunityCatalogClick);
$("#community-catalog")?.addEventListener("click", handleCommunityCatalogClick);
$("#btn-community-preview-close")?.addEventListener("click", closeCommunityPreview);
$("#cms-community-preview-backdrop")?.addEventListener("click", closeCommunityPreview);
$("#btn-community-preview-add")?.addEventListener("click", () => {
  if (state.communityPreviewId) addCommunityCourse(state.communityPreviewId, { fromPreview: true, button: $("#btn-community-preview-add") });
});
$("#btn-community-preview-report")?.addEventListener("click", () => {
  if (state.communityPreviewId) reportCommunityCourse(state.communityPreviewId);
});
$("#btn-cms-slides-preview-close")?.addEventListener("click", closeSlidesPreview);
$("#cms-slides-preview-backdrop")?.addEventListener("click", closeSlidesPreview);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || $("#cms-slides-preview")?.hidden !== false) return;
  event.preventDefault();
  closeSlidesPreview();
});
$("#btn-cms-asset-preview-close")?.addEventListener("click", closeMaterialAssetPreview);
$("#cms-asset-preview-backdrop")?.addEventListener("click", closeMaterialAssetPreview);
$("#btn-cms-asset-preview-attach")?.addEventListener("click", attachMaterialAssetFromPreview);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!$("#cms-asset-preview")?.hidden) closeMaterialAssetPreview();
});
$("#cms-dashboard-class")?.addEventListener("change", async (event) => {
  state.dashboardClassId = dashboardClassIdOf(event.target.value);
  savePrefs();
  $("#class-sessions").innerHTML = `
    <div class="cms-list-loading" aria-hidden="true">
      <div class="cms-skeleton-card"></div>
      <div class="cms-skeleton-card"></div>
    </div>`;
  if ($("#cms-dashboard-assigned-block")) $("#cms-dashboard-assigned-block").hidden = true;
  try {
    await loadDashboardProgress();
  } catch (err) {
    $("#class-sessions").innerHTML = "";
    if ($("#progress-assigned")) $("#progress-assigned").innerHTML = "";
    $("#cms-dashboard-error").textContent = err.message;
  }
});

$("#btn-cms-confirm-ok")?.addEventListener("click", () => closeCmsConfirm(true));
$("#btn-cms-confirm-cancel")?.addEventListener("click", () => closeCmsConfirm(false));
$("#cms-confirm-backdrop")?.addEventListener("click", () => closeCmsConfirm(false));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const overlay = $("#cms-confirm");
  if (!overlay || overlay.hidden) return;
  event.preventDefault();
  closeCmsConfirm(false);
});

$("#btn-cms-login").addEventListener("click", handleLogin);
$("#cms-login-password").addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleLogin();
});
$("#btn-cms-logout").addEventListener("click", handleLogout);
$("#btn-new-course").addEventListener("click", createNewCourse);
$("#btn-import-one-course")?.addEventListener("click", triggerImportOneCourse);
$("#import-one-file")?.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (file) await importOneCourse(file);
});
$("#btn-export-all-courses").addEventListener("click", exportAllCourses);
$("#btn-back-list").addEventListener("click", () => enterCourseList());
$("#btn-save-details").addEventListener("click", saveDetails);
$("#btn-goto-sections")?.addEventListener("click", () => switchTab("sections"));
$("#btn-community-share")?.addEventListener("click", shareEditingCourseToCommunity);
$("#btn-community-unshare")?.addEventListener("click", unshareEditingCourseFromCommunity);
$("#btn-export-course").addEventListener("click", exportCurrentCourse);
$("#btn-delete-course").addEventListener("click", deleteCourse);
$("#course-banner-file").addEventListener("change", handleBannerFileChange);
$("#btn-remove-banner").addEventListener("click", handleRemoveBanner);
$("#btn-add-section").addEventListener("click", addSection);
$("#btn-save-sections").addEventListener("click", saveSections);
wireHomeUploadWorkflow();
$("#btn-save-exercises").addEventListener("click", () => {
  if (state.aiWizardActive && state.aiWizardStep === 4 && !state.aiCourseMode) {
    publishAiExercises();
    return;
  }
  saveExercises();
});
$("#cms-ai-file")?.addEventListener("change", async (event) => {
  const incoming = Array.from(event.target.files || []);
  event.target.value = "";
  const added = await ingestAiSelectedFiles(incoming);
  syncAiFileNameLabel();
});
$("#cms-ai-file-list")?.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-ai-file-index]");
  if (!btn) return;
  removeAiSelectedFile(Number(btn.dataset.aiFileIndex));
  syncAiFileNameLabel();
  const statusEl = $("#cms-ai-extract-status");
  const files = getAiSelectedFiles();
  if (statusEl) {
    if (!files.length) {
      statusEl.hidden = true;
      statusEl.textContent = "";
    } else {
      statusEl.hidden = false;
      statusEl.textContent =
        files.length === 1
          ? `${files[0].name} selected. Use the button below to continue.`
          : `${files.length} file(s) selected. Use the button below to continue.`;
    }
  }
});
const cmsAiFileDrop = $("#cms-ai-file-drop");
if (cmsAiFileDrop) {
  cmsAiFileDrop.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });
  cmsAiFileDrop.addEventListener("drop", async (event) => {
    event.preventDefault();
    await ingestAiSelectedFiles(event.dataTransfer?.files);
    syncAiFileNameLabel();
  });
}
$("#cms-playlist-toolbar")?.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-add-exercise]");
  if (!btn) return;
  addExercise(btn.dataset.addExercise);
});
$("#btn-cms-ai-path-section")?.addEventListener("click", startAiOneSection);
$("#btn-cms-ai-path-course")?.addEventListener("click", openCourseGenerateWorkspace);
$("#btn-cms-ai-path-manual")?.addEventListener("click", startManualSection);
$("#btn-cms-ai-start-section")?.addEventListener("click", () => openAiGeneratePath("section"));
$("#btn-cms-ai-generate-course")?.addEventListener("click", armAiCourseGenerate);
$("#btn-cms-ai-confirm-generate")?.addEventListener("click", () => {
  confirmAiCourseGenerate();
});
$("#btn-cms-ai-cancel-generate")?.addEventListener("click", cancelAiCourseGenerate);
$("#cms-ai-plan-format-select")?.addEventListener("change", (event) => {
  applyAiTemplate(event.target.value);
});
async function resetAiWizardOnly() {
  if (state.aiWizardBusy) return;
  if (hasUnsavedAiWork()) {
    if (state.aiWizardStep === 3) collectAiDraftFromDom();
    const ok = await openCmsConfirm({
      title: cmsT("wiz.leave.title"),
      body: cmsT("wiz.leave.body"),
      confirmLabel: cmsT("wiz.leave.yes"),
      cancelLabel: cmsT("wiz.leave.no"),
      danger: true,
    });
    if (!ok) return;
    clearAiDraft();
  }
  resetAiGeneratePanel({ openChooser: false });
  syncAiIdleUi();
}

$("#btn-exercises-back")?.addEventListener("click", () => closeSectionExercises());
$("#btn-cms-ai-idle-start")?.addEventListener("click", () => {
  if (state.editingSectionIndex == null) return;
  openAiGeneratePath("section");
});
$("#btn-cms-ai-change-path-playlist")?.addEventListener("click", resetAiWizardOnly);
$("#btn-cms-ai-change-path")?.addEventListener("click", resetAiWizardOnly);
$("#btn-cms-onboarding-next")?.addEventListener("click", advanceCmsTour);
$("#btn-cms-onboarding-skip")?.addEventListener("click", finishCmsTour);
$("#cms-onboarding-backdrop")?.addEventListener("click", finishCmsTour);
$("#cms-ai-paste")?.addEventListener("input", syncAiMaterialState);
$("#cms-ai-instructions")?.addEventListener("input", updateAiWizardSummary);
$("#cms-ai-video-url")?.addEventListener("input", syncAiMaterialState);
$("#screen-cms-edit")?.addEventListener("input", (event) => {
  if (!state.editingCourse) return;
  if (event.target.closest("#cms-ai-wizard, #cms-ai-entry-chooser")) return;
  markCmsDirty();
});
$("#screen-cms-edit")?.addEventListener("change", (event) => {
  if (!state.editingCourse) return;
  if (event.target.closest("#cms-ai-wizard, #cms-ai-entry-chooser")) return;
  if (event.target.closest("#course-class-list")) {
    const course =
      (state.courses || []).find((item) => String(item.id) === String(state.editingCourse.id)) ||
      state.editingCourse;
    const classIds = getSelectedClassIds();
    course.classIds = classIds;
    state.editingCourse.classIds = classIds;
    $("#cms-details-error").textContent = "";
    persistCourseClassIds(course).catch((err) => {
      $("#cms-details-error").textContent = err.message || "Could not assign this course to the class.";
    });
    return;
  }
  markCmsDirty();
});
$("#btn-cms-ai-next")?.addEventListener("click", handleAiWizardNext);
$("#btn-cms-ai-back")?.addEventListener("click", handleAiWizardBack);
$("#btn-cms-ai-publish")?.addEventListener("click", publishAiExercises);
$("#cms-ai-wizard")?.addEventListener("change", (event) => {
  if (event.target.matches("#cms-ai-speak-lang")) {
    state.aiSpeakLangCode = getAiSpeakLangCode();
    updateAiWizardSummary();
    syncAiPlanCardFormatLabels();
    syncAiLangSummary();
    return;
  }
  if (event.target.matches("#cms-ai-custom-settings input[type='checkbox'], #cms-ai-custom-settings .cms-ai-type-count, #cms-ai-difficulty")) {
    if (event.target.matches("#cms-ai-custom-settings input[type='checkbox']") && state.aiTemplate !== "custom") {
      state.aiTemplate = "custom";
      document.querySelectorAll(".cms-ai-template").forEach((btn) => {
        btn.classList.toggle("is-selected", btn.dataset.template === "custom");
      });
      const custom = $("#cms-ai-custom-settings");
      if (custom) custom.hidden = false;
      syncAiPlanFormatSelect();
    }
    syncCustomTypeCountInputs();
    syncAiWizardCopy();
    syncAiPlanCardFormatLabels();
    disarmAiPlanGenerate();
    syncAiPlanGenerateUi();
    if (state.aiWizardStep === 2 && !state.aiCourseMode) {
      const nextBtn = $("#btn-cms-ai-next");
      if (nextBtn && !hasAiPreviewReady()) nextBtn.textContent = cmsT("cms.ai.nextGenerate");
    }
  }
});
$("#cms-ai-custom-settings")?.addEventListener("click", (event) => {
  const stepBtn = event.target.closest(".cms-ai-type-step");
  if (stepBtn) {
    event.preventDefault();
    const input = stepBtn.closest(".cms-ai-type-row")?.querySelector(".cms-ai-type-count");
    if (!input || input.disabled || stepBtn.disabled) return;
    const min = Number(input.min) || 1;
    const max = Number(input.max) || 10;
    const next = Math.min(max, Math.max(min, (Number(input.value) || min) + (Number(stepBtn.dataset.step) || 0)));
    if (String(next) === String(input.value)) return;
    input.value = String(next);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  const moveBtn = event.target.closest(".cms-ai-type-move-btn");
  if (!moveBtn) return;
  event.preventDefault();
  const row = moveBtn.closest(".cms-ai-type-row");
  if (!row || !moveAiTypeRow(row, Number(moveBtn.dataset.move) || 0)) return;
  syncAiWizardCopy();
  syncAiPlanCardFormatLabels();
  disarmAiPlanGenerate();
  syncAiPlanGenerateUi();
  syncAiTemplateCards();
});
syncCustomTypeCountInputs();
$("#cms-ai-wizard")?.addEventListener("click", (event) => {
  const thumb = event.target.closest(".cms-ai-asset-thumb");
  if (thumb) {
    const url = thumb.dataset.assetUrl || "";
    const label = thumb.dataset.assetLabel || thumb.title || "";
    if (!url) return;
    const target = document.querySelector(".cms-ai-item-block.is-asset-pick-target");
    openMaterialAssetPreview({ url, label, attachTarget: target || null });
    return;
  }
  const template = event.target.closest(".cms-ai-template");
  if (template?.dataset.template) {
    applyAiTemplate(template.dataset.template);
    return;
  }
  const stepBtn = event.target.closest(".cms-ai-step");
  if (stepBtn) {
    const target = Number(stepBtn.dataset.step);
    if (stepBtn.disabled || target > state.aiWizardMaxStep || state.aiWizardBusy) return;
    setAiWizardStep(target);
    return;
  }
  const retry = event.target.closest("[data-retry-section]");
  if (retry) {
    retryCourseSection(retry.dataset.retrySection);
    return;
  }
  const groupToggle = event.target.closest(".cms-ai-preview-group-toggle");
  if (groupToggle) {
    const body = groupToggle.nextElementSibling;
    if (body) {
      const expanded = groupToggle.getAttribute("aria-expanded") === "true";
      groupToggle.setAttribute("aria-expanded", expanded ? "false" : "true");
      body.hidden = expanded;
    }
    return;
  }
  handleAiPreviewClick(event);
});
$("#cms-ai-wizard")?.addEventListener("change", async (event) => {
  const langSelect = event.target.closest(".cms-ai-tts-lang");
  if (langSelect?.dataset.ttsKey) {
    const key = langSelect.dataset.ttsKey;
    const lang = normalizeCmsSpeakLangCode(langSelect.value);
    if (!state.aiQuestionTts) state.aiQuestionTts = {};
    const prev = state.aiQuestionTts[key];
    if (prev?.speakLangCode !== lang) {
      invalidateCmsQuestionTts(key);
      state.aiQuestionTts[key] = { speakLangCode: lang };
    }
    syncCmsQuestionTtsButtons();
    return;
  }

  const input = event.target.closest(".cms-ai-q-image-file");
  if (!input) return;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  const block = input.closest(".cms-ai-item-block");
  if (!block) return;
  try {
    await uploadQuestionImageForBlock(block, file, "cms-ai-q");
  } catch {
    /* status shown on block */
  }
});
$("#btn-cms-ai-export-plan")?.addEventListener("click", () => {
  try {
    const plan = collectAiCoursePlanFromDom() || state.aiCoursePlan;
    if (!plan) throw new Error("No course plan to export.");
    downloadJsonFile(`course-plan-${Date.now()}.json`, plan);
  } catch (err) {
    $("#cms-ai-error").textContent = err.message;
  }
});
$("#cms-ai-import-plan")?.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const settings = getAiGenerationSettings();
    const sections = Array.isArray(parsed?.sections) ? parsed.sections : [];
    if (!sections.length) throw new Error("Plan JSON has no sections.");
    state.aiCourseMode = true;
    state.aiCoursePlan = {
      formatSource: "outline",
      appliedTemplate: settings.template,
      appliedTypes: { ...settings.types },
      appliedDifficulty: settings.difficulty,
      appliedSpeakLangCode: settings.speakLangCode,
      formatLabel: currentAiFormatLabel(),
      courseTitle: parsed.courseTitle || "Course",
      planner: parsed.planner || "import",
      notes: parsed.notes || "",
      sections: sections.map((section, index) => ({
        key: String(section.key ?? index),
        title: section.title || `Section ${index + 1}`,
        summary: section.summary || "",
        materialExcerpt: section.materialExcerpt || section.material || "",
        kind: section.kind,
        suggestedTypes: section.suggestedTypes,
        types: isAiAutoFormat() ? {} : { ...settings.types },
        difficulty: settings.difficulty,
        included: section.included !== false,
        warning: section.warning || "",
      })),
    };
    renderAiCoursePlan();
    setAiWizardStep(2);
    $("#cms-ai-generate-status").textContent = `Imported outline (${sections.length} section(s)). Review it, then generate.`;
  } catch (err) {
    $("#cms-ai-error").textContent = err.message;
  }
});
$("#cms-ai-plan-mode")?.addEventListener("change", (event) => {
  if (!event.target.matches('input[name="cms-ai-plan-mode"]')) return;
  const mode = event.target.value;
  if (mode === "auto") applyAiTemplate(AI_AUTO_TEMPLATE);
  else if (mode === "custom") applyAiTemplate("custom");
  else applyAiTemplate($("#cms-ai-plan-format-select")?.value || "vocab");
});
$("#cms-ai-plan-list")?.addEventListener("click", (event) => {
  const change = event.target.closest(".cms-ai-plan-change");
  if (!change) return;
  const card = change.closest(".cms-ai-plan-card");
  card.dataset.editing = "1";
  syncAiPlanCardFormatLabels();
  card.querySelector(".cms-ai-plan-section-format")?.focus();
});
$("#cms-ai-plan-list")?.addEventListener("change", (event) => {
  if (event.target.matches(".cms-ai-plan-section-format")) {
    const card = event.target.closest(".cms-ai-plan-card");
    card.dataset.editing = "";
    const planned = state.aiCoursePlan?.sections?.[Number(card?.dataset.planIndex)] || {};
    const value = event.target.value;
    if (value === AI_AUTO_TEMPLATE) card.dataset.types = encodeURIComponent(JSON.stringify(planned.suggestedTypes || {}));
    else if (AI_TEMPLATES[value]) card.dataset.types = encodeURIComponent(JSON.stringify(AI_TEMPLATES[value].types));
    syncAiPlanCardFormatLabels();
    disarmAiPlanGenerate();
    return;
  }
  if (event.target.matches(".cms-ai-plan-include, .cms-ai-plan-excerpt")) {
    if (event.target.matches(".cms-ai-plan-include")) {
      const card = event.target.closest(".cms-ai-plan-card");
      if (card) card.classList.toggle("is-excluded", !event.target.checked);
    }
    disarmAiPlanGenerate();
    syncAiPlanGenerateUi();
  }
});
$("#btn-cms-ai-export-json")?.addEventListener("click", async () => {
  try {
    collectAiDraftFromDom();
    await exportExercisesJson({ mode: "section" });
  } catch (err) {
    $("#cms-ai-error").textContent = err.message;
  }
});
$("#cms-ai-import-json")?.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    await importExercisesJsonFromFile(file, { applyTarget: "preview" });
  } catch (err) {
    $("#cms-ai-error").textContent = err.message;
  }
});
$("#btn-cms-batch-generate")?.addEventListener("click", batchGenerateAllSections);
$("#btn-cms-batch-apply")?.addEventListener("click", applyBatchResultsToSections);
$("#btn-cms-batch-import")?.addEventListener("click", () => $("#cms-batch-import-json")?.click());
$("#btn-cms-batch-export-json")?.addEventListener("click", async () => {
  try {
    await exportExercisesJson({ mode: "batch", batchResults: state.batchDraftResults });
  } catch (err) {
    $("#cms-batch-error").textContent = err.message;
  }
});
$("#cms-batch-import-json")?.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    await importExercisesJsonFromFile(file, { applyTarget: "sections" });
  } catch (err) {
    $("#cms-batch-error").textContent = err.message;
  }
});

document.querySelectorAll("#screen-cms-edit .tab, .cms-tab").forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});
$("#btn-cover-upload")?.addEventListener("click", () => $("#course-banner-file")?.click());

function cmsLanguageLabel(code) {
  const locales = window.LangoI18n?.getLocales?.() || [];
  return locales.find((locale) => locale.code === code)?.label || code;
}

function closeCmsLanguageMenu() {
  const wrap = $("#cms-ui-language");
  const trigger = $("#btn-cms-ui-language");
  const menu = $("#cms-ui-language-menu");
  if (!wrap || !trigger || !menu) return;
  wrap.classList.remove("is-open");
  trigger.setAttribute("aria-expanded", "false");
  menu.hidden = true;
}

function openCmsLanguageMenu() {
  const wrap = $("#cms-ui-language");
  const trigger = $("#btn-cms-ui-language");
  const menu = $("#cms-ui-language-menu");
  if (!wrap || !trigger || !menu) return;
  wrap.classList.add("is-open");
  trigger.setAttribute("aria-expanded", "true");
  menu.hidden = false;
  const selected = menu.querySelector('[aria-selected="true"]');
  (selected || menu.querySelector('[role="option"]'))?.focus?.();
}

function populateCmsLanguageSelect() {
  const menu = $("#cms-ui-language-menu");
  const valueEl = $("#cms-ui-language-value");
  const i18n = window.LangoI18n;
  if (!menu || !i18n) return;
  const locales = i18n.getLocales();
  const current = i18n.getLocale();
  menu.innerHTML = "";
  locales.forEach((locale) => {
    const option = document.createElement("li");
    option.className = "cms-language-option";
    option.setAttribute("role", "option");
    option.setAttribute("tabindex", "-1");
    option.dataset.value = locale.code;
    option.setAttribute("aria-selected", locale.code === current ? "true" : "false");
    if (locale.code === current) option.classList.add("is-selected");
    const label = document.createElement("span");
    label.className = "cms-language-option-label";
    label.textContent = locale.label;
    const check = document.createElement("span");
    check.className = "cms-language-option-check";
    check.setAttribute("aria-hidden", "true");
    option.append(label, check);
    menu.appendChild(option);
  });
  if (valueEl) valueEl.textContent = cmsLanguageLabel(current);
}

function applyCmsUiLanguage() {
  const i18n = window.LangoI18n;
  i18n?.applyDom?.();
  document.querySelectorAll("template").forEach((tpl) => i18n?.applyDom?.(tpl.content));
  syncAiTypeMoveButtons();
  populateCmsLanguageSelect();
  updateAuthUi();
  updateCmsAutosaveStatus();
  updateCmsSpeakLangHint();
  syncCourseEditorChrome();
  syncCommunityShareUi();
  if ($("#screen-cms-home")?.classList.contains("active")) {
    renderHomeUploadCourseSelect();
    const hello = $("#home-hello");
    const school = $("#home-school");
    const name = teacherDisplayName();
    if (hello) hello.textContent = name ? `Hi, ${name}` : "Hi";
    if (school) school.textContent = "... · ... · ...";
  }
  if ($("#screen-cms-list")?.classList.contains("active")) renderCourseList();
  if ($("#screen-cms-community")?.classList.contains("active")) {
    renderCommunityLangOptions();
    renderCommunityList();
    const status = $("#cms-community-status");
    if (status && state.communityCourses.length) {
      status.textContent = cmsCountOneMany(
        state.communityCourses.length,
        "cms.community.publicOne",
        "cms.community.publicMany"
      );
    }
  }
  if ($("#screen-cms-dashboard")?.classList.contains("active")) {
    renderDashboardClassPicker();
    renderInsightsSessions(state.dashboardCourses || []);
  }
  if (state.aiWizardActive) syncAiWizardCopy();
  else {
    syncSectionsStartUi();
    syncAiIdleUi();
  }
  document.querySelectorAll(".cms-section-card").forEach((card) => {
    const section = findSectionFromCard(card);
    if (section) fillSectionOutline(card, section);
  });
  document.querySelectorAll(".cms-exercise-card").forEach((card) => {
    const type = card.querySelector(".cms-exercise-type-select")?.value;
    const chip = card.querySelector(".cms-playlist-row > .cms-type-chip");
    if (chip && type) chip.textContent = exerciseTypeShortLabel(type);
  });
  if (!$("#cms-onboarding")?.hidden) renderCmsTourStep();
  syncGlobalAgentUi();
}

function setCmsUiLocale(locale) {
  const i18n = window.LangoI18n;
  if (!i18n) return;
  i18n.setLocale(locale, { persist: true, apply: true });
  applyCmsUiLanguage();
  closeCmsLanguageMenu();
}

function setupCmsLanguage() {
  $("#btn-cms-ui-language")?.addEventListener("click", (event) => {
    event.stopPropagation();
    const wrap = $("#cms-ui-language");
    if (wrap?.classList.contains("is-open")) {
      closeCmsLanguageMenu();
      return;
    }
    populateCmsLanguageSelect();
    openCmsLanguageMenu();
  });
  $("#cms-ui-language-menu")?.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]');
    if (!option?.dataset.value) return;
    setCmsUiLocale(option.dataset.value);
  });
  document.addEventListener("click", (event) => {
    const wrap = $("#cms-ui-language");
    if (!wrap?.classList.contains("is-open")) return;
    if (wrap.contains(event.target)) return;
    closeCmsLanguageMenu();
  });
  document.addEventListener("keydown", (event) => {
    const wrap = $("#cms-ui-language");
    if (!wrap?.classList.contains("is-open")) return;
    const options = [...(wrap.querySelectorAll('[role="option"]') || [])];
    if (event.key === "Escape") {
      event.preventDefault();
      closeCmsLanguageMenu();
      $("#btn-cms-ui-language")?.focus();
      return;
    }
    if (!options.length) return;
    const index = options.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      options[(index + 1 + options.length) % options.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      options[(index - 1 + options.length) % options.length]?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      if (document.activeElement?.getAttribute?.("role") === "option") {
        event.preventDefault();
        setCmsUiLocale(document.activeElement.dataset.value);
      }
    }
  });
  window.LangoI18n?.onChange?.(() => applyCmsUiLanguage());
  window.LangoI18n?.init?.();
  applyCmsUiLanguage();
}

setupCmsLanguage();
loadPrefs();
showViewAsBanner();
initCmsTheme();
initCmsTextSize();
initGlobalAgentSelection();
window.addEventListener("resize", () => {
  if (state.aiWizardActive && state.aiWizardStep === 3) syncAiReviewAgentLayout();
});
updateAuthUi();
applyCmsLoginDefaults();

void (async () => {
  await loadCmsAppContext();
  if (state.token && state.user) {
    enterHome();
  } else {
    showCmsScreen("login");
  }
})();
