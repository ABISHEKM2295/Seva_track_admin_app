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
import { LineChart, BarChart, PieChart } from "react-native-chart-kit";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRoute, useNavigation } from '@react-navigation/native';
import firebaseService, { Issue, FieldWorker, DepartmentData } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const { width: screenWidth } = Dimensions.get("window");

interface RouteParams {
  department: string;
  departmentName: string;
}

const DepartmentDetailView = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { department, departmentName } = route.params as RouteParams;
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<FieldWorker[]>([]);
  const [departmentStats, setDepartmentStats] = useState<any>(null);

  useEffect(() => {
    loadDepartmentData();
  }, [department]);

  const loadDepartmentData = async () => {
    try {
      setLoading(true);
      
      // Load department-specific issues
      const allIssues = await firebaseService.getIssues({ department });
      setIssues(allIssues);
      
      // Load department field workers
      const workers = await firebaseService.getFieldWorkers(department);
      setFieldWorkers(workers);
      
      // Calculate department statistics
      const stats = calculateDepartmentStats(allIssues, workers);
      setDepartmentStats(stats);
      
    } catch (error) {
      console.error('Error loading department data:', error);
      Alert.alert('Error', 'Failed to load department data');
    } finally {
      setLoading(false);
    }
  };

  const calculateDepartmentStats = (issues: Issue[], workers: FieldWorker[]) => {
    const totalIssues = issues.length;
    const pendingIssues = issues.filter(issue => issue.status === 'pending').length;
    const assignedIssues = issues.filter(issue => issue.status === 'assigned').length;
    const inProgressIssues = issues.filter(issue => issue.status === 'in_progress').length;
    const resolvedIssues = issues.filter(issue => issue.status === 'resolved').length;
    
    const resolutionRate = totalIssues > 0 ? (resolvedIssues / totalIssues) * 100 : 0;
    const activeWorkers = workers.filter(worker => worker.isActive).length;
    
    return {
      totalIssues,
      pendingIssues,
      assignedIssues,
      inProgressIssues,
      resolvedIssues,
      resolutionRate,
      totalWorkers: workers.length,
      activeWorkers,
      avgRating: workers.length > 0 ? workers.reduce((sum, w) => sum + w.rating, 0) / workers.length : 0
    };
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDepartmentData();
    setRefreshing(false);
  };

  const getDepartmentIcon = (dept: string): any => {
    switch (dept) {
      case 'water': return 'water';
      case 'drainage': return 'layers';
      case 'electrical': return 'flash';
      case 'road': return 'car';
      default: return 'construct';
    }
  };

  const getDepartmentColor = (dept: string) => {
    switch (dept) {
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

  const renderHeader = () => (
    <LinearGradient
      colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
      style={styles.header}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <View style={styles.headerContent}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text.white} />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <View style={[styles.departmentIconLarge, { backgroundColor: getDepartmentColor(department) }]}>
            <Ionicons name={getDepartmentIcon(department)} size={32} color="#fff" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>{departmentName}</Text>
            <Text style={styles.headerSubtitle}>🇮🇳 Government of Jharkhand</Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
          <Ionicons name="refresh" size={24} color={COLORS.text.white} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );

  const renderStatsCards = () => {
    if (!departmentStats) return null;

    const statsData = [
      { title: 'Total Issues', value: departmentStats.totalIssues, icon: 'document-text-outline' as any, color: COLORS.primary },
      { title: 'Pending', value: departmentStats.pendingIssues, icon: 'time-outline' as any, color: COLORS.warning },
      { title: 'In Progress', value: departmentStats.inProgressIssues, icon: 'construct-outline' as any, color: COLORS.primary },
      { title: 'Resolved', value: departmentStats.resolvedIssues, icon: 'checkmark-circle-outline' as any, color: COLORS.success },
      { title: 'Active Workers', value: departmentStats.activeWorkers, icon: 'people-outline' as any, color: COLORS.info },
      { title: 'Resolution Rate', value: `${departmentStats.resolutionRate.toFixed(1)}%`, icon: 'trending-up-outline' as any, color: COLORS.tertiary },
    ];

    return (
      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>📊 Department Statistics</Text>
        <View style={styles.statsGrid}>
          {statsData.map((stat, index) => (
            <View key={index} style={[styles.statCard, { borderLeftColor: stat.color }]}>
              <View style={styles.statHeader}>
                <Ionicons name={stat.icon} size={24} color={stat.color} />
                <Text style={styles.statValue}>{stat.value}</Text>
              </View>
              <Text style={styles.statTitle}>{stat.title}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderChart = () => {
    if (!departmentStats) return null;

    const chartData = {
      labels: ['Pending', 'Assigned', 'In Progress', 'Resolved'],
      datasets: [{
        data: [
          departmentStats.pendingIssues,
          departmentStats.assignedIssues,
          departmentStats.inProgressIssues,
          departmentStats.resolvedIssues
        ]
      }]
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.sectionTitle}>📈 Issue Status Distribution</Text>
        <BarChart
          data={chartData}
          width={screenWidth - 40}
          height={220}
          yAxisLabel=""
          yAxisSuffix=""
          chartConfig={{
            backgroundColor: COLORS.surface,
            backgroundGradientFrom: COLORS.surface,
            backgroundGradientTo: COLORS.surface,
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(0, 51, 102, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(33, 37, 41, ${opacity})`,
            style: {
              borderRadius: BORDER_RADIUS.md,
            },
            propsForLabels: {
              fontSize: 12,
            },
          }}
          style={styles.chart}
        />
      </View>
    );
  };

  const renderFieldWorkers = () => (
    <View style={styles.workersContainer}>
      <Text style={styles.sectionTitle}>👥 Field Workers ({fieldWorkers.length})</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {fieldWorkers.map((worker) => (
          <View key={worker.id} style={styles.workerCard}>
            <View style={[styles.workerAvatar, { backgroundColor: getDepartmentColor(department) }]}>
              <Text style={styles.workerAvatarText}>
                {worker.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </Text>
            </View>
            <Text style={styles.workerName}>{worker.name}</Text>
            <View style={styles.workerStats}>
              <View style={styles.workerStat}>
                <Ionicons name="star" size={14} color={COLORS.warning} />
                <Text style={styles.workerStatText}>{worker.rating.toFixed(1)}</Text>
              </View>
              <View style={styles.workerStat}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                <Text style={styles.workerStatText}>{worker.completedIssues.length}</Text>
              </View>
            </View>
            <View style={[styles.workerStatus, { 
              backgroundColor: worker.isActive ? COLORS.success : COLORS.danger 
            }]}>
              <Text style={styles.workerStatusText}>
                {worker.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );

  const renderRecentIssues = () => (
    <View style={styles.issuesContainer}>
      <Text style={styles.sectionTitle}>🚨 Recent Issues ({issues.length})</Text>
      {issues.slice(0, 5).map((issue) => (
        <View key={issue.id} style={styles.issueCard}>
          <View style={styles.issueHeader}>
            <View style={[styles.issueStatus, { backgroundColor: getStatusColor(issue.status) }]}>
              <Text style={styles.issueStatusText}>
                {issue.status.replace('_', ' ').toUpperCase()}
              </Text>
            </View>
            <Text style={styles.issuePriority}>
              {issue.priority === 'high' ? '🔴' : issue.priority === 'medium' ? '🟡' : '🟢'} {issue.priority.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.issueTitle}>{issue.title}</Text>
          <Text style={styles.issueDescription} numberOfLines={2}>
            {issue.description}
          </Text>
          <View style={styles.issueFooter}>
            <Text style={styles.issueLocation}>📍 {issue.location.address}</Text>
            <Text style={styles.issueDate}>
              {new Date(issue.createdAt).toLocaleDateString('en-IN')}
            </Text>
          </View>
        </View>
      ))}
      
      {issues.length > 5 && (
        <TouchableOpacity style={styles.viewAllButton}>
          <Text style={styles.viewAllText}>View All Issues ({issues.length})</Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
        </TouchableOpacity>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color={COLORS.text.primary} />
          <Text style={styles.loadingText}>Loading {departmentName} Data...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderStatsCards()}
        {renderChart()}
        {renderFieldWorkers()}
        {renderRecentIssues()}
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
  backButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.round,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.md,
  },
  departmentIconLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
  },
  headerSubtitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.sm,
    opacity: 0.9,
    marginTop: 2,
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
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  statsContainer: {
    marginBottom: SPACING.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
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
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  statTitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  chartContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  chart: {
    borderRadius: BORDER_RADIUS.md,
  },
  workersContainer: {
    marginBottom: SPACING.lg,
  },
  workerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginRight: SPACING.md,
    width: 140,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  workerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  workerAvatarText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
  },
  workerName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  workerStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: SPACING.xs,
  },
  workerStat: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  workerStatText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginLeft: 2,
  },
  workerStatus: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  workerStatusText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  issuesContainer: {
    marginBottom: SPACING.lg,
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  issueStatus: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  issueStatusText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
  },
  issuePriority: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.secondary,
  },
  issueTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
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
  },
  issueLocation: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    flex: 1,
  },
  issueDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.sm,
    ...SHADOWS.small,
  },
  viewAllText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    marginRight: SPACING.xs,
  },
});

export default DepartmentDetailView;
