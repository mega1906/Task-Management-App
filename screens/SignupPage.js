import { useState } from 'react';
import { TextInput, TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import db from '../config/Database';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Dropdown } from 'react-native-element-dropdown';
import { LinearGradient } from 'expo-linear-gradient';

export default function SignupPage({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('employee');

  const roleData = [
    { label: 'Employee', value: 'employee' },
    { label: 'Admin', value: 'admin' },
  ];

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      alert('All fields are mandatory');
      return;
    }

    try {
      const existingUser = await db.getAllAsync('SELECT * FROM users WHERE email = ?;', [email]);
      if (existingUser.length > 0) {
        alert('Account already exists with this email');
        return;
      }

      const result = await db.runAsync(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        [name, email, password]
      );

      await db.runAsync(
        'INSERT INTO roles (user_id, role) VALUES (?, ?)',
        [result.lastInsertRowId, role]
      );

      alert('Signup successful! Please log in.');
      navigation.navigate('Login');
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <LinearGradient colors={['#0098D4', '#57C785']} style={styles.gradient}>
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Create Account</Text>

          <TextInput
            placeholder="Name"
            placeholderTextColor="#888"
            onChangeText={setName}
            style={styles.input}
          />
          <TextInput
            placeholder="Email"
            placeholderTextColor="#888"
            onChangeText={setEmail}
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            placeholder="Password"
            placeholderTextColor="#888"
            secureTextEntry
            onChangeText={setPassword}
            style={styles.input}
          />

          <Dropdown
            style={styles.dropdown}
            containerStyle={styles.dropdownContainer}
            itemTextStyle={styles.dropdownItemText}
            selectedTextStyle={styles.dropdownItemText}
            data={roleData}
            labelField="label"
            valueField="value"
            placeholder="Select Role"
            value={role}
            onChange={item => setRole(item.value)}
          />

          <TouchableOpacity style={styles.button} onPress={handleSignup}>
            <Text style={styles.buttonText}>Sign Up</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.link}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  title: {
    fontSize: 28,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 20,
    color: '#1e3a8a',
  },
  input: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 10,
    borderColor: '#ccc',
    borderWidth: 1,
    fontSize: 16,
    marginBottom: 12,
  },
  dropdown: {
    height: 48,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f9fafb',
    marginBottom: 15,
  },
  dropdownContainer: {
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    borderColor: '#ccc',
    borderWidth: 1,
  },
  dropdownItemText: {
    fontSize: 16,
    color: '#333',
  },  
  button: {
    backgroundColor: '#0077B6', // deep blue-teal shade
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  link: {
    textAlign: 'center',
    color: '#1e3a8a',
    marginTop: 20,
    fontSize: 15,
    fontWeight: '500',
  },
});