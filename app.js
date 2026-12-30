const STORAGE_KEY = "social-studio-workspace-v1";

const initialState = {
  accounts: [
    { id: "instagram", platform: "Instagram", handle: "@the.sunday.studio", followers: 2840, engagement: "4.8%", mark: "ig" },
    { id: "tiktok", platform: "TikTok", handle: "@sundaystudio", followers: 1920, engagement: "6.2%", mark: "tk" },
    { id: "youtube", platform: "YouTube", handle: "Sunday Studio", followers: 864, engagement: "3.1%", mark: "yt" }
  ],
  tasks: [
    { id: "task-1", title: "Share the behind-the-scenes reel", platform: "Instagram", due: "Today", done: false },
    { id: "task-2", title: "Reply to this week’s comments", platform: "TikTok", due: "Today", done: false },
    { id: "task-3", title: "Outline next week’s video", platform: "YouTube", due: "Tomorrow", done: false }
  ],
  automations: [
    { id: "automation-1", title: "Weekly content check-in", detail: "Every Monday · Review your upcoming tasks", enabled: true },
    { id: "automation-2", title: "Idea inbox tidy-up", detail: "Every Friday · Collect loose content ideas", enabled: false }
  ],
  steps: [
    { name: "Research ideas", model: "Llama 3.2 3B" },
    { name: "Draft a caption", model: "Qwen 2.5 3B" },
    { name: "Review tone", model: "Phi-3 Mini" }
  ],
  connectors: { apiUrl: "", mcpUrl: "", defaultModel: "" }
};

let state = loadState();
let activeDialogType = "";
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return structuredClone(initialState);
    return {
      ...structuredClone(initialState),
      ...saved,
      accounts: Array.isArray(saved.accounts) ? saved.accounts : structuredClone(initialState.accounts),
      tasks: Array.isArray(saved.tasks) ? saved.tasks : structuredClone(initialState.tasks),
      automations: Array.isArray(saved.automations) ? saved.automations : structuredClone(initialState.automations),
      steps: Array.isArray(saved.steps) ? saved.steps : structuredClone(initialState.steps),
      connectors: { ...initialState.connectors, ...(saved.connectors || {}) }
    };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast("Couldn’t save. Check this browser’s local storage settings.");
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function formatNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toLocaleString() : "0";
}

function getAccountClass(platform) {
  const name = String(platform).toLowerCase();
  return name.includes("insta") ? "instagram" : name.includes("tik") ? "tiktok" : name.includes("you") ? "youtube" : name.includes("link") ? "linkedin" : "";
}

function accountMark(account) {
  const className = getAccountClass(account.platform);
  return className === "instagram" ? "◎" : className === "tiktok" ? "♪" : className === "youtube" ? "▶" : className === "linkedin" ? "in" : escapeHtml(account.platform.slice(0, 2).toUpperCase());
}

function render() {
  renderStats();
  renderAccounts();
  renderTasks();
  renderAutomations();
  renderSteps();
  renderConnectors();
}

function renderStats() {
  const followerTotal = state.accounts.reduce((total, account) => total + (Number(account.followers) || 0), 0);
  const openTasks = state.tasks.filter((task) => !task.done).length;
  const enabledAutomations = state.automations.filter((item) => item.enabled).length;
  const stats = [
    ["Connected accounts", state.accounts.length, "Your social channels", "◎"],
    ["Community size", formatNumber(followerTotal), "Across your channels", "↗"],
    ["Tasks to do", openTasks, openTasks ? "You’ve got this" : "All caught up", "✓"],
    ["Active automations", enabledAutomations, "Your routines, ready", "↻"]
  ];
  document.querySelector("#overview-stats").innerHTML = stats.map(([label, value, caption, icon]) => `
    <article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div>
      <div class="stat-value">${value}</div><div class="stat-caption">${caption}</div></article>`).join("");
  document.querySelector("#nav-task-count").textContent = String(openTasks);
  document.querySelector("#todo-count").textContent = String(openTasks);
}

