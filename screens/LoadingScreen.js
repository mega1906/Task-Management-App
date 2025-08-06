// // screens/LoadingScreen.js
// import { useEffect } from 'react';
// import { View, ActivityIndicator } from 'react-native';
// import AsyncStorage from '@react-native-async-storage/async-storage';

// export default function LoadingScreen({ navigation }) {
//   // useEffect(() => {
//   //   const checkAuth = async () => {
//   //     const userId = await AsyncStorage.getItem('userId');
//   //     navigation.navigate(userId ? 'Home' : 'First');
//   //   };
//   //   checkAuth();
//   // }, []);
//   useEffect(() => {
//     const checkAuth = async () => {
//       const userId = await AsyncStorage.getItem('userId');
//       if (userId) {
//         navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
//       } else {
//         navigation.reset({ index: 0, routes: [{ name: 'First' }] });
//       }
//     };
//     checkAuth();
//   }, []);
//   return (
//     <View style={{ flex: 1, justifyContent: 'center' }}>
//       <ActivityIndicator size="large" />
//     </View>
//   );
// }

import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

const LoadingScreen = ({ navigation }) => {
  const [imageIndex, setImageIndex] = useState(0);

  // Use effect to simulate the sequence of images
  useEffect(() => {
    const timer1 = setTimeout(() => {
      setImageIndex(1); // Show image 1 and 2
    }, 1000); // Delay for first image

    const timer2 = setTimeout(() => {
      setImageIndex(2); // Move to final state
    }, 1500); // Show after the second delay (2 images shown for 2 sec)

    const timer3 = setTimeout(() => {
      navigation.replace('First'); // Navigate to FirstPage after delay
    }, 2000); // After all images show, go to FirstPage

    // Cleanup timers when the component is unmounted
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      {imageIndex === 0 && (
        <Image source={require('/Users/apple/Desktop/DoneWithIt/assets/image1.png')} style={styles.image} />
      )}
      {imageIndex === 1 && (
        <>
          <Image source={require('/Users/apple/Desktop/DoneWithIt/assets/image1.png')} style={styles.image} />
        </>
      )}
      {imageIndex === 2 && (
        <>
          <Image source={require('/Users/apple/Desktop/DoneWithIt/assets/image1.png')} style={styles.image} />
          {/* You can show a logo or text here if desired */}
        </>
      )}
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  image: {
    width: 250,
    height: 250,
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 24,
    color: '#333',
  },
});

export default LoadingScreen;
