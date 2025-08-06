import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, StyleSheet, ScrollView, TouchableOpacity, TouchableWithoutFeedback, TextInput, Modal, Button, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import db from '../config/Database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';
import { createDrawerNavigator } from '@react-navigation/drawer';
import ProfileScreen from './ProfileScreen';
import LogoutScreen from './LogoutScreen';
import CustomBottomTabs from './CustomBottomTabs';
const Drawer = createDrawerNavigator();

function MainContent({ navigation, route }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [newTaskGroup, setNewTaskGroup] = useState('');
  const [taskGroups, setTaskGroups] = useState([]);
  const [user, setUser] = useState({});
  const [userId, setUserId] = useState(null);
  const [role, setRole] = useState('');
  // For adding tasks
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDeadline, setSelectedDeadline] = useState(new Date());

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editTaskId, setEditTaskId] = useState(null);
  const [editTaskText, setEditTaskText] = useState('');
  const [editTaskDeadline, setEditTaskDeadline] = useState(new Date());
  const [editTaskCompleted, setEditTaskCompleted] = useState(false);
  const [showEditDatePicker, setShowEditDatePicker] = useState(false);

  const [overdueCount, setOverdueCount] = useState(0);

  const [menuVisible, setMenuVisible] = useState(false);

  // Load user data
  useEffect(() => {
    const loadUser = async () => {
      const id = route?.params?.userId;
      console.log('Using route param userId:', id);
      if (!id) {
        console.warn('No userId in route.params');
        return;
      }
  
      try {
        const user = await db.getFirstAsync('SELECT * FROM users WHERE id = ?', [id]);
        const roleResult = await db.getFirstAsync('SELECT role FROM roles WHERE user_id = ?', [id]);
        setUser(user);
        setUserId(id);
        setRole(roleResult?.role || 'employee');
      } catch (err) {
        console.error('Failed to load user data:', err);
      }
    };
    loadUser();
  }, [route?.params?.userId]);
  
  

  // Load task groups and tasks
  useEffect(() => {
    if (!userId) return;
    loadData();
  }, [userId]);

  const scheduleOverdueTimers = (tasks) => {
    tasks.forEach(task => {
      if (!task.completed && task.deadline) {
        const deadlineTime = new Date(task.deadline).getTime();
        const now = Date.now();
        const timeUntilDeadline = deadlineTime - now;
  
        if (timeUntilDeadline > 0) {
          setTimeout(() => {
            console.log(`Task ${task.id} reached deadline`);
            loadData(); // Refresh data when task becomes overdue
          }, timeUntilDeadline);
        }
      }
    });
  };  

  const loadOverdueCount = async (tasks) => {
    const overdueTasks = tasks.filter(
      (task) =>
        !task.completed &&
        task.deadline &&
        new Date(task.deadline) < new Date()
    );
    setOverdueCount(overdueTasks.length);
  };
  
  const loadData = async () => {
    const groups = await db.getAllAsync(
      'SELECT * FROM task_groups WHERE user_id = ?',
      [userId]
    );
    const groupIds = groups.map(g => g.id);
    const tasks = await db.getAllAsync('SELECT * FROM tasks');
    const userTasks = tasks.filter(task => groupIds.includes(task.group_id));
    const groupsWithTasks = groups.map(group => ({
      ...group,
      tasks: tasks.filter(task => task.group_id === group.id),
    }));
    setTaskGroups(groupsWithTasks);
    loadOverdueCount(userTasks);
    scheduleOverdueTimers(userTasks);
  };

  // Progress calculations
  const calculateGroupProgress = (tasks) => {
    const completed = tasks.filter(t => !!t.completed).length;
    return tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
  };

  const allTasks = taskGroups.flatMap(group => group.tasks);
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter(task => !!task.completed).length;
  const overallProgress = totalTasks > 0
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  // Database operations
  const addTaskGroup = async () => {
    if (newTaskGroup.trim()) {
      try {
        await db.runAsync(
          'INSERT INTO task_groups (user_id, name) VALUES (?, ?)',
          [userId, newTaskGroup.trim()]
        );
        setNewTaskGroup('');
        setModalVisible(false);
        loadData(); 
      } catch (error) {
        alert('Failed to create task group: ' + error.message);
      }
    }
  };

  // Modified to include deadline
  const addTaskToGroup = async () => {
    if (newTaskText.trim() && activeGroupId) {
      const isoDeadline = selectedDeadline.toISOString();
      await db.runAsync(
        'INSERT INTO tasks (group_id, text, completed, deadline) VALUES (?, ?, ?, ?)',
        [activeGroupId, newTaskText.trim(), 0, isoDeadline]
      );
      console.log(activeGroupId, newTaskText, isoDeadline);
      setNewTaskText('');
      setTaskModalVisible(false);
      setActiveGroupId(null);
      setSelectedDeadline(new Date());
      loadData();
    }
  };

  const toggleTaskCompletion = async (taskId, completed) => {
    await db.runAsync(
      'UPDATE tasks SET completed = ? WHERE id = ?',
      [completed ? 0 : 1, taskId]
    );
    loadData();
  };

  const deleteTask = async (taskId) => {
    await db.runAsync('DELETE FROM tasks WHERE id = ?', [taskId]);
    loadData();
  };

  const deleteTaskGroup = async (groupId) => {
    await db.runAsync('DELETE FROM task_groups WHERE id = ?', [groupId]);
    await db.runAsync('DELETE FROM tasks WHERE group_id = ?', [groupId]);
    loadData();
  };

  const handleLogout = async () => {
    navigation.navigate('Logout', { userId: userId });
  };

  // Helper to format deadline
  const formatDeadline = (isoString) => {
    if (!isoString) return 'No deadline';
    const deadline = new Date(isoString);
    return `${deadline.toLocaleDateString()} ${deadline.toLocaleTimeString()}`;
  };

  // Helper to check overdue
  const isOverdue = (task) => {
    return (
      !task.completed &&
      task.deadline &&
      new Date(task.deadline) < new Date()
    );
  };

  const openEditModal = (task) => {
    setEditTaskId(task.id);
    setEditTaskText(task.text);
    setEditTaskDeadline(task.deadline ? new Date(task.deadline) : new Date());
    setEditTaskCompleted(!!task.completed);
    setEditModalVisible(true);
  };
  
  const updateTask = async () => {
    await db.runAsync(
      'UPDATE tasks SET text = ?, completed = ?, deadline = ? WHERE id = ?',
      [
        editTaskText,
        editTaskCompleted ? 1 : 0,
        editTaskDeadline.toISOString(),
        editTaskId
      ]
    );
    await loadData();  // Force refresh
    setEditModalVisible(false);
  };  

  const adminItems = [
    { name: 'Profile', icon: 'person', screen: 'Profile' },
    { name: 'Assign', icon: 'person-add', screen: 'AssignTask' },
    { name: 'Verify', icon: 'checkmark-done', screen: 'VerifyTasks' },
    { name: 'Hierarchy', icon: 'list', screen: 'AdminWorkHierarchy' },
    { name: 'Alerts', icon: 'warning', screen: 'Notification' },
  ];

  const employeeItems = [
    { name: 'Tasks', icon: 'clipboard', screen: 'AssignedTasks' },
    // { name: 'Progress', icon: 'bar-chart', screen: 'Progress' },
    { name: 'ProjectTasks', icon: 'list', screen: 'EmployeeTasks' },
    { name: 'Alerts', icon: 'warning', screen: 'Notification' },
    { name: 'Profile', icon: 'person', screen: 'Profile' },
  ];

  const DashboardButton = ({ item, userId }) => (
    <TouchableOpacity 
      style={styles.dashboardButton}
      onPress={() => navigation.navigate(item.screen, { userId })}  // ✅ using userId here
    >
      <Ionicons 
        name={item.icon} 
        size={28} 
        color={item.name === 'Alerts' ? '#ff4444' : '#3B82F6'} 
      />
      {item.name === 'Alerts' && overdueCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{overdueCount}</Text>
        </View>
      )}
      <Text style={styles.dashboardLabel}>{item.name}</Text>
    </TouchableOpacity>
  );  

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 50 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.openDrawer()}>
            <Ionicons name="menu" size={28} color="#000" />
          </TouchableOpacity>
          {/* Left side: Profile Info */}
          <Image source={require('/Users/apple/Desktop/DoneWithIt/assets/profile.png')} style={styles.profilePic} />
          <View style={styles.userInfo}>
            <Text style={styles.welcome}>Hello!</Text>
            <Text style={styles.name}>{user?.name || 'User'}</Text>
            <Text style={{ fontSize: 16, color: role === 'admin' ? '#d9534f' : '#5bc0de', fontWeight: '500' }}>
              {role.toUpperCase()}
            </Text>
          </View>

          {/* Right side: Icons split into two rows */}
          <View style={styles.rightSection}>
            <View style={styles.topRightRow}>
              {/* <TouchableOpacity onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={28} color="#6e3fff" />
                <Text>Logout</Text>
              </TouchableOpacity> */}
            </View>
          </View>
        </View>


        {/* Overall Progress */}
        <View style={styles.progressCard}>
          <Text style={styles.progressHeader}>
            Overall Progress
          </Text>
          <View style={styles.progressContainer}>
            <View style={[styles.progressCircle, { backgroundColor: `hsl(${overallProgress}, 70%, 50%)` }]}>
              <Text style={styles.progressText}>{overallProgress}%</Text>
            </View>
            {overallProgress > 70 ? (
            <Text style={styles.taskText}>Your today’s task almost done!</Text>
          ) : (
            <Text style={styles.taskText}>Keep going, you’re making progress!</Text>
          )}
            <View style={styles.progressStats}>
              <Text style={styles.statsText}>Completed: {completedTasks}</Text>
              <Text style={styles.statsText}>Pending: {totalTasks - completedTasks}</Text>
              <Text style={styles.statsText}>Total: {totalTasks}</Text>
            </View>
          </View>
        </View>

        {/* Task Groups */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
            Task Groups ({taskGroups.length})
          </Text>
        </View>

        {taskGroups.map((group) => (
          <View key={group.id} style={styles.groupContainer}>
            <View style={styles.groupHeader}>
              <Text style={styles.groupTitle}>{group.name}</Text>
              <View style={styles.groupControls}>
                <Text style={styles.groupProgress}>
                  {calculateGroupProgress(group.tasks)}%
                </Text>
                <TouchableOpacity onPress={() => deleteTaskGroup(group.id)}>
                  <Ionicons name="trash" size={20} color="red" />
                </TouchableOpacity>
              </View>
            </View>

            {group.tasks.map((task) => (
              <View key={task.id} style={styles.taskItem}>
                <TouchableOpacity onPress={() => toggleTaskCompletion(task.id, task.completed)}>
                  <Ionicons
                    name={task.completed ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={task.completed ? '#4CAF50' : '#ccc'}
                  />
                </TouchableOpacity>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.taskText,
                      task.completed && styles.completedTask,
                    ]}
                    numberOfLines={3} // Optional: limit to 3 lines
                  >
                    {task.text}
                  </Text>

                  <Text
                    style={[
                      styles.deadlineText,
                      isOverdue(task) && { color: 'red', fontWeight: 'bold' },
                    ]}
                  >
                    {formatDeadline(task.deadline)}
                    {isOverdue(task) ? ' (Overdue)' : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => openEditModal(task)}>
                    <Ionicons name="pencil" size={20} color="#2563EB" />
                  </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteTask(task.id)}>
                  <Ionicons name="close" size={24} color="red" />
                </TouchableOpacity>
              </View>
            ))}

            {group.tasks.length === 0 && (
              <Text style={styles.emptyState}>No tasks in this group</Text>
            )}

            {/* Add Task Button */}
            <TouchableOpacity
              style={styles.addTaskButton}
              onPress={() => {
                setActiveGroupId(group.id);
                setTaskModalVisible(true);
              }}
            >
              <Text style={styles.addTaskButtonText}>+ Add Task</Text>
            </TouchableOpacity>
          </View>
        ))}

        {/* Add Task Group Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+ New Task Group</Text>
        </TouchableOpacity>

        {/* Add Task Group Modal */}
        <Modal visible={modalVisible} animationType="slide" transparent={true}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Create New Task Group</Text>
              <TextInput
                placeholder="Group Name"
                value={newTaskGroup}
                onChangeText={setNewTaskGroup}
                style={styles.input}
                autoFocus
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.buttonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.addGroupButton]}
                  onPress={addTaskGroup}
                >
                  <Text style={styles.buttonText}>Create Group</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Add Task Modal with Deadline Picker */}
        <Modal visible={taskModalVisible} animationType="slide" transparent={true}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add Task</Text>
              <TextInput
                placeholder="Task"
                value={newTaskText}
                onChangeText={setNewTaskText}
                style={styles.input}
                autoFocus
              />
              <TouchableOpacity
                style={styles.datePickerButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text>
                  Deadline: {selectedDeadline.toLocaleDateString()} {selectedDeadline.toLocaleTimeString()}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={selectedDeadline}
                  mode="datetime"
                  display="default"
                  onChange={(event, date) => {
                    setShowDatePicker(false);
                    if (date) setSelectedDeadline(date);
                  }}
                />
              )}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setTaskModalVisible(false);
                    setActiveGroupId(null);
                    setNewTaskText('');
                    setSelectedDeadline(new Date());
                  }}
                >
                  <Text style={styles.buttonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.addGroupButton]}
                  onPress={addTaskToGroup}
                >
                  <Text style={styles.buttonText}>Add Task</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={editModalVisible} animationType="slide" transparent={true}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Edit Task</Text>
              <TextInput
                value={editTaskText}
                onChangeText={setEditTaskText}
                style={styles.input}
              />
              <TouchableOpacity
                style={styles.datePickerButton}
                onPress={() => setShowEditDatePicker(true)}
              >
                <Text>
                  Deadline: {editTaskDeadline.toLocaleDateString()} {editTaskDeadline.toLocaleTimeString()}
                </Text>
              </TouchableOpacity>
              {showEditDatePicker && (
                <DateTimePicker
                  value={editTaskDeadline}
                  mode="datetime"
                  display="default"
                  onChange={(event, date) => {
                    setShowEditDatePicker(false);
                    if (date) setEditTaskDeadline(date);
                  }}
                />
              )}
              <View style={styles.modalButtons}>
                <Button title="Cancel" onPress={() => setEditModalVisible(false)} />
                <Button title="Update" onPress={updateTask} />
              </View>
            </View>
          </View>
        </Modal>

      </ScrollView>
      <CustomBottomTabs
        navigation={navigation}
        currentScreen="Home" // ✅ so it highlights properly
        role={role}
        userId={userId}
        overdueCount={overdueCount}
      />
    </SafeAreaView>
  );
};

