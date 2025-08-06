// screens/MainScreenLayout.js
import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, StyleSheet } from 'react-native';
import HomePage from './HomePage';
import Notification from './Notifications';
import AssignedTasks from './assigned';
import AssignTask from './assigntask';
import VerifyTasks from './verifytasks';
import AdminWorkHierarchy from './AdminTreeWorkView';
import EmployeeTasks from './EmployeeTasks';
import Profile from './ProfileScreen';
import CustomBottomTabs from './CustomBottomTabs';

export default function MainScreenLayout({ navigation }) {
    const [userId, setUserId] = useState(null);
  const [role, setRole] = useState(null);
    // const { userId, role } = route.params || {};
    console.log("userId:", userId, "role:", role);
    
  const [currentScreen, setCurrentScreen] = useState('Home');

  useEffect(() => {
    const loadData = async () => {
      const uid = await AsyncStorage.getItem('userId');
      const r = await AsyncStorage.getItem('role');
      setUserId(uid);
      setRole(r);
      console.log("userId:", uid, "role:", r);
    };
    loadData();
  }, []);

  const screenMap = {
    Home: <HomePage userId={userId} role={role} />,
    AssignTask: <AssignTask userId={userId} />,
    VerifyTasks: <VerifyTasks userId={userId} />,
    AdminWorkHierarchy: <AdminWorkHierarchy userId={userId} />,
    Notification: <Notification userId={userId} />,
    Profile: <Profile userId={userId} />,
    AssignedTasks: <AssignedTasks userId={userId} />,
    EmployeeTasks: <EmployeeTasks userId={userId} />,
  };

  const navigateTo = (screenName) => {
    setCurrentScreen(screenName);
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>{screenMap[currentScreen]}</View>
      <CustomBottomTabs
        navigation={{ navigate: navigateTo, reset: ({ routes }) => setCurrentScreen(routes[0].name) }}
        currentScreen={currentScreen}
        role={role}
        userId={userId}
        overdueCount={3}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
