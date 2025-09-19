import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Modal, 
  TextInput, 
  Alert, 
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Image
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const EnhancedDepartmentComplaints = () => {
  const { user } = useUser();
  const [filter, setFilter] = useState<string>("all");
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadIssues();
    loadFieldWorkers();
  }, [user?.department]);

  const loadIssues = async () => {
    try {
      setLoading(true);
      const fetchedIssues = await firebaseService.getIssues({
        department: user?.department,
      });
      setIssues(fetchedIssues);
    } catch (error) {
      console.error('Error loading issues:', error);
      Alert.alert('Error', 'Failed to load issues');
    } finally {
      setLoading(false);
    }
  };

  const loadFieldWorkers = async () => {
    try {
      const workers = await firebaseService.getFieldWorkers(user?.department);
      setFieldWorkers(workers);
    } catch (error) {
      console.error('Error loading field workers:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadIssues();
    await loadFieldWorkers();
    setRefreshing(false);
  };

  const getDepartmentColor = (department: string) => {
    switch (department) {
      case "water": return COLORS.departments.water;
      case "drainage": return COLORS.departments.drainage;
      case "electrical": return COLORS.departments.electrical;
      case "road": return COLORS.departments.road;
      default: return COLORS.departments.others;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return COLORS.warning;
      case "assigned": return COLORS.info;
      case "in_progress": return COLORS.primary;
      case "review": return COLORS.secondary;
      case "resolved": return COLORS.success;
      default: return COLORS.text.secondary;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return COLORS.danger;
      case "medium": return COLORS.warning;
      case "low": return COLORS.success;
      default: return COLORS.text.secondary;
    }
  };

  const filteredIssues = filter === "all" 
    ? issues 
    : issues.filter(issue => issue.status === filter);

  const handleAssignIssue = async () => {
    if (!selectedWorker || !selectedIssue) {
      Alert.alert("Error", "Please select a field worker");
      return;
    }

    try {
      const worker = fieldWorkers.find(w => w.id === selectedWorker);
      if (!worker) return;

      await firebaseService.assignIssue(selectedIssue.id, selectedWorker);
      
      const updatedIssues = issues.map(issue => 
        issue.id === selectedIssue.id 
          ? { ...issue, status: "assigned" as const, assignedTo: { workerId: selectedWorker, workerName: worker.name }, fieldWorkerId: selectedWorker }
          : issue
      );

      setIssues(updatedIssues);
      setShowAssignModal(false);
      setSelectedIssue(null);
      setSelectedWorker("");
      Alert.alert("Success", `Issue assigned to ${worker.name}`);
    } catch (error) {
      console.error('Error assigning issue:', error);
      Alert.alert("Error", "Failed to assign issue");
    }
  };

  const openAssignModal = (issue: Issue) => {
    setSelectedIssue(issue);
    setShowAssignModal(true);
  };

  const openDetailsModal = (issue: Issue) => {
    setSelectedIssue(issue);
    setShowDetailsModal(true);
  };

  const handleUpdateStatus = async (issueId: string, newStatus: string) => {
    try {
      await firebaseService.updateIssue(issueId, { status: newStatus as any });
      
      const updatedIssues = issues.map(issue => 
        issue.id === issueId 
          ? { ...issue, status: newStatus as any }
          : issue
      );
      
      setIssues(updatedIssues);
      Alert.alert("Success", "Issue status updated");
    } catch (error) {
      console.error('Error updating issue status:', error);
      Alert.alert("Error", "Failed to update issue status");
    }
  };

  const handleApproveTask = async (issue: Issue) => {
    Alert.alert(
      "Approve Task Completion",
      `Are you sure you want to approve the completion of "${issue.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          style: "default",
          onPress: async () => {
            try {
              await firebaseService.approveTaskCompletion(issue.id, user?.id || '');
              const updatedIssues = issues.map(i => 
                i.id === issue.id 
                  ? { ...i, status: 'resolved' as const }
                  : i
              );
              setIssues(updatedIssues);
              Alert.alert("Success", "Task completion approved successfully");
            } catch (error) {
              console.error('Error approving task:', error);
              Alert.alert("Error", "Failed to approve task completion");
            }
          }
        }
      ]
    );
  };

  const handleRejectTask = async (issue: Issue) => {
    Alert.alert(
      "Reject Task Completion",
      `Are you sure you want to reject the completion of "${issue.title}"? The task will be reassigned to the field worker.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            try {
              await firebaseService.rejectTaskCompletion(issue.id, user?.id || '', 'Task completion rejected by department admin');
              const updatedIssues = issues.map(i => 
                i.id === issue.id 
                  ? { ...i, status: 'assigned' as const }
                  : i
              );
              setIssues(updatedIssues);
              Alert.alert("Success", "Task completion rejected and reassigned to worker");
            } catch (error) {
              console.error('Error rejecting task:', error);
              Alert.alert("Error", "Failed to reject task completion");
            }
          }
        }
      ]
    );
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
          <Text style={styles.headerTitle}>🚨 Department Issues</Text>
          <Text style={styles.headerSubtitle}>
            🇮🇳 {user?.department ? user.department.charAt(0).toUpperCase() + user.department.slice(1) : 'Department'} Department
          </Text>
        </View>
        
        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
          <Ionicons name="refresh" size={24} color={COLORS.text.white} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );

  const renderFilters = () => (
    <View style={styles.filtersContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {["all", "pending", "assigned", "in_progress", "review", "resolved"].map((filterOption) => (
          <TouchableOpacity
            key={filterOption}
            style={[
              styles.filterChip,
              filter === filterOption && styles.activeFilterChip
            ]}
            onPress={() => setFilter(filterOption)}
          >
            <Text style={[
              styles.filterText,
              filter === filterOption && styles.activeFilterText
            ]}>
              {filterOption === "all" ? "All" : filterOption.charAt(0).toUpperCase() + filterOption.slice(1).replace("_", " ")}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderIssueCard = (issue: Issue) => (
    <View key={issue.id} style={[styles.issueCard, { borderLeftColor: getDepartmentColor(issue.department) }]}>
      <View style={styles.issueHeader}>
        <View style={styles.issueTitleContainer}>
          <Text style={styles.issueTitle}>{issue.title}</Text>
          <Text style={styles.issueCategory}>{issue.category}</Text>
        </View>
        <View style={styles.badges}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
            <Text style={styles.badgeText}>
              {issue.status.charAt(0).toUpperCase() + issue.status.slice(1).replace("_", " ")}
            </Text>
          </View>
          <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(issue.priority) }]}>
            <Text style={styles.badgeText}>{issue.priority.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.issueDescription} numberOfLines={2}>
        {issue.description}
      </Text>

      <View style={styles.issueFooter}>
        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={14} color={COLORS.text.secondary} />
          <Text style={styles.locationText} numberOfLines={1}>
            {issue.location.address}
          </Text>
        </View>
        <Text style={styles.dateText}>
          {new Date(issue.createdAt).toLocaleDateString('en-IN')}
        </Text>
      </View>

      {issue.assignedTo && (
        <View style={styles.assignedContainer}>
          <Ionicons name="person-outline" size={14} color={COLORS.info} />
          <Text style={styles.assignedText}>Assigned to: {typeof issue.assignedTo === 'object' ? issue.assignedTo.workerName : issue.assignedTo}</Text>
        </View>
      )}

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.detailsButton]}
          onPress={() => openDetailsModal(issue)}
        >
          <Ionicons name="eye-outline" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Details</Text>
        </TouchableOpacity>

        {issue.status === "pending" && (
          <TouchableOpacity
            style={[styles.actionButton, styles.assignButton, { backgroundColor: getDepartmentColor(user?.department || "water") }]}
            onPress={() => openAssignModal(issue)}
          >
            <Ionicons name="person-add-outline" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>Assign Worker</Text>
          </TouchableOpacity>
        )}

        {issue.status === "assigned" && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.startButton]}
            onPress={() => handleUpdateStatus(issue.id, "in_progress")}
          >
            <Ionicons name="play-outline" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>Start Work</Text>
          </TouchableOpacity>
        )}

        {issue.status === "review" && (
          <>
            <TouchableOpacity
              style={[styles.actionButton, styles.approveButton]}
              onPress={() => handleApproveTask(issue)}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.rejectButton]}
              onPress={() => handleRejectTask(issue)}
            >
              <Ionicons name="close-circle-outline" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>Reject</Text>
            </TouchableOpacity>
          </>
        )}

        {issue.status === "resolved" && (
          <View style={styles.resolvedIndicator}>
            <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.success} />
            <Text style={styles.resolvedText}>Completed</Text>
          </View>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color={COLORS.text.white} />
          <Text style={styles.loadingText}>Loading Issues...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      <View style={styles.content}>
        {renderFilters()}
        
        <ScrollView 
          style={styles.issuesList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {filteredIssues.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color={COLORS.text.secondary} />
              <Text style={styles.emptyText}>No issues found</Text>
              <Text style={styles.emptySubtext}>
                {filter === "all" ? "No issues in your department yet" : `No ${filter.replace("_", " ")} issues`}
              </Text>
            </View>
          ) : (
            filteredIssues.map(renderIssueCard)
          )}
        </ScrollView>
      </View>

      {/* Assign Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showAssignModal}
        onRequestClose={() => setShowAssignModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Assign Issue to Field Worker</Text>
            
            {selectedIssue && (
              <View style={styles.issueInfo}>
                <Text style={styles.issueInfoTitle}>{selectedIssue.title}</Text>
                <Text style={styles.issueInfoDescription}>{selectedIssue.description}</Text>
              </View>
            )}

            <Text style={styles.pickerLabel}>Select Field Worker:</Text>
            <View style={styles.picker}>
              <Picker
                selectedValue={selectedWorker}
                onValueChange={(itemValue) => setSelectedWorker(itemValue)}
                style={styles.pickerStyle}
              >
                <Picker.Item label="Select a field worker..." value="" />
                {fieldWorkers.map((worker) => (
                  <Picker.Item 
                    key={worker.id}
                    label={`${worker.name} (${worker.assignedIssues.length} active issues)`}
                    value={worker.id}
                  />
                ))}
              </Picker>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAssignModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.assignModalButton]}
                onPress={handleAssignIssue}
              >
                <Text style={styles.modalButtonText}>Assign</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showDetailsModal}
        onRequestClose={() => setShowDetailsModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Issue Details</Text>
              <TouchableOpacity onPress={() => setShowDetailsModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text.primary} />
              </TouchableOpacity>
            </View>
            
            {selectedIssue && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Title</Text>
                  <Text style={styles.detailValue}>{selectedIssue.title}</Text>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailValue}>{selectedIssue.description}</Text>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Location</Text>
                  <Text style={styles.detailValue}>{selectedIssue.location.address}</Text>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Reported By</Text>
                  <Text style={styles.detailValue}>
                    {selectedIssue.reportedBy.name} - {selectedIssue.reportedBy.phone}
                  </Text>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedIssue.status) }]}>
                    <Text style={styles.badgeText}>
                      {selectedIssue.status.charAt(0).toUpperCase() + selectedIssue.status.slice(1).replace("_", " ")}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Priority</Text>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(selectedIssue.priority) }]}>
                    <Text style={styles.badgeText}>{selectedIssue.priority.toUpperCase()}</Text>
                  </View>
                </View>
                
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Created</Text>
                  <Text style={styles.detailValue}>
                    {new Date(selectedIssue.createdAt).toLocaleString('en-IN')}
                  </Text>
                </View>
                
                {selectedIssue.assignedTo && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Assigned To</Text>
                    <Text style={styles.detailValue}>{typeof selectedIssue.assignedTo === 'object' ? selectedIssue.assignedTo.workerName : selectedIssue.assignedTo}</Text>
                  </View>
                )}

                {selectedIssue.completedBy && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Completed By</Text>
                    <Text style={styles.detailValue}>
                      {selectedIssue.completedBy.workerName} (ID: {selectedIssue.completedBy.workerId})
                    </Text>
                  </View>
                )}

                {selectedIssue.materialsUsed && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Materials Used</Text>
                    <Text style={styles.detailValue}>{selectedIssue.materialsUsed}</Text>
                  </View>
                )}

                {selectedIssue.completionNotes && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Completion Notes</Text>
                    <Text style={styles.detailValue}>{selectedIssue.completionNotes}</Text>
                  </View>
                )}

                {selectedIssue.beforePhotos && selectedIssue.beforePhotos.length > 0 && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Before Photos ({selectedIssue.beforePhotos.length})</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {selectedIssue.beforePhotos.map((photo, index) => (
                        <Image key={index} source={{ uri: photo }} style={styles.evidenceImage} />
                      ))}
                    </ScrollView>
                  </View>
                )}

                {selectedIssue.afterPhotos && selectedIssue.afterPhotos.length > 0 && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>After Photos ({selectedIssue.afterPhotos.length})</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {selectedIssue.afterPhotos.map((photo, index) => (
                        <Image key={index} source={{ uri: photo.url }} style={styles.evidenceImage} />
                      ))}
                    </ScrollView>
                  </View>
                )}

                {selectedIssue.signatureUrl && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Digital Signature</Text>
                    <Text style={styles.detailValue}>✅ Signature captured and verified</Text>
                  </View>
                )}

                {selectedIssue.fingerprintUrl && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Fingerprint Authentication</Text>
                    <Text style={styles.detailValue}>✅ Biometric authentication completed</Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
    color: COLORS.text.white,
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.medium,
    marginTop: SPACING.md,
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
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  filtersContainer: {
    marginBottom: SPACING.md,
  },
  filterChip: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.text.light,
  },
  activeFilterChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: FONTS.weights.medium,
  },
  activeFilterText: {
    color: COLORS.text.white,
  },
  issuesList: {
    flex: 1,
  },
  issueCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    ...SHADOWS.medium,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  issueTitleContainer: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  issueTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  issueCategory: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  badges: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: 4,
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  badgeText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  issueDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginLeft: 4,
    flex: 1,
  },
  dateText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
  assignedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.info + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.sm,
  },
  assignedText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.info,
    marginLeft: 4,
    fontWeight: FONTS.weights.medium,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    flex: 1,
    marginHorizontal: 2,
  },
  detailsButton: {
    backgroundColor: COLORS.info,
  },
  assignButton: {
    backgroundColor: COLORS.primary,
  },
  startButton: {
    backgroundColor: COLORS.success,
  },
  approveButton: {
    backgroundColor: COLORS.success,
  },
  rejectButton: {
    backgroundColor: COLORS.danger,
  },
  actionButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    marginLeft: 4,
  },
  resolvedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  resolvedText: {
    color: COLORS.success,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    marginLeft: 4,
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
    padding: SPACING.lg,
    width: '90%',
    maxHeight: '80%',
    ...SHADOWS.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  modalBody: {
    maxHeight: 400,
  },
  issueInfo: {
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  issueInfoTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  issueInfoDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  pickerLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  picker: {
    borderWidth: 1,
    borderColor: COLORS.text.light,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
  },
  pickerStyle: {
    height: 50,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    marginHorizontal: SPACING.xs,
  },
  cancelButton: {
    backgroundColor: COLORS.text.secondary,
  },
  assignModalButton: {
    backgroundColor: COLORS.primary,
  },
  modalButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
  },
  detailSection: {
    marginBottom: SPACING.md,
  },
  detailLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  detailValue: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 22,
  },
  evidenceImage: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.background,
  },
});

export default EnhancedDepartmentComplaints;
