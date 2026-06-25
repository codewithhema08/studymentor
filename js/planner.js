// js/planner.js - Tasks & Weekly Schedule Module
import { saveState, addXP, updateDashboardStats } from '../app.js';

let appState = null;
let currentFilter = 'all';
let currentCategoryFilter = 'all';

// Initialize the planner module
export function initPlanner(state) {
    appState = state;
    
    // Bind UI Event Listeners
    const openModalBtn = document.getElementById('open-task-modal-btn');
    const taskForm = document.getElementById('task-modal-form');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const categorySelect = document.getElementById('category-filter-select');
    
    if (openModalBtn) {
        openModalBtn.addEventListener('click', () => openTaskModal());
    }
    
    if (taskForm) {
        taskForm.addEventListener('submit', handleTaskSubmit);
    }
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderTasks();
        });
    });
    
    if (categorySelect) {
        categorySelect.addEventListener('change', (e) => {
            currentCategoryFilter = e.target.value;
            renderTasks();
        });
    }

    // Event listener for view changes to refresh the calendar
    document.addEventListener('viewchanged', (e) => {
        if (e.detail.view === 'planner' || e.detail.view === 'dashboard') {
            renderTasks();
            renderCalendar();
        }
    });

    // Populate category dropdown and render
    updateCategoryDropdown();
    renderTasks();
    renderCalendar();
}

// Open Task Modal (handles new and edit prep)
function openTaskModal(task = null) {
    const modal = document.getElementById('task-modal');
    const titleInput = document.getElementById('task-title');
    const descInput = document.getElementById('task-desc');
    const categoryInput = document.getElementById('task-category');
    const dateInput = document.getElementById('task-due-date');
    const prioritySelect = document.getElementById('task-priority');
    const pomodorosInput = document.getElementById('task-pomodoros');
    const editIdInput = document.getElementById('task-edit-id');
    const modalTitle = document.getElementById('task-modal-title');

    if (task) {
        // Edit Mode
        modalTitle.textContent = 'Edit Task';
        editIdInput.value = task.id;
        titleInput.value = task.title;
        descInput.value = task.desc || '';
        categoryInput.value = task.category;
        dateInput.value = task.dueDate;
        prioritySelect.value = task.priority;
        pomodorosInput.value = task.pomodoros;
    } else {
        // Create Mode
        modalTitle.textContent = 'Create New Task';
        editIdInput.value = '';
        taskFormReset();
        // Pre-fill today's date
        dateInput.value = new Date().toISOString().split('T')[0];
    }

    modal.classList.add('active');
    
    // Auto-focus title
    setTimeout(() => titleInput.focus(), 100);
}

function taskFormReset() {
    const form = document.getElementById('task-modal-form');
    if (form) form.reset();
}

// Handles Task Submissions (Create and Edit)
function handleTaskSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('task-title').value.trim();
    const desc = document.getElementById('task-desc').value.trim();
    const category = document.getElementById('task-category').value.trim();
    const dueDate = document.getElementById('task-due-date').value;
    const priority = document.getElementById('task-priority').value;
    const pomodoros = parseInt(document.getElementById('task-pomodoros').value) || 1;
    const editId = document.getElementById('task-edit-id').value;

    if (!title || !category || !dueDate) return;

    if (editId) {
        // Update existing task
        const idx = appState.tasks.findIndex(t => t.id === editId);
        if (idx !== -1) {
            appState.tasks[idx] = {
                ...appState.tasks[idx],
                title,
                desc,
                category,
                dueDate,
                priority,
                pomodoros
            };
        }
    } else {
        // Create new task
        const newTask = {
            id: `task-${Date.now()}`,
            title,
            desc,
            category,
            dueDate,
            priority,
            pomodoros,
            completed: false
        };
        appState.tasks.push(newTask);
        addXP(5); // 5 XP for planning/adding a task
    }

    saveState();
    updateCategoryDropdown();
    renderTasks();
    renderCalendar();
    
    // Close modal
    document.getElementById('task-modal').classList.remove('active');
}

