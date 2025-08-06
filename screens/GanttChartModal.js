import React from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import GanttChart from 'react-native-gantt-chart';

const tasks = [
  { _id: "1", name: "Task 1", start: new Date(2025, 6, 1), end: new Date(2025, 6, 5), progress: 0.25 },
  { _id: "2", name: "Task 2", start: new Date(2025, 6, 3), end: new Date(2025, 6, 4), progress: 1 },
  { _id: "3", name: "Task 3", start: new Date(2025, 6, 5), end: new Date(2025, 6, 8), progress: 0.5 }
];

export default function GanttChartModal({ visible, onClose }) {
  return (
    <Modal visible={visible} onRequestClose={onClose}>
      <View style={{flex:1, justifyContent:'center', alignItems:'center', backgroundColor: '#fff'}}>
        <Text style={{marginBottom: 10}}>Gantt Modal Test</Text>
        <View style={{height: 300, width: 350}}>
          <GanttChart
            data={tasks}
            numberOfTicks={6}
            gridMin={new Date(2025, 6, 1).getTime()}
            gridMax={new Date(2025, 6, 20).getTime()}
            onPressTask={task => alert(task.name)}
            colors={{
              barColorPrimary: '#0c2461',
              barColorSecondary: '#4a69bd',
              textColor: '#fff',
              backgroundColor: '#82ccdd'
            }}
          />
        </View>
        <TouchableOpacity onPress={onClose} style={{marginTop: 20}}>
          <Text style={{color: 'blue'}}>Close</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
