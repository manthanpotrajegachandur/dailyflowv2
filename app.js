// DAILY FLOW - APP ENGINE

const $ = id => document.getElementById(id);

let tasks = JSON.parse(localStorage.getItem("df_tasks")) || [];
let habits = JSON.parse(localStorage.getItem("df_habits")) || [];

let currentFilter = "all";

const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long"
});

$("today").textContent = today;

function saveData() {
    localStorage.setItem("df_tasks", JSON.stringify(tasks));
    localStorage.setItem("df_habits", JSON.stringify(habits));
}

function showPage(page) {

    document.querySelectorAll(".page").forEach(p => {
        p.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(b => {
        b.classList.remove("active");
    });

    $(page).classList.add("active");

    document.querySelector(
        `[data-page="${page}"]`
    ).classList.add("active");

    const titles = {
        dashboard: "Dashboard",
        tasks: "My Tasks",
        habits: "My Habits",
        garden: "My Garden"
    };

    $("page-title").textContent = titles[page];

    renderAll();
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// TASK SYSTEM

$("task-form").addEventListener("submit", e => {

    e.preventDefault();

    const value = $("task-input").value.trim();

    if (!value) return;

    tasks.push({
        id: Date.now(),
        text: value,
        done: false,
        date: new Date().toDateString()
    });

    $("task-input").value = "";

    saveData();
    renderAll();
});

function toggleTask(id) {

    const task = tasks.find(t => t.id === id);

    if (!task) return;

    task.done = !task.done;

    saveData();
    renderAll();
}

function deleteTask(id) {

    tasks = tasks.filter(t => t.id !== id);

    saveData();
    renderAll();
}

function renderTasks() {

    const list = $("task-list");

    let filtered = tasks;

    if (currentFilter === "pending") {
        filtered = tasks.filter(t => !t.done);
    }

    if (currentFilter === "completed") {
        filtered = tasks.filter(t => t.done);
    }

    if (!filtered.length) {
        list.innerHTML = `<div class="empty">Nothing here yet. Add your first task.</div>`;
        return;
    }

    list.innerHTML = filtered.map(task => `
        <div class="task-item ${task.done ? "done" : ""}">

            <input
                class="check"
                type="checkbox"
                ${task.done ? "checked" : ""}
                onchange="toggleTask(${task.id})"
            >

            <p>${escapeHTML(task.text)}</p>

            <button class="delete-btn"
                onclick="deleteTask(${task.id})">×</button>

        </div>
    `).join("");
}

document.querySelectorAll(".filter").forEach(button => {

    button.addEventListener("click", () => {

        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter").forEach(b => {
            b.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();
    });
});

// HABIT SYSTEM

$("habit-form").addEventListener("submit", e => {

    e.preventDefault();

    const value = $("habit-input").value.trim();

    if (!value) return;

    habits.push({
        id: Date.now(),
        text: value,
        history: []
    });

    $("habit-input").value = "";

    saveData();
    renderAll();
});

function toggleHabit(id) {

    const habit = habits.find(h => h.id === id);

    if (!habit) return;

    const date = new Date().toDateString();

    if (!Array.isArray(habit.history)) {
        habit.history = [];
    }

    if (habit.history.includes(date)) {
        habit.history = habit.history.filter(d => d !== date);
    } else {
        habit.history.push(date);
    }

    saveData();
    renderAll();
}

function deleteHabit(id) {

    habits = habits.filter(h => h.id !== id);

    saveData();
    renderAll();
}

function renderHabits() {

    const list = $("habit-list");

    if (!habits.length) {
        list.innerHTML = `
            <div class="empty">
                Your habit journey starts here. Add a habit!
            </div>`;
        return;
    }

    const date = new Date().toDateString();

    list.innerHTML = habits.map(habit => {

        const history = habit.history || [];
        const completed = history.includes(date);

        return `
            <div class="habit-item">

                <div class="habit-symbol">✦</div>

                <div style="flex:1">
                    <p>${escapeHTML(habit.text)}</p>
                    <small>${history.length} total completions</small>
                </div>

                <input
                    class="check"
                    type="checkbox"
                    ${completed ? "checked" : ""}
                    onchange="toggleHabit(${habit.id})"
                >

                <button class="delete-btn"
                    onclick="deleteHabit(${habit.id})">×</button>

            </div>
        `;

    }).join("");
}

// DASHBOARD

function renderDashboard() {

    const date = new Date().toDateString();

    const todayTasks = tasks.filter(t => t.date === date);
    const completedTasks = todayTasks.filter(t => t.done).length;

    const completedHabits = habits.filter(h =>
        (h.history || []).includes(date)
    ).length;

    const totalHabits = habits.length;

    const percentage = todayTasks.length
        ? Math.round(completedTasks / todayTasks.length * 100)
        : 0;

    $("dash-tasks").textContent =
        `${completedTasks}/${todayTasks.length}`;

    $("dash-habits").textContent =
        `${completedHabits}/${totalHabits}`;

    $("dash-streak").textContent =
        calculateStreak() + " days";

    $("progress-number").textContent = percentage + "%";

    $("progress-circle").style.background =
        `conic-gradient(
            var(--purple) 0%,
            var(--pink) ${percentage}%,
            rgba(255,255,255,.08) ${percentage}%
        )`;

    const list = $("dashboard-task-list");

    if (!todayTasks.length) {
        list.innerHTML = `<div class="empty">No tasks for today.</div>`;
    } else {

        list.innerHTML = todayTasks.slice(0, 5).map(task => `
            <div class="task-item ${task.done ? "done" : ""}">
                <input
                    class="check"
                    type="checkbox"
                    ${task.done ? "checked" : ""}
                    onchange="toggleTask(${task.id})"
                >
                <p>${escapeHTML(task.text)}</p>
            </div>
        `).join("");
    }
}

// STREAK

function calculateStreak() {

    const completedDates = new Set();

    habits.forEach(h => {
        (h.history || []).forEach(date => {
            completedDates.add(date);
        });
    });

    let streak = 0;
    let date = new Date();

    while (completedDates.has(date.toDateString())) {

        streak++;

        date.setDate(date.getDate() - 1);
    }

    return streak;
}

// GARDEN

function renderGarden() {

    const total = habits.reduce((sum, h) => {
        return sum + (h.history || []).length;
    }, 0);

    let level, plant, message, progress;

    if (total < 3) {
        level = "Level 1 — New Beginning";
        plant = "🌱";
        message = "Your journey has just started.";
        progress = total / 3 * 100;

    } else if (total < 8) {
        level = "Level 2 — Growing";
        plant = "🌿";
        message = "Your consistency is creating growth.";
        progress = (total - 3) / 5 * 100;

    } else if (total < 15) {
        level = "Level 3 — Blooming";
        plant = "🌷";
        message = "Your garden is beginning to bloom.";
        progress = (total - 8) / 7 * 100;

    } else {
        level = "Level 4 — Flourishing";
        plant = "🌳";
        message = "Look how far your consistency has grown!";
        progress = 100;
    }

    $("garden-plant").textContent = plant;
    $("garden-level").textContent = level;
    $("garden-message").textContent = message;
    $("garden-fill").style.width = progress + "%";
    $("garden-count").textContent =
        `${total} habits completed in total`;
}

// SECURITY

function escapeHTML(text) {

    return String(text).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// RENDER EVERYTHING

function renderAll() {

    renderTasks();
    renderHabits();
    renderDashboard();
    renderGarden();

}

renderAll();