export default function HomePage({ route }) {
  const userId = route?.params?.userId;
  console.log('userId:', userId);

  if (!userId) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Error: userId not provided.</Text>
      </View>
    );
  }
  return (
    <Drawer.Navigator screenOptions={{ headerShown: false }}>
      <Drawer.Screen name="Dashboard">
        {props => <MainContent {...props} route={{ ...props.route, params: { userId } }} />}
      </Drawer.Screen>
      <Drawer.Screen name="Profile">
        {props => <ProfileScreen {...props} route={{ ...props.route, params: { userId } }} />}
      </Drawer.Screen>
      <Drawer.Screen name="Logout">
        {props => <LogoutScreen {...props} route={{ ...props.route, params: { userId } }} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  deadlineText: {
    fontSize: 12,
    color: '#6B7280',     
    textAlign: 'right', 
  },
  datePickerButton: {
    padding: 10,
    backgroundColor: '#eee',
    borderRadius: 5,
    marginVertical: 10,
    padding: 5,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    gap: 16,
  },
  profilePic: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  userInfo: {
    flex: 1,
  },
  welcome: {
    fontSize: 14,
    color: '#64748B',
  },
  name: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0F172A',
  },
  logoutButton: {
    padding: 8,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    elevation: 2,
  },
  progressHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 16,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  progressCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  progressStats: {
    gap: 8,
  },
  statsText: {
    fontSize: 14,
    color: '#64748B',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 16,
  },
  groupContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    padding: 16,
    elevation: 1,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  groupControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  groupProgress: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3B82F6',
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'flex-start', 
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginVertical: 4,
    gap: 8,
    flexWrap: 'wrap',
  },
  taskText: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  completedTask: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  emptyState: {
    color: '#94A3B8',
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 8,
  },
  addButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginVertical: 24,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  addTaskButton: {
    backgroundColor: '#6e3fff',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 4,
    width: 120,
    alignSelf: 'flex-end',
  },
  addTaskButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
    color: '#0F172A',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 24,
    fontSize: 14,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  modalButton: {
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  cancelButton: {
    backgroundColor: '#F1F5F9',
  },
  addGroupButton: {
    backgroundColor: '#3B82F6',
  },
  buttonText: {
    fontWeight: '500',
    color: '#0F172A',
  },
  rightSection: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
  },
  
  topRightRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 8,
    padding: 10
  },
  
  bottomRightRow: {
    flexDirection: 'row',
    gap: 14,
  },
  dashboardBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
  },
  dashboardButton: {
    alignItems: 'center',
    padding: 10,
    position: 'relative',
  },
  dashboardLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
  },
  menuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    zIndex: 999,
  },
  menuContainer: {
    backgroundColor: 'white',
    width: 150,
    marginTop: 60,
    marginRight: 10,
    borderRadius: 10,
    paddingVertical: 10,
    elevation: 5,
  },
  menuItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  menuText: {
    fontSize: 16,
    color: '#333',
  },
  
  // badge: {
  //   position: 'absolute',
  //   top: -5,
  //   right: -5,
  //   backgroundColor: 'red',
  //   borderRadius: 10,
  //   paddingHorizontal: 6,
  //   paddingVertical: 2,
  // },
  
  // badgeText: {
  //   color: 'white',
  //   fontSize: 12,
  //   fontWeight: 'bold',
  // },
  
});
