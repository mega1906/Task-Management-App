// VoiceInput.js
import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  Button,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Voice from '@react-native-voice/voice';

export default function VoiceInput() {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Voice.onSpeechStart = onSpeechStart;
    Voice.onSpeechEnd = onSpeechEnd;
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechError = onSpeechError;
    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  const onSpeechStart = () => setListening(true);
  const onSpeechEnd = () => setListening(false);
  const onSpeechResults = (event) => {
    setListening(false);
    if (event.value && event.value.length > 0) {
      setInput(event.value[0]);
    }
  };
  const onSpeechError = (event) => {
    setListening(false);
    setError(event.error?.message || 'Speech error');
  };

  const startListening = async () => {
    setError('');
    setInput('');
    try {
      await Voice.start('en-US');
    } catch (e) {
      setError(e.message);
    }
  };

  const stopListening = async () => {
    try {
      await Voice.stop();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleOkay = () => {
    alert('Text confirmed: ' + input);
    setInput('');
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.textInput}
        placeholder="Type or use the mic..."
        value={input}
        onChangeText={setInput}
        editable={!listening}
      />
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.micButton}
          onPress={listening ? stopListening : startListening}
          disabled={listening}
        >
          <Ionicons name="mic" size={28} color={listening ? '#d00' : '#333'} />
        </TouchableOpacity>
        <Button title="Add" onPress={() => alert('Added: ' + input)} disabled={!input} />
      </View>
      {listening && (
        <View style={styles.listeningBox}>
          <ActivityIndicator size="small" color="#d00" />
          <Text style={styles.listeningText}>Listening...</Text>
        </View>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title="Okay" onPress={handleOkay} disabled={!input} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  textInput: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 18,
    marginBottom: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  micButton: {
    marginRight: 16, padding: 8, borderRadius: 20, backgroundColor: '#eee',
  },
  listeningBox: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 12,
  },
  listeningText: { marginLeft: 10, color: '#d00', fontWeight: 'bold' },
  error: { color: 'red', marginTop: 8 },
});
