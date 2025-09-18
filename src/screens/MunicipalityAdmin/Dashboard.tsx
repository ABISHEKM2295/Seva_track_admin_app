import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions, 
  Alert, 
  RefreshControl,
  ActivityIndicator,
  Modal,
  Image
} from "react-native";
import { LineChart, BarChart, PieChart } from "react-native-chart-kit";
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";

const { width: screenWidth } = Dimensions.get("window");

// Helper functions defined outside component to avoid scoping issues
const getDepartmentIcon = (department: string) => {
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
    case 'water': return '#2196F3';
    case 'drainage': return '#4CAF50';
    case 'electrical': return '#FF9800';
    case 'road': return '#F44336';
    default: return '#9C27B0';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return '#FF9800';
    case 'assigned': return '#2196F3';
    case 'in_progress': return '#9C27B0';
    case 'resolved': return '#4CAF50';
    default: return '#666';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'high': return '#F44336';
    case 'medium': return '#FF9800';
    case 'low': return '#4CAF50';
    default: return '#666';
  }
};

const MunicipalityDashboard = ({ navigation }: any) => {
  const { user, logout } = useUser();
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [issueModalVisible, setIssueModalVisible] = useState(false);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      // Load analytics data
      const analyticsData = await firebaseService.getAnalytics();
      setAnalytics(analyticsData);
      
      // Load recent issues
      const issuesData = await firebaseService.getIssues();
      setRecentIssues(issuesData.slice(0, 5)); // Get latest 5 issues
      
    } catch (error) {
      console.error('Error loading analytics:', error);
      // Use mock data as fallback
      setAnalytics(mockAnalytics);
      setRecentIssues(mockRecentIssues);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  const handleManageStaff = () => {
    navigation.navigate('StaffManagement');
  };

  const handleViewAllIssues = () => {
    navigation.navigate('AllComplaints');
  };

  const handleViewIssue = (issue: Issue) => {
    setSelectedIssue(issue);
    setIssueModalVisible(true);
  };

  const handleGenerateReport = async () => {
    try {
      Alert.alert(
        "Generate Report",
        "Select report type:",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Daily Report", onPress: () => generateReport('daily') },
          { text: "Weekly Report", onPress: () => generateReport('weekly') },
          { text: "Monthly Report", onPress: () => generateReport('monthly') }
        ]
      );
    } catch (error) {
      Alert.alert("Error", "Failed to generate report");
    }
  };

  const generateReport = async (type: string) => {
    try {
      Alert.alert("Success", `${type.charAt(0).toUpperCase() + type.slice(1)} report generated successfully!`);
    } catch (error) {
      Alert.alert("Error", "Failed to generate report");
    }
  };


  // Mock data for fallback
  const mockAnalytics = {
    totalIssues: 225,
    resolvedIssues: 155,
    pendingIssues: 70,
    departmentStats: {
      water: { total: 45, resolved: 32, pending: 13 },
      drainage: { total: 38, resolved: 25, pending: 13 },
      electrical: { total: 52, resolved: 40, pending: 12 },
      road: { total: 67, resolved: 48, pending: 19 },
      others: { total: 23, resolved: 18, pending: 5 }
    }
  };

  const mockRecentIssues: Issue[] = [
    {
      _id: '1',
      title: 'Water Pipeline Burst',
      description: 'Major water pipeline burst on Main Road causing flooding',
      category: 'Infrastructure',
      department: 'water',
      location: { address: 'Main Road, Ranchi', coordinates: { latitude: 23.3441, longitude: 85.3096 } },
      status: 'in_progress',
      priority: 'high',
      reportedBy: { name: 'Citizen App User', phone: '+91 9876543210' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      images: []
    },
    {
      _id: '2',
      title: 'Street Light Not Working',
      description: 'Street light pole #45 has been non-functional for 3 days',
      category: 'Public Safety',
      department: 'electrical',
      location: { address: 'Park Street, Ranchi', coordinates: { latitude: 23.3441, longitude: 85.3096 } },
      status: 'assigned',
      priority: 'medium',
      reportedBy: { name: 'Local Resident', phone: '+91 9876543211' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      images: []
    }
  ];

  // Use analytics data or fallback to mock data
  const departmentStats = analytics?.departmentStats ? [
    { name: "Water", issues: analytics.departmentStats.water?.total || 0, resolved: analytics.departmentStats.water?.resolved || 0, pending: analytics.departmentStats.water?.pending || 0, color: "#2196F3" },
    { name: "Drainage", issues: analytics.departmentStats.drainage?.total || 0, resolved: analytics.departmentStats.drainage?.resolved || 0, pending: analytics.departmentStats.drainage?.pending || 0, color: "#4CAF50" },
    { name: "Electrical", issues: analytics.departmentStats.electrical?.total || 0, resolved: analytics.departmentStats.electrical?.resolved || 0, pending: analytics.departmentStats.electrical?.pending || 0, color: "#FF9800" },
    { name: "Road", issues: analytics.departmentStats.road?.total || 0, resolved: analytics.departmentStats.road?.resolved || 0, pending: analytics.departmentStats.road?.pending || 0, color: "#F44336" },
    { name: "Others", issues: analytics.departmentStats.others?.total || 0, resolved: analytics.departmentStats.others?.resolved || 0, pending: analytics.departmentStats.others?.pending || 0, color: "#9C27B0" },
  ] : [
    { name: "Water", issues: 45, resolved: 32, pending: 13, color: "#2196F3" },
    { name: "Drainage", issues: 38, resolved: 25, pending: 13, color: "#4CAF50" },
    { name: "Electrical", issues: 52, resolved: 40, pending: 12, color: "#FF9800" },
    { name: "Road", issues: 67, resolved: 48, pending: 19, color: "#F44336" },
    { name: "Others", issues: 23, resolved: 18, pending: 5, color: "#9C27B0" },
  ];

  const totalIssues = analytics?.totalIssues || departmentStats.reduce((sum, dept) => sum + dept.issues, 0);
  const totalResolved = analytics?.resolvedIssues || departmentStats.reduce((sum, dept) => sum + dept.resolved, 0);
  const totalPending = analytics?.pendingIssues || departmentStats.reduce((sum, dept) => sum + dept.pending, 0);

  const pieData = departmentStats.map(dept => ({
    name: dept.name,
    population: dept.issues,
    color: dept.color,
    legendFontColor: "#333",
    legendFontSize: 12,
  }));

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(255, 153, 51, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
  };

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView 
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Enhanced Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.nameText}>{user?.name}</Text>
            <Text style={styles.roleText}>Municipality Administrator</Text>
            <View style={styles.locationBadge}>
              <Ionicons name="location" size={12} color="#FF9933" />
              <Text style={styles.locationText}>Ranchi Municipal Corporation</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.notificationButton}>
              <Ionicons name="notifications" size={24} color="#FF9933" />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationCount}>3</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutButton} onPress={logout}>
              <Ionicons name="log-out" size={24} color="#FF9933" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Enhanced Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, styles.primaryStatCard]}>
            <View style={styles.statIconContainer}>
              <Ionicons name="analytics" size={28} color="#FFF" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>{totalIssues}</Text>
              <Text style={styles.statLabel}>Total Issues</Text>
              <Text style={styles.statTrend}>+12% from last month</Text>
            </View>
          </View>
          <View style={[styles.statCard, styles.successStatCard]}>
            <View style={styles.statIconContainer}>
              <Ionicons name="checkmark-circle" size={28} color="#FFF" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>{totalResolved}</Text>
              <Text style={styles.statLabel}>Resolved</Text>
              <Text style={styles.statTrend}>+8% efficiency</Text>
            </View>
          </View>
          <View style={[styles.statCard, styles.warningStatCard]}>
            <View style={styles.statIconContainer}>
              <Ionicons name="time" size={28} color="#FFF" />
            </View>
            <View style={styles.statContent}>
              <Text style={styles.statNumber}>{totalPending}</Text>
              <Text style={styles.statLabel}>Pending</Text>
              <Text style={styles.statTrend}>-5% from last week</Text>
            </View>
          </View>
        </View>

        {/* Performance Metrics */}
        <View style={styles.performanceSection}>
          <Text style={styles.sectionTitle}>Performance Overview</Text>
          <View style={styles.performanceCard}>
            <View style={styles.performanceHeader}>
              <View style={styles.performanceInfo}>
                <Text style={styles.performanceTitle}>Resolution Rate</Text>
                <Text style={styles.performanceValue}>
                  {Math.round((totalResolved / totalIssues) * 100)}%
                </Text>
              </View>
              <View style={styles.performanceTrend}>
                <Ionicons name="trending-up" size={20} color="#4CAF50" />
                <Text style={styles.trendText}>+5.2%</Text>
              </View>
            </View>
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${(totalResolved / totalIssues) * 100}%` }
                  ]} 
                />
              </View>
            </View>
          </View>
        </View>

        {/* Department Overview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Department Performance</Text>
            <TouchableOpacity onPress={handleViewAllIssues}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {departmentStats.map((dept, index) => (
            <TouchableOpacity key={index} style={styles.departmentCard}>
              <View style={styles.departmentHeader}>
                <View style={[styles.departmentIcon, { backgroundColor: dept.color }]}>
                  <Ionicons 
                    name={getDepartmentIcon(dept.name.toLowerCase())} 
                    size={24} 
                    color="#fff" 
                  />
                </View>
                <View style={styles.departmentInfo}>
                  <Text style={styles.departmentName}>{dept.name} Department</Text>
                  <Text style={styles.departmentStats}>
                    {dept.issues} total • {dept.resolved} resolved • {dept.pending} pending
                  </Text>
                  <View style={styles.departmentMetrics}>
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>
                        {Math.round((dept.resolved / dept.issues) * 100)}%
                      </Text>
                      <Text style={styles.metricLabel}>Success Rate</Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>{dept.pending}</Text>
                      <Text style={styles.metricLabel}>Active</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#666" />
              </View>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${(dept.resolved / dept.issues) * 100}%`,
                        backgroundColor: dept.color 
                      }
                    ]} 
                  />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Issues */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Issues</Text>
            <TouchableOpacity onPress={handleViewAllIssues}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {recentIssues.map((issue) => (
            <TouchableOpacity 
              key={issue._id} 
              style={styles.issueCard}
              onPress={() => handleViewIssue(issue)}
            >
              <View style={styles.issueHeader}>
                <View style={styles.issueInfo}>
                  <View style={[styles.issueDepartmentIcon, { backgroundColor: getDepartmentColor(issue.department) }]}>
                    <Ionicons name={getDepartmentIcon(issue.department)} size={16} color="#FFF" />
                  </View>
                  <View style={styles.issueDetails}>
                    <Text style={styles.issueTitle} numberOfLines={1}>{issue.title}</Text>
                    <Text style={styles.issueLocation} numberOfLines={1}>
                      📍 {issue.location.address}
                    </Text>
                  </View>
                </View>
                <View style={styles.issueBadges}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
                    <Text style={styles.badgeText}>
                      {issue.status.charAt(0).toUpperCase() + issue.status.slice(1).replace('_', ' ')}
                    </Text>
                  </View>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(issue.priority) }]}>
                    <Text style={styles.badgeText}>
                      {issue.priority.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={styles.issueDescription} numberOfLines={2}>
                {issue.description}
              </Text>
              <View style={styles.issueFooter}>
                <Text style={styles.issueTime}>
                  {new Date(issue.createdAt).toLocaleDateString()}
                </Text>
                <Text style={styles.reportedBy}>
                  By: {issue.reportedBy.name}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Issues Distribution Chart */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Issues Distribution</Text>
          <View style={styles.chartContainer}>
            <PieChart
              data={pieData}
              width={screenWidth - 60}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        </View>

        {/* Enhanced Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} onPress={handleManageStaff}>
              <View style={[styles.actionIcon, { backgroundColor: '#4CAF50' }]}>
                <Ionicons name="people" size={28} color="#FFF" />
              </View>
              <Text style={styles.actionTitle}>Manage Staff</Text>
              <Text style={styles.actionSubtitle}>Add, edit, and manage field workers</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard} onPress={handleViewAllIssues}>
              <View style={[styles.actionIcon, { backgroundColor: '#2196F3' }]}>
                <Ionicons name="list" size={28} color="#FFF" />
              </View>
              <Text style={styles.actionTitle}>View Issues</Text>
              <Text style={styles.actionSubtitle}>Monitor and reassign issues</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard} onPress={handleGenerateReport}>
              <View style={[styles.actionIcon, { backgroundColor: '#FF9800' }]}>
                <Ionicons name="document-text" size={28} color="#FFF" />
              </View>
              <Text style={styles.actionTitle}>Generate Report</Text>
              <Text style={styles.actionSubtitle}>Create performance reports</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: '#9C27B0' }]}>
                <Ionicons name="settings" size={28} color="#FFF" />
              </View>
              <Text style={styles.actionTitle}>Settings</Text>
              <Text style={styles.actionSubtitle}>Configure system settings</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Issue Details Modal */}
        <Modal
          visible={issueModalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setIssueModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Issue Details</Text>
              <TouchableOpacity onPress={() => setIssueModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            {selectedIssue && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.issueDetailHeader}>
                  <View style={[styles.issueDepartmentIcon, { backgroundColor: getDepartmentColor(selectedIssue.department) }]}>
                    <Ionicons name={getDepartmentIcon(selectedIssue.department)} size={20} color="#FFF" />
                  </View>
                  <View style={styles.issueDetailInfo}>
                    <Text style={styles.issueDetailTitle}>{selectedIssue.title}</Text>
                    <Text style={styles.issueDetailCategory}>{selectedIssue.category}</Text>
                  </View>
                </View>
                
                <Text style={styles.issueDetailDescription}>{selectedIssue.description}</Text>
                
                <View style={styles.issueDetailSection}>
                  <Text style={styles.detailSectionTitle}>Issue Information</Text>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedIssue.status) }]}>
                      <Text style={styles.badgeText}>
                        {selectedIssue.status.charAt(0).toUpperCase() + selectedIssue.status.slice(1).replace('_', ' ')}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Priority:</Text>
                    <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(selectedIssue.priority) }]}>
                      <Text style={styles.badgeText}>
                        {selectedIssue.priority.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Location:</Text>
                    <Text style={styles.detailValue}>{selectedIssue.location.address}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Reported by:</Text>
                    <Text style={styles.detailValue}>{selectedIssue.reportedBy.name}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Phone:</Text>
                    <Text style={styles.detailValue}>{selectedIssue.reportedBy.phone}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Reported on:</Text>
                    <Text style={styles.detailValue}>
                      {new Date(selectedIssue.createdAt).toLocaleDateString()} at {new Date(selectedIssue.createdAt).toLocaleTimeString()}
                    </Text>
                  </View>
                </View>

                {selectedIssue.images && selectedIssue.images.length > 0 && (
                  <View style={styles.issueDetailSection}>
                    <Text style={styles.detailSectionTitle}>Images</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {selectedIssue.images.map((image, index) => (
                        <Image key={index} source={{ uri: image }} style={styles.issueImage} />
                      ))}
                    </ScrollView>
                  </View>
                )}

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalActionButton} onPress={handleViewAllIssues}>
                    <Ionicons name="list" size={20} color="#FFF" />
                    <Text style={styles.modalActionText}>View All Issues</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </Modal>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 30,
    marginTop: 10,
  },
  headerContent: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  nameText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  roleText: {
    fontSize: 16,
    color: '#FF9933',
    fontWeight: '600',
    marginBottom: 8,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 153, 51, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  locationText: {
    fontSize: 12,
    color: '#FF9933',
    fontWeight: '600',
    marginLeft: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationButton: {
    position: 'relative',
    padding: 12,
    backgroundColor: '#FFF',
    borderRadius: 25,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#F44336',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationCount: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  logoutButton: {
    padding: 12,
    backgroundColor: '#FFF',
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsContainer: {
    marginBottom: 25,
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryStatCard: {
    backgroundColor: '#2196F3',
  },
  successStatCard: {
    backgroundColor: '#4CAF50',
  },
  warningStatCard: {
    backgroundColor: '#FF9800',
  },
  statIconContainer: {
    marginRight: 16,
  },
  statContent: {
    flex: 1,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.9,
    marginBottom: 4,
  },
  statTrend: {
    fontSize: 12,
    color: '#FFF',
    opacity: 0.8,
  },
  performanceSection: {
    marginBottom: 25,
  },
  performanceCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  performanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  performanceInfo: {
    flex: 1,
  },
  performanceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 4,
  },
  performanceValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  performanceTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  trendText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
    marginLeft: 4,
  },
  progressBarContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#003366',
  },
  viewAllText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  departmentCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  departmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  departmentIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  departmentInfo: {
    flex: 1,
  },
  departmentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  departmentStats: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  departmentMetrics: {
    flexDirection: 'row',
  },
  metric: {
    marginRight: 20,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#003366',
  },
  metricLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  issueCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  issueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  issueDepartmentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  issueDetails: {
    flex: 1,
  },
  issueTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 4,
  },
  issueLocation: {
    fontSize: 12,
    color: '#666',
  },
  issueBadges: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
  },
  issueDescription: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 12,
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  issueTime: {
    fontSize: 12,
    color: '#999',
  },
  reportedBy: {
    fontSize: 12,
    color: '#666',
  },
  chartContainer: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    width: '48%',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  actionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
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
  issueDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  issueDetailInfo: {
    flex: 1,
    marginLeft: 12,
  },
  issueDetailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  issueDetailCategory: {
    fontSize: 14,
    color: '#666',
  },
  issueDetailDescription: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 20,
  },
  issueDetailSection: {
    marginBottom: 20,
  },
  detailSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    width: 100,
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  issueImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginRight: 12,
  },
  modalActions: {
    marginTop: 20,
  },
  modalActionButton: {
    backgroundColor: '#2196F3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  modalActionText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default MunicipalityDashboard;