function accountMarkup(account, full = false) {
  const followers = formatNumber(account.followers);
  const safeHandle = escapeHtml(account.handle || "");
  const platform = escapeHtml(account.platform || "Social");
  const engagement = escapeHtml(account.engagement || "—");
  const mark = accountMark(account);
  const className = getAccountClass(account.platform);
  if (full) {
    return `<article class="account-card"><div class="account-card-top"><span class="social-icon ${className}">${mark}</span>
      <div><div class="account-name">${platform}</div><div class="account-handle">${safeHandle}</div></div>
      <button class="card-delete" data-remove-account="${escapeHtml(account.id)}" aria-label="Remove ${platform} account">×</button></div>
      <div class="account-stats"><div><strong>${followers}</strong><small>Followers</small></div><div><strong>${engagement}</strong><small>Engagement</small></div></div></article>`;
  }
  return `<div class="account-row"><span class="social-icon ${className}">${mark}</span>
    <div><div class="account-name">${platform}</div><div class="account-handle">${safeHandle}</div></div>
    <div class="account-metric">${followers}<small>followers</small></div></div>`;
}

function renderAccounts() {
  const markup = state.accounts.map((account) => accountMarkup(account)).join("") || '<div class="empty-state"><strong>No social accounts yet</strong>Add a channel to keep its metrics close.</div>';
  document.querySelector("#account-preview").innerHTML = markup;
  document.querySelector("#accounts-list").innerHTML = state.accounts.map((account) => accountMarkup(account, true)).join("") || '<div class="panel empty-state"><strong>Your channels start here</strong>Add your first social account and track its numbers locally.</div>';
}

function taskMarkup(task, board = false) {
  const done = Boolean(task.done);
  const title = escapeHtml(task.title || "Untitled task");
  const platform = escapeHtml(task.platform || "General");
  const due = escapeHtml(task.due || "Whenever");
  if (board) return `<div class="task-board-row"><button class="task-check ${done ? "done" : ""}" data-toggle-task="${escapeHtml(task.id)}" aria-label="${done ? "Mark incomplete" : "Complete"}: ${title}">${done ? "✓" : ""}</button>
    <span class="task-board-title ${done ? "completed" : ""}">${title}</span><span class="task-platform">${platform}</span><span class="task-due">${due}</span><button class="card-delete" data-remove-task="${escapeHtml(task.id)}" aria-label="Remove task: ${title}">×</button></div>`;
  return `<div class="task-preview-row"><button class="task-check ${done ? "done" : ""}" data-toggle-task="${escapeHtml(task.id)}" aria-label="${done ? "Mark incomplete" : "Complete"}: ${title}">${done ? "✓" : ""}</button><span class="task-copy">${title}</span><span class="task-meta">${done ? "Done" : due}</span></div>`;
}

function renderTasks() {
  const openTasks = state.tasks.filter((task) => !task.done);
  const previewTasks = [...openTasks, ...state.tasks.filter((task) => task.done)].slice(0, 4);
  document.querySelector("#task-preview").innerHTML = previewTasks.map((task) => taskMarkup(task)).join("") || '<div class="empty-state"><strong>Nothing on your list</strong>Enjoy the breathing room.</div>';
  document.querySelector("#tasks-list").innerHTML = state.tasks.map((task) => taskMarkup(task, true)).join("") || '<div class="empty-state"><strong>A fresh page</strong>Add a small next step to get started.</div>';
}

function renderAutomations() {
  document.querySelector("#automations-list").innerHTML = state.automations.map((automation) => `
    <article class="automation-card"><span class="automation-icon">↻</span><div class="automation-info"><strong>${escapeHtml(automation.title)}</strong><small>${escapeHtml(automation.detail)}</small></div>
    <div class="automation-toggle"><span>${automation.enabled ? "On" : "Off"}</span><button class="switch ${automation.enabled ? "on" : ""}" data-toggle-automation="${escapeHtml(automation.id)}" aria-label="Turn ${escapeHtml(automation.title)} ${automation.enabled ? "off" : "on"}" aria-pressed="${Boolean(automation.enabled)}"></button></div>
    <button class="automation-delete" data-remove-automation="${escapeHtml(automation.id)}" aria-label="Remove ${escapeHtml(automation.title)}">×</button></article>`).join("") || '<div class="panel empty-state"><strong>Make a routine of it</strong>Save the repeatable steps you want to remember.</div>';
}

