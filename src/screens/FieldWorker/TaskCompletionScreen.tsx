import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Modal,
  TextInput,
  Image,
  Dimensions
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const { width: screenWidth } = Dimensions.get("window");

const TaskCompletionScreen = () => {
  const { user } = useUser();
  const [assignedIssues, setAssignedIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [completionModalVisible, setCompletionModalVisible] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [beforeImages, setBeforeImages] = useState<string[]>([]);
  const [afterImages, setAfterImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadAssignedIssues();
  }, [user]);

  const loadAssignedIssues = async () => {
    try {
      setLoading(true);
      const issues = await firebaseService.getIssues({ 
        assignedTo: user?.id,
        department: user?.department 
      });
      setAssignedIssues(issues);
    } catch (error) {
      console.error('Error loading assigned issues:', error);
      Alert.alert('Error', 'Failed to load assigned issues');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAssignedIssues();
    setRefreshing(false);
  };

  const handleStartWork = async (issue: Issue) => {
    try {
      await firebaseService.updateIssue(issue.id, { status: 'in_progress' });
      Alert.alert('Success', 'Work started successfully');
      loadAssignedIssues();
    } catch (error) {
      console.error('Error starting work:', error);
      Alert.alert('Error', 'Failed to start work');
    }
  };

  const handleCompleteWork = (issue: Issue) => {
    setSelectedIssue(issue);
    setCompletionNotes('');
    setBeforeImages(issue.images || []);
    setAfterImages([]);
    setCompletionModalVisible(true);
  };

  const pickImage = async (type: 'before' | 'after') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        
        if (type === 'before') {
          setBeforeImages(prev => [...prev, imageUri]);
        } else {
          setAfterImages(prev => [...prev, imageUri]);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async (type: 'before' | 'after') => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        
        if (type === 'before') {
          setBeforeImages(prev => [...prev, imageUri]);
        } else {
          setAfterImages(prev => [...prev, imageUri]);
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const removeImage = (index: number, type: 'before' | 'after') => {
    if (type === 'before') {
      setBeforeImages(prev => prev.filter((_, i) => i !== index));
    } else {
      setAfterImages(prev => prev.filter((_, i) => i !== index));
    }
  };

  const submitCompletion = async () => {
    if (!selectedIssue) return;

    if (afterImages.length === 0) {
      Alert.alert('Error', 'Please add at least one after photo');
      return;
    }

    if (!completionNotes.trim()) {
      Alert.alert('Error', 'Please add completion notes');
      return;
    }

    try {
      setUploading(true);
      
      // Upload images (in real implementation, upload to Firebase Storage)
      const uploadedAfterImages = afterImages; // Mock: In real app, upload and get URLs
      
      await firebaseService.completeIssue(selectedIssue.id, {
        completionImages: uploadedAfterImages,
        completionNotes: completionNotes.trim()
      });

      Alert.alert('Success', 'Task completed successfully');
      setCompletionModalVisible(false);
      loadAssignedIssues();
    } catch (error) {
      console.error('Error completing task:', error);
      Alert.alert('Error', 'Failed to complete task');
    } finally {
      setUploading(false);
    }
  };

  const getDepartmentIcon = (department: string) => {
    switch (department) {
      case 'water': return 'water';
      case 'drainage': return 'layers';
      case 'electrical': return 'flash';
      case 'road': return 'car';
      default: return 'construct';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return COLORS.info;
      case 'in_progress': return COLORS.primary;
      case 'resolved': return COLORS.success;
      default: return COLORS.text.secondary;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return COLORS.danger;
      case 'medium': return COLORS.warning;
      case 'low': return COLORS.success;
      default: return COLORS.text.secondary;
    }
  };

  const renderTaskCard = (issue: Issue) => {
    const departmentColor = COLORS.departments[issue.department as keyof typeof COLORS.departments];
    const canStart = issue.status === 'assigned';
    const canComplete = issue.status === 'in_progress';
    const isCompleted = issue.status === 'resolved';

    return (
      <View key={issue.id} style={styles.taskCard}>
        <View style={styles.taskHeader}>
          <View style={[styles.departmentBadge, { backgroundColor: departmentColor }]}>
            <Ionicons name={getDepartmentIcon(issue.department) as any} size={20} color={COLORS.text.white} />
          </View>
          <View style={styles.taskInfo}>
            <Text style={styles.taskTitle} numberOfLines={2}>{issue.title}</Text>
            <Text style={styles.taskLocation} numberOfLines={1}>📍 {issue.location.address}</Text>
          </View>
          <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(issue.priority) }]}>
            <Text style={styles.priorityText}>{issue.priority.toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.taskDescription} numberOfLines={3}>{issue.description}</Text>

        <View style={styles.taskMetadata}>
          <View style={styles.metadataItem}>
            <Ionicons name="person" size={16} color={COLORS.text.secondary} />
            <Text style={styles.metadataText}>Reported by: {issue.reportedBy.name}</Text>
          </View>
          <View style={styles.metadataItem}>
            <Ionicons name="time" size={16} color={COLORS.text.secondary} />
            <Text style={styles.metadataText}>
              Assigned: {new Date(issue.updatedAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        <View style={styles.taskFooter}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
            <Text style={styles.statusText}>{issue.status.replace('_', ' ').toUpperCase()}</Text>
          </View>
          
          <View style={styles.taskActions}>
            {canStart && (
              <TouchableOpacity 
                style={styles.startButton}
                onPress={() => handleStartWork(issue)}
              >
                <Ionicons name="play" size={16} color={COLORS.text.white} />
                <Text style={styles.actionButtonText}>Start Work</Text>
              </TouchableOpacity>
            )}
            
            {canComplete && (
              <TouchableOpacity 
                style={styles.completeButton}
                onPress={() => handleCompleteWork(issue)}
              >
                <Ionicons name="checkmark" size={16} color={COLORS.text.white} />
                <Text style={styles.actionButtonText}>Complete</Text>
              </TouchableOpacity>
            )}
            
            {isCompleted && (
              <View style={styles.completedBadge}>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                <Text style={styles.completedText}>Completed</Text>
              </View>
            )}
          </View>
        </View>

        {issue.completionImages && issue.completionImages.length > 0 && (
          <View style={styles.completionImagesContainer}>
            <Text style={styles.completionImagesTitle}>Completion Photos:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {issue.completionImages.map((imageUri, index) => (
                <Image key={index} source={{ uri: imageUri }} style={styles.completionImage} />
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  const renderImageSection = (title: string, images: string[], type: 'before' | 'after') => {
    return (
      <View style={styles.imageSection}>
        <Text style={styles.imageSectionTitle}>{title}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScrollView}>
          {images.map((imageUri, index) => (
            <View key={index} style={styles.imageContainer}>
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
              <TouchableOpacity 
                style={styles.removeImageButton}
                onPress={() => removeImage(index, type)}
              >
                <Ionicons name="close-circle" size={24} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}
          <View style={styles.addImageContainer}>
            <TouchableOpacity 
              style={styles.addImageButton}
              onPress={() => takePhoto(type)}
            >
              <Ionicons name="camera" size={24} color={COLORS.governmentBlue} />
              <Text style={styles.addImageText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.addImageButton}
              onPress={() => pickImage(type)}
            >
              <Ionicons name="images" size={24} color={COLORS.governmentBlue} />
              <Text style={styles.addImageText}>Gallery</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderCompletionModal = () => {
    return (
      <Modal
        visible={completionModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setCompletionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Complete Task</Text>
              <TouchableOpacity 
                onPress={() => setCompletionModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={COLORS.text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedIssue && (
                <View style={styles.selectedTaskInfo}>
                  <Text style={styles.selectedTaskTitle}>{selectedIssue.title}</Text>
                  <Text style={styles.selectedTaskLocation}>{selectedIssue.location.address}</Text>
                </View>
              )}

              {renderImageSection('Before Photos', beforeImages, 'before')}
              {renderImageSection('After Photos (Required)', afterImages, 'after')}

              <View style={styles.notesSection}>
                <Text style={styles.inputLabel}>Completion Notes *</Text>
                <TextInput
                  style={styles.notesInput}
                  placeholder="Describe the work completed, materials used, any issues encountered..."
                  value={completionNotes}
                  onChangeText={setCompletionNotes}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => setCompletionModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.submitButton, uploading && styles.submitButtonDisabled]}
                  onPress={submitCompletion}
                  disabled={uploading}
                >
                  {uploading ? (
                    <ActivityIndicator size="small" color={COLORS.text.white} />
                  ) : (
                    <>
                      <Ionicons name="checkmark" size={16} color={COLORS.text.white} />
                      <Text style={styles.submitButtonText}>Submit Completion</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  const renderStats = () => {
    const assignedCount = assignedIssues.filter(issue => issue.status === 'assigned').length;
    const inProgressCount = assignedIssues.filter(issue => issue.status === 'in_progress').length;
    const completedCount = assignedIssues.filter(issue => issue.status === 'resolved').length;

    return (
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { borderLeftColor: COLORS.info }]}>
          <Text style={styles.statNumber}>{assignedCount}</Text>
          <Text style={styles.statLabel}>Assigned</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: COLORS.primary }]}>
          <Text style={styles.statNumber}>{inProgressCount}</Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: COLORS.success }]}>
          <Text style={styles.statNumber}>{completedCount}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
        <ActivityIndicator size="large" color={COLORS.governmentBlue} />
        <Text style={styles.loadingText}>Loading your tasks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
      <LinearGradient
        colors={COLORS.gradients.government}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>🔧 Field Worker Portal</Text>
          <Text style={styles.headerSubtitle}>Task Management & Completion</Text>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderStats()}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>📋 My Assigned Tasks</Text>
          <Text style={styles.sectionSubtitle}>
            {assignedIssues.length} total tasks
          </Text>
        </View>

        {assignedIssues.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="construct-outline" size={64} color={COLORS.text.light} />
            <Text style={styles.emptyStateText}>No tasks assigned</Text>
            <Text style={styles.emptyStateSubtext}>Check back later for new assignments</Text>
          </View>
        ) : (
          assignedIssues.map(renderTaskCard)
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {renderCompletionModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  header: {
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.white,
    marginBottom: SPACING.xs,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.white,
    opacity: 0.9,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
  },
  statCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    flex: 1,
    marginHorizontal: SPACING.xs,
    borderLeftWidth: 4,
    ...SHADOWS.small,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  statLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  sectionHeader: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  sectionSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  taskCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  departmentBadge: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.round,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  taskLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  priorityText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.bold,
  },
  taskDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  taskMetadata: {
    marginBottom: SPACING.md,
  },
  metadataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  metadataText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.bold,
  },
  taskActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  startButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },
  completeButton: {
    backgroundColor: COLORS.success,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },
  actionButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.medium,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  completedText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    fontWeight: FONTS.weights.medium,
  },
  completionImagesContainer: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.background,
  },
  completionImagesTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  completionImage: {
    width: 80,
    height: 60,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.sm,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyStateText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.secondary,
    marginTop: SPACING.md,
  },
  emptyStateSubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
    marginTop: SPACING.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    margin: SPACING.lg,
    width: '95%',
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  closeButton: {
    padding: SPACING.sm,
  },
  selectedTaskInfo: {
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
  },
  selectedTaskTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  selectedTaskLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  imageSection: {
    marginBottom: SPACING.lg,
  },
  imageSectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  imageScrollView: {
    maxHeight: 120,
  },
  imageContainer: {
    position: 'relative',
    marginRight: SPACING.sm,
  },
  previewImage: {
    width: 100,
    height: 80,
    borderRadius: BORDER_RADIUS.sm,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.round,
  },
  addImageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: 80,
  },
  addImageButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 2,
    borderColor: COLORS.governmentBlue,
    borderStyle: 'dashed',
    width: 100,
    height: 35,
    marginBottom: SPACING.xs,
  },
  addImageText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.governmentBlue,
    marginTop: SPACING.xs,
  },
  notesSection: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  notesInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.text.light,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    textAlignVertical: 'top',
    minHeight: 100,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.text.light,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    fontWeight: FONTS.weights.medium,
  },
  submitButton: {
    flex: 1,
    backgroundColor: COLORS.success,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  submitButtonDisabled: {
    backgroundColor: COLORS.text.light,
  },
  submitButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.medium,
  },
  bottomPadding: {
    height: SPACING.xl,
  },
});

export default TaskCompletionScreen;
