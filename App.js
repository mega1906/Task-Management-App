// App.js
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoadingScreen from './screens/LoadingScreen';
import FirstPage from './screens/FirstPage';
import LoginPage from './screens/LoginPage';
import SignupPage from './screens/SignupPage';
import HomePage from './screens/HomePage';
import Notification from './screens/Notifications';
import AssignedTasks from './screens/assigned';
import AssignTask from './screens/assigntask';
import VerifyTasks from './screens/verifytasks';
import AdminWorkHierarchy from './screens/AdminTreeWorkView';
import EmployeeTasks from './screens/EmployeeTasks';
import Profile from './screens/ProfileScreen';
import BottomTab from './screens/CustomBottomTabs';
import LogoutScreen from './screens/LogoutScreen';
import { initDB } from './config/Database';

//import VoiceInput from './screens/voice';
const Stack = createNativeStackNavigator();

export default function App() {
  useEffect(() => {
    // Initialize the SQLite database tables
    initDB();
  }, []);

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Loading" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Loading" component={LoadingScreen} />
        <Stack.Screen name="First" component={FirstPage} />
        <Stack.Screen name="Login" component={LoginPage} />
        <Stack.Screen name="Signup" component={SignupPage} />
        <Stack.Screen name="Home" component={HomePage} />
        {/* <Stack.Screen name="Home" component={DrawerNavigator} /> */}
        <Stack.Screen name="Notification" component={Notification} />
        <Stack.Screen name="AssignedTasks" component={AssignedTasks} />
        <Stack.Screen name="AssignTask" component={AssignTask} />
        <Stack.Screen name="VerifyTasks" component={VerifyTasks} />
        <Stack.Screen name="AdminWorkHierarchy" component={AdminWorkHierarchy} />
        <Stack.Screen name="EmployeeTasks" component={EmployeeTasks} />
        <Stack.Screen name="MainTabs" component={BottomTab} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="Logout" component={LogoutScreen} />
        {/* <Stack.Screen name="Voice" component={VoiceInput} /> */}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
// // DATABASE
// import React from 'react';
// import { Button, View, Alert } from 'react-native';
// import * as FileSystem from 'expo-file-system';
// import * as Sharing from 'expo-sharing';

// export default function ExportDBButton() {
//   const exportDB = async () => {
//     try {
//       const dbPath = FileSystem.documentDirectory + 'SQLite/taskmanager.db';
//       const fileInfo = await FileSystem.getInfoAsync(dbPath);
//       console.log("FIle exits:" , FileSystem.documentDirectory);
//       if (!fileInfo.exists) {
//         Alert.alert('Database not found', 'No taskmanager.db file found in SQLite folder.');
//         return;
//       }

//       if (!(await Sharing.isAvailableAsync())) {
//         Alert.alert('Sharing not available', 'Cannot share from this device.');
//         return;
//       }

//       await Sharing.shareAsync(dbPath);
//     } catch (error) {
//       Alert.alert('Export failed', error.message);
//     }
//   };

//   return (
//     <View style={{ marginTop: 50 }}>
//       <Button title="Export DB" onPress={exportDB} />
//     </View>
//   );
// }