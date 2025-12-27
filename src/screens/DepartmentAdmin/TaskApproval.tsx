import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
  Modal,
  Image
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";
import DigitalSignature from "../../components/DigitalSignature";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const TaskApproval = () => {
  const { user } = useUser();
  const [pendingApprovals, setPendingApprovals] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Issue | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    loadPendingApprovals();
  }, []);

  const loadPendingApprovals = async () => {
    try {
      setLoading(true);
      const issues = await firebaseService.getIssues({
        department: user?.department,
        status: 'review',
      });
      setPendingApprovals(issues);
    } catch (error) {
      console.error('Error loading pending approvals:', error);
      Alert.alert('Error', 'Failed to load pending approvals');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPendingApprovals();
    setRefreshing(false);
  };

  const handleTaskPress = (task: Issue) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleApprovalAction = (action: 'approve' | 'reject') => {
    setApprovalAction(action);
    setShowSignatureModal(true);
  };

  const handleSignatureComplete = async (signature: string) => {
    if (!selectedTask || !approvalAction) return;

    setShowSignatureModal(false);
    setShowTaskModal(false);

    try {
      const newStatus = approvalAction === 'approve' ? 'resolved' : 'assigned';
      
      await firebaseService.updateIssue(selectedTask.id, {
        status: newStatus,
        departmentApproval: {
          action: approvalAction,
          approvedBy: user?.name,
          approvedAt: new Date(),
          signature: signature,
        },
        awaitingMunicipalityApproval: approvalAction === 'approve',
      } as any);

      Alert.alert(
        'Success! ✅',
        `Task has been ${approvalAction}d successfully. ${
          approvalAction === 'approve' 
            ? 'It is now forwarded to Municipality Admin for final approval.' 
            : 'The field worker will be notified.'
        }`,
        [{ text: 'OK', onPress: () => loadPendingApprovals() }]
      );

      setSelectedTask(null);
      setApprovalAction(null);
    } catch (error) {
      console.error('Error processing approval:', error);
      Alert.alert('Error', 'Failed to process approval');
    }
  };

  const getDepartmentIcon = (department: string): any => {
    switch (department) {
      case 'water': return 'water';
      case 'drainage': return 'layers';
      case 'electrical': return 'flash';
      case 'road': return 'car';
      default: return 'construct';
    }
  };

  const getDepartmentColor = (department: string) => {
    switch (department) {
      case 'water': return COLORS.departments.water;
      case 'drainage': return COLORS.departments.drainage;
      case 'electrical': return COLORS.departments.electrical;
      case 'road': return COLORS.departments.road;
      default: return COLORS.departments.others;
    }
  };

  const renderHeader = () => (
    <LinearGradient
      colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
      style={styles.header}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <View style={styles.headerContent}>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>📋 Task Approvals</Text>
          <Text style={styles.headerSubtitle}>
            🇮🇳 {user?.department ? user.department.charAt(0).toUpperCase() + user.department.slice(1) : 'Department'} Admin
          </Text>
        </View>
        
        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
          <Ionicons name="refresh" size={24} color={COLORS.text.white} />
        </TouchableOpacity>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{pendingApprovals.length}</Text>
          <Text style={styles.statLabel}>Pending Approvals</Text>
        </View>
      </View>
    </LinearGradient>
  );

  const renderTaskCard = (task: Issue) => (
    <TouchableOpacity 
      key={task.id} 
      style={styles.taskCard}
      onPress={() => handleTaskPress(task)}
    >
      <View style={styles.taskHeader}>
        <View style={[styles.departmentIcon, { backgroundColor: getDepartmentColor(task.department) }]}>
          <Ionicons name={getDepartmentIcon(task.department)} size={20} color="#fff" />
        </View>
        <View style={styles.taskInfo}>
          <Text style={styles.taskTitle} numberOfLines={2}>{task.title}</Text>
          <Text style={styles.taskLocation} numberOfLines={1}>
            📍 {task.location.address}
          </Text>
        </View>
        <View style={styles.urgentBadge}>
          <Ionicons name="time" size={16} color={COLORS.warning} />
          <Text style={styles.urgentText}>Pending</Text>
        </View>
      </View>
      
      <Text style={styles.taskDescription} numberOfLines={2}>
        {task.description}
      </Text>
      
      <View style={styles.taskFooter}>
        <View style={styles.workerInfo}>
          <Ionicons name="person" size={14} color={COLORS.info} />
          <Text style={styles.workerText}>
            Completed by: {typeof task.assignedTo === 'object' ? task.assignedTo.workerName : task.assignedTo}
          </Text>
        </View>
        <Text style={styles.completedDate}>
          {new Date((task as any).completedAt || task.updatedAt).toLocaleDateString('en-IN')}
        </Text>
      </View>
      
      <View style={styles.actionHint}>
        <Ionicons name="eye" size={16} color={COLORS.primary} />
        <Text style={styles.actionHintText}>Tap to review and approve</Text>
      </View>
    </TouchableOpacity>
  );

  const renderTaskModal = () => (
    <Modal
      visible={showTaskModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowTaskModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          {selectedTask && (
            <>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Task Review & Approval</Text>
                <TouchableOpacity onPress={() => setShowTaskModal(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text.primary} />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalBody}>
                <View style={styles.taskSummary}>
                  <Text style={styles.summaryTitle}>{selectedTask.title}</Text>
                  <Text style={styles.summaryDescription}>{selectedTask.description}</Text>
                  <Text style={styles.summaryLocation}>📍 {selectedTask.location.address}</Text>
                </View>
                
                <View style={styles.workDetails}>
                  <Text style={styles.sectionTitle}>Work Completion Details</Text>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Completed By:</Text>
                    <Text style={styles.detailValue}>{typeof selectedTask.assignedTo === 'object' ? selectedTask.assignedTo.workerName : selectedTask.assignedTo}</Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Materials Used:</Text>
                    <Text style={styles.detailValue}>
                      {(selectedTask as any).materialsUsed || 'Not specified'}
                    </Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Completion Notes:</Text>
                    <Text style={styles.detailValue}>
                      {(selectedTask as any).completionNotes || 'No notes provided'}
                    </Text>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Completed On:</Text>
                    <Text style={styles.detailValue}>
                      {new Date((selectedTask as any).completedAt || selectedTask.updatedAt).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.photosSection}>
                  <Text style={styles.sectionTitle}>Before & After Photos</Text>
                  <Text style={styles.photoNote}>
                    Review the before and after photos to verify work completion
                  </Text>
                  
                  <View style={styles.photoGrid}>
                    <View style={styles.photoColumn}>
                      <Text style={styles.photoColumnTitle}>Before Photos</Text>
                      {(selectedTask as any).beforePhotos && (selectedTask as any).beforePhotos.length > 0 ? (
                        (selectedTask as any).beforePhotos.map((photo: any, index: number) => (
                          <View key={index} style={styles.photoPlaceholder}>
                            <Ionicons name="image" size={24} color={COLORS.text.secondary} />
                            <Text style={styles.photoText}>Before {index + 1}</Text>
                          </View>
                        ))
                      ) : (
                        <View style={styles.photoPlaceholder}>
                          <Ionicons name="image-outline" size={24} color={COLORS.text.light} />
                          <Text style={styles.photoText}>No photos</Text>
                        </View>
                      )}
                    </View>
                    
                    <View style={styles.photoColumn}>
                      <Text style={styles.photoColumnTitle}>After Photos</Text>
                      {(selectedTask as any).afterPhotos && (selectedTask as any).afterPhotos.length > 0 ? (
                        (selectedTask as any).afterPhotos.map((photo: any, index: number) => (
                          <View key={index} style={styles.photoPlaceholder}>
                            <Ionicons name="image" size={24} color={COLORS.success} />
                            <Text style={styles.photoText}>After {index + 1}</Text>
                          </View>
                        ))
                      ) : (
                        <View style={styles.photoPlaceholder}>
                          <Ionicons name="image-outline" size={24} color={COLORS.text.light} />
                          <Text style={styles.photoText}>No photos</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </ScrollView>
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.rejectButton]}
                  onPress={() => handleApprovalAction('reject')}
                >
                  <Ionicons name="close-circle" size={20} color={COLORS.text.white} />
                  <Text style={styles.actionButtonText}>Reject</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.actionButton, styles.approveButton]}
                  onPress={() => handleApprovalAction('approve')}
                >
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.text.white} />
                  <Text style={styles.actionButtonText}>Approve</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color={COLORS.text.primary} />
          <Text style={styles.loadingText}>Loading Pending Approvals...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {pendingApprovals.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-done-circle" size={64} color={COLORS.success} />
            <Text style={styles.emptyText}>All Caught Up! ✅</Text>
            <Text style={styles.emptySubtext}>
              No pending task approvals at the moment
            </Text>
          </View>
        ) : (
          pendingApprovals.map(renderTaskCard)
        )}
      </ScrollView>
      
      {renderTaskModal()}
      
      {/* Digital Signature Modal */}
      <DigitalSignature
        visible={showSignatureModal}
        onClose={() => setShowSignatureModal(false)}
        onSignatureComplete={handleSignatureComplete}
        title={`${approvalAction === 'approve' ? 'Approve' : 'Reject'} Task - Digital Signature Required`}
        signerName={user?.name || 'Department Admin'}
        signerRole="Department Administrator"
        department={user?.department}
      />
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
  },
  loadingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.text.primary,
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.medium,
    marginTop: SPACING.md,
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  header: {
    paddingTop: 50,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
  },
  headerSubtitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    opacity: 0.9,
    marginTop: 4,
  },
  refreshButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.round,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  statsContainer: {
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
  },
  statLabel: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    opacity: 0.9,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  taskCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    ...SHADOWS.medium,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  departmentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  taskInfo: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  taskTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  taskLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  urgentText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.warning,
    fontWeight: FONTS.weights.medium,
    marginLeft: 4,
  },
  taskDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  workerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  workerText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.info,
    marginLeft: 4,
    fontWeight: FONTS.weights.medium,
  },
  completedDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  actionHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary + '10',
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  actionHintText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    marginLeft: 4,
    fontWeight: FONTS.weights.medium,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.secondary,
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    width: '95%',
    maxHeight: '90%',
    ...SHADOWS.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.light,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  modalBody: {
    maxHeight: 400,
  },
  taskSummary: {
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  summaryTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  summaryDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
    lineHeight: 20,
  },
  summaryLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.info,
  },
  workDetails: {
    padding: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  detailItem: {
    marginBottom: SPACING.sm,
  },
  detailLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.secondary,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 20,
  },
  photosSection: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  photoNote: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.md,
    fontStyle: 'italic',
  },
  photoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  photoColumn: {
    flex: 1,
    marginHorizontal: SPACING.xs,
  },
  photoColumnTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  photoPlaceholder: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.text.light,
    borderStyle: 'dashed',
  },
  photoText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 4,
  },
  modalActions: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.xs,
  },
  rejectButton: {
    backgroundColor: COLORS.danger,
  },
  approveButton: {
    backgroundColor: COLORS.success,
  },
  actionButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    marginLeft: SPACING.xs,
  },
});

export default TaskApproval;
