import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions,
  ActivityIndicator, 
  Alert, 
  RefreshControl,
  Modal,
  TextInput,
  StatusBar,
  FlatList
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const { width: screenWidth } = Dimensions.get("window");

const EnhancedAllComplaints = () => {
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
  const [searchQuery, setSearchQuery] = useState("");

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

  const filteredIssues = issues.filter(issue => {
    const matchesFilter = filter === 'all' || issue.status === filter || issue.department === filter;
    const matchesSearch = searchQuery === '' || 
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.location.address.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getIssueStats = () => {
    const total = issues.length;
    const pending = issues.filter(issue => issue.status === 'pending').length;
    const assigned = issues.filter(issue => issue.status === 'assigned').length;
    const inProgress = issues.filter(issue => issue.status === 'in_progress').length;
    const resolved = issues.filter(issue => issue.status === 'resolved').length;
    
    return { total, pending, assigned, inProgress, resolved };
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
          <Text style={styles.headerTitle}>🚨 All Issues</Text>
          <Text style={styles.headerSubtitle}>🇮🇳 Government of Jharkhand Municipal Services</Text>
        </View>
        
        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
          <Ionicons name="refresh" size={24} color={COLORS.text.white} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );

  const renderStatsCards = () => {
    const stats = getIssueStats();
    const statsData = [
      { title: 'Total', value: stats.total, icon: 'document-text-outline' as any, color: COLORS.primary },
      { title: 'Pending', value: stats.pending, icon: 'time-outline' as any, color: COLORS.warning },
      { title: 'In Progress', value: stats.inProgress, icon: 'construct-outline' as any, color: COLORS.primary },
      { title: 'Resolved', value: stats.resolved, icon: 'checkmark-circle-outline' as any, color: COLORS.success },
    ];

    return (
      <View style={styles.statsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {statsData.map((stat, index) => (
            <TouchableOpacity 
              key={index} 
              style={[styles.statCard, { borderLeftColor: stat.color }]}
              onPress={() => setFilter(stat.title.toLowerCase() === 'total' ? 'all' : stat.title.toLowerCase().replace(' ', '_'))}
            >
              <View style={styles.statHeader}>
                <Ionicons name={stat.icon} size={20} color={stat.color} />
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              </View>
              <Text style={styles.statTitle}>{stat.title}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderSearchAndFilters = () => (
    <View style={styles.searchContainer}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={COLORS.text.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search issues..."
          placeholderTextColor={COLORS.text.secondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery !== '' && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.text.secondary} />
          </TouchableOpacity>
        )}
      </View>
      
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersContainer}>
        {['all', 'pending', 'assigned', 'in_progress', 'resolved', 'water', 'drainage', 'electrical', 'road'].map((filterOption) => (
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
              {filterOption.charAt(0).toUpperCase() + filterOption.slice(1).replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderIssueCard = ({ item: issue }: { item: Issue }) => (
    <TouchableOpacity 
      style={styles.issueCard}
      onPress={() => {
        setSelectedIssue(issue);
        setModalVisible(true);
      }}
    >
      <View style={styles.issueHeader}>
        <View style={styles.issueBadges}>
          <View style={[styles.departmentBadge, { backgroundColor: getDepartmentColor(issue.department) }]}>
            <Ionicons name={getDepartmentIcon(issue.department)} size={14} color="#fff" />
            <Text style={styles.departmentText}>
              {issue.department.charAt(0).toUpperCase() + issue.department.slice(1)}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
            <Text style={styles.statusText}>
              {issue.status.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={[styles.priorityIndicator, { backgroundColor: getPriorityColor(issue.priority) }]}>
          <Text style={styles.priorityText}>{issue.priority.toUpperCase()}</Text>
        </View>
      </View>
      
      <Text style={styles.issueTitle} numberOfLines={2}>{issue.title}</Text>
      <Text style={styles.issueDescription} numberOfLines={3}>{issue.description}</Text>
      
      <View style={styles.issueFooter}>
        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={14} color={COLORS.text.secondary} />
          <Text style={styles.locationText} numberOfLines={1}>{issue.location.address}</Text>
        </View>
        <Text style={styles.dateText}>
          {new Date(issue.createdAt).toLocaleDateString('en-IN')}
        </Text>
      </View>
      
      {issue.assignedTo && (
        <View style={styles.assignedContainer}>
          <Ionicons name="person-outline" size={14} color={COLORS.info} />
          <Text style={styles.assignedText}>
            Assigned to: {typeof issue.assignedTo === 'object' ? 
              (issue.assignedTo as any).workerName || (issue.assignedTo as any).name || 'Field Worker' : 
              issue.assignedTo}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderIssueModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          {selectedIssue && (
            <>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Issue Details</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text.primary} />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Title</Text>
                  <Text style={styles.modalSectionContent}>{selectedIssue.title}</Text>
                </View>
                
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Description</Text>
                  <Text style={styles.modalSectionContent}>{selectedIssue.description}</Text>
                </View>
                
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Location</Text>
                  <Text style={styles.modalSectionContent}>{selectedIssue.location.address}</Text>
                </View>
                
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Reported By</Text>
                  <Text style={styles.modalSectionContent}>
                    {selectedIssue.reportedBy.name} - {selectedIssue.reportedBy.phone}
                  </Text>
                </View>

                {/* Field Worker Details for Resolved Issues */}
                {selectedIssue.status === 'resolved' && (selectedIssue.fieldWorkerName || selectedIssue.completedBy) && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>🔧 Field Worker Details</Text>
                    <View style={styles.workerDetailsCard}>
                      <View style={styles.workerInfo}>
                        <Ionicons name="person-circle" size={24} color={COLORS.primary} />
                        <View style={styles.workerTextInfo}>
                          <Text style={styles.workerName}>
                            {selectedIssue.fieldWorkerName || selectedIssue.completedBy?.workerName || 'Field Worker'}
                          </Text>
                          {selectedIssue.fieldWorkerDepartment && (
                            <Text style={styles.workerDepartment}>
                              {selectedIssue.fieldWorkerDepartment} Department
                            </Text>
                          )}
                          {selectedIssue.completedBy?.workerId && (
                            <Text style={styles.workerID}>ID: {selectedIssue.completedBy.workerId}</Text>
                          )}
                        </View>
                      </View>
                      
                      {selectedIssue.completedAt && (
                        <View style={styles.completionInfo}>
                          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                          <Text style={styles.completionDate}>
                            Completed: {new Date(selectedIssue.completedAt).toLocaleDateString('en-IN')} at{' '}
                            {new Date(selectedIssue.completedAt).toLocaleTimeString('en-IN')}
                          </Text>
                        </View>
                      )}
                      
                      {selectedIssue.fieldWorkerSignature && (
                        <View style={styles.signatureInfo}>
                          <Ionicons name="create" size={16} color={COLORS.info} />
                          <Text style={styles.signatureText}>Digital signature provided</Text>
                        </View>
                      )}
                      
                      {selectedIssue.materialsUsed && (
                        <View style={styles.materialsInfo}>
                          <Text style={styles.materialsLabel}>Materials Used:</Text>
                          <Text style={styles.materialsText}>{selectedIssue.materialsUsed}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}

                {/* Department Admin Approval Details for Resolved Issues */}
                {selectedIssue.status === 'resolved' && selectedIssue.resolvedAt && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>✅ Department Admin Approval</Text>
                    <View style={styles.approvalDetailsCard}>
                      <View style={styles.approvalInfo}>
                        <Ionicons name="shield-checkmark" size={24} color={COLORS.success} />
                        <View style={styles.approvalTextInfo}>
                          <Text style={styles.approvalTitle}>Issue Approved & Resolved</Text>
                          <Text style={styles.approvalDate}>
                            Approved: {new Date(selectedIssue.resolvedAt).toLocaleDateString('en-IN')} at{' '}
                            {new Date(selectedIssue.resolvedAt).toLocaleTimeString('en-IN')}
                          </Text>
                          <Text style={styles.approvalDepartment}>
                            {selectedIssue.department.charAt(0).toUpperCase() + selectedIssue.department.slice(1)} Department Admin
                          </Text>
                        </View>
                      </View>
                      
                      {selectedIssue.completionNotes && (
                        <View style={styles.completionNotesInfo}>
                          <Text style={styles.completionNotesLabel}>Completion Notes:</Text>
                          <Text style={styles.completionNotesText}>{selectedIssue.completionNotes}</Text>
                        </View>
                      )}
                      
                      <View style={styles.resolutionSummary}>
                        <Ionicons name="time" size={16} color={COLORS.info} />
                        <Text style={styles.resolutionTime}>
                          Resolution Time: {Math.ceil((new Date(selectedIssue.resolvedAt).getTime() - new Date(selectedIssue.createdAt).getTime()) / (1000 * 60 * 60 * 24))} days
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Completion Images for Resolved Issues */}
                {selectedIssue.status === 'resolved' && ((selectedIssue.completionImages?.length || 0) > 0 || (selectedIssue.afterPhotos?.length || 0) > 0) && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📸 Completion Photos</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.completionImagesContainer}>
                      {selectedIssue.completionImages?.map((image, index) => (
                        <View key={index} style={styles.completionImageWrapper}>
                          <Text style={styles.imageLabel}>After Work</Text>
                        </View>
                      ))}
                      {selectedIssue.afterPhotos?.map((photo, index) => (
                        <View key={`after-${index}`} style={styles.completionImageWrapper}>
                          <Text style={styles.imageLabel}>Completion Photo {index + 1}</Text>
                          <Text style={styles.imageDate}>
                            {new Date(photo.uploadedAt).toLocaleDateString('en-IN')}
                          </Text>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </ScrollView>
              
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.reassignButton]}
                  onPress={() => {
                    setModalVisible(false);
                    setReassignModalVisible(true);
                  }}
                >
                  <Text style={styles.actionButtonText}>Reassign</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.closeButton]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.actionButtonText}>Close</Text>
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
          <Text style={styles.loadingText}>Loading Issues...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      <View style={styles.content}>
        {renderStatsCards()}
        {renderSearchAndFilters()}
        
        <FlatList
          data={filteredIssues}
          renderItem={renderIssueCard}
          keyExtractor={(item) => item.id}
          numColumns={1}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.issuesList}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color={COLORS.text.secondary} />
              <Text style={styles.emptyText}>No issues found</Text>
              <Text style={styles.emptySubtext}>Try adjusting your filters or search query</Text>
            </View>
          }
        />
      </View>
      
      {renderIssueModal()}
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
  statsContainer: {
    marginBottom: SPACING.md,
  },
  statCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginRight: SPACING.sm,
    minWidth: 100,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  statValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
  },
  statTitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  searchContainer: {
    marginBottom: SPACING.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.sm,
    ...SHADOWS.small,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
  },
  filtersContainer: {
    flexDirection: 'row',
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
    paddingBottom: SPACING.xl,
  },
  issueCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  issueBadges: {
    flexDirection: 'row',
    flex: 1,
  },
  departmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.xs,
  },
  departmentText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    marginLeft: 4,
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
  priorityIndicator: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  priorityText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.bold,
  },
  issueTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
    lineHeight: 22,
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
    marginBottom: SPACING.xs,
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
  },
  assignedText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.info,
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
    width: screenWidth - 40,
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
    marginBottom: SPACING.md,
  },
  modalSectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  modalSectionContent: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 22,
  },
  modalActions: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  actionButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    marginHorizontal: SPACING.xs,
  },
  reassignButton: {
    backgroundColor: COLORS.primary,
  },
  closeButton: {
    backgroundColor: COLORS.text.secondary,
  },
  actionButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
  },
  // Field Worker Details Styles
  workerDetailsCard: {
    backgroundColor: COLORS.primary + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  workerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  workerTextInfo: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  workerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  workerDepartment: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: FONTS.weights.medium,
  },
  workerID: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
  completionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  completionDate: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    marginLeft: SPACING.xs,
    fontWeight: FONTS.weights.medium,
  },
  signatureInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  signatureText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.info,
    marginLeft: SPACING.xs,
  },
  materialsInfo: {
    marginTop: SPACING.sm,
  },
  materialsLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  materialsText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  // Department Admin Approval Styles
  approvalDetailsCard: {
    backgroundColor: COLORS.success + '10',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
  },
  approvalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  approvalTextInfo: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  approvalTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  approvalDate: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    fontWeight: FONTS.weights.medium,
  },
  approvalDepartment: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  completionNotesInfo: {
    marginBottom: SPACING.sm,
  },
  completionNotesLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  completionNotesText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  resolutionSummary: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resolutionTime: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.info,
    marginLeft: SPACING.xs,
    fontWeight: FONTS.weights.medium,
  },
  // Completion Images Styles
  completionImagesContainer: {
    marginTop: SPACING.sm,
  },
  completionImageWrapper: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.text.light,
    minWidth: 120,
  },
  imageLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    textAlign: 'center',
  },
  imageDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
});

export default EnhancedAllComplaints;
