import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  TextInput,
  Alert,
  ScrollView,
  ActivityIndicator,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Audio } from 'expo-av';
import axios from 'axios';

const UploadScreen = () => {
  const [mediaType, setMediaType] = useState('photo');
  const [mediaUri, setMediaUri] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [sound, setSound] = useState(null);

  // API configuration - তোমার server URL দিয়ে replace করো
  const API_BASE_URL = 'http://192.168.0.105:5000';

  useEffect(() => {
    requestPermissions();
  }, []);

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const requestPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Sorry, we need camera roll permissions to make this work!');
      }
    }
  };

  // Gallery থেকে Image/Video নেওয়া
  const pickFromGallery = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setMediaUri(asset.uri);
        setMediaType(asset.type === 'video' ? 'video' : 'photo');
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Error', 'Failed to pick media from gallery');
    }
  };

  // File folder থেকে Audio নেওয়া
  const pickAudioFile = async () => {
    try {
      let result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
      });

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setMediaUri(asset.uri);
        setMediaType('audio');
      }
    } catch (error) {
      console.error('Audio pick error:', error);
      Alert.alert('Error', 'Failed to pick audio file');
    }
  };

  // Camera থেকে Photo নেওয়া
  const takePhoto = async () => {
    try {
      let result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setMediaUri(asset.uri);
        setMediaType('photo');
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  // Audio play করার function
  const playAudio = async () => {
    if (mediaType !== 'audio' || !mediaUri) return;

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: mediaUri },
        { shouldPlay: true }
      );
      setSound(sound);
      await sound.playAsync();
    } catch (error) {
      Alert.alert('Error', 'Failed to play audio');
    }
  };

  // Audio stop করার function
  const stopAudio = async () => {
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
      setSound(null);
    }
  };

  // File upload করার main function - UPDATED FOR NEW ROUTES
  const uploadToServer = async () => {
    if (!mediaUri) {
      Alert.alert('Error', 'Please select a file first');
      return;
    }

    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      
      // File object তৈরি করছি - field name 'media' হতে হবে routes এর সাথে match করতে
      const fileObject = {
        uri: mediaUri,
        type: getMimeType(mediaType),
        name: getFileName(mediaUri, mediaType),
      };

      formData.append('media', fileObject);
      
      // তোমার user ID AsyncStorage থেকে নাও অথবা authentication system থেকে
      const userId = await AsyncStorage.getItem('userId');
      if (userId) {
        formData.append('uploadedBy', userId);
      }

      const auth_token = await AsyncStorage.getItem('auth_token');
      
      // Server-এ upload করছি - নতুন route অনুযায়ী
      const response = await axios.post(`${API_BASE_URL}/mimicry`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${auth_token}`,
        },
        timeout: 30000,
      });

      if (response.data.success) {
        Alert.alert(
          'Success', 
          'File uploaded successfully!',
          [
            {
              text: 'OK',
              onPress: resetForm
            }
          ]
        );
      } else {
        throw new Error(response.data.message || 'Upload failed');
      }

    } catch (error) {
      console.error('Upload error:', error);
      let errorMessage = 'Upload failed';
      
      if (error.response?.status === 401) {
        errorMessage = 'Please login first';
      } else if (error.response?.status === 413) {
        errorMessage = 'File too large';
      } else if (error.message?.includes('Network Error')) {
        errorMessage = 'Network connection error';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setUploading(false);
    }
  };

  // Helper function - File type নির্ধারণ
  const getMimeType = (type) => {
    const mimeTypes = {
      'photo': 'image/jpeg',
      'video': 'video/mp4', 
      'audio': 'audio/mpeg'
    };
    return mimeTypes[type] || 'application/octet-stream';
  };

  // Helper function - File name তৈরি (improved)
  const getFileName = (uri, type) => {
    // Extract actual file name from URI if available
    const getFileExtension = (uri) => {
      return uri.split('.').pop();
    };

    const extensions = {
      'photo': 'jpg',
      'video': 'mp4',
      'audio': 'mp3'
    };
    
    const fileExt = getFileExtension(uri) || extensions[type];
    return `mimicry_${Date.now()}.${fileExt}`;
  };

  // Form reset করা
  const resetForm = () => {
    setMediaUri(null);
    setTitle('');
    setDescription('');
    if (sound) {
      stopAudio();
    }
  };

  // Media preview দেখানো
  const renderMediaPreview = () => {
    if (!mediaUri) {
      return (
        <View style={styles.mediaPlaceholder}>
          <Ionicons name="cloud-upload-outline" size={60} color="#ccc" />
          <Text style={styles.placeholderText}>Select media to upload</Text>
        </View>
      );
    }

    if (mediaType === 'photo') {
      return <Image source={{ uri: mediaUri }} style={styles.mediaPreview} />;
    }

    if (mediaType === 'video') {
      return (
        <View style={styles.videoPreview}>
          <Ionicons name="play-circle" size={50} color="white" />
          <Text style={styles.videoText}>Video Selected</Text>
          <Text style={styles.videoSubText}>Tap gallery to change</Text>
        </View>
      );
    }

    if (mediaType === 'audio') {
      return (
        <View style={styles.audioPreview}>
          <Ionicons name="musical-notes" size={40} color="white" />
          <Text style={styles.audioText}>Audio Selected</Text>
          <View style={styles.audioControls}>
            <TouchableOpacity style={styles.audioButton} onPress={playAudio}>
              <Ionicons name="play" size={24} color="white" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.audioButton} onPress={stopAudio}>
              <Ionicons name="stop" size={24} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Upload Mimicry</Text>
        <TouchableOpacity onPress={resetForm}>
          <Ionicons name="refresh" size={24} color="black" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Media Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Media Type</Text>
          <View style={styles.mediaTypeButtons}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                mediaType === 'photo' && styles.typeButtonActive
              ]}
              onPress={() => setMediaType('photo')}
            >
              <Ionicons 
                name="image" 
                size={24} 
                color={mediaType === 'photo' ? 'white' : 'black'} 
              />
              <Text style={[
                styles.typeButtonText,
                mediaType === 'photo' && styles.typeButtonTextActive
              ]}>Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                mediaType === 'video' && styles.typeButtonActive
              ]}
              onPress={() => setMediaType('video')}
            >
              <Ionicons 
                name="videocam" 
                size={24} 
                color={mediaType === 'video' ? 'white' : 'black'} 
              />
              <Text style={[
                styles.typeButtonText,
                mediaType === 'video' && styles.typeButtonTextActive
              ]}>Video</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                mediaType === 'audio' && styles.typeButtonActive
              ]}
              onPress={() => setMediaType('audio')}
            >
              <Ionicons 
                name="musical-notes" 
                size={24} 
                color={mediaType === 'audio' ? 'white' : 'black'} 
              />
              <Text style={[
                styles.typeButtonText,
                mediaType === 'audio' && styles.typeButtonTextActive
              ]}>Audio</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Media Selection Buttons */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Media</Text>
          <View style={styles.selectionButtons}>
            {mediaType !== 'audio' ? (
              <>
                <TouchableOpacity 
                  style={styles.selectionButton} 
                  onPress={pickFromGallery}
                >
                  <Ionicons name="images-outline" size={24} color="black" />
                  <Text style={styles.selectionButtonText}>Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.selectionButton} 
                  onPress={takePhoto}
                >
                  <Ionicons name="camera-outline" size={24} color="black" />
                  <Text style={styles.selectionButtonText}>Camera</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity 
                style={[styles.selectionButton, styles.fullWidthButton]} 
                onPress={pickAudioFile}
              >
                <Ionicons name="folder-open-outline" size={24} color="black" />
                <Text style={styles.selectionButtonText}>Choose Audio File</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Media Preview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preview</Text>
          {renderMediaPreview()}
        </View>

        {/* Title Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Title *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Enter title for your mimicry"
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />
        </View>

        {/* Description Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description (Optional)</Text>
          <TextInput
            style={[styles.textInput, styles.descriptionInput]}
            placeholder="Enter description (optional)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            maxLength={500}
          />
        </View>

        {/* Upload Button */}
        <TouchableOpacity
          style={[
            styles.uploadButton,
            (!mediaUri || !title.trim() || uploading) && styles.uploadButtonDisabled
          ]}
          onPress={uploadToServer}
          disabled={!mediaUri || !title.trim() || uploading}
        >
          {uploading ? (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator color="white" size="small" />
              <Text style={styles.uploadingText}>Uploading...</Text>
            </View>
          ) : (
            <>
              <Ionicons name="cloud-upload" size={24} color="white" />
              <Text style={styles.uploadButtonText}>Upload Mimicry</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Info Text */}
        <View style={styles.infoSection}>
          <Text style={styles.infoText}>
            • Supported formats: JPG, PNG, MP4, MP3{'\n'}
            • Max file size: 50MB{'\n'}
            • Title is required{'\n'}
            • Files are uploaded to server storage
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#000',
  },
  mediaTypeButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  typeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginHorizontal: 4,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  typeButtonText: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
  },
  typeButtonTextActive: {
    color: 'white',
  },
  selectionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginHorizontal: 4,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  fullWidthButton: {
    flex: 1,
    marginHorizontal: 0,
  },
  selectionButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  mediaPlaceholder: {
    height: 200,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 8,
    fontSize: 16,
    color: '#999',
  },
  mediaPreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  videoPreview: {
    width: '100%',
    height: 200,
    backgroundColor: '#333',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoText: {
    color: 'white',
    marginTop: 8,
    fontSize: 16,
    fontWeight: '600',
  },
  videoSubText: {
    color: 'white',
    marginTop: 4,
    fontSize: 12,
    opacity: 0.8,
  },
  audioPreview: {
    width: '100%',
    height: 120,
    backgroundColor: '#666',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  audioText: {
    color: 'white',
    marginTop: 8,
    fontSize: 16,
    fontWeight: '600',
  },
  audioControls: {
    flexDirection: 'row',
    marginTop: 12,
  },
  audioButton: {
    padding: 12,
    marginHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 25,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f8f8f8',
  },
  descriptionInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  uploadButtonDisabled: {
    backgroundColor: '#ccc',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadingText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  infoSection: {
    backgroundColor: '#f8f8f8',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
});

export default UploadScreen;