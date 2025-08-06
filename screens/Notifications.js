import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';
import CustomBottomTabs from './CustomBottomTabs';
import db from '../config/Database';

const Notification = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const userId = route.params?.userId;

  const [overdueTasks, setOverdueTasks] = useState([]);
  const [role, setRole] = useState('admin');
  const [overdueCount, setOverdueCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const tasks = await fetchOverdueTasks();
      setOverdueTasks(tasks);
      setOverdueCount(tasks.length); // ✅ synced count
      console.log('Overdue tasks:', overdueCount);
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>⚠️ Overdue Tasks</Text>

        {overdueTasks.length === 0 ? (
          <Text style={styles.emptyText}>🎉 All caught up! No overdue tasks.</Text>
        ) : (
          <FlatList
            data={overdueTasks}
            keyExtractor={(item) => item.id?.toString() ?? Math.random().toString()}
            renderItem={({ item }) => (
              <View style={styles.taskItem}>
                <Text style={styles.taskText}>{item.text}</Text>
                <Text style={styles.groupName}>📁 Task Group: {item.group_name}</Text>
                <Text style={styles.deadline}>
                  🕒 {new Date(item.deadline).toLocaleString()}
                </Text>
              </View>
            )}
          />
        )}
      </View>

      <CustomBottomTabs
        navigation={navigation}
        currentScreen="Notification"
        role={role}
        userId={userId}
        overdueCount={overdueCount}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f6fc',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e3a8a',
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#475569',
    textAlign: 'center',
    marginTop: 50,
  },
  taskItem: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#ef4444',
  },
  taskText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 6,
  },
  groupName: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  deadline: {
    fontSize: 13,
    color: '#ef4444',
  },
});

export default Notification;