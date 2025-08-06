// HomePage.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Image, ScrollView, SafeAreaView, TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProgressBar from 'react-native-progress/Bar';
import db from '../config/Database';
import { fetchOverdueTasks } from '../utils/getOverdueTasks';
import CustomBottomTabs from '../screens/CustomBottomTabs';
import LogoutScreen from './LogoutScreen';
import { createDrawerNavigator } from '@react-navigation/drawer';

const Drawer = createDrawerNavigator();

function MainContent({ navigation, route }) {
  const userId = route?.params?.userId;
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('employee');
  const [taskStats, setTaskStats] = useState({
    individualTotal: 0,
    individualCompleted: 0,
    assignedTotal: 0,
    assignedVerified: 0,
  });
  const [overdueCount, setOverdueCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const userRow = await db.getFirstAsync(`SELECT * FROM users WHERE id = ?`, [userId]);
      if (userRow) setUser(userRow);

      const roleRow = await db.getFirstAsync(`SELECT role FROM roles WHERE user_id = ?`, [userId]);
      if (roleRow) setRole(roleRow.role.toLowerCase());

      const indiv = await db.getFirstAsync(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completed
        FROM tasks
        WHERE group_id IN (SELECT id FROM task_groups WHERE user_id = ?)
      `, [userId]);

      const assigned = await db.getFirstAsync(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) AS verified
        FROM assigned_tasks
        WHERE assignee_id = ?
      `, [userId]);

      setTaskStats({
        individualTotal: indiv?.total || 0,
        individualCompleted: indiv?.completed || 0,
        assignedTotal: assigned?.total || 0,
        assignedVerified: assigned?.verified || 0,
      });
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchOverdue = async () => {
      const tasks = await fetchOverdueTasks();
      setOverdueCount(tasks.length);
    };
    fetchOverdue();
  }, []);

  const getProgress = (done, total) => (total === 0 ? 0 : done / total);
  const { individualTotal, individualCompleted, assignedTotal, assignedVerified } = taskStats;

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loading}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.menuIconContainer}>
          <TouchableOpacity onPress={() => navigation.openDrawer()}>
            <Ionicons name="menu" size={28} color="#000" />
          </TouchableOpacity>
        </View>

        <Image source={require('../assets/profile.png')} style={styles.profilePic} />
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <Text style={styles.created}>Joined: {new Date(user.created_at).toLocaleDateString()}</Text>

        <View style={styles.roleBadge}>
          <Ionicons
            name={role === 'admin' ? 'shield-checkmark' : 'person-outline'}
            size={16}
            color="#fff"
          />
          <Text style={styles.roleText}>{role.toUpperCase()}</Text>
        </View>

        <Text style={styles.sectionHeader}>Your Task Progress</Text>

        <View style={styles.progressBox}>
          <Text style={styles.label}>Your Tasks</Text>
          <ProgressBar
            progress={getProgress(individualCompleted, individualTotal)}
            width={null}
            height={10}
            borderRadius={6}
            color="#16a34a"
            unfilledColor="#e5e7eb"
            style={styles.progressBar}
          />
          <Text style={styles.countText}>
            {individualCompleted} of {individualTotal}
          </Text>
        </View>

        {role !== 'admin' && (
          <View style={styles.progressBox}>
            <Text style={styles.label}>Assigned Tasks</Text>
            <ProgressBar
              progress={getProgress(assignedVerified, assignedTotal)}
              width={null}
              height={10}
              borderRadius={6}
              color="#22c55e"
              unfilledColor="#e5e7eb"
              style={styles.progressBar}
            />
            <Text style={styles.countText}>
              {assignedVerified} of {assignedTotal}
            </Text>
          </View>
        )}
      </ScrollView>

      <CustomBottomTabs
        navigation={navigation}
        currentScreen="Profile"
        role={role}
        userId={userId}
        overdueCount={overdueCount}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 100,
  },
  profilePic: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 12,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
  },
  email: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 4,
  },
  created: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#059669',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginBottom: 20,
  },
  roleText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  progressBox: {
    width: '100%',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
    marginBottom: 6,
  },
  progressBar: {
    width: '100%',
    marginBottom: 6,
  },
  countText: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'right',
  },
  loading: {
    fontSize: 18,
    color: '#334155',
    textAlign: 'center',
    marginTop: 40,
  },
  menuIconContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 999,
  },
});

export default function HomePage({ route }) {
  const userId = route?.params?.userId;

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
        {props => <MainContent {...props} route={{ ...props.route, params: { userId } }} />}
      </Drawer.Screen>
      <Drawer.Screen name="Logout">
        {props => <LogoutScreen {...props} route={{ ...props.route, params: { userId } }} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}
