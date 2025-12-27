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
  Modal,
  TextInput,
  FlatList,
  StatusBar
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker, Department } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const FieldWorkerManagement = () => {
  const { user } = useUser();
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<FieldWorker | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [availableIssues, setAvailableIssues] = useState<Issue[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading Field Worker Management data...');
      
      const [issuesData, reportsData] = await Promise.all([
        firebaseService.getIssues(),
        firebaseService.getReports()
      ]);
      
      console.log(`📊 Loaded ${issuesData.length} issues and ${reportsData.length} reports`);
      
      // Filter issues for current department admin's department
      const departmentIssues = issuesData.filter(issue => 
        issue.department.toLowerCase() === (user?.department || '').toLowerCase()
      );
      
      // Create field workers for this department
      const workerIds = new Set<string>();
      departmentIssues.forEach(issue => {
        if (issue.assignedTo && typeof issue.assignedTo === 'string') {
          workerIds.add(issue.assignedTo);
        }
      });
      
      const mockFieldWorkers: FieldWorker[] = [];
      Array.from(workerIds).forEach((workerId, index) => {
        mockFieldWorkers.push({
          id: workerId,
          name: `${user?.department || 'Department'} Worker ${index + 1}`,
          phone: `+91 98765${43210 + index}`,
          email: `${workerId}@municipality.gov.in`,
          department: (user?.department || 'road') as Department,
          municipality: 'Jharkhand Municipality',
          assignedIssues: departmentIssues.filter(i => i.assignedTo === workerId).map(i => i.id),
          completedIssues: departmentIssues.filter(i => i.assignedTo === workerId && i.status === 'resolved').map(i => i.id),
          rating: 4.2 + (index * 0.2),
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      });
      
      // Add default workers if none found
      if (mockFieldWorkers.length === 0) {
        for (let i = 1; i <= 3; i++) {
          mockFieldWorkers.push({
            id: `${user?.department}_worker_${i}`,
            name: `${user?.department || 'Department'} Worker ${i}`,
            phone: `+91 98765${43210 + i}`,
            email: `worker${i}@${user?.department || 'dept'}.municipality.gov.in`,
            department: (user?.department || 'road') as Department,
            municipality: 'Jharkhand Municipality',
            assignedIssues: [],
            completedIssues: [],
            rating: 4.0 + (i * 0.3),
            isActive: i <= 2,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }
      }
      
      setFieldWorkers(mockFieldWorkers);
      setIssues(departmentIssues);
      
      console.log(`👥 Created ${mockFieldWorkers.length} field workers for ${user?.department} department`);
    } catch (error) {
      console.error('❌ Error loading field worker data:', error);
      Alert.alert('Error', 'Failed to load field worker data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleWorkerPress = (worker: FieldWorker) => {
    setSelectedWorker(worker);
    setModalVisible(true);
  };

  const handleAssignTask = (worker: FieldWorker) => {
    const unassignedIssues = issues.filter(issue => !issue.assignedTo || issue.status === 'pending');
    setAvailableIssues(unassignedIssues);
    setSelectedWorker(worker);
    setAssignModalVisible(true);
  };

  const assignIssueToWorker = async (issueId: string) => {
    if (!selectedWorker) return;
    
    try {
      await firebaseService.assignIssue(issueId, selectedWorker.id);
      Alert.alert('Success', 'Task assigned successfully');
      setAssignModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to assign task');
    }
  };

  const toggleWorkerStatus = async (worker: FieldWorker) => {
    Alert.alert(
      'Change Status',
      `${worker.isActive ? 'Deactivate' : 'Activate'} ${worker.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: worker.isActive ? 'Deactivate' : 'Activate',
          onPress: () => {
            // Update worker status locally (in real app, this would update Firebase)
            const updatedWorkers = fieldWorkers.map(w => 
              w.id === worker.id ? { ...w, isActive: !w.isActive } : w
            );
            setFieldWorkers(updatedWorkers);
            Alert.alert('Success', `Worker ${worker.isActive ? 'deactivated' : 'activated'} successfully`);
          }
        }
      ]
    );
  };

  const renderWorkerCard = ({ item: worker }: { item: FieldWorker }) => {
    const assignedCount = worker.assignedIssues.length;
    const completedCount = worker.completedIssues.length;
    const inProgressCount = issues.filter(i => i.assignedTo === worker.id && i.status === 'in_progress').length;
    const completionRate = assignedCount > 0 ? Math.round((completedCount / assignedCount) * 100) : 0;

    return (
      <TouchableOpacity 
        style={styles.workerCard}
        onPress={() => handleWorkerPress(worker)}
      >
        <View style={styles.workerHeader}>
          <View style={styles.workerAvatar}>
            <Ionicons name="person" size={32} color={COLORS.primary} />
          </View>
          <View style={styles.workerInfo}>
            <Text style={styles.workerName}>{worker.name}</Text>
            <Text style={styles.workerContact}>📞 {worker.phone}</Text>
            <Text style={styles.workerContact}>✉️ {worker.email}</Text>
          </View>
          <View style={[styles.statusBadge, { 
            backgroundColor: worker.isActive ? COLORS.success : COLORS.danger 
          }]}>
            <Text style={styles.statusText}>
              {worker.isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>
        
        <View style={styles.workerStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{assignedCount}</Text>
            <Text style={styles.statLabel}>Assigned</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: COLORS.info }]}>{inProgressCount}</Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: COLORS.success }]}>{completedCount}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: COLORS.primary }]}>{completionRate}%</Text>
            <Text style={styles.statLabel}>Success Rate</Text>
          </View>
        </View>
        
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={16} color={COLORS.warning} />
          <Text style={styles.ratingText}>{worker.rating.toFixed(1)} Rating</Text>
        </View>
        
        <View style={styles.workerActions}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.assignButton]}
            onPress={() => handleAssignTask(worker)}
          >
            <Ionicons name="add-circle" size={16} color={COLORS.text.white} />
            <Text style={styles.actionButtonText}>Assign Task</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, worker.isActive ? styles.deactivateButton : styles.activateButton]}
            onPress={() => toggleWorkerStatus(worker)}
          >
            <Ionicons 
              name={worker.isActive ? "pause-circle" : "play-circle"} 
              size={16} 
              color={COLORS.text.white} 
            />
            <Text style={styles.actionButtonText}>
              {worker.isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderWorkerModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          {selectedWorker && (
            <>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedWorker.name}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text.primary} />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Contact Information</Text>
                  <Text style={styles.modalSectionContent}>📞 {selectedWorker.phone}</Text>
                  <Text style={styles.modalSectionContent}>✉️ {selectedWorker.email}</Text>
                  <Text style={styles.modalSectionContent}>🏢 {selectedWorker.department} Department</Text>
                </View>
                
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Performance Statistics</Text>
                  <Text style={styles.modalSectionContent}>⭐ Rating: {selectedWorker.rating.toFixed(1)}/5.0</Text>
                  <Text style={styles.modalSectionContent}>📋 Total Assigned: {selectedWorker.assignedIssues.length}</Text>
                  <Text style={styles.modalSectionContent}>✅ Completed: {selectedWorker.completedIssues.length}</Text>
                  <Text style={styles.modalSectionContent}>
                    📊 Success Rate: {selectedWorker.assignedIssues.length > 0 ? 
                      Math.round((selectedWorker.completedIssues.length / selectedWorker.assignedIssues.length) * 100) : 0}%
                  </Text>
                </View>
                
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Current Tasks</Text>
                  {issues.filter(i => i.assignedTo === selectedWorker.id && i.status !== 'resolved').map(issue => (
                    <View key={issue.id} style={styles.taskItem}>
                      <Text style={styles.taskTitle}>{issue.title}</Text>
                      <View style={[styles.taskStatus, { 
                        backgroundColor: issue.status === 'in_progress' ? COLORS.info : 
                                       issue.status === 'assigned' ? COLORS.primary : COLORS.warning 
                      }]}>
                        <Text style={styles.taskStatusText}>{issue.status.replace('_', ' ').toUpperCase()}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  const renderAssignModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={assignModalVisible}
      onRequestClose={() => setAssignModalVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Assign Task to {selectedWorker?.name}</Text>
            <TouchableOpacity onPress={() => setAssignModalVisible(false)}>
              <Ionicons name="close" size={24} color={COLORS.text.primary} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={availableIssues}
            renderItem={({ item: issue }) => (
              <TouchableOpacity 
                style={styles.issueItem}
                onPress={() => assignIssueToWorker(issue.id)}
              >
                <Text style={styles.issueTitle}>{issue.title}</Text>
                <Text style={styles.issueLocation}>📍 {issue.location.address}</Text>
                <Text style={styles.issueDate}>
                  📅 {new Date(issue.createdAt).toLocaleDateString('en-IN')}
                </Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No unassigned tasks available</Text>
              </View>
            }
          />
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
          <Text style={styles.loadingText}>Loading Field Workers...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <LinearGradient
        colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>👥 Field Worker Management</Text>
          <Text style={styles.headerSubtitle}>{user?.department || 'Department'} Team Management</Text>
        </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statCardNumber}>{fieldWorkers.length}</Text>
            <Text style={styles.statCardLabel}>Total Workers</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statCardNumber}>{fieldWorkers.filter(w => w.isActive).length}</Text>
            <Text style={styles.statCardLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statCardNumber}>
              {issues.filter(i => i.status === 'in_progress').length}
            </Text>
            <Text style={styles.statCardLabel}>In Progress</Text>
          </View>
        </View>
      </LinearGradient>

      <FlatList
        data={fieldWorkers}
        renderItem={renderWorkerCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={COLORS.text.secondary} />
            <Text style={styles.emptyText}>No Field Workers Found</Text>
            <Text style={styles.emptySubtext}>Pull down to refresh</Text>
          </View>
        }
      />
      
      {renderWorkerModal()}
      {renderAssignModal()}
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
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
  },
  headerSubtitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    opacity: 0.9,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    minWidth: 80,
  },
  statCardNumber: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
  },
  statCardLabel: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    opacity: 0.9,
    marginTop: 4,
  },
  listContainer: {
    padding: SPACING.md,
  },
  workerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  workerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  workerAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  workerInfo: {
    flex: 1,
  },
  workerName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  workerContact: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  workerStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  ratingText: {
    marginLeft: SPACING.xs,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  workerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    marginHorizontal: SPACING.xs,
  },
  assignButton: {
    backgroundColor: COLORS.primary,
  },
  activateButton: {
    backgroundColor: COLORS.success,
  },
  deactivateButton: {
    backgroundColor: COLORS.warning,
  },
  actionButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    marginLeft: SPACING.xs,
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
    width: '90%',
    maxHeight: '80%',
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
    padding: SPACING.lg,
  },
  modalSection: {
    marginBottom: SPACING.lg,
  },
  modalSectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  modalSectionContent: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  taskItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.sm,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.xs,
  },
  taskTitle: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
  },
  taskStatus: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  taskStatusText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  issueItem: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.light,
  },
  issueTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  issueLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  issueDate: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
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
  },
});

export default FieldWorkerManagement;
