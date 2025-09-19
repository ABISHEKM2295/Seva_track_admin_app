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
  TextInput
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from "@react-native-picker/picker";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const WorkAssignmentScreen = () => {
  const { user } = useUser();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<string>('');
  const [assignmentNotes, setAssignmentNotes] = useState('');

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [issuesData, workersData] = await Promise.all([
        firebaseService.getIssues({ department: user?.department }),
        firebaseService.getFieldWorkers(user?.department)
      ]);
      
      setIssues(issuesData);
      setFieldWorkers(workersData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAssignWork = (issue: Issue) => {
    setSelectedIssue(issue);
    setSelectedWorker('');
    setAssignmentNotes('');
    setAssignModalVisible(true);
  };

  const confirmAssignment = async () => {
    if (!selectedIssue || !selectedWorker) {
      Alert.alert('Error', 'Please select a field worker');
      return;
    }

    try {
      await firebaseService.assignIssue(selectedIssue.id, selectedWorker);
      Alert.alert('Success', 'Work assigned successfully');
      setAssignModalVisible(false);
      loadData();
    } catch (error) {
      console.error('Error assigning work:', error);
      Alert.alert('Error', 'Failed to assign work');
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
      case 'pending': return COLORS.warning;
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

  const renderIssueCard = (issue: Issue) => {
    const canAssign = issue.status === 'pending';
    const departmentColor = COLORS.departments[issue.department as keyof typeof COLORS.departments];

    return (
      <View key={issue.id} style={styles.issueCard}>
        <View style={styles.issueHeader}>
          <View style={[styles.departmentBadge, { backgroundColor: departmentColor }]}>
            <Ionicons name={getDepartmentIcon(issue.department) as any} size={20} color={COLORS.text.white} />
          </View>
          <View style={styles.issueInfo}>
            <Text style={styles.issueTitle} numberOfLines={2}>{issue.title}</Text>
            <Text style={styles.issueLocation} numberOfLines={1}>📍 {issue.location.address}</Text>
          </View>
          <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(issue.priority) }]}>
            <Text style={styles.priorityText}>{issue.priority.toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.issueDescription} numberOfLines={3}>{issue.description}</Text>

        <View style={styles.issueFooter}>
          <View style={styles.issueMetadata}>
            <View style={styles.metadataItem}>
              <Ionicons name="person" size={16} color={COLORS.text.secondary} />
              <Text style={styles.metadataText}>{issue.reportedBy.name}</Text>
            </View>
            <View style={styles.metadataItem}>
              <Ionicons name="time" size={16} color={COLORS.text.secondary} />
              <Text style={styles.metadataText}>
                {new Date(issue.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={styles.issueActions}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
              <Text style={styles.statusText}>{issue.status.replace('_', ' ').toUpperCase()}</Text>
            </View>
            
            {canAssign && (
              <TouchableOpacity 
                style={styles.assignButton}
                onPress={() => handleAssignWork(issue)}
              >
                <Ionicons name="person-add" size={16} color={COLORS.text.white} />
                <Text style={styles.assignButtonText}>Assign</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {issue.assignedTo && (
          <View style={styles.assignedWorkerInfo}>
            <Ionicons name="person-circle" size={16} color={COLORS.success} />
            <Text style={styles.assignedWorkerText}>
              Assigned to: {typeof issue.assignedTo === 'object' ? issue.assignedTo.workerName : issue.assignedTo}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderStats = () => {
    const pendingCount = issues.filter(issue => issue.status === 'pending').length;
    const assignedCount = issues.filter(issue => issue.status === 'assigned').length;
    const inProgressCount = issues.filter(issue => issue.status === 'in_progress').length;
    const resolvedCount = issues.filter(issue => issue.status === 'resolved').length;

    return (
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { borderLeftColor: COLORS.warning }]}>
          <Text style={styles.statNumber}>{pendingCount}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: COLORS.info }]}>
          <Text style={styles.statNumber}>{assignedCount}</Text>
          <Text style={styles.statLabel}>Assigned</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: COLORS.primary }]}>
          <Text style={styles.statNumber}>{inProgressCount}</Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: COLORS.success }]}>
          <Text style={styles.statNumber}>{resolvedCount}</Text>
          <Text style={styles.statLabel}>Resolved</Text>
        </View>
      </View>
    );
  };

  const renderAssignmentModal = () => {
    return (
      <Modal
        visible={assignModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign Work</Text>
              <TouchableOpacity 
                onPress={() => setAssignModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={COLORS.text.secondary} />
              </TouchableOpacity>
            </View>

            {selectedIssue && (
              <View style={styles.selectedIssueInfo}>
                <Text style={styles.selectedIssueTitle}>{selectedIssue.title}</Text>
                <Text style={styles.selectedIssueLocation}>{selectedIssue.location.address}</Text>
              </View>
            )}

            <View style={styles.workerSelection}>
              <Text style={styles.inputLabel}>Select Field Worker</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedWorker}
                  onValueChange={(itemValue) => setSelectedWorker(itemValue)}
                  style={styles.picker}
                >
                  <Picker.Item label="Select a worker..." value="" />
                  {fieldWorkers.map((worker) => (
                    <Picker.Item 
                      key={worker.id}
                      label={`${worker.name} (Rating: ${worker.rating}/5)`}
                      value={worker.id}
                    />
                  ))}
                </Picker>
              </View>
            </View>

            <View style={styles.notesSection}>
              <Text style={styles.inputLabel}>Assignment Notes (Optional)</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Add any special instructions..."
                value={assignmentNotes}
                onChangeText={setAssignmentNotes}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setAssignModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={confirmAssignment}
              >
                <Text style={styles.confirmButtonText}>Assign Work</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
        <ActivityIndicator size="large" color={COLORS.governmentBlue} />
        <Text style={styles.loadingText}>Loading assignments...</Text>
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
          <Text style={styles.headerTitle}>🏢 {user?.department?.toUpperCase()} Department</Text>
          <Text style={styles.headerSubtitle}>Work Assignment Portal</Text>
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
          <Text style={styles.sectionTitle}>📋 Issues to Assign</Text>
          <Text style={styles.sectionSubtitle}>
            {issues.filter(issue => issue.status === 'pending').length} pending assignments
          </Text>
        </View>

        {issues.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color={COLORS.text.light} />
            <Text style={styles.emptyStateText}>No issues found</Text>
            <Text style={styles.emptyStateSubtext}>All issues have been processed</Text>
          </View>
        ) : (
          issues.map(renderIssueCard)
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {renderAssignmentModal()}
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
  issueCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  issueHeader: {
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
  issueInfo: {
    flex: 1,
  },
  issueTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  issueLocation: {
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
  issueDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  issueMetadata: {
    flex: 1,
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
  issueActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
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
  assignButton: {
    backgroundColor: COLORS.governmentBlue,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },
  assignButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.medium,
  },
  assignedWorkerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    padding: SPACING.sm,
    backgroundColor: COLORS.success + '20',
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },
  assignedWorkerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    fontWeight: FONTS.weights.medium,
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
    width: '90%',
    maxHeight: '80%',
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
  selectedIssueInfo: {
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
  },
  selectedIssueTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  selectedIssueLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  workerSelection: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  pickerContainer: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.text.light,
  },
  picker: {
    height: 50,
    color: COLORS.text.primary,
  },
  notesSection: {
    marginBottom: SPACING.lg,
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
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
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
  confirmButton: {
    flex: 1,
    backgroundColor: COLORS.governmentBlue,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.medium,
  },
  bottomPadding: {
    height: SPACING.xl,
  },
});

export default WorkAssignmentScreen;
