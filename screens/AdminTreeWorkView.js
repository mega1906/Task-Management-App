import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getWorkItems,
  addWorkItem,
  updateWorkItemVerified,
  deleteWorkItem,
} from '../utils/WorkItemUtils';
import { getAllEmployees, getUserById } from '../utils/userUtils';
import { Ionicons } from '@expo/vector-icons';
import CustomBottomTabs from './CustomBottomTabs';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';
import { Modal } from 'react-native';
import db  from '../config/Database';
const formatDateTime = (isoString) => {
  if (!isoString) return 'Not set';
  const date = new Date(isoString);
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};
const TreeNode = ({
    node,
    depth = 0,
    employees,
    refreshParent,
  }) => {
  
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState([]);
  const [assignedUser, setAssignedUser] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [assignable, setAssignable] = useState(false);
  const [assignedTo, setAssignedTo] = useState(null);
  const [startTime, setStartTime] = useState(new Date());
  const [deadline, setDeadline] = useState(new Date());
  const [estimatedTime, setEstimatedTime] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(null);

  const [expandedDurations, setExpandedDurations] = useState({});
  const [taskLogs, setTaskLogs] = useState({});
  
  useEffect(() => {
    if (node.assignable === 1 && node.assigned_to) {
      fetchAssignedUser(node.assigned_to);
    }
  }, [node.assigned_to]);

  const fetchAssignedUser = async (userId) => {
    const user = await getUserById(userId);
    setAssignedUser(user);
  };

  const loadChildren = async () => {
    const data = await getWorkItems(node.id);
    setChildren(data);
    setExpanded(true);
  };

  const toggleExpand = () => {
    if (!expanded) {
      loadChildren();
    } else {
      setExpanded(false);
    }
  };

  const handleVerify = () => {
    Alert.alert(
      'Confirm Verification',
      'Are you sure you want to verify this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            const success = await updateWorkItemVerified(node.id, 1);
            if (success) {
              await loadChildren(); // ✅ refresh
              Alert.alert('Success', 'Task verified.');
            } else {
              Alert.alert('Error', 'Failed to verify.');
            }
          }
        }
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Task',
      `Are you sure you want to delete "${node.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteWorkItem(node.id);
            if (success) {
              if (refreshParent) {
                await refreshParent(); // ✅ refresh root list
              } else {
                await loadChildren(); // ✅ refresh child list
              }              
              Alert.alert('Deleted', 'Work item deleted.');
            } else {
              Alert.alert('Error', 'Failed to delete work item.');
            }
          },
        },
      ]
    );
  };

  const handleAddSubtask = async () => {
    if (!title.trim()) {
      alert('Enter title');
      return;
    }

    const success = await addWorkItem({
      title,
      parent_id: node.id,
      type: assignable ? 'task' : 'group',
      assignable: assignable ? 1 : 0,
      assigned_to: assignable ? assignedTo : null,
      start_time: assignable ? startTime.toISOString() : null,
      deadline: assignable ? deadline.toISOString() : null,
      estimated_time: assignable && estimatedTime ? parseFloat(estimatedTime) : null,
      completed: 0,
      verified: 0,
    });

    if (success) {
      setTitle('');
      setAssignable(false);
      setAssignedTo(null);
      setStartTime(new Date());
      setDeadline(new Date());
      setEstimatedTime('');
      setShowAddForm(false);
      await loadChildren(); // ✅ refresh after add
    } else {
      alert('Failed to add task');
    }
  };

  const formatElapsedTime = (seconds) => {
    if (!seconds && seconds !== 0) return 'N/A';
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min`;
    const hours = (seconds / 3600).toFixed(1);
    return `${hours} hr`;
  };

  const toggleDurations = async (taskId) => {
    setExpandedDurations((prev) => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  
    if (!taskLogs[taskId]) {
      try {
        const logs = await db.getAllAsync(
          'SELECT start_time, end_time FROM task_time_logs WHERE task_id = ? ORDER BY start_time ASC',
          [taskId]
        );
        setTaskLogs((prev) => ({ ...prev, [taskId]: logs }));
      } catch (error) {
        console.error('Error fetching logs:', error);
      }
    }
  };
  

  return (
    <View style={{ marginLeft: depth * 16, marginVertical: 8 }}>
      <View style={styles.nodeHeader}>
  <TouchableOpacity onPress={toggleExpand} style={{ flex: 1 }}>
    <Text style={styles.nodeTitle}>{expanded ? '▼' : '▶'} {node.title}</Text>
  </TouchableOpacity>


  {node.assignable === 0 && (
    <TouchableOpacity onPress={handleDelete} style={styles.trashIcon}>
      <Ionicons name="trash-outline" size={20} color="red" />
    </TouchableOpacity>
  )}
</View>


      {node.assignable === 1 && (
        <View style={{ marginLeft: 20 }}>
          <Text style={styles.subText}>Assigned to: {assignedUser?.name || 'None'}</Text>
          <Text style={styles.subText}>Start: {formatDateTime(node.start_time)}</Text>
          <Text style={styles.subText}>Deadline: {formatDateTime(node.deadline)}</Text>
          <Text style={styles.subText}>Estimated Time: {node.estimated_time || 'N/A'} hrs</Text>
          <Text style={styles.subText}>Remarks: {node.remarks || '-'}</Text>
          <Text style={styles.subText}>Time Taken: {formatElapsedTime(node.elapsed_time)}</Text>
          <Text style={styles.subText}>Completed: {node.completed === 1 ? 'Yes' : 'No'}</Text>
          <Text style={styles.subText}>Verified: {node.verified === 1 ? 'Yes' : 'No'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            <TouchableOpacity onPress={() => toggleDurations(node.id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="time-outline" size={18} color="#333" />
              <Ionicons
                name={expandedDurations[node.id] ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#333"
                style={{ marginLeft: 4 }}
              />
              <Text style={{ marginLeft: 6, fontWeight: 'bold' }}>Durations</Text>
            </TouchableOpacity>
          </View>

          {expandedDurations[node.id] && taskLogs[node.id]?.length > 0 && (
            <View style={{ marginTop: 4, paddingLeft: 10 }}>
              {taskLogs[node.id].map((log, i) => (
                <Text key={i} style={{ fontSize: 13, color: '#334155' }}>
                  {i + 1}. {new Date(log.start_time).toLocaleString()} — {log.end_time ? new Date(log.end_time).toLocaleString() : 'Running'}
                </Text>
              ))}
            </View>
          )}
          <TouchableOpacity onPress={handleDelete} style={[styles.verifyButton, { backgroundColor: 'red' }]}>
            <Text style={{ color: 'white' }}>Delete</Text>
          </TouchableOpacity>

          {node.completed === 1 && node.verified === 0 && (
            <TouchableOpacity onPress={handleVerify} style={styles.verifyButton}>
              <Text style={{ color: 'white' }}>Verify</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {expanded && children.map((child) => (
        <TreeNode
          key={child.id}
          node={child}
          depth={depth + 1}
          employees={employees}
          refreshParent={loadChildren} 
        />
      ))}


{expanded && (
  <View style={{ marginLeft: 20, marginTop: 5 }}>
    <TouchableOpacity onPress={() => setShowAddForm(true)}>
      <Text style={{ color: '#007bff' }}>+ Add Subtask</Text>
    </TouchableOpacity>

    <Modal visible={showAddForm} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Subtask</Text>
            <TouchableOpacity onPress={() => setShowAddForm(false)}>
              <Ionicons name="close" size={24} color="black" />
            </TouchableOpacity>
          </View>

          <TextInput
            placeholder="Subtask title"
            value={title}
            onChangeText={setTitle}
            style={styles.input}
          />
          <TouchableOpacity onPress={() => setAssignable(!assignable)} style={styles.checkbox}>
            <Text>{assignable ? '✓ ' : '☐ '} Assignable</Text>
          </TouchableOpacity>

          {assignable && (
            <>
              <Text style={styles.subText}>Assign To:</Text>
              {employees.map(emp => (
                <TouchableOpacity key={emp.id} onPress={() => setAssignedTo(emp.id)}>
                  <Text style={{ padding: 4, backgroundColor: assignedTo === emp.id ? '#ddd' : '#fff' }}>{emp.name}</Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity onPress={() => setShowDatePicker('start')}>
                <Text style={styles.dateText}>Start Time: {formatDateTime(startTime)}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowDatePicker('deadline')}>
                <Text style={styles.dateText}>Deadline: {formatDateTime(deadline)}</Text>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={showDatePicker === 'start' ? startTime : deadline}
                  mode="datetime"
                  display="default"
                  onChange={(_, d) => {
                    setShowDatePicker(null);
                    if (d) showDatePicker === 'start' ? setStartTime(d) : setDeadline(d);
                  }}
                />
              )}

              <TextInput
                placeholder="Estimated time (in hours)"
                value={estimatedTime}
                onChangeText={setEstimatedTime}
                keyboardType="numeric"
                style={styles.input}
              />
            </>
          )}

          <TouchableOpacity onPress={handleAddSubtask} style={styles.addButton}>
            <Text style={{ color: 'white' }}>Add Subtask</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  </View>
)}

    </View>
  );
};

const WorkTree = ({navigation, route}) => {
  const [rootItems, setRootItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');

  const [role, setRole] = useState('admin');
  const [overdueTasks, setOverdueTasks] = useState([]);
  const [overdueCount, setOverdueCount] = useState(0);

  const userId = route.params?.userId;

  useEffect(() => {
    loadRootItems();
    getAllEmployees().then(setEmployees);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      const tasks = await fetchOverdueTasks();
      setOverdueTasks(tasks);
      setOverdueCount(tasks.length); // ✅ synced count
      console.log('Overdue tasks:', tasks);
    };

    fetchData();
  }, []);

  useEffect(() => {
    const fetchRole = async () => {
      const roleRow = await db.getFirstAsync(`SELECT role FROM roles WHERE user_id = ?`, [userId]);
      if (roleRow) setRole(roleRow.role.toLowerCase());
    };

    fetchRole();
  }, []);

  const loadRootItems = async () => {
    const data = await getWorkItems(null);
    setRootItems(data);
  };

  return (
    <SafeAreaView style={{flex:1}}>
      <ScrollView style={styles.container}>
        <Text style={styles.heading}>Work Hierarchy</Text>
        {rootItems.map((item) => (
          <TreeNode
          key={item.id}
          node={item}
          employees={employees}
          refreshParent={loadRootItems}
          depth={0}
        />
        
        ))}
        {showProjectForm ? (
          <View style={styles.formContainer}>
            <TextInput
              placeholder="Project title"
              value={projectTitle}
              onChangeText={setProjectTitle}
              style={styles.input}
            />
            <TouchableOpacity
              onPress={async () => {
                if (!projectTitle.trim()) return alert('Enter project title');
                const success = await addWorkItem({
                  title: projectTitle,
                  parent_id: null,
                  type: 'group',
                  assignable: 0,
                  assigned_to: null,
                  start_time: null,
                  deadline: null,
                  estimated_time: null,
                  completed: 0,
                  verified: 0,
                });
                if (success) {
                  setProjectTitle('');
                  setShowProjectForm(false);
                  loadRootItems();
                } else {
                  alert('Failed to add project');
                }
              }}
              style={styles.addButton}
            >
              <Text style={{ color: 'white' }}>Add Project</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setShowProjectForm(true)}>
            <Text style={{ color: '#007bff', marginBottom: 10 }}>+ Add New Project</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      <CustomBottomTabs
        navigation={navigation}
        currentScreen="AdminWorkHierarchy" // ✅ so it highlights properly
        role={role}
        userId={userId}
        overdueCount={overdueCount}
      />
    </SafeAreaView>

  );
};

export default WorkTree;

const styles = StyleSheet.create({
  container: { padding: 16, flex: 1 },
  heading: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  nodeContainer: { paddingVertical: 6 },
  nodeTitle: { fontSize: 16, fontWeight: '500' },
  subText: { fontSize: 14, color: '#555' },
  verifyButton: {
    marginTop: 6,
    padding: 6,
    backgroundColor: 'green',
    borderRadius: 5,
    alignSelf: 'flex-start',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    marginVertical: 5,
    padding: 8,
    borderRadius: 6,
  },
  checkbox: { marginVertical: 6 },
  dateText: { fontSize: 14, color: '#007bff', marginVertical: 6 },
  addButton: {
    backgroundColor: '#6e3fff',
    padding: 8,
    borderRadius: 5,
    marginTop: 6,
    alignItems: 'center',
  },
  formContainer: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 6,
    marginTop: 5,
  },
  nodeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trashIcon: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  
});