function renderSteps() {
  const modelOptions = ["Llama 3.2 3B", "Qwen 2.5 3B", "Phi-3 Mini", "Gemma 2 2B", "Your local model"];
  document.querySelector("#workflow-steps").innerHTML = state.steps.map((step, index) => `
    <div class="workflow-step"><span class="step-number">${index + 1}</span><div class="step-fields">
      <label>Step<input type="text" maxlength="60" data-step-name="${index}" value="${escapeHtml(step.name)}"></label>
      <label>Model<select data-step-model="${index}">${modelOptions.map((model) => `<option ${step.model === model ? "selected" : ""}>${model}</option>`).join("")}</select></label>
    </div><button class="remove-step" data-remove-step="${index}" aria-label="Remove step ${index + 1}">×</button></div>`).join("");
}

function renderConnectors() {
  document.querySelector("#api-url").value = state.connectors.apiUrl || "";
  document.querySelector("#mcp-url").value = state.connectors.mcpUrl || "";
  document.querySelector("#default-model").value = state.connectors.defaultModel || "";
}

function renderSuggestion() {
  const target = document.querySelector("#suggestion-content");
  const account = state.accounts[0];
  if (!account) {
    target.innerHTML = '<p class="suggestion-title">Start with a little context</p><p class="suggestion-copy">Add a social account and your local assistant can offer a relevant content prompt.</p>';
    return;
  }
  const platform = escapeHtml(account.platform);
  target.innerHTML = `<p class="suggestion-title">Try a behind-the-scenes moment on ${platform}.</p>
    <p class="suggestion-copy">A quick look at how you make something can feel personal and easy to share. Keep it simple: one process, one detail you love, one question for your community.</p>
    <button class="suggestion-action" id="suggestion-to-task">＋ Add this idea to your tasks</button>`;
  document.querySelector("#suggestion-to-task").addEventListener("click", () => {
    state.tasks.unshift({ id: makeId("task"), title: `Share a behind-the-scenes moment on ${account.platform}`, platform: account.platform, due: "Whenever", done: false });
    saveState();
    render();
    showToast("Suggestion added to your task board.");
  });
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function navigate(viewName) {
  const validViews = ["overview", "accounts", "tasks", "automations", "workflow", "settings"];
  const view = validViews.includes(viewName) ? viewName : "overview";
  document.querySelectorAll(".view").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  document.querySelectorAll(".nav-item[data-view]").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  const labels = { overview: "Overview", accounts: "Social accounts", tasks: "Task board", automations: "Automations", workflow: "AI workspace", settings: "Settings" };
  document.querySelector("#current-section").textContent = labels[view];
  if (view === "overview") renderSuggestion();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function field(label, name, placeholder = "", type = "text", required = true) {
  return `<label class="dialog-field"><span>${label}</span><input name="${name}" type="${type}" placeholder="${placeholder}" ${required ? "required" : ""} ${type === "number" ? 'min="0" step="1"' : ""}></label>`;
}

function selectField(label, name, options) {
  return `<label class="dialog-field"><span>${label}</span><select name="${name}">${options.map((option) => `<option>${option}</option>`).join("")}</select></label>`;
}

function openDialog(type) {
  activeDialogType = type;
  const titles = { task: "Add a task", account: "Add a social account", automation: "New automation" };
  const fields = {
    task: `${field("What needs doing?", "title", "e.g. Draft a carousel")} ${selectField("Channel", "platform", ["Instagram", "TikTok", "YouTube", "LinkedIn", "General"])} ${selectField("When", "due", ["Today", "Tomorrow", "This week", "Whenever"])}`,
    account: `${selectField("Platform", "platform", ["Instagram", "TikTok", "YouTube", "LinkedIn", "Other"])} ${field("Handle or account name", "handle", "@yourhandle")} ${field("Follower count", "followers", "0", "number")} ${field("Engagement rate", "engagement", "e.g. 4.2%")}`,
    automation: `${field("Name", "title", "e.g. Weekly content check-in")} ${field("What does it remind you to do?", "detail", "e.g. Every Monday · Review your task list")}`
  };
  document.querySelector("#dialog-title").textContent = titles[type];
  document.querySelector("#dialog-fields").innerHTML = fields[type];
  document.querySelector("#entry-dialog").showModal();
  document.querySelector("#dialog-fields input")?.focus();
}

function handleEntrySubmit(event) {
  if (event.submitter?.value !== "default") return;
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form).entries());
  if (activeDialogType === "task") {
    state.tasks.unshift({ id: makeId("task"), title: values.title.trim(), platform: values.platform, due: values.due, done: false });
  } else if (activeDialogType === "account") {
    state.accounts.push({ id: makeId("account"), platform: values.platform, handle: values.handle.trim(), followers: Number(values.followers) || 0, engagement: values.engagement.trim() || "—" });
  } else if (activeDialogType === "automation") {
    state.automations.unshift({ id: makeId("automation"), title: values.title.trim(), detail: values.detail.trim(), enabled: false });
  }
  saveState();
  render();
  document.querySelector("#entry-dialog").close();
  form.reset();
  showToast(`${activeDialogType === "task" ? "Task" : activeDialogType === "account" ? "Account" : "Automation"} saved locally.`);
}

