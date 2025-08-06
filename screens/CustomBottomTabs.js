import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CustomBottomTabs = ({ navigation, currentScreen, role, overdueCount = 0, userId }) => {
  const adminTabs = [
    { name: 'Home', icon: 'home', screen: 'Home' },
    { name: 'Assign', icon: 'person-add', screen: 'AssignTask' },
    { name: 'Verify', icon: 'checkmark-done', screen: 'VerifyTasks' },
    { name: 'Hierarchy', icon: 'list', screen: 'AdminWorkHierarchy' },
    { name: 'Alerts', icon: 'warning', screen: 'Notification' },
    { name: 'Profile', icon: 'person', screen: 'Profile' },
  ];

  const employeeTabs = [
    { name: 'Home', icon: 'home', screen: 'Home' },
    { name: 'Tasks', icon: 'clipboard', screen: 'AssignedTasks' },
    { name: 'ProjectTasks', icon: 'list', screen: 'EmployeeTasks' },
    { name: 'Alerts', icon: 'warning', screen: 'Notification' },
    { name: 'Profile', icon: 'person', screen: 'Profile' },
  ];

  const tabs = role === 'admin' ? adminTabs : employeeTabs;

  return (
    <View style={styles.container}>
      {tabs.map((tab, index) => {
        const isActive = tab.screen === currentScreen;

        return (
          <TouchableOpacity
            key={index}
            style={[styles.tab, isActive && styles.activeTab]}
            onPress={() => {
              if (tab.screen !== currentScreen) {
                if (tab.screen === 'Home') {
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'Home', params: { userId } }],
                  });
                } else {
                  navigation.navigate(tab.screen, { userId });
                }
              }
            }}
          >
            <View style={styles.iconWrapper}>
              <Ionicons name={tab.icon} size={22} color={isActive ? '#16a34a' : '#64748b'} />
              {tab.screen === 'Notification' && overdueCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{overdueCount}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, isActive && styles.activeLabel]}>
              {tab.name}
            </Text>
            {isActive && <View style={styles.underline} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    justifyContent: 'space-around',
    paddingVertical: 10,
  },
  tab: {
    alignItems: 'center',
    position: 'relative',
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 2,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  activeLabel: {
    color: '#16a34a',
    fontWeight: '700',
  },
  
  activeTab: {
    transform: [{ scale: 1.05 }],
  },  
  underline: {
    position: 'absolute',
    top: -8,
    height: 3,
    width: 24,
    backgroundColor: '#22c55e',
    borderRadius: 2,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -12,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    paddingHorizontal: 5,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
});

export default CustomBottomTabs;