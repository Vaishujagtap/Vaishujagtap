const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get all tasks
router.get('/', (req, res) => {
  db.getAll((err, tasks) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(tasks);
  });
});

// Get task by ID
router.get('/:id', (req, res) => {
  db.getById(req.params.id, (err, task) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json(task);
  });
});

// Create new task
router.post('/', (req, res) => {
  const { title, description, priority, category, dueDate } = req.body;
  
  if (!title) {
    res.status(400).json({ error: 'Title is required' });
    return;
  }

  db.create({ title, description, priority, category, dueDate }, (err, task) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.status(201).json(task);
  });
});

// Update task
router.put('/:id', (req, res) => {
  const { title, description, priority, category, dueDate, completed } = req.body;
  
  if (!title) {
    res.status(400).json({ error: 'Title is required' });
    return;
  }

  db.update(req.params.id, { title, description, priority, category, dueDate, completed }, (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Task updated successfully' });
  });
});

// Delete task
router.delete('/:id', (req, res) => {
  db.deleteTask(req.params.id, (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Task deleted successfully' });
  });
});

module.exports = router;