// Toggle complete state of task
function toggleTaskComplete(id) {
    const idx = appState.tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
        const t = appState.tasks[idx];
        t.completed = !t.completed;
        
        if (t.completed) {
            appState.tasksCompleted++;
            addXP(15); // +15 XP for completing tasks!
        } else {
            appState.tasksCompleted = Math.max(0, appState.tasksCompleted - 1);
            addXP(-15);
        }
        
        saveState();
        renderTasks();
        renderCalendar();
    }
}

// Delete Task
function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        const idx = appState.tasks.findIndex(t => t.id === id);
        if (idx !== -1) {
            const t = appState.tasks[idx];
            if (t.completed) {
                appState.tasksCompleted = Math.max(0, appState.tasksCompleted - 1);
            }
            appState.tasks.splice(idx, 1);
            saveState();
            updateCategoryDropdown();
            renderTasks();
            renderCalendar();
        }
    }
}

// Populates Category filter options based on existing data
function updateCategoryDropdown() {
    const categorySelect = document.getElementById('category-filter-select');
    if (!categorySelect) return;

    // Get unique categories
    const categories = [...new Set(appState.tasks.map(t => t.category))].filter(Boolean);
    
    // Clear and rebuild options
    categorySelect.innerHTML = '<option value="all">All Categories</option>';
    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        if (cat === currentCategoryFilter) {
            opt.selected = true;
        }
        categorySelect.appendChild(opt);
    });
}

