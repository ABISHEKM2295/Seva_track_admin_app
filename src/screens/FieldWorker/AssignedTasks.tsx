import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, RefreshControl, Image } from "react-native";
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from '../../services/firebaseService';
import PhotoUpload from '../../components/PhotoUpload';
import SimplePhotoUpload from '../../components/SimplePhotoUpload';
import ProductionPhotoUpload from '../../components/ProductionPhotoUpload';
import FinalPhotoUpload from '../../components/FinalPhotoUpload';
import { simpleImageUpload } from '../../services/simpleImageUpload';

const AssignedTasks = () => {
  const { user } = useUser();
  const [tasks, setTasks] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Issue | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [completionImages, setCompletionImages] = useState<string[]>([]);
  const [showStartTaskModal, setShowStartTaskModal] = useState(false);
  const [startingTaskId, setStartingTaskId] = useState<string | null>(null);
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const allIssues = await firebaseService.getIssues({ assignedTo: user?.id });
      console.log('🔍 AssignedTasks Debug - User:', user);
      console.log('🔍 AssignedTasks Debug - All Issues:', allIssues.length);
      
      // Field worker should only see tasks explicitly assigned to them
      const myTasks = allIssues.filter((issue: Issue) => {
        const assignedObj: any = (issue as any).assignedTo;
        const workerMatch = assignedObj?.workerId && user?.id && assignedObj.workerId === user.id;
        const isAssignedStatus = issue.status === 'assigned' || issue.status === 'in_progress';
        return workerMatch && isAssignedStatus;
      });
      setTasks(myTasks);
    } catch (error) {
      console.error('Error loading tasks:', error);
      Alert.alert('Error', 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTasks();
    setRefreshing(false);
  };

  const handleStartTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    // Set up for photo capture modal
    setStartingTaskId(taskId);
    setBeforePhotos([]);
    setShowStartTaskModal(true);
  };

  const confirmStartTask = async () => {
    if (!startingTaskId) return;
    
    if (beforePhotos.length === 0) {
      Alert.alert('Photos Required', 'Please take at least one before photo to start the task.');
      return;
    }

    try {
      // Update task status and add before photos
      await firebaseService.updateIssue(startingTaskId, { 
        status: 'in_progress',
        beforePhotos: beforePhotos,
        startedAt: new Date(),
      } as any);
      
      await loadTasks();
      setShowStartTaskModal(false);
      setStartingTaskId(null);
      setBeforePhotos([]);
      
      Alert.alert(
        '🚀 Task Started!', 
        'Before photos captured successfully. You can now proceed with the work.',
        [{ text: 'Continue', style: 'default' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to start task');
    }
  };


  const handleCompleteTask = (task: Issue) => {
    setSelectedTask(task);
    setCompletionNotes("");
    setCompletionImages([]);
    setShowCompletionModal(true);
  };

  const pickImage = async () => {
    if (uploadingPhoto) {
      Alert.alert('Please Wait', 'Photo upload is in progress. Please wait for it to complete.');
      return;
    }

    try {
      Alert.alert(
        'Add Completion Photo',
        'Choose how you want to add a photo for task completion',
        [
          {
            text: 'Take Photo',
            onPress: () => captureImage(),
          },
          {
            text: 'Choose from Gallery',
            onPress: () => selectFromGallery(),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to add photo');
    }
  };

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const cameraResult = await ImagePicker.requestCameraPermissionsAsync();
      const mediaResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      return cameraResult.status === 'granted' && mediaResult.status === 'granted';
    } catch (error) {
      console.warn('Permission request failed:', error);
      return false;
    }
  };

  const captureImage = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permissions Required', 'Please grant camera and media permissions to take photos.');
        return;
      }

      console.log('📸 Opening camera for task completion...');
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        console.log('📸 Photo captured, uploading...');
        await uploadCompletionPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('📸 Camera error:', error);
      Alert.alert('Camera Error', 'Failed to take photo. Please try again.');
    }
  };

  const selectFromGallery = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permissions Required', 'Please grant media permissions to select photos.');
        return;
      }

      console.log('📱 Opening gallery for task completion...');
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        console.log('📱 Photo selected, uploading...');
        await uploadCompletionPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('📱 Gallery error:', error);
      Alert.alert('Gallery Error', 'Failed to select photo. Please try again.');
    }
  };

  const uploadCompletionPhoto = async (uri: string) => {
    setUploadingPhoto(true);
    try {
      console.log('📤 Uploading completion photo...', uri.substring(0, 50));
      
      const result = await simpleImageUpload.uploadImage(uri, 'completion', selectedTask?.id);
      
      if (result.success && result.url) {
        const newImages = [...completionImages, result.url];
        setCompletionImages(newImages);
        
        console.log('✅ Upload successful:', result.url);
        Alert.alert('✅ Success', 'Photo uploaded successfully!');
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('📤 Upload error:', error);
      Alert.alert('Upload Error', 'Failed to upload photo. Please try again.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removeCompletionPhoto = (index: number) => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove this photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            const newImages = completionImages.filter((_, i) => i !== index);
            setCompletionImages(newImages);
          },
        },
      ]
    );
  };

  const submitCompletion = async () => {
    if (!selectedTask) return;

    if (!completionNotes.trim()) {
      Alert.alert('Error', 'Please add completion notes');
      return;
    }

    try {
      await firebaseService.updateIssue(selectedTask.id, {
        status: 'review',
        completionImages,
        completionNotes,
      } as any);
      console.log('🔄 Complaint moved to review');
      
      setShowCompletionModal(false);
      await loadTasks();
      Alert.alert('Success', 'Task submitted for review.');
    } catch (error) {
      console.error('Error completing task:', error);
      Alert.alert('Error', 'Failed to complete task');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "assigned": return "#FF9800";
      case "in_progress": return "#2196F3";
      default: return "#666";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low": return "#4CAF50";
      case "medium": return "#FF9800";
      case "high": return "#F44336";
      default: return "#666";
    }
  };

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My Assigned Tasks</Text>
            <Text style={styles.subtitle}>Field Worker: {user?.name}</Text>
          </View>
          <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
            <Feather name="refresh-cw" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{tasks.filter(t => t.status === 'assigned').length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#2196F3" }]}>
              {tasks.filter(t => t.status === 'in_progress').length}
            </Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.tasksList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {tasks.map((task) => (
            <View key={task.id} style={styles.taskCard}>
              <View style={styles.taskHeader}>
                <View style={styles.taskTitleContainer}>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                  <Text style={styles.taskCategory}>{task.category}</Text>
                </View>
                <View style={styles.badges}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(task.status) }]}>
                    <Text style={styles.badgeText}>
                      {task.status.charAt(0).toUpperCase() + task.status.slice(1).replace("_", " ")}
                    </Text>
                  </View>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(task.priority) }]}>
                    <Text style={styles.badgeText}>
                      {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.taskDescription} numberOfLines={3}>{task.description}</Text>

              <View style={styles.taskDetails}>
                <View style={styles.detailRow}>
                  <Feather name="map-pin" size={14} color="#666" />
                  <Text style={styles.detailText} numberOfLines={1}>{task.location.address}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Feather name="clock" size={14} color="#666" />
                  <Text style={styles.detailText}>
                    Assigned: {new Date(task.createdAt).toLocaleDateString('en-IN')}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Feather name="user" size={14} color="#666" />
                  <Text style={styles.detailText}>Reported by: {task.reportedBy.name}</Text>
                </View>
              </View>

              <View style={styles.actionButtons}>
                {task.status === 'assigned' && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.startButton]}
                    onPress={() => handleStartTask(task.id)}
                  >
                    <Feather name="camera" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>📷 Take Photos & Start</Text>
                  </TouchableOpacity>
                )}
                {task.status === 'in_progress' && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.completeButton]}
                    onPress={() => handleCompleteTask(task)}
                  >
                    <Feather name="edit" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>🖋️ Sign & Complete</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}

          {tasks.length === 0 && (
            <View style={styles.emptyState}>
              <Feather name="clipboard" size={64} color="#FF9933" />
              <Text style={styles.emptyText}>🇮🇳 Ready to Serve!</Text>
              <Text style={styles.emptySubtext}>
                No tasks assigned yet. Your Department Admin will assign civic issues for you to resolve. 
                When tasks are assigned, you'll need to take "before" photos to start work.
              </Text>
              <TouchableOpacity 
                style={styles.emptyRefreshButton}
                onPress={loadTasks}
              >
                <Feather name="refresh-cw" size={16} color="#FF9933" />
                <Text style={styles.emptyRefreshText}>Check for New Tasks</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Completion Modal */}
        <Modal
          visible={showCompletionModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowCompletionModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Complete Task</Text>
                <TouchableOpacity onPress={() => setShowCompletionModal(false)}>
                  <Feather name="x" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {selectedTask && (
                <View style={styles.taskInfo}>
                  <Text style={styles.taskInfoTitle}>{selectedTask.title}</Text>
                  <Text style={styles.taskInfoLocation}>{selectedTask.location.address}</Text>
                </View>
              )}

              <Text style={styles.inputLabel}>Completion Notes *</Text>
              <TextInput
                style={styles.textInput}
                multiline
                numberOfLines={4}
                placeholder="Describe the work completed, materials used, etc."
                value={completionNotes}
                onChangeText={setCompletionNotes}
              />

              <Text style={styles.inputLabel}>Completion Photos</Text>
              <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
                <Feather name="camera" size={20} color="#2196F3" />
                <Text style={styles.imagePickerText}>Add Photo</Text>
              </TouchableOpacity>

              {completionImages.length > 0 && (
                <ScrollView horizontal style={styles.imagePreview}>
                  {completionImages.map((uri, index) => (
                    <Image key={index} source={{ uri }} style={styles.previewImage} />
                  ))}
                </ScrollView>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowCompletionModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.submitButton]}
                  onPress={submitCompletion}
                >
                  <Text style={styles.submitButtonText}>Submit</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Start Task Modal */}
        <Modal
          visible={showStartTaskModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowStartTaskModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>📷 Start Task - Take Before Photos</Text>
                <TouchableOpacity onPress={() => setShowStartTaskModal(false)}>
                  <Feather name="x" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {startingTaskId && (
                <View style={styles.taskInfo}>
                  <Text style={styles.taskInfoTitle}>
                    {tasks.find(t => t.id === startingTaskId)?.title}
                  </Text>
                  <Text style={styles.taskInfoLocation}>
                    📍 {tasks.find(t => t.id === startingTaskId)?.location.address}
                  </Text>
                </View>
              )}

              <Text style={styles.inputLabel}>
                Before Photos * (Required to start work)
              </Text>
              
              <FinalPhotoUpload
                title="Take Before Photos"
                uploadType="before"
                taskId={selectedTask?.id}
                userInfo={{
                  name: user?.name || 'Field Worker',
                  department: user?.department || 'Unknown',
                  id: user?.id || 'unknown'
                }}
                onPhotosSelected={setBeforePhotos}
                maxPhotos={5}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowStartTaskModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.submitButton]}
                  onPress={confirmStartTask}
                >
                  <Text style={styles.submitButtonText}>
                    🚀 Start Task ({beforePhotos.length} photos)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginTop: 4,
  },
  refreshButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: 10,
    borderRadius: 25,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    flex: 1,
    marginHorizontal: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FF9800",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
  },
  tasksList: {
    flex: 1,
  },
  taskCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: "#2196F3",
  },
  taskHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  taskTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
  },
  taskCategory: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
    marginTop: 2,
  },
  badges: {
    flexDirection: "row",
    gap: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  taskDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  taskDetails: {
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  detailText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 8,
    flex: 1,
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 5,
  },
  startButton: {
    backgroundColor: "#4CAF50",
  },
  completeButton: {
    backgroundColor: "#2196F3",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    color: "#999",
    marginTop: 16,
    fontWeight: "600",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#ccc",
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    width: "90%",
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#003366",
  },
  taskInfo: {
    backgroundColor: "#f5f5f5",
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  taskInfoTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
  },
  taskInfoLocation: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#003366",
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  imagePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#2196F3",
    borderStyle: "dashed",
    borderRadius: 10,
    padding: 20,
    marginBottom: 15,
    gap: 10,
  },
  imagePickerText: {
    color: "#2196F3",
    fontSize: 16,
    fontWeight: "600",
  },
  imagePreview: {
    marginBottom: 20,
  },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 10,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
  },
  submitButton: {
    backgroundColor: "#4CAF50",
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "600",
  },
  submitButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  emptyRefreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#FF9933',
  },
  emptyRefreshText: {
    color: '#FF9933',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default AssignedTasks;
