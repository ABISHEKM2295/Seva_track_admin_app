import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const FieldWorkerProfile = () => {
  const { user } = useUser();
  const [workHistory, setWorkHistory] = useState<Issue[]>([]);
  const [stats, setStats] = useState({
    totalCompleted: 0,
    thisMonth: 0,
    avgRating: 0,
    totalAssigned: 0,
    completionRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      
      // Load completed tasks
      const completedTasks = await firebaseService.getIssues({
        assignedTo: user?.id,
        status: 'resolved',
      });
      
      // Load all assigned tasks for stats
      const allAssignedTasks = await firebaseService.getIssues({
        assignedTo: user?.id,
      });

      setWorkHistory(completedTasks.slice(0, 10)); // Show last 10 completed tasks
      
      // Calculate stats
      const totalCompleted = completedTasks.length;
      const totalAssigned = allAssignedTasks.length;
      const completionRate = totalAssigned > 0 ? (totalCompleted / totalAssigned) * 100 : 0;
      
      // This month completed tasks
      const thisMonth = completedTasks.filter(task => {
        const taskDate = new Date(task.resolvedAt || task.updatedAt);
        const now = new Date();
        return taskDate.getMonth() === now.getMonth() && taskDate.getFullYear() === now.getFullYear();
      }).length;

      setStats({
        totalCompleted,
        thisMonth,
        avgRating: 4.2, // Mock rating
        totalAssigned,
        completionRate,
      });
      
    } catch (error) {
      console.error('Error loading profile data:', error);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProfileData();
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
      <View style={styles.headerContent}>
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={40} color={COLORS.text.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{user?.name || 'Field Worker'}</Text>
            <Text style={styles.userDepartment}>
              🇮🇳 {user?.department ? user.department.charAt(0).toUpperCase() + user.department.slice(1) : 'Government'} Department
            </Text>
            <Text style={styles.userRole}>Government Field Worker</Text>
          </View>
        </View>
        
        <View style={styles.ratingContainer}>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.ratingText}>{stats.avgRating}</Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );

  const renderStatsCards = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { borderLeftColor: COLORS.success }]}>
          <Text style={[styles.statValue, { color: COLORS.success }]}>{stats.totalCompleted}</Text>
          <Text style={styles.statLabel}>Total Completed</Text>
        </View>
        
        <View style={[styles.statCard, { borderLeftColor: COLORS.info }]}>
          <Text style={[styles.statValue, { color: COLORS.info }]}>{stats.thisMonth}</Text>
          <Text style={styles.statLabel}>This Month</Text>
        </View>
        
        <View style={[styles.statCard, { borderLeftColor: COLORS.warning }]}>
          <Text style={[styles.statValue, { color: COLORS.warning }]}>{stats.totalAssigned}</Text>
          <Text style={styles.statLabel}>Total Assigned</Text>
        </View>
        
        <View style={[styles.statCard, { borderLeftColor: COLORS.primary }]}>
          <Text style={[styles.statValue, { color: COLORS.primary }]}>{stats.completionRate.toFixed(1)}%</Text>
          <Text style={styles.statLabel}>Success Rate</Text>
        </View>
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
          <ActivityIndicator size="large" color={COLORS.text.primary} />
          <Text style={styles.loadingText}>Loading Profile...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {renderStatsCards()}
        
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>📋 Recent Work History</Text>
          
          {workHistory.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color={COLORS.text.secondary} />
              <Text style={styles.emptyText}>No completed tasks yet</Text>
              <Text style={styles.emptySubtext}>Your completed work will appear here</Text>
            </View>
          ) : (
            workHistory.map((task) => (
              <View key={task.id} style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <View style={[styles.departmentIcon, { backgroundColor: getDepartmentColor(task.department) }]}>
                    <Ionicons name={getDepartmentIcon(task.department)} size={20} color="#fff" />
                  </View>
                  <View style={styles.historyInfo}>
                    <Text style={styles.historyTitle} numberOfLines={2}>{task.title}</Text>
                    <Text style={styles.historyLocation} numberOfLines={1}>
                      📍 {task.location.address}
                    </Text>
                  </View>
                  <View style={styles.completedBadge}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                    <Text style={styles.completedText}>Done</Text>
                  </View>
                </View>
                
                <Text style={styles.historyDate}>
                  Completed: {new Date(task.resolvedAt || task.updatedAt).toLocaleDateString('en-IN')}
                </Text>
                
                {task.completionNotes && (
                  <Text style={styles.historyNotes} numberOfLines={2}>
                    📝 {task.completionNotes}
                  </Text>
                )}
              </View>
            ))
          )}
        </View>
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
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    color: COLORS.text.primary,
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  userDepartment: {
    color: COLORS.text.secondary,
    fontSize: FONTS.sizes.sm,
    marginTop: 4,
    textShadowColor: 'rgba(255, 255, 255, 0.6)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  userRole: {
    color: COLORS.text.secondary,
    fontSize: FONTS.sizes.xs,
    marginTop: 2,
    textShadowColor: 'rgba(255, 255, 255, 0.6)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  ratingContainer: {
    alignItems: 'flex-end',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  ratingText: {
    color: COLORS.text.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.medium,
    marginLeft: 4,
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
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
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    width: '48%',
    marginBottom: SPACING.sm,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  statValue: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  historySection: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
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
  historyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  departmentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  historyInfo: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  historyTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  historyLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  completedText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.success,
    fontWeight: FONTS.weights.medium,
    marginLeft: 4,
  },
  historyDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    marginBottom: SPACING.xs,
  },
  historyNotes: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
});

export default FieldWorkerProfile;
