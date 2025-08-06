import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Keyboard, TouchableWithoutFeedback, Alert, SafeAreaView
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Dropdown } from 'react-native-element-dropdown';
import DateTimePicker from '@react-native-community/datetimepicker';
import db from '../config/Database';
import CustomBottomTabs from './CustomBottomTabs';

const AssignTask = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const adminId = route.params?.userId;

  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [taskText, setTaskText] = useState('');
  const [deadline, setDeadline] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [estimatedTime, setEstimatedTime] = useState('');
  const [remarks, setRemarks] = useState('');

  const [role, setRole] = useState('admin');
  const [overdueCount, setOverdueCount] = useState(0);

  useEffect(() => {
    const loadEmployees = async () => {
      const results = await db.getAllAsync(
        `SELECT users.id, users.name
         FROM users JOIN roles ON users.id = roles.user_id
         WHERE LOWER(roles.role) = 'employee' AND users.id != ?`,
        [adminId]
      );
      setEmployees(results);
    };
    loadEmployees();
  }, [adminId]);

  useEffect(() => {
    const fetchRoleAndAlerts = async () => {
      const roleRow = await db.getFirstAsync(`SELECT role FROM roles WHERE user_id = ?`, [adminId]);
      if (roleRow) setRole(roleRow.role.toLowerCase());
      const overdueTasks = await db.getAllAsync(`
        SELECT * FROM assigned_tasks 
        WHERE status = 'assigned' AND datetime(deadline) < datetime('now') AND assignee_id = ?
      `, [adminId]);
      setOverdueCount(overdueTasks.length);
    };
    if (adminId) fetchRoleAndAlerts();
  }, [adminId]);

  const employeeOptions = employees.map(emp => ({
    label: emp.name,
    value: emp.id
  }));

  const handleAssignTask = async () => {
    if (!selectedEmployee || !taskText.trim()) {
      Alert.alert('Please fill all fields');
      return;
    }
    try {
      await db.runAsync(
        `INSERT INTO assigned_tasks 
        (text, deadline, start_time, estimated_duration, remarks, assignee_id, assigner_id, status, assigned_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'assigned', datetime('now'))`,
        [
          taskText.trim(),
          deadline.toISOString(),
          startTime.toISOString(),
          parseFloat(estimatedTime) || 0,
          remarks.trim(),
          selectedEmployee,
          adminId
        ]
      );

      Alert.alert('Task assigned successfully!');
      setTaskText('');
      setRemarks('');
      setEstimatedTime('');
      setSelectedEmployee(null);
      setDeadline(new Date());
      setStartTime(new Date());
      navigation.goBack();
    } catch (error) {
      Alert.alert('Assignment failed', error.message);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.container}>
          <Text style={styles.modalTitle}>Assign Task to Employee</Text>

          <Dropdown
            style={styles.dropdown}
            containerStyle={styles.dropdownContainer}
            data={employeeOptions}
            labelField="label"
            valueField="value"
            placeholder="Select Employee"
            value={selectedEmployee}
            onChange={item => setSelectedEmployee(item.value)}
          />

          <TextInput
            placeholder="Task Description"
            value={taskText}
            onChangeText={setTaskText}
            style={styles.input}
          />

          <TouchableOpacity style={styles.dateTimeButton} onPress={() => setShowStartPicker(true)}>
            <Text style={styles.dateText}>Start: {startTime.toLocaleString()}</Text>
          </TouchableOpacity>

          {showStartPicker && (
            <DateTimePicker
              value={startTime}
              mode="datetime"
              display="default"
              onChange={(event, selected) => {
                setShowStartPicker(false);
                if (selected) setStartTime(selected);
              }}
            />
          )}

          <TouchableOpacity style={styles.dateTimeButton} onPress={() => setShowDeadlinePicker(true)}>
            <Text style={styles.dateText}>Deadline: {deadline.toLocaleString()}</Text>
          </TouchableOpacity>

          {showDeadlinePicker && (
            <DateTimePicker
              value={deadline}
              mode="datetime"
              display="default"
              onChange={(event, selected) => {
                setShowDeadlinePicker(false);
                if (selected) setDeadline(selected);
              }}
            />
          )}

          <TextInput
            placeholder="Estimated Time (hours)"
            value={estimatedTime}
            onChangeText={setEstimatedTime}
            keyboardType="numeric"
            style={styles.input}
          />

          <TextInput
            placeholder="Remarks (optional)"
            value={remarks}
            onChangeText={setRemarks}
            multiline
            style={[styles.input, { height: 80 }]}
          />

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.assignButton} onPress={handleAssignTask}>
              <Text style={styles.assignButtonText}>Assign Task</Text>
            </TouchableOpacity>
          </View>
        </View>

        <CustomBottomTabs
          navigation={navigation}
          currentScreen="AssignTask"
          role={role}
          userId={adminId}
          overdueCount={overdueCount}
        />
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

export default AssignTask;


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f6fc',
    padding: 24,
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    color: '#1e3a8a',
    marginBottom: 24,
  },
  dropdown: {
    backgroundColor: '#fff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 16,
    justifyContent: 'center',
  },
  dropdownContainer: {
    borderRadius: 10,
    backgroundColor: '#fff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    padding: 6,
  },
  input: {
    backgroundColor: '#fff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 16,
  },
  dateTimeButton: {
    backgroundColor: '#e0f2fe',
    borderColor: '#38bdf8',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginTop: 20,
  },
  assignButton: {
    backgroundColor: '#286387',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 2,
  },
  assignButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  
  cancelButton: {
    borderColor: '#94a3b8',
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 16,
    fontWeight: '500',
  },
  
});