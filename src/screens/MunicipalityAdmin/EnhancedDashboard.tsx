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
  StatusBar
} from "react-native";
// import { LineChart, BarChart, PieChart } from "react-native-chart-kit";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const { width: screenWidth } = Dimensions.get("window");

// Helper functions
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
  return COLORS.departments[department as keyof typeof COLORS.departments] || COLORS.departments.others;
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

const EnhancedDashboard = () => {
  const { user } = useUser();
  const navigation = useNavigation();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [issuesData, analyticsData] = await Promise.all([
        firebaseService.getIssues(),
        firebaseService.getAnalytics()
      ]);
      
      setIssues(issuesData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const renderDepartmentCard = (department: string, stats: any) => {
    const icon = getDepartmentIcon(department);
    const color = getDepartmentColor(department);
    const departmentName = department.charAt(0).toUpperCase() + department.slice(1);

    const handleDepartmentPress = () => {
      (navigation as any).navigate('DepartmentDetailView', {
        department,
        departmentName: `${departmentName} Department`
      });
    };

    return (
      <TouchableOpacity key={department} style={styles.departmentCard} onPress={handleDepartmentPress}>
        <LinearGradient
          colors={[color + '20', color + '10']}
          style={styles.departmentGradient}
        >
          <View style={styles.departmentHeader}>
            <View style={[styles.departmentIconContainer, { backgroundColor: color }]}>
              <Ionicons name={icon as any} size={24} color={COLORS.text.white} />
            </View>
            <Text style={styles.departmentName}>{departmentName} Department</Text>
          </View>
          
          <View style={styles.departmentStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total Issues</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: COLORS.success }]}>{stats.resolved}</Text>
              <Text style={styles.statLabel}>Resolved</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: COLORS.warning }]}>{stats.pending}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>
          
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${(stats.resolved / stats.total) * 100}%`,
                    backgroundColor: color 
                  }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round((stats.resolved / stats.total) * 100)}% Resolved
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const renderQuickStats = () => {
    if (!analytics) return null;

    return (
      <View style={styles.quickStatsContainer}>
        <Text style={styles.sectionTitle}>📊 Quick Overview</Text>
        <View style={styles.quickStatsGrid}>
          <View style={[styles.quickStatCard, { borderLeftColor: COLORS.success }]}>
            <Text style={styles.quickStatNumber}>{analytics.totalIssues}</Text>
            <Text style={styles.quickStatLabel}>Total Issues</Text>
            <Ionicons name="document-text" size={20} color={COLORS.success} />
          </View>
          
          <View style={[styles.quickStatCard, { borderLeftColor: COLORS.warning }]}>
            <Text style={styles.quickStatNumber}>{analytics.pendingIssues}</Text>
            <Text style={styles.quickStatLabel}>Pending</Text>
            <Ionicons name="time" size={20} color={COLORS.warning} />
          </View>
          
          <View style={[styles.quickStatCard, { borderLeftColor: COLORS.info }]}>
            <Text style={styles.quickStatNumber}>{analytics.inProgressIssues}</Text>
            <Text style={styles.quickStatLabel}>In Progress</Text>
            <Ionicons name="construct" size={20} color={COLORS.info} />
          </View>
          
          <View style={[styles.quickStatCard, { borderLeftColor: COLORS.success }]}>
            <Text style={styles.quickStatNumber}>{analytics.resolvedIssues}</Text>
            <Text style={styles.quickStatLabel}>Resolved</Text>
            <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
          </View>
        </View>
      </View>
    );
  };

  const renderChart = () => {
    if (!analytics) return null;

    const chartData = {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        data: analytics.monthlyTrend.map((item: any) => item.count),
        color: (opacity = 1) => `rgba(0, 51, 102, ${opacity})`,
        strokeWidth: 3
      }]
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.sectionTitle}>📈 Monthly Trend</Text>
        {/* Chart temporarily disabled for debugging */}
        <View style={styles.chartPlaceholder}>
          <Text style={styles.chartPlaceholderText}>📈 Monthly Trend Chart</Text>
          <Text style={styles.chartPlaceholderSubtext}>Chart temporarily disabled</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading Dashboard...</Text>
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
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>🏛️ Municipality Dashboard</Text>
            <Text style={styles.headerSubtitle}>Government of Jharkhand</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.notificationButton}>
              <Ionicons name="notifications" size={24} color={COLORS.text.primary} />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationCount}>{analytics?.pendingIssues || 0}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderQuickStats()}
        
        <View style={styles.departmentsContainer}>
          <Text style={styles.sectionTitle}>🏢 Department Overview</Text>
          <View style={styles.departmentsGrid}>
            {analytics?.departmentStats && Object.entries(analytics.departmentStats).map(([dept, stats]) =>
              renderDepartmentCard(dept, stats)
            )}
          </View>
        </View>

        {renderChart()}

        <View style={styles.recentIssuesContainer}>
          <Text style={styles.sectionTitle}>🚨 Recent Issues</Text>
          {issues.slice(0, 5).map((issue) => (
            <TouchableOpacity key={issue.id} style={styles.issueCard}>
              <View style={styles.issueHeader}>
                <View style={[styles.issueDepartmentBadge, { backgroundColor: getDepartmentColor(issue.department) }]}>
                  <Ionicons name={getDepartmentIcon(issue.department) as any} size={16} color={COLORS.text.white} />
                </View>
                <View style={styles.issueInfo}>
                  <Text style={styles.issueTitle} numberOfLines={1}>{issue.title}</Text>
                  <Text style={styles.issueLocation} numberOfLines={1}>{issue.location.address}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
                  <Text style={styles.statusText}>{issue.status.toUpperCase()}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    textShadowColor: 'rgba(255, 255, 255, 0.6)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  headerRight: {
    position: 'relative',
  },
  notificationButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.round,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.danger,
    borderRadius: BORDER_RADIUS.round,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.bold,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  quickStatsContainer: {
    marginBottom: SPACING.xl,
  },
  quickStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickStatCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    width: '48%',
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    ...SHADOWS.small,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quickStatNumber: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  quickStatLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  departmentsContainer: {
    marginBottom: SPACING.xl,
  },
  departmentsGrid: {
    gap: SPACING.md,
  },
  departmentCard: {
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },
  departmentGradient: {
    padding: SPACING.lg,
  },
  departmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  departmentIconContainer: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.round,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  departmentName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    flex: 1,
  },
  departmentStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  progressContainer: {
    marginTop: SPACING.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.sm,
  },
  progressText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  chartContainer: {
    marginBottom: SPACING.xl,
  },
  chart: {
    borderRadius: BORDER_RADIUS.md,
    marginVertical: SPACING.md,
  },
  chartPlaceholder: {
    height: 220,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  chartPlaceholderText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  chartPlaceholderSubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  recentIssuesContainer: {
    marginBottom: SPACING.xl,
  },
  issueCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.small,
  },
  issueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  issueDepartmentBadge: {
    width: 32,
    height: 32,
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
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  issueLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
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
  bottomPadding: {
    height: SPACING.xl,
  },
});

export default EnhancedDashboard;
