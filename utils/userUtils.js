import db from '../config/Database';

// Get all users
export const getAllUsers = async () => {
  try {
    const users = await db.getAllAsync(`SELECT id, name, email FROM users`);
    return users;
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
};

// Get all employees only
export const getAllEmployees = async () => {
  try {
    const employees = await db.getAllAsync(`
      SELECT u.id, u.name, u.email
      FROM users u
      JOIN roles r ON u.id = r.user_id
      WHERE LOWER(r.role) = 'employee'
    `);
    return employees;
  } catch (error) {
    console.error('Error fetching employees:', error);
    return [];
  }
};

// Get current user's role
export const getUserRole = async (userId) => {
  try {
    const result = await db.getFirstAsync(
      `SELECT LOWER(role) as role FROM roles WHERE user_id = ?`,
      [userId]
    );
    return result?.role || 'employee';
  } catch (error) {
    console.error('Error fetching user role:', error);
    return 'employee';
  }
};

// Get current user by ID
export const getUserById = async (userId) => {
  try {
    const user = await db.getFirstAsync(
      `SELECT id, name, email FROM users WHERE id = ?`,
      [userId]
    );
    return user;
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    return null;
  }
};
