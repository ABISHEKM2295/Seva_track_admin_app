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
  StatusBar,
  FlatList
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, FieldWorker, DepartmentData, Department } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const { width: screenWidth } = Dimensions.get("window");

const EnhancedDepartmentManagement = () => {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState<'overview' | 'staff' | 'issues'>('overview');
  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading Department Management data...');
      
      // Get issues and reports data (these methods exist)
      const [issuesData, reportsData] = await Promise.all([
        firebaseService.getIssues(),
        firebaseService.getReports()
      ]);
      
      console.log(`📊 Loaded ${issuesData.length} issues and ${reportsData.length} reports`);
      
      // Create department data from existing issues/reports
      const departmentTypes: Department[] = ['water', 'drainage', 'electrical', 'road', 'others'];
      const mockDepartments: DepartmentData[] = departmentTypes.map(type => ({
        id: type,
        name: type.charAt(0).toUpperCase() + type.slice(1),
        type: type,
        adminId: `admin_${type}`,
        adminName: `${type.charAt(0).toUpperCase() + type.slice(1)} Admin`,
        adminEmail: `${type}admin@municipality.gov.in`,
        fieldWorkers: [],
        municipality: 'Jharkhand Municipality',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }));
      
      // Create field workers data from issues (extract assigned workers)
      const workerIds = new Set<string>();
      const mockFieldWorkers: FieldWorker[] = [];
      
      issuesData.forEach(issue => {
        if (issue.assignedTo && typeof issue.assignedTo === 'string') {
          workerIds.add(issue.assignedTo);
        }
      });
      
      // Create mock field workers for each unique assigned worker
      Array.from(workerIds).forEach((workerId, index) => {
        const departments: Department[] = ['water', 'drainage', 'electrical', 'road'];
        const department = departments[index % departments.length];
        
        mockFieldWorkers.push({
          id: workerId,
          name: `Field Worker ${index + 1}`,
          phone: `+91 98765${43210 + index}`,
          email: `worker${index + 1}@municipality.gov.in`,
          department: department,
          municipality: 'Jharkhand Municipality',
          assignedIssues: [],
          completedIssues: [],
          rating: 4.5,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      });
      
      // If no field workers from issues, create some default ones
      if (mockFieldWorkers.length === 0) {
        departmentTypes.slice(0, 4).forEach((dept, index) => {
          mockFieldWorkers.push({
            id: `worker_${dept}_${index + 1}`,
            name: `${dept.charAt(0).toUpperCase() + dept.slice(1)} Worker ${index + 1}`,
            phone: `+91 98765${43210 + index}`,
            email: `${dept}worker${index + 1}@municipality.gov.in`,
            department: dept,
            municipality: 'Jharkhand Municipality',
            assignedIssues: [],
            completedIssues: [],
            rating: 4.2 + (index * 0.1),
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        });
      }
      
      console.log(`👥 Created ${mockFieldWorkers.length} field workers`);
      console.log(`🏢 Created ${mockDepartments.length} departments`);
      
      setDepartments(mockDepartments);
      setFieldWorkers(mockFieldWorkers);
      setIssues(issuesData);
      
      console.log('✅ Department Management data loaded successfully');
    } catch (error) {
      console.error('❌ Error loading department data:', error);
      Alert.alert('Error', 'Failed to load department data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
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
          <Text style={styles.headerTitle}>🏢 Department Management</Text>
          <Text style={styles.headerSubtitle}>🇮🇳 Government of Jharkhand Municipal Services</Text>
        </View>
        
        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
          <Ionicons name="refresh" size={24} color={COLORS.text.white} />
        </TouchableOpacity>
      </View>
      
      <View style={styles.tabContainer}>
        {[
          { key: 'overview', label: 'Overview', icon: 'grid-outline' },
          { key: 'staff', label: 'Staff', icon: 'people-outline' },
          { key: 'issues', label: 'Issues', icon: 'alert-circle-outline' }
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Ionicons 
              name={tab.icon as any} 
              size={20} 
              color={activeTab === tab.key ? COLORS.primary : COLORS.text.white} 
            />
            <Text style={[
              styles.tabText,
              activeTab === tab.key && styles.activeTabText
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </LinearGradient>
  );

  const renderDepartmentOverview = () => {
    console.log(`🔍 Rendering overview with ${departments.length} departments, ${fieldWorkers.length} workers, ${issues.length} issues`);
    
    if (departments.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <Ionicons name="business-outline" size={64} color={COLORS.text.secondary} />
          <Text style={styles.loadingText}>No Departments Found</Text>
          <Text style={styles.comingSoon}>Pull down to refresh and load department data</Text>
        </View>
      );
    }

    return (
      <FlatList
        data={departments}
        renderItem={({ item: dept }) => {
        const deptIssues = issues.filter(issue => issue.department === dept.type);
        const deptWorkers = fieldWorkers.filter(worker => worker.department === dept.type);
        const resolvedIssues = deptIssues.filter(i => i.status === 'resolved').length;
        const pendingIssues = deptIssues.filter(i => i.status === 'pending').length;
        const inProgressIssues = deptIssues.filter(i => i.status === 'in_progress').length;
        
        return (
          <View style={styles.departmentCard}>
            <View style={styles.departmentHeader}>
              <View style={[styles.departmentIcon, { backgroundColor: getDepartmentColor(dept.type) }]}>
                <Ionicons name={getDepartmentIcon(dept.type)} size={24} color="#fff" />
              </View>
              <View style={styles.departmentInfo}>
                <Text style={styles.departmentName}>{dept.name}</Text>
                <Text style={styles.departmentAdmin}>Admin: {dept.adminName}</Text>
              </View>
              <View style={[styles.statusBadge, { 
                backgroundColor: dept.isActive ? COLORS.success : COLORS.danger 
              }]}>
                <Text style={styles.statusText}>
                  {dept.isActive ? 'Active' : 'Inactive'}
                </Text>
              </View>
            </View>
            
            <View style={styles.departmentStats}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{deptIssues.length}</Text>
                <Text style={styles.statLabel}>Total Issues</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{deptWorkers.length}</Text>
                <Text style={styles.statLabel}>Field Workers</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: COLORS.success }]}>{resolvedIssues}</Text>
                <Text style={styles.statLabel}>Resolved</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: COLORS.warning }]}>{pendingIssues}</Text>
                <Text style={styles.statLabel}>Pending</Text>
              </View>
            </View>
            
            {/* Performance Metrics */}
            <View style={styles.performanceSection}>
              <Text style={styles.performanceTitle}>📊 Performance Metrics</Text>
              <View style={styles.performanceGrid}>
                <View style={styles.performanceItem}>
                  <Text style={styles.performanceValue}>
                    {deptIssues.length > 0 ? Math.round((resolvedIssues / deptIssues.length) * 100) : 0}%
                  </Text>
                  <Text style={styles.performanceLabel}>Resolution Rate</Text>
                </View>
                <View style={styles.performanceItem}>
                  <Text style={styles.performanceValue}>{inProgressIssues}</Text>
                  <Text style={styles.performanceLabel}>In Progress</Text>
                </View>
                <View style={styles.performanceItem}>
                  <Text style={styles.performanceValue}>
                    {deptWorkers.filter(w => w.isActive).length}
                  </Text>
                  <Text style={styles.performanceLabel}>Active Staff</Text>
                </View>
              </View>
            </View>
          </View>
        );
      }}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={styles.listContainer}
    />
    );
  };

  const renderStaffManagement = () => (
    <ScrollView 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      {departments.map(dept => {
        const deptWorkers = fieldWorkers.filter(worker => worker.department === dept.type);
        
        if (deptWorkers.length === 0) return null;
        
        return (
          <View key={dept.id} style={styles.staffDepartmentSection}>
            <View style={styles.staffDepartmentHeader}>
              <View style={[styles.staffDepartmentIcon, { backgroundColor: getDepartmentColor(dept.type) }]}>
                <Ionicons name={getDepartmentIcon(dept.type)} size={20} color="#fff" />
              </View>
              <Text style={styles.staffDepartmentName}>{dept.name} Department</Text>
              <View style={styles.staffCountBadge}>
                <Text style={styles.staffCountText}>{deptWorkers.length} Staff</Text>
              </View>
            </View>
            
            {deptWorkers.map(worker => (
              <View key={worker.id} style={styles.staffCard}>
                <View style={styles.staffHeader}>
                  <View style={styles.staffAvatar}>
                    <Ionicons name="person" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.staffInfo}>
                    <Text style={styles.staffName}>{worker.name}</Text>
                    <Text style={styles.staffRole}>Field Worker</Text>
                    <Text style={styles.staffContact}>📞 {worker.phone}</Text>
                    {worker.email && (
                      <Text style={styles.staffContact}>✉️ {worker.email}</Text>
                    )}
                  </View>
                  <View style={[styles.staffStatusBadge, { 
                    backgroundColor: worker.isActive ? COLORS.success : COLORS.danger 
                  }]}>
                    <Text style={styles.staffStatusText}>
                      {worker.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.staffStats}>
                  <View style={styles.staffStatItem}>
                    <Text style={styles.staffStatNumber}>
                      {issues.filter(i => i.assignedTo === worker.id).length}
                    </Text>
                    <Text style={styles.staffStatLabel}>Assigned</Text>
                  </View>
                  <View style={styles.staffStatItem}>
                    <Text style={[styles.staffStatNumber, { color: COLORS.success }]}>
                      {issues.filter(i => i.assignedTo === worker.id && i.status === 'resolved').length}
                    </Text>
                    <Text style={styles.staffStatLabel}>Completed</Text>
                  </View>
                  <View style={styles.staffStatItem}>
                    <Text style={[styles.staffStatNumber, { color: COLORS.info }]}>
                      {issues.filter(i => i.assignedTo === worker.id && i.status === 'in_progress').length}
                    </Text>
                    <Text style={styles.staffStatLabel}>In Progress</Text>
                  </View>
                  <View style={styles.staffStatItem}>
                    <Text style={styles.staffStatNumber}>
                      2y
                    </Text>
                    <Text style={styles.staffStatLabel}>Experience</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );

  const renderIssueManagement = () => (
    <ScrollView 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      {departments.map(dept => {
        const deptIssues = issues.filter(issue => issue.department === dept.type);
        
        if (deptIssues.length === 0) return null;
        
        const resolvedCount = deptIssues.filter(i => i.status === 'resolved').length;
        const pendingCount = deptIssues.filter(i => i.status === 'pending').length;
        const inProgressCount = deptIssues.filter(i => i.status === 'in_progress').length;
        const assignedCount = deptIssues.filter(i => i.status === 'assigned').length;
        
        return (
          <View key={dept.id} style={styles.issueDepartmentSection}>
            <View style={styles.issueDepartmentHeader}>
              <View style={[styles.issueDepartmentIcon, { backgroundColor: getDepartmentColor(dept.type) }]}>
                <Ionicons name={getDepartmentIcon(dept.type)} size={20} color="#fff" />
              </View>
              <Text style={styles.issueDepartmentName}>{dept.name} Department</Text>
              <View style={styles.issueCountBadge}>
                <Text style={styles.issueCountText}>{deptIssues.length} Issues</Text>
              </View>
            </View>
            
            {/* Issue Status Overview */}
            <View style={styles.issueStatusGrid}>
              <View style={[styles.issueStatusCard, { borderLeftColor: COLORS.success }]}>
                <Text style={[styles.issueStatusNumber, { color: COLORS.success }]}>{resolvedCount}</Text>
                <Text style={styles.issueStatusLabel}>Resolved</Text>
                <Text style={styles.issueStatusPercent}>
                  {deptIssues.length > 0 ? Math.round((resolvedCount / deptIssues.length) * 100) : 0}%
                </Text>
              </View>
              
              <View style={[styles.issueStatusCard, { borderLeftColor: COLORS.info }]}>
                <Text style={[styles.issueStatusNumber, { color: COLORS.info }]}>{inProgressCount}</Text>
                <Text style={styles.issueStatusLabel}>In Progress</Text>
                <Text style={styles.issueStatusPercent}>
                  {deptIssues.length > 0 ? Math.round((inProgressCount / deptIssues.length) * 100) : 0}%
                </Text>
              </View>
              
              <View style={[styles.issueStatusCard, { borderLeftColor: COLORS.primary }]}>
                <Text style={[styles.issueStatusNumber, { color: COLORS.primary }]}>{assignedCount}</Text>
                <Text style={styles.issueStatusLabel}>Assigned</Text>
                <Text style={styles.issueStatusPercent}>
                  {deptIssues.length > 0 ? Math.round((assignedCount / deptIssues.length) * 100) : 0}%
                </Text>
              </View>
              
              <View style={[styles.issueStatusCard, { borderLeftColor: COLORS.warning }]}>
                <Text style={[styles.issueStatusNumber, { color: COLORS.warning }]}>{pendingCount}</Text>
                <Text style={styles.issueStatusLabel}>Pending</Text>
                <Text style={styles.issueStatusPercent}>
                  {deptIssues.length > 0 ? Math.round((pendingCount / deptIssues.length) * 100) : 0}%
                </Text>
              </View>
            </View>
            
            {/* Recent Issues */}
            <View style={styles.recentIssuesSection}>
              <Text style={styles.recentIssuesTitle}>🚨 Recent Issues</Text>
              {deptIssues.slice(0, 3).map(issue => (
                <View key={issue.id} style={styles.recentIssueCard}>
                  <View style={styles.recentIssueHeader}>
                    <Text style={styles.recentIssueTitle} numberOfLines={1}>{issue.title}</Text>
                    <View style={[styles.recentIssueStatus, { 
                      backgroundColor: issue.status === 'resolved' ? COLORS.success : 
                                     issue.status === 'in_progress' ? COLORS.info : 
                                     issue.status === 'assigned' ? COLORS.primary : COLORS.warning 
                    }]}>
                      <Text style={styles.recentIssueStatusText}>
                        {issue.status.replace('_', ' ').toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.recentIssueLocation} numberOfLines={1}>
                    📍 {issue.location.address}
                  </Text>
                  <Text style={styles.recentIssueDate}>
                    📅 {new Date(issue.createdAt).toLocaleDateString('en-IN')}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color={COLORS.text.primary} />
          <Text style={styles.loadingText}>Loading Department Data...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      <View style={styles.content}>
        {activeTab === 'overview' && renderDepartmentOverview()}
        {activeTab === 'staff' && renderStaffManagement()}
        {activeTab === 'issues' && renderIssueManagement()}
      </View>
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
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  activeTab: {
    backgroundColor: COLORS.surface,
  },
  tabText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    marginLeft: SPACING.xs,
  },
  activeTabText: {
    color: COLORS.primary,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  listContainer: {
    paddingBottom: SPACING.xl,
  },
  departmentCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  departmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  departmentIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  departmentInfo: {
    flex: 1,
  },
  departmentName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  departmentAdmin: {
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
  departmentStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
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
  comingSoon: {
    textAlign: 'center',
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.secondary,
    marginTop: SPACING.xxl,
  },
  // Performance Metrics Styles
  performanceSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  performanceTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  performanceGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  performanceItem: {
    alignItems: 'center',
  },
  performanceValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.primary,
  },
  performanceLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  // Staff Management Styles
  staffDepartmentSection: {
    marginBottom: SPACING.lg,
  },
  staffDepartmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.small,
  },
  staffDepartmentIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  staffDepartmentName: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  staffCountBadge: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  staffCountText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.primary,
  },
  staffCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.md,
    ...SHADOWS.small,
  },
  staffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  staffAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  staffRole: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  staffContact: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  staffStatusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  staffStatusText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  staffStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  staffStatItem: {
    alignItems: 'center',
  },
  staffStatNumber: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  staffStatLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  // Issue Management Styles
  issueDepartmentSection: {
    marginBottom: SPACING.lg,
  },
  issueDepartmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.small,
  },
  issueDepartmentIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  issueDepartmentName: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  issueCountBadge: {
    backgroundColor: COLORS.warning + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  issueCountText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.warning,
  },
  issueStatusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  issueStatusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    width: '48%',
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  issueStatusNumber: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
  },
  issueStatusLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  issueStatusPercent: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: 2,
    fontWeight: FONTS.weights.medium,
  },
  recentIssuesSection: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    ...SHADOWS.small,
  },
  recentIssuesTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  recentIssueCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  recentIssueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  recentIssueTitle: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginRight: SPACING.sm,
  },
  recentIssueStatus: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  recentIssueStatusText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  recentIssueLocation: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginBottom: 2,
  },
  recentIssueDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
});

export default EnhancedDepartmentManagement;
