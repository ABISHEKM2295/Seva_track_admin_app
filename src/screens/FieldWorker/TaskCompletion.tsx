import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from "../../components/GradientBackground";
import PhotoUploadFixed from "../../components/PhotoUploadFixed";
import SimplePhotoUpload from "../../components/SimplePhotoUpload";
import ProductionPhotoUpload from "../../components/ProductionPhotoUpload";
import FinalPhotoUpload from "../../components/FinalPhotoUpload";
import DigitalSignature from "../../components/DigitalSignature";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";
import { imageUploadService } from "../../services/imageUploadService";
import { workingImageUpload } from "../../services/workingImageUpload";

const TaskCompletion = ({ route, navigation }: any) => {
  const { user } = useUser();
  const [assignedTasks, setAssignedTasks] = useState<Issue[]>([]);
  const [selectedTask, setSelectedTask] = useState<Issue | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<string[]>([]);
  const [materialsUsed, setMaterialsUsed] = useState<string>("");
  const [workStarted, setWorkStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [fieldWorkerSignature, setFieldWorkerSignature] = useState<string>("");

  useEffect(() => {
    loadAssignedTasks();
  }, []);

  const loadAssignedTasks = async () => {
    try {
      setLoading(true);
      // Load all issues and filter like Dashboard
      const allIssuesFromService = await firebaseService.getIssues();
      
      // Filter for assigned and in-progress tasks in worker's department
      const relevantIssues = allIssuesFromService.filter((issue: Issue) => {
        const isRelevantStatus = issue.status === 'assigned' || issue.status === 'in_progress';
        const matchesDepartment = issue.department === user?.department;
        
        console.log(`🔍 TaskCompletion - Issue ${issue.id}: dept="${issue.department}", status="${issue.status}"`);
        console.log(`🔍 TaskCompletion - User dept: "${user?.department}"`);
        
        return isRelevantStatus && matchesDepartment;
      });
      
      const allIssues = relevantIssues;
      setAssignedTasks(allIssues);
      
      // If there's a task ID from navigation, select it
      if (route?.params?.taskId) {
        const task = allIssues.find((t: Issue) => t.id === route.params.taskId);
        if (task) setSelectedTask(task);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
      Alert.alert('Error', 'Failed to load assigned tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskCompletion = async () => {
    if (!selectedTask) {
      Alert.alert('Error', 'Please select a task to complete');
      return;
    }

    if (!completionNotes.trim()) {
      Alert.alert('Error', 'Please add completion notes');
      return;
    }

    if (!workStarted) {
      Alert.alert('Error', 'Please start the work first by taking before photos');
      return;
    }

    if (afterPhotos.length === 0) {
      Alert.alert('Error', 'Please add at least one after completion photo');
      return;
    }

    if (!materialsUsed.trim()) {
      Alert.alert('Error', 'Please specify materials and components used');
      return;
    }

    // Show digital signature modal
    setShowSignatureModal(true);
  };

  const handleSignatureComplete = async (signature: string) => {
    setFieldWorkerSignature(signature);
    setShowSignatureModal(false);

    try {
      setSubmitting(true);
      
      console.log('📝 Submitting task completion with data:', {
        taskId: selectedTask!.id,
        beforePhotosCount: beforePhotos.length,
        afterPhotosCount: afterPhotos.length,
        hasSignature: !!signature,
        hasNotes: !!completionNotes.trim(),
        hasMaterials: !!materialsUsed.trim(),
      });
      
      // Update the issue with all completion data and admin visibility
      const updateData = {
        status: 'review', // Move to review status for admin approval
        completionNotes: completionNotes.trim(),
        materialsUsed: materialsUsed.trim(),
        beforePhotos: beforePhotos,
        afterPhotos: afterPhotos,
        completionImages: afterPhotos, // For admin dashboard compatibility
        fieldWorkerSignature: signature,
        completedAt: new Date(),
        awaitingDepartmentApproval: true,
        fieldWorkerName: user?.name,
        fieldWorkerDepartment: user?.department,
        // Admin visibility flags
        visible_to_department_admin: true,
        visible_to_municipality_admin: true,
        has_completion_photos: afterPhotos.length > 0,
        has_before_photos: beforePhotos.length > 0,
        total_photos: beforePhotos.length + afterPhotos.length,
        admin_notification_sent: false, // For future notification system
      };
      
      await firebaseService.updateIssue(selectedTask!.id, updateData as any);
      
      console.log('✅ Task completion submitted successfully');

      Alert.alert(
        'Task Submitted Successfully! ✅',
        `Your work has been submitted with:\n• ${beforePhotos.length} before photos\n• ${afterPhotos.length} after photos\n• Digital signature\n• Work completion notes\n\nIt is now pending approval from your Department Admin.`,
        [
          {
            text: 'OK',
            onPress: () => {
              setSelectedTask(null);
              setCompletionNotes('');
              setBeforePhotos([]);
              setAfterPhotos([]);
              setMaterialsUsed('');
              setWorkStarted(false);
              setFieldWorkerSignature('');
              loadAssignedTasks();
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error completing task:', error);
      Alert.alert('Error', 'Failed to complete task. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#FF4757';
      case 'medium': return '#FFA726';
      case 'low': return '#66BB6A';
      default: return '#757575';
    }
  };

  const getDepartmentIcon = (department: string) => {
    switch (department) {
      case 'water': return 'water';
      case 'drainage': return 'git-network';
      case 'electrical': return 'flash';
      case 'road': return 'car';
      default: return 'construct';
    }
  };

  const getDepartmentMaterials = (department: string) => {
    switch (department) {
      case 'water':
        return 'e.g., PVC pipes (2m), pipe joints (4 units), sealant (1 tube), water meter parts...';
      case 'drainage':
        return 'e.g., Concrete blocks (10 units), drainage pipes (3m), manhole cover (1 unit), cement (2 bags)...';
      case 'electrical':
        return 'e.g., Electrical cables (50m), LED bulbs (5 units), circuit breakers (2 units), conduit pipes...';
      case 'road':
        return 'e.g., Asphalt (2 tons), road signs (3 units), paint (5 liters), concrete mix (1 bag)...';
      default:
        return 'List all materials and components used for this repair work...';
    }
  };

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading assigned tasks...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Task Completion</Text>
          <Text style={styles.subtitle}>
            Complete and submit your assigned tasks
          </Text>
        </View>

        {!selectedTask ? (
          <View style={styles.tasksList}>
            <Text style={styles.sectionTitle}>
              Your Assigned Tasks ({assignedTasks.length})
            </Text>
            
            {assignedTasks.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-circle" size={64} color="#66BB6A" />
                <Text style={styles.emptyTitle}>All Caught Up!</Text>
                <Text style={styles.emptySubtitle}>
                  You have no pending tasks to complete
                </Text>
              </View>
            ) : (
              assignedTasks.map((task) => (
                <TouchableOpacity
                  key={task.id}
                  style={styles.taskCard}
                  onPress={() => setSelectedTask(task)}
                >
                  <View style={styles.taskHeader}>
                    <View style={styles.taskInfo}>
                      <Ionicons
                        name={getDepartmentIcon(task.department)}
                        size={24}
                        color="#007AFF"
                      />
                      <View style={styles.taskDetails}>
                        <Text style={styles.taskTitle} numberOfLines={2}>
                          {task.title}
                        </Text>
                        <Text style={styles.taskLocation} numberOfLines={1}>
                          📍 {task.location.address}
                        </Text>
                      </View>
                    </View>
                    <View style={[
                      styles.priorityBadge,
                      { backgroundColor: getPriorityColor(task.priority) }
                    ]}>
                      <Text style={styles.priorityText}>
                        {task.priority.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={styles.taskDescription} numberOfLines={3}>
                    {task.description}
                  </Text>
                  
                  <View style={styles.taskFooter}>
                    <Text style={styles.taskDate}>
                      Assigned: {new Date(task.updatedAt).toLocaleDateString()}
                    </Text>
                    <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        ) : (
          <View style={styles.completionForm}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setSelectedTask(null)}
            >
              <Ionicons name="arrow-back" size={24} color="#007AFF" />
              <Text style={styles.backButtonText}>Back to Tasks</Text>
            </TouchableOpacity>

            <View style={styles.selectedTaskCard}>
              <View style={styles.taskHeader}>
                <Ionicons
                  name={getDepartmentIcon(selectedTask.department)}
                  size={28}
                  color="#007AFF"
                />
                <View style={styles.taskDetails}>
                  <Text style={styles.selectedTaskTitle}>
                    {selectedTask.title}
                  </Text>
                  <Text style={styles.taskLocation}>
                    📍 {selectedTask.location.address}
                  </Text>
                </View>
              </View>
              
              <Text style={styles.taskDescription}>
                {selectedTask.description}
              </Text>
            </View>

            {!workStarted ? (
              <View style={styles.startWorkSection}>
                <Text style={styles.sectionTitle}>🚀 Start Work</Text>
                <Text style={styles.sectionDescription}>
                  Take before photos to document the current condition before starting work
                </Text>
                
                <FinalPhotoUpload
                  title="Before Work Photos * (Required to Start)"
                  uploadType="before"
                  taskId={selectedTask.id}
                  userInfo={{
                    name: user?.name || 'Field Worker',
                    department: user?.department || 'Unknown',
                    id: user?.id || 'unknown'
                  }}
                  onPhotosSelected={async (photos: string[]) => {
                    console.log('📸 Before photos selected:', photos.length);
                    setBeforePhotos(photos);
                    if (photos.length > 0) {
                      Alert.alert(
                        'Work Started! 🚀',
                        'Before photos captured and uploaded successfully. You can now proceed with the work.',
                        [
                          {
                            text: 'Continue',
                            onPress: async () => {
                              setWorkStarted(true);
                              // Update task status to in_progress and save before photos
                              try {
                                await firebaseService.updateIssue(selectedTask.id, { 
                                  status: 'in_progress',
                                  beforePhotos: photos,
                                  workStartedAt: new Date(),
                                  visible_to_department_admin: true,
                                  visible_to_municipality_admin: true,
                                } as any);
                                console.log('✅ Task updated with before photos - visible to admins');
                              } catch (error) {
                                console.error('❌ Error updating task with before photos:', error);
                              }
                            },
                          },
                        ]
                      );
                    } else {
                      setWorkStarted(false);
                    }
                  }}
                  maxPhotos={3}
                  existingPhotos={beforePhotos}
                />
              </View>
            ) : (
              <View style={styles.workInProgressSection}>
                <Text style={styles.sectionTitle}>🔧 Work in Progress</Text>
                
                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Materials & Components Used *</Text>
                  <TextInput
                    style={styles.materialsInput}
                    placeholder={getDepartmentMaterials(selectedTask.department)}
                    placeholderTextColor="#999"
                    multiline
                    numberOfLines={3}
                    value={materialsUsed}
                    onChangeText={setMaterialsUsed}
                    textAlignVertical="top"
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Work Completion Notes *</Text>
                  <TextInput
                    style={styles.notesInput}
                    placeholder="Describe the work completed, any challenges faced, and final observations..."
                    placeholderTextColor="#999"
                    multiline
                    numberOfLines={4}
                    value={completionNotes}
                    onChangeText={setCompletionNotes}
                    textAlignVertical="top"
                  />
                </View>

                <FinalPhotoUpload
                  title="After Completion Photos *"
                  uploadType="completion"
                  taskId={selectedTask.id}
                  userInfo={{
                    name: user?.name || 'Field Worker',
                    department: user?.department || 'Unknown',
                    id: user?.id || 'unknown'
                  }}
                  onPhotosSelected={(photos: string[]) => {
                    console.log('📸 After photos selected:', photos.length);
                    setAfterPhotos(photos);
                  }}
                  maxPhotos={5}
                  existingPhotos={afterPhotos}
                />
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.submitButton,
                submitting && styles.submitButtonDisabled
              ]}
              onPress={handleTaskCompletion}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Ionicons name="create" size={24} color="#FFF" />
                  <Text style={styles.submitButtonText}>Sign & Submit Task</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Digital Signature Modal */}
            <DigitalSignature
              visible={showSignatureModal}
              onClose={() => setShowSignatureModal(false)}
              onSignatureComplete={handleSignatureComplete}
              title="Complete Task - Digital Signature Required"
              signerName={user?.name || 'Field Worker'}
              signerRole="Government Field Worker"
              department={user?.department}
            />
          </View>
        )}
      </ScrollView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 16,
  },
  tasksList: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#003366',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  taskCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  taskInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  taskDetails: {
    flex: 1,
    marginLeft: 12,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 4,
  },
  selectedTaskTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 4,
  },
  taskLocation: {
    fontSize: 14,
    color: '#666',
  },
  taskDescription: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 12,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskDate: {
    fontSize: 12,
    color: '#999',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
  },
  completionForm: {
    flex: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 8,
  },
  selectedTaskCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formSection: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 8,
  },
  notesInput: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#DDD',
    minHeight: 100,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  submitButtonDisabled: {
    backgroundColor: '#CCC',
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  startWorkSection: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  workInProgressSection: {
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#9C27B0',
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  materialsInput: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#DDD',
    minHeight: 80,
  },
});

export default TaskCompletion;
