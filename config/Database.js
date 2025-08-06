import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('taskmanager.db');

export const initDB = async () => {
  try {
    await db.execAsync('PRAGMA foreign_keys = ON;');
    // await db.execAsync('drop table if exists assigned_tasks;');
    // await db.execAsync('ALTER TABLE work_items ADD COLUMN assigner_id INTEGER;');
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS roles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        role TEXT NOT NULL DEFAULT 'employee',
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS task_groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        text TEXT NOT NULL,
        completed INTEGER DEFAULT 0,
        deadline TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(group_id) REFERENCES task_groups(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS assigned_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        start_time TEXT,
        deadline TEXT NOT NULL,
        estimated_duration INTEGER,
        remarks TEXT,
        assignee_id INTEGER NOT NULL,
        assigner_id INTEGER NOT NULL,
        status TEXT DEFAULT 'assigned',
        assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        verified_at DATETIME,
        FOREIGN KEY(assignee_id) REFERENCES users(id),
        FOREIGN KEY(assigner_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS assigned_task_time_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT,
        FOREIGN KEY(task_id) REFERENCES assigned_tasks(id)
      );

      CREATE TABLE IF NOT EXISTS work_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        parent_id INTEGER,
        type TEXT NOT NULL, -- 'group', 'task', 'subtask'
        assignable INTEGER DEFAULT 0, -- 1 if assignable
        assigned_to INTEGER,
        assigner_id INTEGER,
        deadline TEXT,
        completed INTEGER DEFAULT 0,
        verified INTEGER DEFAULT 0,
        estimated_time INTEGER,
        start_time TEXT,
        end_time TEXT,
        remarks TEXT,
        elapsed_time INTEGER,
        FOREIGN KEY(parent_id) REFERENCES work_items(id) ON DELETE CASCADE,
        FOREIGN KEY(assigned_to) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS task_time_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT,
        FOREIGN KEY(task_id) REFERENCES work_items(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_roles_user ON roles(user_id);
      CREATE INDEX IF NOT EXISTS idx_task_groups_user ON task_groups(user_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_group ON tasks(group_id);
      CREATE INDEX IF NOT EXISTS idx_assigned_tasks_assignee ON assigned_tasks(assignee_id);
      CREATE INDEX IF NOT EXISTS idx_assigned_tasks_status ON assigned_tasks(status);
    `);

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

export const database = {
  getUserRole: async (userId) => {
    const result = await db.getFirstAsync(
      'SELECT LOWER(role) as role FROM roles WHERE user_id = ?',
      [userId]
    );
    return result?.role || 'employee';
  },

  createAndAssignTask: async (taskData, assigneeId, assignerId) => {
    try {
      let taskId;
      await db.transactionAsync(async (tx) => {
        const taskResult = await tx.executeSqlAsync(
          `INSERT INTO tasks (group_id, text, deadline) VALUES (?, ?, ?)`,
          [taskData.group_id, taskData.text, taskData.deadline]
        );
        taskId = taskResult.lastInsertRowId;

        await tx.executeSqlAsync(
          `INSERT INTO task_assignments (task_id, assignee_id, assigner_id) VALUES (?, ?, ?)`,
          [taskId, assigneeId, assignerId]
        );
      });
      return taskId;
    } catch (error) {
      console.error('Task assignment failed:', error);
      throw error;
    }
  },

  createAndAssignTaskWithoutGroup: async (taskText, deadline, assigneeId, assignerId) => {
    try {
      const result = await db.runAsync(
        `INSERT INTO assigned_tasks 
          (text, deadline, assignee_id, assigner_id) 
          VALUES (?, ?, ?, ?)`,
        [taskText, deadline, assigneeId, assignerId]
      );
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Assigned task creation failed:', error);
      throw error;
    }
  },

  updateAssignedTaskStatus: async (assignedTaskId, newStatus) => {
    await db.runAsync(
      'UPDATE assigned_tasks SET status = ? WHERE id = ?',
      [newStatus, assignedTaskId]
    );
  },

  getAssignedTasksForUser: async (assigneeId) => {
    return await db.getAllAsync(
      `SELECT at.id, at.text, at.deadline, at.status, at.assigned_at, assigner.name as assigner_name
       FROM assigned_tasks at
       LEFT JOIN users assigner ON at.assigner_id = assigner.id
       WHERE at.assignee_id = ?
       ORDER BY at.deadline ASC`,
      [assigneeId]
    );
  },

  getPendingAssignedTaskVerifications: async (assignerId) => {
    return await db.getAllAsync(
      `SELECT at.id, at.text, at.deadline, at.status, assignee.name as assignee_name
       FROM assigned_tasks at
       LEFT JOIN users assignee ON at.assignee_id = assignee.id
       WHERE at.assigner_id = ? AND at.status = 'pending_verification'
       ORDER BY at.assigned_at ASC`,
      [assignerId]
    );
  },

  updateWorkItemTimes: async (id, startTime, endTime, elapsedTime) => {
    await db.runAsync(
      `UPDATE work_items SET start_time = ?, end_time = ?, elapsed_time = ? WHERE id = ?`,
      [startTime, endTime, elapsedTime, id]
    );
  }
};
export default db;
