import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Dimensions, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useFocusEffect } from '@react-navigation/native';
import db from '../config/Database';
import { TabView, SceneMap, TabBar } from 'react-native-tab-view';
import CustomBottomTabs from './CustomBottomTabs';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';

const initialLayout = { width: Dimensions.get('window').width };

const AssignedTasks = ({ navigation }) => {
  const route = useRoute();
  const userId = route.params?.userId;

  const [index, setIndex] = useState(0);
  const [routes, setRoutes] = useState([
    { key: 'overdue', title: 'Overdue (0)' },
    { key: 'pending', title: 'Pending (0)' },
    { key: 'completed', title: 'Marked Done (0)' },
    { key: 'verified', title: 'Verified (0)' },
  ]);

  const [tasks, setTasks] = useState([]);
  const [role, setRole] = useState('employee');
  const [overdueCount, setOverdueCount] = useState(0);
  const [remarks, setRemarks] = useState({});
  const [expandedLogs, setExpandedLogs] = useState({});
  const [runningTimers, setRunningTimers] = useState({});
  const timerRefs = useRef({});

  useEffect(() => {
    loadTasks();
  }, [userId]);

  useEffect(() => {
    updateTabCounts();
  }, [tasks]);

  useFocusEffect(
    React.useCallback(() => {
      loadTasks();
    }, [userId])
  );

  const loadTasks = async () => {
    const roleRow = await db.getFirstAsync(`SELECT role FROM roles WHERE user_id = ?`, [userId]);
    if (roleRow) setRole(roleRow.role.toLowerCase());

    const overdue = await fetchOverdueTasks();
    setOverdueCount(overdue.length);

    const results = await db.getAllAsync(`
      SELECT t.*, u1.name AS assignee_name, u2.name AS assigner_name
      FROM assigned_tasks t
      JOIN users u1 ON t.assignee_id = u1.id
      JOIN users u2 ON t.assigner_id = u2.id
      WHERE t.assignee_id = ?
      ORDER BY t.deadline ASC
    `, [userId]);

    for (let task of results) {
      const logs = await db.getAllAsync(`SELECT * FROM assigned_task_time_logs WHERE task_id = ?`, [task.id]);
      task.time_logs = logs;

      let total = 0;
      let isRunning = false;
      logs.forEach(log => {
        const start = new Date(log.start_time);
        const end = log.end_time ? new Date(log.end_time) : null;
        if (end) {
          total += Math.floor((end - start) / 1000);
        } else {
          isRunning = true;
          total += Math.floor((new Date() - start) / 1000);
        }
      });

      task.elapsed = total;
      task.isRunning = isRunning;
    }

    setTasks(results);
  };

  const updateTabCounts = () => {
    const now = new Date();
    const counts = {
      overdue: tasks.filter(t => new Date(t.deadline) < now && t.status !== 'completed' && t.status !== 'verified').length,
      pending: tasks.filter(t => new Date(t.deadline) >= now && t.status !== 'completed' && t.status !== 'verified').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      verified: tasks.filter(t => t.status === 'verified').length,
    };
    setRoutes([
      { key: 'overdue', title: `Overdue (${counts.overdue})` },
      { key: 'pending', title: `Pending (${counts.pending})` },
      { key: 'completed', title: `Marked Done (${counts.completed})` },
      { key: 'verified', title: `Verified (${counts.verified})` },
    ]);
  };

  const startInterval = (taskId) => {
    timerRefs.current[taskId] = setInterval(() => {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, elapsed: t.elapsed + 1 } : t));
    }, 1000);
    setRunningTimers(prev => ({ ...prev, [taskId]: true }));
  };

  const clearAllTimers = () => {
    Object.keys(timerRefs.current).forEach(taskId => {
      clearInterval(timerRefs.current[taskId]);
      delete timerRefs.current[taskId];
    });
    setRunningTimers({});
  };

  const startTask = async (taskId) => {
    const isAnyRunning = tasks.some(t => t.isRunning);
    if (isAnyRunning) {
      Alert.alert("Only one task can run at a time.");
      return;
    }
    clearAllTimers();
    const localNow = new Date().toISOString();
    await db.runAsync(`INSERT INTO assigned_task_time_logs (task_id, start_time) VALUES (?, ?)`, [taskId, localNow]);
    startInterval(taskId);
    await loadTasks();
  };

  const pauseTask = async (taskId) => {
    const localNow = new Date().toISOString();
    await db.runAsync(`UPDATE assigned_task_time_logs SET end_time = ? WHERE task_id = ? AND end_time IS NULL`, [localNow, taskId]);
    clearInterval(timerRefs.current[taskId]);
    delete timerRefs.current[taskId];
    setRunningTimers(prev => ({ ...prev, [taskId]: false }));
    await loadTasks();
  };

  const toggleLogs = (taskId) => {
    setExpandedLogs(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const confirmComplete = (task) => {
    const now = new Date();
    const deadline = new Date(task.deadline);
    const estimated = (task.estimated_duration || 0) * 3600;
    const needsRemark = now > deadline || task.elapsed > estimated;

    if (needsRemark && !remarks[task.id]) {
      Alert.alert('Remarks required', 'Please enter remarks for overdue or exceeded tasks.');
      return;
    }

    Alert.alert('Confirm', 'Mark this task as completed?', [
      { text: 'Cancel' },
      {
        text: 'Yes', onPress: async () => {
          await pauseTask(task.id);
          await db.runAsync(
            `UPDATE assigned_tasks SET status = 'completed', remarks = ? WHERE id = ?`,
            [remarks[task.id] || '', task.id]
          );
          await loadTasks();
        }
      }
    ]);
  };

  const formatTime = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}h ${m}m ${s}s`;
  };

  const renderTaskItem = ({ item }) => (
    <View style={styles.taskRow}>
      <Text style={styles.taskText}>{item.text}</Text>
      <Text style={styles.detailText}>📆 Deadline: {new Date(item.deadline).toLocaleString()}</Text>
      <Text style={styles.detailText}>⏱ Estimated: {item.estimated_duration} hrs</Text>
      <Text style={styles.detailText}>⏳ Elapsed: {formatTime(item.elapsed || 0)}</Text>
      <Text style={styles.detailText}>🧑 Assigned by: {item.assigner_name}</Text>
      {item.status !== 'completed' && item.status !== 'verified' && <>
        {!item.time_logs?.some(l => l.start_time) ? (
          <TouchableOpacity style={styles.actionButton} onPress={() => startTask(item.id)}>
            <Text style={styles.buttonText}>Start</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.actionButton} onPress={() => item.isRunning ? pauseTask(item.id) : startTask(item.id)}>
            <Text style={styles.buttonText}>{item.isRunning ? 'Pause' : 'Resume'}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.completeButton} onPress={() => confirmComplete(item)}>
          <Text style={styles.buttonText}>End & Complete</Text>
        </TouchableOpacity>

        {(new Date(item.deadline) < new Date() || item.elapsed > item.estimated_duration * 3600) && (
          <TextInput
            style={styles.input}
            placeholder="Remarks required..."
            value={remarks[item.id] || ''}
            onChangeText={(text) => setRemarks(prev => ({ ...prev, [item.id]: text }))}
          />
        )}
      </>}

      {item.time_logs?.length > 0 && (
        <TouchableOpacity onPress={() => toggleLogs(item.id)}>
          <Text style={{ color: '#2563eb', marginTop: 6, fontWeight: '600' }}>
            {expandedLogs[item.id] ? 'Hide Logs ▲' : 'Show Logs ▼'}
          </Text>
        </TouchableOpacity>
      )}

      {expandedLogs[item.id] && item.time_logs?.length > 0 && (
        <View style={{ marginTop: 6 }}>
          <Text style={{ fontWeight: 'bold', color: '#334155' }}>🕒 Logs:</Text>
          {item.time_logs.map((log, idx) => (
            <Text key={idx} style={styles.detailText}>
              Start: {new Date(log.start_time).toLocaleString()} | End: {log.end_time ? new Date(log.end_time).toLocaleString() : 'In Progress'}
            </Text>
          ))}
        </View>
      )}
    </View>
  );

  const now = new Date();
  const overdueTasks = tasks.filter(t => new Date(t.deadline) < now && t.status !== 'completed' && t.status !== 'verified');
  const pendingTasks = tasks.filter(t => new Date(t.deadline) >= now && t.status !== 'completed' && t.status !== 'verified');
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const verifiedTasks = tasks.filter(t => t.status === 'verified');

  const renderList = (data, msg) => (
    <FlatList
      data={data}
      keyExtractor={item => item.id.toString()}
      renderItem={renderTaskItem}
      contentContainerStyle={{ padding: 12 }}
      ListEmptyComponent={<Text style={styles.emptyText}>{msg}</Text>}
    />
  );

  const renderScene = SceneMap({
    overdue: () => renderList(overdueTasks, '🎉 No overdue tasks'),
    pending: () => renderList(pendingTasks, '🙌 No pending tasks'),
    completed: () => renderList(completedTasks, '✅ No completed tasks'),
    verified: () => renderList(verifiedTasks, '🔒 No verified tasks'),
  });

  return (
    <SafeAreaView style={styles.container}>
      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={initialLayout}
        lazy
        renderTabBar={props => (
          <TabBar
            {...props}
            indicatorStyle={{ backgroundColor: '#22c55e', height: 3 }}
            style={{ backgroundColor: '#e0f2fe' }}
            labelStyle={{ color: '#1e293b', fontWeight: 'bold', fontSize: 13 }}
            activeColor="#16a34a"
            inactiveColor="#6b7280"
            pressColor="#d1fae5"
          />
        )}
      />
      <CustomBottomTabs navigation={navigation} currentScreen="AssignedTasks" role={role} userId={userId} overdueCount={overdueCount} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  taskRow: {
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#22c55e',
    elevation: 2,
  },
  taskText: { fontSize: 16, fontWeight: '600', color: '#0f172a', marginBottom: 4 },
  detailText: { fontSize: 14, color: '#475569', marginBottom: 2 },
  emptyText: { fontSize: 15, color: '#64748b', textAlign: 'center', marginTop: 40, fontStyle: 'italic' },
  actionButton: { marginTop: 10, backgroundColor: '#0284c7', padding: 10, borderRadius: 8, alignItems: 'center' },
  completeButton: { marginTop: 10, backgroundColor: '#10b981', padding: 10, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  input: { backgroundColor: '#fff', borderColor: '#ccc', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginTop: 8 },
});

export default AssignedTasks;
