// screens/FirstPage.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';

const FirstPage = ({ navigation }) => {
  return (
    <LinearGradient
      colors={['#0098D4', '#57C785']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeContainer}>
        <Text style={styles.title}>Welcome to Task Manager</Text>
        <Text style={styles.subtitle}>
          Organize your day, assign tasks, and manage deadlines all in one place.
        </Text>

        <View style={styles.featureList}>
          <FeatureItem icon="checkmark-circle" text="Daily goal tracking" />
          <FeatureItem icon="alarm" text="Smart reminders" />
          <FeatureItem icon="people" text="Team assignments" />
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.buttonText}>Get Started</Text>
          <Icon name="arrow-forward" size={20} color="#fff" style={styles.icon} />
        </TouchableOpacity>
      </SafeAreaView>
    </LinearGradient>
  );
};

const FeatureItem = ({ icon, text }) => (
  <View style={styles.featureItem}>
    <Icon name={icon} size={20} color="#ffffffcc" style={{ marginRight: 8 }} />
    <Text style={styles.featureText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#dbeafe',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  featureList: {
    marginBottom: 40,
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  featureText: {
    color: '#e0f2fe',
    fontSize: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 40,
    elevation: 4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  icon: {
    marginLeft: 8,
  },
});

export default FirstPage;