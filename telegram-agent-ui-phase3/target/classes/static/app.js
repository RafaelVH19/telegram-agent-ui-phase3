const taskList = document.getElementById("task-list");
const taskForm = document.getElementById("task-form");
const refreshTasksButton = document.getElementById("refresh-tasks");
const chatMessages = document.getElementById("chat-messages");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");

async function fetchTasks() {
  const response = await fetch("/api/tasks");
  const tasks = await response.json();
  renderTasks(tasks);
}

function renderTasks(tasks) {
  taskList.innerHTML = "";

  if (!tasks.length) {
    taskList.innerHTML = "<p class=\"rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-500\">No hay tareas registradas.</p>";
    return;
  }

  tasks.forEach((task) => {
    const card = document.createElement("article");
    card.className = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
    const badgeClass = task.status === "DONE"
      ? "bg-emerald-100 text-emerald-800"
      : task.status === "IN_PROGRESS"
        ? "bg-blue-100 text-blue-800"
        : "bg-amber-100 text-amber-800";

    card.innerHTML = `
      <h3 class="mb-2 text-base font-semibold text-slate-900">${escapeHtml(task.title)}</h3>
      <div class="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass}">${escapeHtml(task.status)}</span>
        <span>Responsable: ${escapeHtml(task.assignee)}</span>
        <span>${task.storyPoints} pts</span>
        <span>${escapeHtml(task.sprintName)}</span>
        <span>Entrega: ${escapeHtml(task.dueDate)}</span>
      </div>
    `;
    taskList.appendChild(card);
  });
}

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    title: document.getElementById("title").value.trim(),
    assignee: document.getElementById("assignee").value.trim(),
    storyPoints: Number(document.getElementById("storyPoints").value || 3),
    sprintName: document.getElementById("sprintName").value.trim(),
  };

  await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  taskForm.reset();
  await fetchTasks();
});

refreshTasksButton.addEventListener("click", fetchTasks);

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;

  appendMessage("user", message);
  chatInput.value = "";

  const response = await fetch("/api/assistant/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });

  const payload = await response.json();
  await appendStreamingAssistantMessage(payload.response);
  await fetchTasks();
});

document.querySelectorAll(".hint").forEach((button) => {
  button.addEventListener("click", () => {
    chatInput.value = button.dataset.message;
    chatInput.focus();
  });
});

function appendMessage(role, text) {
  const item = document.createElement("div");
  item.className = role === "user"
  ? "chat-message mb-3 ml-auto w-fit max-w-[92%] rounded-2xl rounded-br-sm bg-zinc-900 px-3 py-2 text-sm text-zinc-50"
  : "chat-message mb-3 mr-auto w-fit max-w-[92%] rounded-2xl rounded-bl-sm border border-zinc-300 bg-zinc-100 px-3 py-2 text-sm text-zinc-900";
  item.textContent = text;
  chatMessages.appendChild(item);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function appendStreamingAssistantMessage(text) {
  const item = document.createElement("div");
  item.className = "chat-message mb-3 mr-auto w-fit max-w-[92%] rounded-2xl rounded-bl-sm border border-zinc-300 bg-zinc-100 px-3 py-2 text-sm text-zinc-900";

  const content = document.createElement("span");
  content.className = "streaming-text";
  item.appendChild(content);

  chatMessages.appendChild(item);

  const chars = Array.from(text ?? "");
  for (const char of chars) {
    const span = document.createElement("span");
    span.className = "stream-char";
    span.textContent = char;
    content.appendChild(span);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    await wait(14);
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

appendStreamingAssistantMessage("Hola. Puedo ayudarte con tareas, sprint y carga del equipo.");
fetchTasks();

