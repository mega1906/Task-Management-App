// ✅ EmployeeTasks.js

import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, TextInput } from 'react-native';
import db from '../config/Database';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomBottomTabs from './CustomBottomTabs';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';

const EmployeeTasks = ({ navigation, route }) => {
  const userId = route?.params?.userId || null;
  const [tasks, setTasks] = useState([]);
  const [runningTaskId, setRunningTaskId] = useState(null);
  const [paused, setPaused] = useState(false);
  const [elapsedTimes, setElapsedTimes] = useState({});
  const [remarks, setRemarks] = useState({});
  const [taskLogs, setTaskLogs] = useState({});
  const intervalRef = useRef(null);

  const [role, setRole] = useState('employee');
  const [overdueCount, setOverdueCount] = useState(0);

  const [expandedDurations, setExpandedDurations] = useState({});

  useEffect(() => {
    if (userId) fetchAssignedTasks(userId);
  }, [userId]);

  useEffect(() => () => clearInterval(intervalRef.current), []);

  useEffect(() => {
    const fetchInfo = async () => {
      const roleRow = await db.getFirstAsync(`SELECT role FROM roles WHERE user_id = ?`, [userId]);
      if (roleRow) setRole(roleRow.role.toLowerCase());

      const overdue = await fetchOverdueTasks();
      setOverdueCount(overdue.length);
    };
    fetchInfo();
  }, [userId]);

  useEffect(() => {
    if (userId) {
      fetchAssignedTasks(userId);
      checkRunningTask(userId); // 🔁 check if task is already in progress
    }
  }, [userId]);

  const fetchAssignedTasks = async (uid) => {
    const rows = await db.getAllAsync(
      `SELECT * FROM work_items WHERE assigned_to = ? AND assignable = 1`, [uid]
    );
    const logsMap = {};
    const elapsedMap = {};
    for (const row of rows) {
      const logs = await db.getAllAsync(`SELECT * FROM task_time_logs WHERE task_id = ?`, [row.id]);
      logsMap[row.id] = logs;
      elapsedMap[row.id] = row.elapsed_time || 0;
    }
    rows.sort((a, b) => a.verified - b.verified || a.completed - b.completed);
    setTasks(rows);
    setTaskLogs(logsMap);
    setElapsedTimes(elapsedMap);
  };

  const handleStart = async (task) => {
    if (runningTaskId && runningTaskId !== task.id) {
      return Alert.alert('Already Running', 'Pause or end current task before starting another.');
    }

    const now = new Date().toISOString();
    await db.runAsync(`INSERT INTO task_time_logs (task_id, start_time) VALUES (?, ?)`, [task.id, now]);
    const logs = await db.getAllAsync(`SELECT * FROM task_time_logs WHERE task_id = ?`, [task.id]);

    setRunningTaskId(task.id);
    setPaused(false);
    setTaskLogs(prev => ({ ...prev, [task.id]: logs }));

    intervalRef.current = setInterval(() => {
      setElapsedTimes(prev => ({
        ...prev,
        [task.id]: prev[task.id] + 1,
      }));
    }, 1000);
  };

  const handlePauseResume = async (taskId) => {
    if (paused) {
      handleStart({ id: taskId });
    } else {
      clearInterval(intervalRef.current);
      setPaused(true);

      const now = new Date().toISOString();
      const lastLog = taskLogs[taskId]?.slice(-1)[0];
      if (lastLog && !lastLog.end_time) {
        await db.runAsync(`UPDATE task_time_logs SET end_time = ? WHERE id = ?`, [now, lastLog.id]);
        await updateElapsedTime(taskId);
        const updatedLogs = await db.getAllAsync(`SELECT * FROM task_time_logs WHERE task_id = ?`, [taskId]);
        setTaskLogs(prev => ({ ...prev, [taskId]: updatedLogs }));
      }
    }
  };

  const handleEnd = async (task) => {
    Alert.alert('Confirm End', 'Are you sure you want to end this task session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Yes',
        onPress: async () => {
          clearInterval(intervalRef.current);
          setRunningTaskId(null);
          setPaused(false);

          const now = new Date().toISOString();
          const lastLog = taskLogs[task.id]?.slice(-1)[0];
          if (lastLog && !lastLog.end_time) {
            await db.runAsync(`UPDATE task_time_logs SET end_time = ? WHERE id = ?`, [now, lastLog.id]);
            const updatedLogs = await db.getAllAsync(`SELECT * FROM task_time_logs WHERE task_id = ?`, [task.id]);
            setTaskLogs(prev => ({ ...prev, [task.id]: updatedLogs }));
          }

          await db.runAsync(`UPDATE work_items SET elapsed_time = ? WHERE id = ?`, [elapsedTimes[task.id], task.id]);
          await updateElapsedTime(taskId); 
        }
      }
    ]);
  };

  const handleComplete = async (task) => {
    const spent = elapsedTimes[task.id];
    const estimated = task.estimated_time * 60;
    const deadline = task.deadline ? new Date(task.deadline) : null;
    const now = new Date();

    const exceeded = spent > estimated;
    const overdue = deadline && now > deadline;
    const needRemark = exceeded || overdue;

    if (needRemark && !remarks[task.id]?.trim()) {
      return Alert.alert(
        'Remark Needed',
        exceeded && overdue
          ? 'Exceeded both time and deadline. Add remark.'
          : exceeded
          ? 'Took longer than estimated. Add remark.'
          : 'Missed deadline. Add remark.'
      );
    }

    await db.runAsync(`UPDATE work_items SET completed = 1, remarks = ? WHERE id = ?`, [remarks[task.id] || '', task.id]);
    Alert.alert('Success', 'Marked as completed.');
    fetchAssignedTasks(userId);
  };

  const updateElapsedTime = async (taskId) => {
    const logs = await db.getAllAsync(`SELECT start_time, end_time FROM task_time_logs WHERE task_id = ?`, [taskId]);
    let total = 0;
  
    logs.forEach(log => {
      if (log.end_time) {
        const start = new Date(log.start_time);
        const end = new Date(log.end_time);
        total += Math.floor((end - start) / 1000); // seconds
      }
    });
  
    await db.runAsync(`UPDATE work_items SET elapsed_time = ? WHERE id = ?`, [total, taskId]);
    setElapsedTimes(prev => ({ ...prev, [taskId]: total })); // 🔁 Refresh on screen
  };
  
  const checkRunningTask = async (uid) => {
    const running = await db.getFirstAsync(`
      SELECT task_id, start_time FROM task_time_logs 
      WHERE end_time IS NULL 
      AND task_id IN (SELECT id FROM work_items WHERE assigned_to = ? AND assignable = 1)
      ORDER BY start_time DESC LIMIT 1
    `, [uid]);
  
    if (running) {
      setRunningTaskId(running.task_id);
      setPaused(true); // assume paused until user resumes
    } else {
      setRunningTaskId(null);
    }
  };
  
  const toggleDurations = (taskId) => {
    setExpandedDurations(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };
  
  const formatTime = (s) => `${Math.floor(s / 60)}m ${s % 60}s`;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <Text style={styles.header}>My Assigned Tasks</Text>
        {tasks.map((task) => (
          <View key={task.id} style={styles.taskCard}>
            <Text style={styles.title}>{task.title}</Text>
            <Text>Start: {task.start_time ? new Date(task.start_time).toLocaleString() : 'N/A'}</Text>
            <Text>Deadline: {task.deadline ? new Date(task.deadline).toLocaleString() : 'N/A'}</Text>
            <Text>Estimated: {task.estimated_time || 0} hrs</Text>
            <Text>Elapsed: {formatTime(elapsedTimes[task.id] || 0)}</Text>
            <Text>Status: {task.completed ? 'Completed' : 'In Progress'}</Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
              <Text style={{ fontWeight: 'bold', marginRight: 6 }}>Durations</Text>
              <TouchableOpacity onPress={() => toggleDurations(task.id)}>
                <Text style={{ fontSize: 18 }}>{expandedDurations[task.id] ? '▲' : '▼'}</Text>
              </TouchableOpacity>
            </View>

            {expandedDurations[task.id] && taskLogs[task.id]?.length > 0 && (
              <View style={{ marginTop: 4, paddingLeft: 10 }}>
                {taskLogs[task.id].map((log, i) => (
                  <Text key={i} style={{ fontSize: 13, color: '#334155' }}>
                    {i + 1}. {new Date(log.start_time).toLocaleString()} — {log.end_time ? new Date(log.end_time).toLocaleString() : 'Running'}
                  </Text>
                ))}
              </View>
            )}

            {!task.completed && (
              <>
                {runningTaskId === task.id ? (
                  <View style={styles.row}>
                    <TouchableOpacity onPress={() => handlePauseResume(task.id)} style={styles.pauseBtn}>
                      <Text>{paused ? 'Resume' : 'Pause'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleEnd(task)} style={styles.endBtn}>
                      <Text>End</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity onPress={() => handleStart(task)} style={styles.startBtn}>
                    <Text style={styles.btnText}>Start</Text>
                  </TouchableOpacity>
                )}
                <TextInput
                  placeholder="Remarks (if any)"
                  style={styles.input}
                  value={remarks[task.id] || ''}
                  onChangeText={(text) => setRemarks(prev => ({ ...prev, [task.id]: text }))}
                  multiline
                />
                <TouchableOpacity onPress={() => handleComplete(task)} style={styles.completeBtn}>
                  <Text style={styles.btnText}>Mark Complete</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ))}
      </ScrollView>
      <CustomBottomTabs navigation={navigation} currentScreen="EmployeeTasks" role={role} userId={userId} overdueCount={overdueCount} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f6fc', padding: 16 },
  header: { fontSize: 24, fontWeight: '700', textAlign: 'center', marginBottom: 16, color: '#166534' },
  taskCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16,
    borderLeftWidth: 5, borderLeftColor: '#22c55e', elevation: 3
  },
  title: { fontSize: 18, fontWeight: '600', color: '#1e3a8a', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 10, marginTop: 10 },
  startBtn: { backgroundColor: '#16a34a', padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  pauseBtn: { backgroundColor: '#f59e0b', padding: 10, borderRadius: 8, flex: 1, alignItems: 'center' },
  endBtn: { backgroundColor: '#dc2626', padding: 10, borderRadius: 8, flex: 1, alignItems: 'center' },
  completeBtn: { backgroundColor: '#2563eb', padding: 10, borderRadius: 8, marginTop: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  input: {
    borderWidth: 1, borderColor: '#ccc', backgroundColor: '#f9fafb',
    padding: 10, borderRadius: 8, fontSize: 14, marginTop: 10
  }
});

export default EmployeeTasks;
