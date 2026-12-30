"use strict";

// localStorage хранит задачи в браузере между обновлениями страницы.
const STORAGE_KEY = "todo-list.tasks.v1";
const input = document.getElementById("task-input");
const list = document.getElementById("task-list");
const template = document.getElementById("task-template");
const storageNotice = document.getElementById("storage-notice");
const announce = document.getElementById("announce");

let tasks = loadTasks();
let filter = "all";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) throw new Error("Invalid task list");
    // Повреждённые или неизвестные записи не должны ломать интерфейс.
    return saved.filter(task => task && typeof task.id === "string" &&
      typeof task.text === "string" && task.text.trim().length > 0 &&
      typeof task.completed === "boolean");
  } catch {
    storageNotice.hidden = false;
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    storageNotice.hidden = true;
  } catch {
    // Интерфейс продолжает работать, но предупреждает о потере сохранения.
    storageNotice.hidden = false;
  }
}

function update(message) {
  saveTasks();
  render();
  if (message) announce.textContent = message;
}

function render() {
  const completed = tasks.filter(task => task.completed).length;
  const active = tasks.length - completed;
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  document.getElementById("total-count").textContent = tasks.length;
  document.getElementById("active-count").textContent = active;
  document.getElementById("done-count").textContent = completed;
  document.getElementById("progress").value = percent;
  document.getElementById("progress-label").textContent = percent + "% выполнено";
  document.getElementById("clear-completed").hidden = completed === 0;

  const visible = tasks.filter(task => filter === "all" ||
    (filter === "active" ? !task.completed : task.completed));

  const fragment = document.createDocumentFragment();
  for (const task of visible) {
    const item = template.content.firstElementChild.cloneNode(true);
    item.dataset.id = task.id;
    item.classList.toggle("completed", task.completed);
    // textContent отображает ввод пользователя исключительно как текст, не HTML.
    item.querySelector(".task-text").textContent = task.text;
    item.querySelector(".task-check").checked = task.completed;
    item.querySelector(".delete-button").setAttribute("aria-label", "Удалить задачу: " + task.text);
    fragment.append(item);
  }
  list.replaceChildren(fragment);

  const empty = document.getElementById("empty-state");
  empty.hidden = visible.length > 0;
  document.getElementById("empty-title").textContent =
    filter === "active" ? "Нет активных задач" :
    filter === "completed" ? "Нет выполненных задач" : "Пока нет задач";
  document.getElementById("empty-description").textContent =
    filter === "all" ? "Добавьте первую задачу выше." :
    filter === "active" ? "Все задачи выполнены или список пуст." : "Отметьте задачу выполненной, и она появится здесь.";
}

// Создание задачи. Форма работает и при нажатии Enter.
document.getElementById("task-form").addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.setCustomValidity("Введите название задачи.");
    input.reportValidity();
    return;
  }
  const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  tasks.push({ id, text, completed: false });
  input.value = "";
  // Новая задача должна появиться даже при выбранном фильтре «Выполненные».
  if (filter === "completed") setFilter("all", false);
  update("Задача добавлена.");
  input.focus();
});

input.addEventListener("input", () => input.setCustomValidity(""));

// Делегирование событий: один обработчик для всех флажков.
list.addEventListener("change", event => {
  if (!event.target.matches(".task-check")) return;
  const task = tasks.find(item => item.id === event.target.closest(".task").dataset.id);
  if (!task) return;
  task.completed = event.target.checked;
  update(task.completed ? "Задача выполнена." : "Задача снова активна.");
});

list.addEventListener("click", event => {
  const button = event.target.closest(".delete-button");
  if (!button) return;
  const id = button.closest(".task").dataset.id;
  tasks = tasks.filter(task => task.id !== id);
  update("Задача удалена.");
});

function setFilter(value, shouldRender = true) {
  filter = value;
  document.querySelectorAll(".filter").forEach(button => {
    const selected = button.dataset.filter === filter;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  if (shouldRender) render();
}

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

document.getElementById("clear-completed").addEventListener("click", () => {
  tasks = tasks.filter(task => !task.completed);
  update("Выполненные задачи удалены.");
});

document.getElementById("today").textContent = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long", day: "numeric", month: "long"
}).format(new Date());

render();
