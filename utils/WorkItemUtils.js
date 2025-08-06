import db from '../config/Database';

export const addWorkItem = async ({
  title, description = '', parent_id, type,
  assignable = 0, assigned_to = null, start_time = null,
  deadline = null, estimated_time = null,
  completed = 0, verified = 0
}) => {
  try {
    await db.runAsync(`
      INSERT INTO work_items
        (title, description, parent_id, type,
         assignable, assigned_to, start_time,
         deadline, estimated_time,
         completed, verified)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
    `,
    [title, description, parent_id, type, assignable, assigned_to, start_time,
     deadline, estimated_time, completed, verified]);
    
    return true;
  } catch (e) { console.error(e); return false; }
};

export const getWorkItems = async (parentId = null) => {
  const q = parentId == null
    ? `SELECT * FROM work_items WHERE parent_id IS NULL ORDER BY id`
    : `SELECT * FROM work_items WHERE parent_id = ? ORDER BY id`;
  return parentId == null ? await db.getAllAsync(q, [])
                          : await db.getAllAsync(q, [parentId]);
};

export const updateWorkItemVerified = async (id, v = 1) => {
  try {
    const res = await db.runAsync(
      `UPDATE work_items SET verified = ? WHERE id = ?`, [v,id]);
    return res.changes > 0;
  } catch (e) { console.error(e); return false; }
};

export const markWorkItemCompleted = async (id, start = null, end = null) => {
  const now = new Date().toISOString();
  const query = end
    ? `UPDATE work_items SET completed=1,start_time=?, end_time=? WHERE id=?`
    : `UPDATE work_items SET start_time=? WHERE id=?`;
  const params = end ? [start, end, id] : [start, id];
  return await db.runAsync(query, params);
};

export const updateWorkItemDeadline = async (id, deadline) => {
  return await db.runAsync(`UPDATE work_items SET deadline=? WHERE id=?`, [deadline, id]);
};


// Mark task as started or completed (with optional remarks)
export const markWorkItemStarted = async (id, start_time) => {
  return await db.runAsync(
    `UPDATE work_items SET start_time=? WHERE id=?`,
    [start_time, id]
  );
};

// Edit deadline, estimated_hours, start_time, end_time
export const updateWorkItemFields = async (id, fields) => {
  // fields: { deadline, estimated_hours, start_time, end_time }
  const sets = [];
  const vals = [];
  for (const k in fields) { sets.push(`${k}=?`); vals.push(fields[k]); }
  vals.push(id);
  return await db.runAsync(
    `UPDATE work_items SET ${sets.join(',')} WHERE id=?`, vals
  );
};

export async function startTaskTimer(id) {
  const now = new Date().toISOString();
  await db.runAsync("UPDATE work_items SET start_time = ? WHERE id = ?", [now, id]);
}
export async function endTaskTimer(id) {
  const now = new Date().toISOString();
  const row = await db.getAsync("SELECT start_time, estimated_time FROM work_items WHERE id = ?", [id]);
  const duration = row.start_time ? Math.ceil((new Date(now) - new Date(row.start_time)) / 60000) : null;
  await db.runAsync("UPDATE work_items SET end_time = ?, completed = 1, remarks = ?, end_time = ? WHERE id = ?",
                   [now, (row.estimated_time && duration > row.estimated_time) ? 'Overrun' : null, now, id]);
}

export const deleteWorkItem = async (id) => {
  try {
    await db.runAsync(`DELETE FROM work_items WHERE id = ?`, [id]);
    return true;
  } catch (error) {
    console.error('Failed to delete work item:', error);
    return false;
  }
};

export async function getProjectHierarchy(projectId) {
  const query = `
    SELECT * FROM work_items
    WHERE id = ?
      OR parent_id = ?
      OR parent_id IN (SELECT id FROM work_items WHERE parent_id = ?)
  `;
  return await db.getAllAsync(query, [projectId, projectId, projectId]);
}