document.querySelectorAll(".nav-item[data-view]").forEach((item) => item.addEventListener("click", () => navigate(item.dataset.view)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.go)));
document.querySelector("#add-task-button").addEventListener("click", () => openDialog("task"));
document.querySelector("#add-account-button").addEventListener("click", () => openDialog("account"));
document.querySelector("#add-automation-button").addEventListener("click", () => openDialog("automation"));
document.querySelector("#entry-form").addEventListener("submit", handleEntrySubmit);

document.addEventListener("click", (event) => {
  const taskToggle = event.target.closest("[data-toggle-task]");
  const removeTask = event.target.closest("[data-remove-task]");
  const removeAccount = event.target.closest("[data-remove-account]");
  const automationToggle = event.target.closest("[data-toggle-automation]");
  const removeAutomation = event.target.closest("[data-remove-automation]");
  const removeStep = event.target.closest("[data-remove-step]");
  if (taskToggle) {
    const task = state.tasks.find((item) => item.id === taskToggle.dataset.toggleTask);
    if (task) task.done = !task.done;
  } else if (removeTask) {
    state.tasks = state.tasks.filter((item) => item.id !== removeTask.dataset.removeTask);
  } else if (removeAccount) {
    state.accounts = state.accounts.filter((item) => item.id !== removeAccount.dataset.removeAccount);
  } else if (automationToggle) {
    const automation = state.automations.find((item) => item.id === automationToggle.dataset.toggleAutomation);
    if (automation) automation.enabled = !automation.enabled;
  } else if (removeAutomation) {
    state.automations = state.automations.filter((item) => item.id !== removeAutomation.dataset.removeAutomation);
  } else if (removeStep) {
    state.steps.splice(Number(removeStep.dataset.removeStep), 1);
  } else {
    return;
  }
  saveState();
  render();
});

document.querySelector("#workflow-steps").addEventListener("change", (event) => {
  const nameInput = event.target.closest("[data-step-name]");
  const modelSelect = event.target.closest("[data-step-model]");
  const index = Number(nameInput?.dataset.stepName ?? modelSelect?.dataset.stepModel);
  if (!Number.isInteger(index) || !state.steps[index]) return;
  if (nameInput) state.steps[index].name = nameInput.value.trim() || "New step";
  if (modelSelect) state.steps[index].model = modelSelect.value;
  saveState();
});

document.querySelector("#add-step-button").addEventListener("click", () => {
  state.steps.push({ name: "New workflow step", model: "Your local model" });
  saveState();
  renderSteps();
  document.querySelector(`[data-step-name="${state.steps.length - 1}"]`).focus();
});

document.querySelector("#run-workflow-button").addEventListener("click", () => {
  const firstAccount = state.accounts[0];
  const prompt = firstAccount
    ? `For ${firstAccount.platform}, try this: share one small behind-the-scenes detail, then invite your audience to share what they’re working on.`
    : "Add a social account first, then run this local demo for a channel-specific content prompt.";
  document.querySelector("#workflow-result").textContent = prompt;
  showToast("Local demo complete. No AI service was contacted.");
});

document.querySelector("#connector-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.connectors = {
    apiUrl: document.querySelector("#api-url").value.trim(),
    mcpUrl: document.querySelector("#mcp-url").value.trim(),
    defaultModel: document.querySelector("#default-model").value.trim()
  };
  saveState();
  const message = document.querySelector("#settings-saved");
  message.textContent = "Saved on this Mac.";
  setTimeout(() => { message.textContent = ""; }, 2500);
});

document.querySelector("#reset-data-button").addEventListener("click", () => {
  if (!window.confirm("Reset all locally saved accounts, tasks, automations, and settings?")) return;
  state = structuredClone(initialState);
  saveState();
  render();
  renderSuggestion();
  showToast("Workspace reset.");
});

document.querySelector("#today-label").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(new Date());
render();
renderSuggestion();
