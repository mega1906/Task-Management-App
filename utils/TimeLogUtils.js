import db from '../config/Database';

export const getTimeLogsByTaskId = async (taskId) => {
  try {
    const logs = await db.getAllAsync(
      `SELECT start_time, end_time FROM time_logs WHERE task_id = ? ORDER BY start_time ASC`,
      [taskId]
    );
    return logs;
  } catch (error) {
    console.error('Error fetching logs:', error);
    return [];
  }
};
