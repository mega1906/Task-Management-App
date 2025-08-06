import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Dimensions,
  SafeAreaView,
  Platform,
} from 'react-native';
import { TabView, SceneMap, TabBar } from 'react-native-tab-view';
import db from '../config/Database';
import CustomBottomTabs from './CustomBottomTabs';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';

const initialLayout = { width: Dimensions.get('window').width };

const VerifyTasks = ({ navigation, route }) => {
  const adminId = route.params?.userId;
  const [index, setIndex] = useState(0);
  const [routes] = useState([
    { key: 'pending', title: 'Pending' },
    { key: 'overdue', title: 'Pending Overdue' },
    { key: 'completed', title: 'Tasks to be verified' },
    { key: 'verified', title: 'Verified' },
  ]);

  const [pendingTasks, setPendingTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [verifiedTasks, setVerifiedTasks] = useState([]);

  const [role, setRole] = useState('admin');
  const [overdueCount, setOverdueCount] = useState(0);

  const [expandedLogs, setExpandedLogs] = useState({});

  useEffect(() => {
    fetchTasks();
    fetchRoleAndAlerts();
  }, []);

  const fetchTasks = async () => {
    try {
      const now = new Date().getTime();
  
      const pending = await db.getAllAsync(`
        SELECT at.*, u.name as employee_name FROM assigned_tasks at
        JOIN users u ON at.assignee_id = u.id
        WHERE at.status = 'assigned'
      `);
      const overdue = pending.filter(task => new Date(task.deadline).getTime() < now);
      const activePending = pending.filter(task => new Date(task.deadline).getTime() >= now);
  
      const completed = await db.getAllAsync(`
        SELECT at.*, u.name as employee_name FROM assigned_tasks at
        JOIN users u ON at.assignee_id = u.id
        WHERE at.status = 'completed'
      `);
  
      const verified = await db.getAllAsync(`
        SELECT at.*, u.name as employee_name FROM assigned_tasks at
        JOIN users u ON at.assignee_id = u.id
        WHERE at.status = 'verified'
      `);
  
      // ⏱ Attach logs and elapsed time to all tasks
      const attachLogs = async (taskList) => {
        for (let task of taskList) {
          const logs = await db.getAllAsync(`SELECT * FROM assigned_task_time_logs WHERE task_id = ?`, [task.id]);
          task.time_logs = logs.map(log => ({
            start: log.start_time,
            end: log.end_time
          }));
  
          let elapsed = 0;
          logs.forEach(log => {
            const start = new Date(log.start_time);
            const end = log.end_time ? new Date(log.end_time) : new Date();
            elapsed += Math.floor((end - start) / 1000); // seconds
          });
          task.time_taken = Math.round(elapsed / 60); // in minutes
        }
      };
  
      await attachLogs(activePending);
      await attachLogs(overdue);
      await attachLogs(completed);
      await attachLogs(verified);
  
      setPendingTasks(activePending);
      setOverdueTasks(overdue);
      setCompletedTasks(completed);
      setVerifiedTasks(verified);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };
  

  const fetchRoleAndAlerts = async () => {
    try {
      const roleRow = await db.getFirstAsync(`SELECT role FROM roles WHERE user_id = ?`, [adminId]);
      if (roleRow) setRole(roleRow.role.toLowerCase());

      const overdueTasks = await fetchOverdueTasks();
      setOverdueCount(overdueTasks.length);
    } catch (err) {
      console.error('Error fetching role or alerts:', err);
    }
  };

  const verifyTask = async (taskId) => {
    try {
      await db.runAsync(`UPDATE assigned_tasks SET status = 'verified' WHERE id = ?`, [taskId]);
      Alert.alert('Task verified successfully');
      fetchTasks();
    } catch (error) {
      console.error('Error verifying task:', error);
    }
  };

  const toggleLogs = (taskId) => {
    setExpandedLogs(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };
  
  const renderItem = ({ item }, showVerify = false) => (
    <View style={styles.taskContainer}>
      <Text style={styles.taskText}>Task: {item.text}</Text>
      <Text>Assigned To: {item.employee_name}</Text>
      <Text>Start: {item.start_time ? new Date(item.start_time).toLocaleString() : 'N/A'}</Text>
      <Text>Deadline: {item.deadline ? new Date(item.deadline).toLocaleString() : 'N/A'}</Text>
      <Text>Estimated(in hours): {item.estimated_duration || 'N/A'} </Text>
      <Text>Remarks: {item.remarks || 'None'}</Text>
      <Text>Time Taken: {item.time_taken || 'N/A'} mins</Text>
      <Text>Completed: {item.status === 'completed' || item.status === 'verified' ? 'Yes' : 'No'}</Text>
      <Text>Verified: {item.status === 'verified' ? 'Yes' : 'No'}</Text>

      <TouchableOpacity onPress={() => toggleLogs(item.id)}>
        <Text style={{ color: '#2563eb', marginTop: 10, fontWeight: 'bold' }}>
          {expandedLogs[item.id] ? 'Hide Logs ▲' : 'Show Logs ▼'}
        </Text>
      </TouchableOpacity>

      {expandedLogs[item.id] && item.time_logs && item.time_logs.length > 0 && (
        <View style={{ marginTop: 6 }}>
          <Text style={{ fontWeight: 'bold' }}>🕒 Start-End Logs:</Text>
          {item.time_logs.map((log, idx) => (
            <Text key={idx}>
              #{idx + 1}: {new Date(log.start).toLocaleString()} - {log.end ? new Date(log.end).toLocaleString() : 'In Progress'}
            </Text>
          ))}
        </View>
      )}

      {expandedLogs[item.id] && (!item.time_logs || item.time_logs.length === 0) && (
        <Text style={{ fontStyle: 'italic', marginTop: 4 }}>No logs available</Text>
      )}

      {showVerify && (
        <TouchableOpacity style={styles.verifyButton} onPress={() => verifyTask(item.id)}>
          <Text style={styles.verifyText}>Verify</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const PendingTasks = () => (
    <FlatList
      data={pendingTasks}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => renderItem({ item })}
      ListEmptyComponent={<Text style={styles.emptyText}>No pending tasks</Text>}
      contentContainerStyle={styles.listContent}
    />
  );

  const OverdueTasks = () => (
    <FlatList
      data={overdueTasks}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => renderItem({ item })}
      ListEmptyComponent={<Text style={styles.emptyText}>No overdue tasks</Text>}
      contentContainerStyle={styles.listContent}
    />
  );

  const CompletedTasks = () => (
    <FlatList
      data={completedTasks}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => renderItem({ item }, true)}
      ListEmptyComponent={<Text style={styles.emptyText}>No completed tasks</Text>}
      contentContainerStyle={styles.listContent}
    />
  );

  const VerifiedTasks = () => (
    <FlatList
      data={verifiedTasks}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => renderItem({ item })}
      ListEmptyComponent={<Text style={styles.emptyText}>No verified tasks</Text>}
      contentContainerStyle={styles.listContent}
    />
  );

  const renderScene = SceneMap({
    pending: PendingTasks,
    overdue: OverdueTasks,
    completed: CompletedTasks,
    verified: VerifiedTasks,
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={initialLayout}
        renderTabBar={(props) => (
          <TabBar
            {...props}
            indicatorStyle={{ backgroundColor: '#22c55e', height: 4 }}
            style={{ backgroundColor: '#e0f2fe', elevation: 2 }}
            labelStyle={{ fontWeight: 'bold', fontSize: 15 }}
            activeColor="#16a34a"
            inactiveColor="#6b7280"
            pressColor="#d1fae5"
          />
        )}
      />

      <CustomBottomTabs
        navigation={navigation}
        currentScreen="VerifyTasks"
        role={role}
        userId={adminId}
        overdueCount={overdueCount}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f0f9ff',
    paddingTop: Platform.OS === 'android' ? 24 : 0,
  },
  taskContainer: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#10b981',
    elevation: 3,
  },
  taskText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  verifyButton: {
    marginTop: 10,
    backgroundColor: '#22c55e',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignSelf: 'flex-start',
    elevation: 2,
  },
  verifyText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#64748b',
    fontSize: 16,
    fontStyle: 'italic',
  },
  listContent: {
    paddingBottom: 60,
  },
});

export default VerifyTasks;
