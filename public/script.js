// API Base URL
const API_BASE_URL = '/api/tasks';

// State
let tasks = [];
let filteredTasks = [];
let currentFilter = 'all';
let currentSearch = '';
let editingTaskId = null;

// DOM Elements
const taskForm = document.getElementById('taskForm');
const tasksList = document.getElementById('tasksList');
const taskTitle = document.getElementById('taskTitle');
const taskDescription = document.getElementById('taskDescription');
const taskPriority = document.getElementById('taskPriority');
const taskCategory = document.getElementById('taskCategory');
const taskDueDate = document.getElementById('taskDueDate');
const searchInput = document.getElementById('searchInput');
const filterBtns = document.querySelectorAll('.filter-btn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  setupEventListeners();
  setMinDate();
});

// Setup Event Listeners
function setupEventListeners() {
  taskForm.addEventListener('submit', handleAddTask);
  searchInput.addEventListener('input', handleSearch);
  filterBtns.forEach(btn => {
    btn.addEventListener('click', handleFilter);
  });
}

// Set minimum date to today
function setMinDate() {
  const today = new Date().toISOString().split('T')[0];
  taskDueDate.setAttribute('min', today);
}

// Fetch and Load Tasks
async function loadTasks() {
  try {
    const response = await fetch(API_BASE_URL);
    if (!response.ok) throw new Error('Failed to load tasks');
    
    tasks = await response.json();
    applyFiltersAndSearch();
    renderTasks();
  } catch (error) {
    console.error('Error loading tasks:', error);
    showNotification('Error loading tasks', 'error');
  }
}

// Handle Add Task
async function handleAddTask(e) {
  e.preventDefault();

  if (!taskTitle.value.trim()) {
    showNotification('Please enter a task title', 'error');
    return;
  }

  const newTask = {
    title: taskTitle.value.trim(),
    description: taskDescription.value.trim(),
    priority: taskPriority.value,
    category: taskCategory.value.trim(),
    dueDate: taskDueDate.value,
    completed: 0
  };

  try {
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTask)
    });

    if (!response.ok) throw new Error('Failed to add task');

    taskForm.reset();
    showNotification('Task added successfully!', 'success');
    loadTasks();
  } catch (error) {
    console.error('Error adding task:', error);
    showNotification('Error adding task', 'error');
  }
}

// Handle Task Completion Toggle
async function toggleTaskCompletion(taskId, completed) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  task.completed = completed ? 0 : 1;

  try {
    const response = await fetch(`${API_BASE_URL}/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });

    if (!response.ok) throw new Error('Failed to update task');

    applyFiltersAndSearch();
    renderTasks();
    showNotification(task.completed ? 'Task completed!' : 'Task marked as incomplete', 'success');
  } catch (error) {
    console.error('Error updating task:', error);
    showNotification('Error updating task', 'error');
  }
}

// Handle Delete Task
async function deleteTask(taskId) {
  if (!confirm('Are you sure you want to delete this task?')) return;

  try {
    const response = await fetch(`${API_BASE_URL}/${taskId}`, {
      method: 'DELETE'
    });

    if (!response.ok) throw new Error('Failed to delete task');

    showNotification('Task deleted successfully!', 'success');
    loadTasks();
  } catch (error) {
    console.error('Error deleting task:', error);
    showNotification('Error deleting task', 'error');
  }
}

// Handle Filter
function handleFilter(e) {
  filterBtns.forEach(btn => btn.classList.remove('active'));
  e.target.classList.add('active');
  currentFilter = e.target.dataset.filter;
  applyFiltersAndSearch();
  renderTasks();
}

// Handle Search
function handleSearch(e) {
  currentSearch = e.target.value.toLowerCase();
  applyFiltersAndSearch();
  renderTasks();
}

// Apply Filters and Search
function applyFiltersAndSearch() {
  filteredTasks = tasks.filter(task => {
    // Filter by status
    let matchesFilter = true;
    if (currentFilter === 'active') matchesFilter = task.completed === 0;
    else if (currentFilter === 'completed') matchesFilter = task.completed === 1;
    else if (currentFilter === 'high') matchesFilter = task.priority === 'high' && task.completed === 0;

    // Filter by search
    const matchesSearch = task.title.toLowerCase().includes(currentSearch) ||
                         (task.description && task.description.toLowerCase().includes(currentSearch)) ||
                         (task.category && task.category.toLowerCase().includes(currentSearch));

    return matchesFilter && matchesSearch;
  });

  // Sort: active first, then by due date, then by priority
  filteredTasks.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed - b.completed;
    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    
    const priorityOrder = { high: 1, medium: 2, low: 3 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

// Render Tasks
function renderTasks() {
  if (filteredTasks.length === 0) {
    tasksList.innerHTML = '<p class="empty-state">No tasks match your criteria.</p>';
    return;
  }

  tasksList.innerHTML = filteredTasks.map(task => `
    <div class="task-card ${task.completed ? 'completed' : ''}">
      <input 
        type="checkbox" 
        class="task-checkbox" 
        ${task.completed ? 'checked' : ''}
        onchange="toggleTaskCompletion(${task.id}, ${task.completed})"
      >
      <div class="task-content">
        <div class="task-header">
          <div class="task-title">${escapeHtml(task.title)}</div>
          <span class="task-badge badge-${task.priority}">${task.priority.toUpperCase()}</span>
        </div>
        ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
        <div class="task-meta">
          ${task.category ? `<div class="meta-item">📂 ${escapeHtml(task.category)}</div>` : ''}
          ${task.dueDate ? `<div class="meta-item">📅 ${formatDate(task.dueDate)}</div>` : ''}
          <div class="meta-item">⏱️ ${formatDate(task.createdAt)}</div>
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn delete" onclick="deleteTask(${task.id})" title="Delete task">🗑️</button>
      </div>
    </div>
  `).join('');
}

// Format Date
function formatDate(dateString) {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const isToday = date.toDateString() === today.toDateString();
  const isTomorrow = date.toDateString() === tomorrow.toDateString();
  
  if (isToday) return 'Today';
  if (isTomorrow) return 'Tomorrow';
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined });
}

// Escape HTML
function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Show Notification
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#6366f1'};
    color: white;
    border-radius: 8px;
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    z-index: 2000;
    animation: slideInRight 0.3s ease;
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from {
      opacity: 0;
      transform: translateX(20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes slideOutRight {
    from {
      opacity: 1;
      transform: translateX(0);
    }
    to {
      opacity: 0;
      transform: translateX(20px);
    }
  }
`;
document.head.appendChild(style);
