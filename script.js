const STORAGE_KEY = "dailyTaskManager.tasks.v1";
let tasks = loadTasks();
let currentFilter = "all";
let editingId = null;

const $ = (id) => document.getElementById(id);
const taskList = $("taskList");
const modal = $("modalBackdrop");
const form = $("taskForm");

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Unable to read saved tasks:", error);
    return [];
  }
}
function saveTasks() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
  catch (error) { alert("Browser storage is unavailable. Your changes may not be saved."); }
}
function makeId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function formatDate(value) {
  if (!value) return "";
  const [y,m,d] = value.split("-").map(Number);
  return new Date(y,m-1,d).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
}
function isToday(value) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  return value === today;
}
function render() {
  const completed = tasks.filter(t => t.completed).length;
  $("totalCount").textContent = tasks.length;
  $("completedCount").textContent = completed;
  $("pendingCount").textContent = tasks.length - completed;
  $("todayCount").textContent = tasks.filter(t => !t.completed && isToday(t.dueDate)).length;
  const query = $("searchInput").value.trim().toLowerCase();
  const priority = $("priorityFilter").value;
  const visible = tasks.filter(t => {
    const filterMatch = currentFilter === "all" || (currentFilter === "completed" ? t.completed : !t.completed);
    const searchMatch = `${t.name} ${t.description}`.toLowerCase().includes(query);
    return filterMatch && searchMatch && (priority === "all" || t.priority === priority);
  }).sort((a,b) => a.dueDate.localeCompare(b.dueDate));
  taskList.innerHTML = visible.map(t => `
    <article class="task-item ${t.completed ? "done" : ""}">
      <input class="task-check" type="checkbox" aria-label="Mark ${escapeHTML(t.name)} complete" ${t.completed ? "checked" : ""} data-action="toggle" data-id="${t.id}">
      <div class="task-main"><strong>${escapeHTML(t.name)}</strong><p>${escapeHTML(t.description || "No description")}</p></div>
      <div class="task-meta"><span>${formatDate(t.dueDate)}</span><span class="priority ${t.priority}">${t.priority}</span>
      <button class="icon-btn" data-action="edit" data-id="${t.id}" aria-label="Edit task">Edit</button>
      <button class="icon-btn" data-action="delete" data-id="${t.id}" aria-label="Delete task">Delete</button></div>
    </article>`).join("");
  $("emptyState").style.display = visible.length ? "none" : "block";
  $("pageTitle").textContent = currentFilter === "all" ? "Dashboard" : currentFilter === "pending" ? "Pending Tasks" : "Completed Tasks";
  $("listHeading").textContent = currentFilter === "all" ? "Your Tasks" : currentFilter === "pending" ? "Pending Tasks" : "Completed Tasks";
  document.querySelectorAll(".nav-link").forEach(b => b.classList.toggle("active", b.dataset.filter === currentFilter));
}
function openModal(task=null) {
  editingId = task ? task.id : null;
  $("formTitle").textContent = task ? "Edit Task" : "Add a Task";
  $("taskName").value = task?.name || "";
  $("taskDescription").value = task?.description || "";
  $("taskDate").value = task?.dueDate || new Date().toISOString().slice(0,10);
  $("taskPriority").value = task?.priority || "Medium";
  $("formError").textContent = "";
  modal.classList.add("show");
  modal.setAttribute("aria-hidden","false");
  $("taskName").focus();
}
function closeModal() { modal.classList.remove("show"); modal.setAttribute("aria-hidden","true"); form.reset(); editingId=null; }
form.addEventListener("submit", event => {
  event.preventDefault();
  const name = $("taskName").value.trim();
  const dueDate = $("taskDate").value;
  if (!name || !dueDate) { $("formError").textContent = "Please enter a task name and due date."; return; }
  const record = {id: editingId || makeId(), name, description:$("taskDescription").value.trim(), dueDate, priority:$("taskPriority").value, completed: editingId ? !!tasks.find(t=>t.id===editingId)?.completed : false};
  if (editingId) tasks = tasks.map(t => t.id === editingId ? record : t);
  else tasks.push(record);
  saveTasks(); closeModal(); render();
});
taskList.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const task = tasks.find(t => t.id === button.dataset.id);
  if (!task) return;
  if (button.dataset.action === "edit") openModal(task);
  if (button.dataset.action === "delete" && confirm("Delete this task?")) { tasks = tasks.filter(t=>t.id!==task.id); saveTasks(); render(); }
  if (button.dataset.action === "toggle") { task.completed = button.checked; saveTasks(); render(); }
});
document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click",()=>{currentFilter=button.dataset.filter;render();}));
$("addTaskBtn").addEventListener("click",()=>openModal());
$("closeModal").addEventListener("click",closeModal);
$("cancelBtn").addEventListener("click",closeModal);
modal.addEventListener("click",event=>{if(event.target===modal)closeModal();});
$("searchInput").addEventListener("input",render);
$("priorityFilter").addEventListener("change",render);
$("todayLabel").textContent = new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"});
render();