// Renders lists of tasks in the tasks page & dashboard
export function renderTasks() {
    const taskListContainer = document.getElementById('planner-task-list');
    const dashboardTodoContainer = document.getElementById('dashboard-todo-list');
    
    if (!taskListContainer) return;

    // 1. Render main Planner list
    let filteredTasks = [...appState.tasks];

    // Filter by completed status
    if (currentFilter === 'pending') {
        filteredTasks = filteredTasks.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = filteredTasks.filter(t => t.completed);
    }

    // Filter by Category
    if (currentCategoryFilter !== 'all') {
        filteredTasks = filteredTasks.filter(t => t.category === currentCategoryFilter);
    }

    // Sort: Uncompleted first, then by priority (high to low), then by date
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    filteredTasks.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        if (priorityWeight[b.priority] !== priorityWeight[a.priority]) {
            return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        return new Date(a.dueDate) - new Date(b.dueDate);
    });

    if (filteredTasks.length === 0) {
        taskListContainer.innerHTML = '<p class="empty-state">No tasks match selected filter criteria.</p>';
    } else {
        taskListContainer.innerHTML = '';
        filteredTasks.forEach(task => {
            const isOverdue = !task.completed && new Date(task.dueDate + 'T23:59:59') < new Date();
            const dateStr = new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

            const taskItem = document.createElement('div');
            taskItem.className = `task-item priority-${task.priority} ${task.completed ? 'completed' : ''}`;
            taskItem.innerHTML = `
                <div class="task-check-wrapper">
                    <div class="task-checkbox" data-id="${task.id}">
                        <i data-lucide="check"></i>
                    </div>
                </div>
                <div class="task-details">
                    <div class="task-title">${escapeHTML(task.title)}</div>
                    ${task.desc ? `<p class="task-description">${escapeHTML(task.desc)}</p>` : ''}
                    <div class="task-footer">
                        <span class="task-tag">${escapeHTML(task.category)}</span>
                        <span class="task-date-tag ${isOverdue ? 'overdue' : ''}">
                            <i data-lucide="calendar"></i>
                            ${dateStr} ${isOverdue ? '(Overdue)' : ''}
                        </span>
                        <span class="task-pomo-est">
                            <i data-lucide="tomato"></i>
                            ${task.pomodoros} Pomo
                        </span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-task-action edit" data-id="${task.id}">
                        <i data-lucide="edit-3"></i>
                    </button>
                    <button class="btn-task-action delete" data-id="${task.id}">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            `;

            // Complete checkbox click handler
            taskItem.querySelector('.task-checkbox').addEventListener('click', () => {
                toggleTaskComplete(task.id);
            });

            // Edit button handler
            taskItem.querySelector('.edit').addEventListener('click', () => {
                openTaskModal(task);
            });

            // Delete button handler
            taskItem.querySelector('.delete').addEventListener('click', () => {
                deleteTask(task.id);
            });

            taskListContainer.appendChild(taskItem);
        });
    }

    // 2. Render Compact list on Dashboard (max 3 pending tasks)
    if (dashboardTodoContainer) {
        const upcomingTasks = appState.tasks.filter(t => !t.completed)
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 3);

        if (upcomingTasks.length === 0) {
            dashboardTodoContainer.innerHTML = '<p class="empty-state">Hooray! No pending tasks left. 🌟</p>';
        } else {
            dashboardTodoContainer.innerHTML = '';
            upcomingTasks.forEach(task => {
                const dateStr = new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
                
                const item = document.createElement('div');
                item.className = 'todo-item-compact';
                item.innerHTML = `
                    <div class="compact-check" data-id="${task.id}">
                        <i data-lucide="check"></i>
                    </div>
                    <div class="compact-details">
                        <div class="compact-title">${escapeHTML(task.title)}</div>
                        <div class="compact-meta">
                            <span class="compact-badge">${escapeHTML(task.category)}</span>
                            <span>Due: ${dateStr}</span>
                        </div>
                    </div>
                `;

                item.querySelector('.compact-check').addEventListener('click', () => {
                    toggleTaskComplete(task.id);
                });

                dashboardTodoContainer.appendChild(item);
            });
        }
    }

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// Generate calendar and tasks slots
function renderCalendar() {
    const calendarGrid = document.getElementById('weekly-calendar-grid');
    const dateRangeEl = document.getElementById('week-date-range');
    if (!calendarGrid) return;

    // Clear grid
    calendarGrid.innerHTML = '';

    // Calculate current week dates (Monday to Sunday)
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 is Sunday, 1 is Monday...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Adjust Sunday
    
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() + diffToMonday);
    
    // Set week date range subtitle
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    
    if (dateRangeEl) {
        const startStr = startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const endStr = endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        dateRangeEl.textContent = `${startStr} - ${endStr}`;
    }

    // Days Names mapping
    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    for (let i = 0; i < 7; i++) {
        const loopDay = new Date(startOfWeek);
        loopDay.setDate(startOfWeek.getDate() + i);
        const dayStr = loopDay.toISOString().split('T')[0];

        // Match tasks for this day
        const dayTasks = appState.tasks.filter(t => t.dueDate === dayStr);

        // Check if today
        const isToday = loopDay.toDateString() === today.toDateString();

        const dayCol = document.createElement('div');
        dayCol.className = `calendar-day ${isToday ? 'today' : ''}`;
        
        let tasksHTML = '';
        dayTasks.forEach(task => {
            tasksHTML += `
                <div class="cal-task-item prio-${task.priority} ${task.completed ? 'completed' : ''}" 
                     title="${escapeHTML(task.title)}" data-id="${task.id}">
                    ${escapeHTML(task.title)}
                </div>
            `;
        });

        dayCol.innerHTML = `
            <div class="day-header">
                <span class="day-name">${DAYS[i]}</span>
                <span class="day-number">${loopDay.getDate()}</span>
            </div>
            <div class="day-tasks">
                ${tasksHTML || '<span class="empty-state" style="padding:10px 0; font-size:0.75rem;">Clear</span>'}
            </div>
        `;

        // Calendar task click toggle event
        dayCol.querySelectorAll('.cal-task-item').forEach(el => {
            el.addEventListener('click', (e) => {
                const taskId = el.getAttribute('data-id');
                toggleTaskComplete(taskId);
            });
        });

        calendarGrid.appendChild(dayCol);
    }
}

// Utility: HTML Sanitizer
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
