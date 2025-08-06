import db from '../config/Database';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const fetchOverdueTasks = async () => {
  try {
    console.log('Fetching overdue tasks...');
    
    const storedId = await AsyncStorage.getItem('userId');
    console.log('Stored ID:', storedId);

    if (!storedId) {
      console.warn('No userId found in AsyncStorage');
      return [];
    }

    const parsedId = parseInt(storedId);

    const tasks = await db.getAllAsync(
      `
      SELECT tasks.*, task_groups.name AS group_name
      FROM tasks
      JOIN task_groups ON tasks.group_id = task_groups.id
      WHERE task_groups.user_id = ? AND completed = 0 AND deadline IS NOT NULL AND datetime(deadline) < datetime('now')
      ORDER BY deadline ASC
      `,
      [parsedId]
    );

    return tasks;
  } catch (err) {
    console.error('Error fetching overdue tasks:', err);
    return [];
  }
};

