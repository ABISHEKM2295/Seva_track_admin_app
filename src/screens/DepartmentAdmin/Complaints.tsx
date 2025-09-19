import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, RefreshControl } from "react-native";
import { Picker } from "@react-native-picker/picker";
import Feather from "react-native-vector-icons/Feather";
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker } from "../../services/firebaseService";

const DepartmentComplaints = () => {
  const { user } = useUser();
  const [filter, setFilter] = useState<string>("all");
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load data on component mount
  useEffect(() => {
    loadIssues();
    loadFieldWorkers();
  }, [user?.department]);

  const loadIssues = async () => {
    try {
      setLoading(true);
      // Fast path: Load pending first for quick UI, then load all in background if needed
      const pending = await firebaseService.getIssues({ status: 'pending', department: user?.department });
      setIssues(pending);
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
      case "water": return "#2196F3";
      case "drainage": return "#4CAF50";
      case "electrical": return "#FF9800";
      case "road": return "#F44336";
      default: return "#9C27B0";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "#FF9800";
      case "assigned": return "#2196F3";
      case "in_progress": return "#9C27B0";
      case "review": return "#673AB7";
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
      
      // Update local state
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
      
      // Update local state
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

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>Department Issues</Text>
              <Text style={[styles.subtitle, { color: getDepartmentColor(user?.department || "water") }]}>
                {user?.department ? user.department.charAt(0).toUpperCase() + user.department.slice(1) : "General"} Department
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
                <Feather name="refresh-cw" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.notificationButton}>
                <Feather name="bell" size={20} color="#fff" />
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationText}>3</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Filter Buttons */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          {["all", "pending", "assigned", "in_progress", "review", "resolved"].map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterButton,
                filter === status && { backgroundColor: getDepartmentColor(user?.department || "water") }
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
              {issues.filter(i => i.status === "pending").length}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#2196F3" }]}>
              {issues.filter(i => i.status === "assigned").length}
            </Text>
            <Text style={styles.statLabel}>Assigned</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: "#4CAF50" }]}>
              {issues.filter(i => i.status === "resolved").length}
            </Text>
            <Text style={styles.statLabel}>Resolved</Text>
          </View>
        </View>

        {/* Issues List */}
        <ScrollView 
          style={styles.issuesList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {filteredIssues.map((issue) => (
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
                    <Text style={styles.badgeText}>
                      {issue.priority.charAt(0).toUpperCase() + issue.priority.slice(1)}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.issueDescription} numberOfLines={3}>{issue.description}</Text>

              <View style={styles.issueDetails}>
                <View style={styles.detailRow}>
                  <Feather name="map-pin" size={14} color="#666" />
                  <Text style={styles.detailText} numberOfLines={1}>{issue.location.address}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Feather name="clock" size={14} color="#666" />
                  <Text style={styles.detailText}>
                    {new Date(issue.createdAt).toLocaleDateString('en-IN', { 
                      day: 'numeric', 
                      month: 'short', 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Feather name="user" size={14} color="#666" />
                  <Text style={styles.detailText}>By: {issue.reportedBy.name}</Text>
                </View>
                {issue.assignedTo && (
                  <View style={styles.detailRow}>
                    <Feather name="user-check" size={14} color="#4CAF50" />
                    <Text style={[styles.detailText, { color: "#4CAF50" }]}>Assigned: {typeof issue.assignedTo === 'object' ? issue.assignedTo.workerName : issue.assignedTo}</Text>
                  </View>
                )}
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.viewButton]}
                  onPress={() => openDetailsModal(issue)}
                >
                  <Feather name="eye" size={16} color="#2196F3" />
                  <Text style={[styles.actionButtonText, { color: "#2196F3" }]}>Details</Text>
                </TouchableOpacity>
                {issue.status === "pending" && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.assignButton, { backgroundColor: getDepartmentColor(user?.department || "water") }]}
                    onPress={() => openAssignModal(issue)}
                  >
                    <Feather name="user-plus" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>Assign Worker</Text>
                  </TouchableOpacity>
                )}
                {issue.status === "assigned" && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.startButton]}
                    onPress={() => handleUpdateStatus(issue.id, "in_progress"))
                  >
                    <Feather name="play" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>Start Work</Text>
                  </TouchableOpacity>
                )}
                {issue.status === "resolved" && (
                  <View style={styles.resolvedIndicator}>
                    <Feather name="check-circle" size={16} color="#4CAF50" />
                    <Text style={styles.resolvedText}>Completed</Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Assign Modal */}
        <Modal
          visible={showAssignModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowAssignModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Assign Field Worker</Text>
                <TouchableOpacity onPress={() => setShowAssignModal(false)}>
                  <Feather name="x" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {selectedIssue && (
                <View style={styles.issueInfo}>
                  <Text style={styles.issueInfoTitle}>{selectedIssue.title}</Text>
                  <Text style={styles.issueInfoLocation}>{selectedIssue.location.address}</Text>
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
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, { backgroundColor: getDepartmentColor(user?.department || "water") }]}
                  onPress={handleAssignIssue}
                >
                  <Text style={styles.assignButtonText}>Assign</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Details Modal */}
        <Modal
          visible={showDetailsModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowDetailsModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Issue Details</Text>
                <TouchableOpacity onPress={() => setShowDetailsModal(false)}>
                  <Feather name="x" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {selectedIssue && (
                <ScrollView style={styles.detailsContent}>
                  <Text style={styles.detailsTitle}>{selectedIssue.title}</Text>
                  <Text style={styles.detailsDescription}>{selectedIssue.description}</Text>
                  
                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Location</Text>
                    <Text style={styles.detailsText}>{selectedIssue.location.address}</Text>
                    <Text style={styles.detailsSubText}>
                      Lat: {selectedIssue.location.coordinates.latitude}, 
                      Lng: {selectedIssue.location.coordinates.longitude}
                    </Text>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Reporter Information</Text>
                    <Text style={styles.detailsText}>Name: {selectedIssue.reportedBy.name}</Text>
                    <Text style={styles.detailsText}>Phone: {selectedIssue.reportedBy.phone}</Text>
                    {selectedIssue.reportedBy.email && (
                      <Text style={styles.detailsText}>Email: {selectedIssue.reportedBy.email}</Text>
                    )}
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Issue Status</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedIssue.status) }]}>
                      <Text style={styles.badgeText}>
                        {selectedIssue.status.charAt(0).toUpperCase() + selectedIssue.status.slice(1).replace("_", " ")}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Priority</Text>
                    <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(selectedIssue.priority) }]}>
                      <Text style={styles.badgeText}>
                        {selectedIssue.priority.charAt(0).toUpperCase() + selectedIssue.priority.slice(1)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsSection}>
                    <Text style={styles.detailsSectionTitle}>Timeline</Text>
                    <Text style={styles.detailsText}>Created: {new Date(selectedIssue.createdAt).toLocaleString()}</Text>
                    <Text style={styles.detailsText}>Updated: {new Date(selectedIssue.updatedAt).toLocaleString()}</Text>
                    {selectedIssue.resolvedAt && (
                      <Text style={styles.detailsText}>Resolved: {new Date(selectedIssue.resolvedAt).toLocaleString()}</Text>
                    )}
                  </View>

                  {selectedIssue.assignedTo && (
                    <View style={styles.detailsSection}>
                      <Text style={styles.detailsSectionTitle}>Assignment</Text>
                      <Text style={styles.detailsText}>Assigned to: {typeof selectedIssue.assignedTo === 'object' ? selectedIssue.assignedTo.workerName : selectedIssue.assignedTo}</Text>
                    </View>
                  )}

                  {selectedIssue.completionNotes && (
                    <View style={styles.detailsSection}>
                      <Text style={styles.detailsSectionTitle}>Completion Notes</Text>
                      <Text style={styles.detailsText}>{selectedIssue.completionNotes}</Text>
                    </View>
                  )}
                </ScrollView>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowDetailsModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Close</Text>
                </TouchableOpacity>
                {selectedIssue?.status === "pending" && (
                  <TouchableOpacity 
                    style={[styles.modalButton, { backgroundColor: getDepartmentColor(user?.department || "water") }]}
                    onPress={() => {
                      setShowDetailsModal(false);
                      openAssignModal(selectedIssue);
                    }}
                  >
                    <Text style={styles.assignButtonText}>Assign Worker</Text>
                  </TouchableOpacity>
                )}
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
    fontWeight: "600",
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
    marginHorizontal: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#003366",
  },
  statLabel: {
    fontSize: 10,
    color: "#666",
    marginTop: 5,
  },
  issuesList: {
    flex: 1,
  },
  issueCard: {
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
  },
  issueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  issueTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
    flex: 1,
    marginRight: 10,
  },
  badges: {
    alignItems: "flex-end",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 5,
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
  issueDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    lineHeight: 20,
  },
  issueDetails: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    width: "90%",
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003366",
  },
  issueInfo: {
    backgroundColor: "#f8f9fa",
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  issueInfoTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
  },
  issueInfoLocation: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#003366",
    marginBottom: 10,
  },
  picker: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    marginBottom: 20,
  },
  pickerStyle: {
    height: 50,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalButton: {
    flex: 0.48,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "600",
  },
  assignButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  detailsContent: {
    maxHeight: 400,
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 10,
  },
  detailsDescription: {
    fontSize: 16,
    color: "#666",
    marginBottom: 20,
    lineHeight: 22,
  },
  detailsSection: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  detailsSectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 8,
  },
  detailsText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 4,
  },
  detailsSubText: {
    fontSize: 12,
    color: "#999",
    fontStyle: "italic",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  refreshButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: 8,
    borderRadius: 20,
  },
  notificationButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: 8,
    borderRadius: 20,
    position: "relative",
  },
  notificationBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#FF4444",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  notificationText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  issueTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  issueCategory: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
    marginTop: 2,
  },
  viewButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#2196F3",
  },
  assignButton: {
    flex: 1,
    marginLeft: 8,
  },
  startButton: {
    backgroundColor: "#FF9800",
    flex: 1,
    marginLeft: 8,
  },
  resolvedIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E8",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  resolvedText: {
    color: "#4CAF50",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
});

export default DepartmentComplaints;
