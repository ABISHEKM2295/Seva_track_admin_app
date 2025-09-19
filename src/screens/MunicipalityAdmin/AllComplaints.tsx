import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image, 
  ActivityIndicator, 
  Alert, 
  RefreshControl,
  Modal,
  TextInput
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker } from "../../services/firebaseService";

const AllComplaints = () => {
  const { user } = useUser();
  const [filter, setFilter] = useState<string>("all");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [reassignModalVisible, setReassignModalVisible] = useState(false);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [selectedFieldWorker, setSelectedFieldWorker] = useState<string>("");

  useEffect(() => {
    loadIssues();
    loadFieldWorkers();
  }, []);

  const loadIssues = async () => {
    try {
      setLoading(true);
      const issuesData = await firebaseService.getIssues();
      setIssues(issuesData);
    } catch (error) {
      console.error('Error loading issues:', error);
      Alert.alert('Error', 'Failed to load issues');
    } finally {
      setLoading(false);
    }
  };

  const loadFieldWorkers = async () => {
    try {
      const workers = await firebaseService.getFieldWorkers();
      setFieldWorkers(workers);
    } catch (error) {
      console.error('Error loading field workers:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadIssues();
    setRefreshing(false);
  };

  const handleReassignIssue = async () => {
    if (!selectedIssue || !selectedFieldWorker) {
      Alert.alert('Error', 'Please select a field worker');
      return;
    }

    try {
      await firebaseService.assignIssue(selectedIssue.id, selectedFieldWorker);
      Alert.alert('Success', 'Issue reassigned successfully');
      setReassignModalVisible(false);
      setSelectedIssue(null);
      setSelectedFieldWorker("");
      loadIssues();
    } catch (error) {
      console.error('Error reassigning issue:', error);
      Alert.alert('Error', 'Failed to reassign issue');
    }
  };

  const viewIssueDetails = (issue: Issue) => {
    setSelectedIssue(issue);
    setModalVisible(true);
  };

  const openReassignModal = (issue: Issue) => {
    setSelectedIssue(issue);
    setReassignModalVisible(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "#FF9800";
      case "assigned": return "#2196F3";
      case "in_progress": return "#9C27B0";
      case "resolved": return "#4CAF50";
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

  const getDepartmentIcon = (department: string) => {
    switch (department) {
      case "water": return "water";
      case "drainage": return "layers";
      case "electrical": return "flash";
      case "road": return "car";
      default: return "construct";
    }
  };

  const getDepartmentColor = (department: string) => {
    switch (department) {
      case "water": return "#2196F3";
      case "drainage": return "#4CAF50";
      case "electrical": return "#FF9800";
      case "road": return "#F44336";
      default: return "#9C27B0";
    }
  };

  const filteredIssues = filter === "all" 
    ? issues 
    : issues.filter((issue: Issue) => issue.status === filter);

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading issues...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>All Civic Issues</Text>
          <Text style={styles.subtitle}>Municipality-wide Overview</Text>
        </View>

        {/* Filter Buttons */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          {["all", "pending", "assigned", "in_progress", "resolved"].map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterButton,
                filter === status && styles.activeFilterButton
              ]}
              onPress={() => setFilter(status)}
            >
              <Text style={[
                styles.filterText,
                filter === status && styles.activeFilterText
              ]}>
                {status.charAt(0).toUpperCase() + status.slice(1).replace("_", " ")}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Stats Summary */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{issues.length}</Text>
            <Text style={styles.statLabel}>Total Issues</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#FF9800" }]}>
              {issues.filter((c: Issue) => c.status === "pending").length}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#4CAF50" }]}>
              {issues.filter((c: Issue) => c.status === "resolved").length}
            </Text>
            <Text style={styles.statLabel}>Resolved</Text>
          </View>
        </View>

        {/* Issues List */}
        <ScrollView 
          style={styles.complaintsList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {filteredIssues.map((issue: Issue) => (
            <View key={issue.id} style={styles.complaintCard}>
              <View style={styles.complaintHeader}>
                <View style={styles.departmentBadge}>
                  <View style={[styles.departmentIcon, { backgroundColor: getDepartmentColor(issue.department) }]}>
                    <Ionicons name={getDepartmentIcon(issue.department)} size={16} color="#fff" />
                  </View>
                  <Text style={styles.departmentText}>
                    {issue.department.charAt(0).toUpperCase() + issue.department.slice(1)}
                  </Text>
                </View>
                <View style={styles.badges}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
                    <Text style={styles.badgeText}>
                      {issue.status.charAt(0).toUpperCase() + issue.status.slice(1).replace("_", " ")}
                    </Text>
                  </View>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(issue.priority) }]}>
                    <Text style={styles.badgeText}>
                      {issue.priority.charAt(0).toUpperCase() + issue.priority.slice(1)}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.complaintTitle}>{issue.title}</Text>
              <Text style={styles.complaintDescription}>{issue.description}</Text>

              <View style={styles.complaintDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="location" size={14} color="#666" />
                  <Text style={styles.detailText}>{issue.location.address}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="time" size={14} color="#666" />
                  <Text style={styles.detailText}>
                    {new Date(issue.createdAt).toLocaleDateString()} {new Date(issue.createdAt).toLocaleTimeString()}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="person" size={14} color="#666" />
                  <Text style={styles.detailText}>Reported by: {issue.reportedBy.name}</Text>
                </View>
                {issue.assignedTo && (
                  <View style={styles.detailRow}>
                    <Ionicons name="person-circle" size={14} color="#666" />
                    <Text style={styles.detailText}>Assigned to: {typeof issue.assignedTo === 'object' ? issue.assignedTo.workerName : issue.assignedTo}</Text>
                  </View>
                )}
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: "#2196F3" }]}
                  onPress={() => viewIssueDetails(issue)}
                >
                  <Ionicons name="eye" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>View Details</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: "#FF9933" }]}
                  onPress={() => openReassignModal(issue)}
                >
                  <Ionicons name="create" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Reassign</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Issue Details Modal */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Issue Details</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            {selectedIssue && (
              <ScrollView style={styles.modalContent}>
                <Text style={styles.issueTitle}>{selectedIssue.title}</Text>
                <Text style={styles.issueDescription}>{selectedIssue.description}</Text>
                
                <View style={styles.issueInfoSection}>
                  <Text style={styles.sectionTitle}>Issue Information</Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Department:</Text>
                    <Text style={styles.infoValue}>{selectedIssue.department}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Status:</Text>
                    <Text style={[styles.infoValue, { color: getStatusColor(selectedIssue.status) }]}>
                      {selectedIssue.status}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Priority:</Text>
                    <Text style={[styles.infoValue, { color: getPriorityColor(selectedIssue.priority) }]}>
                      {selectedIssue.priority}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Location:</Text>
                    <Text style={styles.infoValue}>{selectedIssue.location.address}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Reported by:</Text>
                    <Text style={styles.infoValue}>{selectedIssue.reportedBy.name}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Phone:</Text>
                    <Text style={styles.infoValue}>{selectedIssue.reportedBy.phone}</Text>
                  </View>
                </View>

                {selectedIssue.images && selectedIssue.images.length > 0 && (
                  <View style={styles.imagesSection}>
                    <Text style={styles.sectionTitle}>Images</Text>
                    <ScrollView horizontal>
                      {selectedIssue.images.map((image, index) => (
                        <Image key={index} source={{ uri: image }} style={styles.issueImage} />
                      ))}
                    </ScrollView>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </Modal>

        {/* Reassign Modal */}
        <Modal
          visible={reassignModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setReassignModalVisible(false)}
        >
          <View style={styles.reassignModalContainer}>
            <View style={styles.reassignModalContent}>
              <Text style={styles.reassignModalTitle}>Reassign Issue</Text>
              
              <Text style={styles.reassignLabel}>Select Field Worker:</Text>
              <ScrollView style={styles.workersList}>
                {fieldWorkers.map((worker) => (
                  <TouchableOpacity
                    key={worker.id}
                    style={[
                      styles.workerItem,
                      selectedFieldWorker === worker.id && styles.selectedWorkerItem
                    ]}
                    onPress={() => setSelectedFieldWorker(worker.id)}
                  >
                    <Text style={styles.workerName}>{worker.name}</Text>
                    <Text style={styles.workerDepartment}>{worker.department}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              <View style={styles.reassignButtons}>
                <TouchableOpacity
                  style={[styles.reassignButton, styles.cancelButton]}
                  onPress={() => setReassignModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reassignButton, styles.confirmButton]}
                  onPress={handleReassignIssue}
                >
                  <Text style={styles.confirmButtonText}>Reassign</Text>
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
    marginBottom: 20,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#fff",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  activeFilterButton: {
    backgroundColor: "#FF9933",
    borderColor: "#FF9933",
  },
  filterText: {
    color: "#666",
    fontSize: 14,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#fff",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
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
    color: "#003366",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
  },
  complaintsList: {
    flex: 1,
  },
  complaintCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  complaintHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  departmentBadge: {
    flexDirection: "row",
    alignItems: "center",
  },
  departmentIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  departmentText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#003366",
  },
  badges: {
    flexDirection: "row",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 5,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "600",
  },
  complaintTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 5,
  },
  complaintDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    lineHeight: 20,
  },
  complaintDetails: {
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
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
    flex: 0.48,
    justifyContent: "center",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 5,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  issueTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 10,
  },
  issueDescription: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 20,
  },
  issueInfoSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    width: 100,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  imagesSection: {
    marginTop: 20,
  },
  issueImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginRight: 10,
  },
  // Reassign modal styles
  reassignModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reassignModalContent: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  reassignModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 20,
    textAlign: 'center',
  },
  reassignLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 10,
  },
  workersList: {
    maxHeight: 300,
    marginBottom: 20,
  },
  workerItem: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDD',
    marginBottom: 10,
  },
  selectedWorkerItem: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
  },
  workerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
  },
  workerDepartment: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  reassignButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reassignButton: {
    flex: 0.48,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AllComplaints;
