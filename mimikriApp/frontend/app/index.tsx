import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Index = ({ navigation }) => {
  const [mimicries, setMimicries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // API base URL - replace with your actual API URL
  const API_BASE_URL = 'http://192.168.0.105:5000';

  useEffect(() => {
    loadMimicries();
  }, []);

  const loadMimicries = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await axios.get(`${API_BASE_URL}/mimicry`, {
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (response.data.success) {
        setMimicries(response.data.data);
      } else {
        throw new Error(response.data.message || 'Failed to load mimicries');
      }

    } catch (error) {
      console.error('Error loading mimicries:', error);
      Alert.alert('Error', 'Failed to load mimicries. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      return token || '';
    } catch (error) {
      console.error('Error getting auth token:', error);
      return '';
    }
  };

  const getUserId = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      return userId || '';
    } catch (error) {
      console.error('Error getting user ID:', error);
      return '';
    }
  };

  const onRefresh = () => {
    loadMimicries(true);
  };

  const handleLike = async (mimicryId) => {
    try {
      const token = await getAuthToken();
      const userId = await getUserId();
      
      if (!userId) {
        Alert.alert('Error', 'Please login to like mimicries');
        return;
      }

      const response = await axios.post(
        `${API_BASE_URL}/mimicry/${mimicryId}/like`,
        { userId },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        const updatedMimicry = response.data.data;
        
        // Update the local state with the new like status
        setMimicries(prevMimicries => 
          prevMimicries.map(mimicry => 
            mimicry._id === mimicryId 
              ? { 
                  ...mimicry, 
                  likesCount: updatedMimicry.likesCount,
                  likes: updatedMimicry.likes,
                  isLiked: updatedMimicry.likes.includes(userId)
                }
              : mimicry
          )
        );
      } else {
        throw new Error(response.data.message);
      }

    } catch (error) {
      console.error('Error liking mimicry:', error);
      
      if (error.response?.status === 401) {
        Alert.alert('Error', 'Please login to like mimicries');
      } else if (error.response?.status === 400) {
        Alert.alert('Info', 'You already liked this mimicry');
      } else {
        Alert.alert('Error', 'Failed to like mimicry. Please try again.');
      }
    }
  };

  const handleUnlike = async (mimicryId) => {
    try {
      const token = await getAuthToken();
      const userId = await getUserId();
      
      if (!userId) {
        Alert.alert('Error', 'Please login to unlike mimicries');
        return;
      }

      const response = await axios.post(
        `${API_BASE_URL}/mimicry/${mimicryId}/unlike`,
        { userId },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        const updatedMimicry = response.data.data;
        
        // Update the local state with the new like status
        setMimicries(prevMimicries => 
          prevMimicries.map(mimicry => 
            mimicry._id === mimicryId 
              ? { 
                  ...mimicry, 
                  likesCount: updatedMimicry.likesCount,
                  likes: updatedMimicry.likes,
                  isLiked: updatedMimicry.likes.includes(userId)
                }
              : mimicry
          )
        );
      } else {
        throw new Error(response.data.message);
      }

    } catch (error) {
      console.error('Error unliking mimicry:', error);
      Alert.alert('Error', 'Failed to unlike mimicry. Please try again.');
    }
  };

  const handleLikePress = async (mimicry) => {
    const userId = await getUserId();
    const isCurrentlyLiked = mimicry.likes?.includes(userId);
    
    if (isCurrentlyLiked) {
      await handleUnlike(mimicry._id);
    } else {
      await handleLike(mimicry._id);
    }
  };



  const renderMediaItem = ({ item }) => {
    const userId = AsyncStorage.getItem('userId'); // This should be properly handled
    const isLiked = item.likes?.includes(userId);

    return (
      <View style={styles.mimicryCard}>
        {/* User Info Header */}
        <View style={styles.userInfo}>
          <Image 
            source={{ 
              uri: item.uploadedBy?.profilePicture || 'https://via.placeholder.com/50'
            }} 
            style={styles.avatar}
          />
          <View style={styles.userInfoText}>
            <Text style={styles.username}>
              {item.uploadedBy?.username || 'Unknown User'}
            </Text>
            <Text style={styles.timestamp}>
              {formatDate(item.createdAt)}
            </Text>
          </View>
        </View>

<View style={styles.mediaContainer}>
    
          {item.mediaType === 'photo' && (
            <Image 
              source={{ uri: `${API_BASE_URL}/${item.mediaUrl.replace(/\\/g, '/')}` }} 
              style={styles.media}
              resizeMode="cover"
              onError={() => console.log('Error loading image')}
            />
          )}
          {item.mediaType === 'video' && (
            <View style={styles.videoPlaceholder}>
              <Ionicons name="play-circle" size={50} color="white" />
              <Text style={styles.videoText}>Tap to play video</Text>
            </View>
          )}
          {item.mediaType === 'audio' && (
            <View style={styles.audioPlaceholder}>
              <Ionicons name="musical-notes" size={40} color="white" />
              <Text style={styles.audioText}>Tap to play audio</Text>
              <View style={styles.audioWave}>
                <View style={styles.waveBar}></View>
                <View style={styles.waveBar}></View>
                <View style={styles.waveBar}></View>
                <View style={styles.waveBar}></View>
                <View style={styles.waveBar}></View>
              </View>
            </View>
          )}
          </View>
        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleLikePress(item)}
          >
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={24} 
              color={isLiked ? "red" : "black"} 
            />
            <Text style={[
              styles.actionText,
              isLiked && styles.likedText
            ]}>
              {item.likesCount || 0}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Caption/Description */}
        {item.description && (
          <View style={styles.captionContainer}>
            <Text style={styles.captionText}>
              <Text style={styles.captionUsername}>
                {item.uploadedBy?.username}:
              </Text>
              {' '}{item.description}
            </Text>
          </View>
        )}

        {/* Likes count */}
        {item.likesCount > 0 && (
          <View style={styles.likesContainer}>
            <Text style={styles.likesText}>
              {item.likesCount} {item.likesCount === 1 ? 'like' : 'likes'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Recently';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else if (diffInHours < 168) {
      return `${Math.floor(diffInHours / 24)}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const renderFooter = () => {
    if (!hasMore && mimicries.length > 0) {
      return (
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>No more mimicries to load</Text>
        </View>
      );
    }

    if (loading && mimicries.length > 0) {
      return (
        <View style={styles.footerContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.footerText}>Loading more...</Text>
        </View>
      );
    }

    return null;
  };

  if (loading && mimicries.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading mimicries...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mimicry Feed</Text>
        <TouchableOpacity 
          style={styles.uploadButton}
          onPress={() => navigation.navigate('Upload')}
        >
          <Ionicons name="add-circle-outline" size={28} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Mimicries List */}
      <FlatList
        data={mimicries}
        renderItem={renderMediaItem}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
            tintColor="#007AFF"
          />
        }
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="images-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No mimicries yet</Text>
            <Text style={styles.emptySubText}>Be the first to share your mimicry!</Text>
            <TouchableOpacity 
              style={styles.uploadCtaButton}
              onPress={() => navigation.navigate('Upload')}
            >
              <Ionicons name="cloud-upload" size={20} color="white" />
              <Text style={styles.uploadCtaButtonText}>Upload First Mimicry</Text>
            </TouchableOpacity>
          </View>
        }
      />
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
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  uploadButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  mimicryCard: {
    marginVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  userInfoText: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  mediaContainer: {
    width: '100%',
    aspectRatio: 1,
  },
  media: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f8f8f8',
  },
  videoPlaceholder: {
    flex: 1,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoText: {
    color: 'white',
    marginTop: 8,
    fontSize: 14,
    opacity: 0.8,
  },
  audioPlaceholder: {
    flex: 1,
    backgroundColor: '#666',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  audioText: {
    color: 'white',
    marginTop: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  audioWave: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    height: 20,
  },
  waveBar: {
    width: 3,
    height: 20,
    backgroundColor: 'white',
    marginHorizontal: 2,
    borderRadius: 2,
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  actionText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#666',
  },
  likedText: {
    color: 'red',
    fontWeight: '500',
  },
  captionContainer: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  captionUsername: {
    fontWeight: '600',
    color: '#000',
  },
  captionText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 18,
  },
  likesContainer: {
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  likesText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    marginBottom: 24,
    textAlign: 'center',
  },
  uploadCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  uploadCtaButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  footerContainer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
});

export default Index;