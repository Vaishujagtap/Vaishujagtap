const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../../database/tasks.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT DEFAULT 'medium',
      category TEXT,
      dueDate TEXT,
      completed INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating tasks table:', err.message);
    } else {
      console.log('Tasks table initialized');
    }
  });
}

// Helper functions
const getAll = (callback) => {
  db.all('SELECT * FROM tasks ORDER BY completed ASC, dueDate ASC', callback);
};

const getById = (id, callback) => {
  db.get('SELECT * FROM tasks WHERE id = ?', [id], callback);
};

const create = (task, callback) => {
  const { title, description, priority, category, dueDate } = task;
  db.run(
    `INSERT INTO tasks (title, description, priority, category, dueDate) 
     VALUES (?, ?, ?, ?, ?)`,
    [title, description, priority, category, dueDate],
    function(err) {
      callback(err, { id: this.lastID, ...task });
    }
  );
};

const update = (id, task, callback) => {
  const { title, description, priority, category, dueDate, completed } = task;
  db.run(
    `UPDATE tasks 
     SET title = ?, description = ?, priority = ?, category = ?, dueDate = ?, completed = ?, updatedAt = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [title, description, priority, category, dueDate, completed, id],
    callback
  );
};

const deleteTask = (id, callback) => {
  db.run('DELETE FROM tasks WHERE id = ?', [id], callback);
};

module.exports = {
  db,
  getAll,
  getById,
  create,
  update,
  deleteTask
};
