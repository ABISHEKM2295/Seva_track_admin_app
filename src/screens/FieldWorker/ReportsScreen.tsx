import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import firebaseService, { Report } from '../../services/firebaseService';
import { COLORS } from '../../constants/theme';

interface FieldWorkerReportsScreenProps {
  route?: {
    params?: {
      userDepartment?: string;
    };
  };
}

export default function FieldWorkerReportsScreen({ route }: FieldWorkerReportsScreenProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  
  // Get user department from route params or default to 'Sanitation'
  const userDepartment = route?.params?.userDepartment || 'Sanitation';

  useEffect(() => {
    loadReports();
  }, [selectedFilter]);

  const loadReports = async () => {
    try {
      setLoading(true);
      let fetchedReports: Report[] = [];
      
      if (selectedFilter === 'all') {
        // Fetch all reports (for admin view)
        fetchedReports = await firebaseService.getReports();
      } else if (selectedFilter === 'my_department') {
        // Fetch only reports for the field worker's department
        fetchedReports = await firebaseService.getReportsByDepartment(userDepartment);
      } else {
        // Fetch reports for specific department filter
        fetchedReports = await firebaseService.getReportsByDepartment(selectedFilter);
      }
      
      setReports(fetchedReports);
    } catch (error) {
      console.error('Error loading reports:', error);
      Alert.alert('Error', 'Failed to load reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high':
        return '#FF6B6B';
      case 'medium':
        return '#FFD93D';
      case 'low':
        return '#6BCF7F';
      default:
        return '#95A5A6';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '#F39C12';
      case 'assigned':
        return '#3498DB';
      case 'in_progress':
        return '#9B59B6';
      case 'resolved':
        return '#27AE60';
      case 'rejected':
        return '#E74C3C';
      default:
        return '#95A5A6';
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const renderReport = ({ item }: { item: Report }) => (
    <TouchableOpacity style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <View style={styles.reportTitleContainer}>
          <Text style={styles.reportCategory}>{item.category}</Text>
          <Text style={styles.reportDepartment}>{item.department}</Text>
        </View>
        <View style={styles.statusContainer}>
          <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(item.severity) }]}>
            <Text style={styles.badgeText}>{item.severity.toUpperCase()}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.badgeText}>{item.status.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.reportDescription} numberOfLines={3}>
        {item.description}
      </Text>

      <View style={styles.locationContainer}>
        <Ionicons name="location-outline" size={16} color="#666" />
        <Text style={styles.locationText} numberOfLines={1}>
          {item.location.address}
        </Text>
      </View>

      <View style={styles.reportFooter}>
        <View style={styles.userContainer}>
          <Ionicons name="person-outline" size={16} color="#666" />
          <Text style={styles.userText}>{item.user.email}</Text>
        </View>
        <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
      </View>

      {item.images && item.images.length > 0 && (
        <View style={styles.imagesContainer}>
          <Text style={styles.imagesLabel}>Images ({item.images.length}):</Text>
          <FlatList
            horizontal
            data={item.images.slice(0, 3)}
            keyExtractor={(_, index) => index.toString()}
            renderItem={({ item: image }) => (
              <View style={styles.imageContainer}>
                {image.url ? (
                  <Image source={{ uri: image.url }} style={styles.reportImage} />
                ) : image.base64 ? (
                  <Image source={{ uri: `data:${image.mimeType || 'image/jpeg'};base64,${image.base64}` }} style={styles.reportImage} />
                ) : (
                  <View style={[styles.reportImage, styles.placeholderImage]}>
                    <Ionicons name="image-outline" size={24} color="#999" />
                  </View>
                )}
              </View>
            )}
            showsHorizontalScrollIndicator={false}
          />
        </View>
      )}

      {item.tags && item.tags.length > 0 && (
        <View style={styles.tagsContainer}>
          {item.tags.slice(0, 3).map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
          {item.tags.length > 3 && (
            <Text style={styles.moreTagsText}>+{item.tags.length - 3} more</Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );

  const filterOptions = [
    { key: 'my_department', label: `My Dept (${userDepartment})` },
    { key: 'all', label: 'All Reports' },
    { key: 'Sanitation', label: 'Sanitation' },
    { key: 'Drainage', label: 'Drainage' },
    { key: 'Water', label: 'Water' },
    { key: 'Electrical', label: 'Electrical' },
    { key: 'Road', label: 'Road' },
  ];

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Municipal Reports</Text>
          <Text style={styles.subtitle}>Department: {userDepartment}</Text>
        </View>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <FlatList
            horizontal
            data={filterOptions}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedFilter === item.key && styles.activeFilterButton,
                ]}
                onPress={() => setSelectedFilter(item.key)}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    selectedFilter === item.key && styles.activeFilterButtonText,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
            showsHorizontalScrollIndicator={false}
          />
        </View>

        {/* Reports List */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.text.primary} />
            <Text style={styles.loadingText}>Loading reports...</Text>
          </View>
        ) : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id}
            renderItem={renderReport}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="document-outline" size={64} color="#ccc" />
                <Text style={styles.emptyText}>No reports found</Text>
                <Text style={styles.emptySubtext}>
                  {selectedFilter === 'my_department'
                    ? `No reports available for ${userDepartment} department`
                    : 'Try adjusting your filter or refresh the list'}
                </Text>
              </View>
            }
            contentContainerStyle={reports.length === 0 ? styles.emptyListContainer : undefined}
          />
        )}

        {/* Stats Footer */}
        <View style={styles.statsFooter}>
          <Text style={styles.statsText}>
            Showing {reports.length} report{reports.length !== 1 ? 's' : ''}
            {selectedFilter === 'my_department' && ` for ${userDepartment}`}
          </Text>
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#E8F4FD',
    marginTop: 4,
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  activeFilterButton: {
    backgroundColor: '#fff',
  },
  filterButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: '#007AFF',
  },
  reportCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reportTitleContainer: {
    flex: 1,
  },
  reportCategory: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 2,
  },
  reportDepartment: {
    fontSize: 14,
    color: '#7F8C8D',
    fontWeight: '500',
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  reportDescription: {
    fontSize: 14,
    color: '#34495E',
    lineHeight: 20,
    marginBottom: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  imagesContainer: {
    marginBottom: 12,
  },
  imagesLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2C3E50',
    marginBottom: 8,
  },
  imageContainer: {
    marginRight: 8,
  },
  reportImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  placeholderImage: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  tag: {
    backgroundColor: '#E8F4FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
  moreTagsText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.text.primary,
    marginTop: 12,
    fontSize: 16,
    textShadowColor: 'rgba(255, 255, 255, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  emptyListContainer: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#E8F4FD',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  statsFooter: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  statsText: {
    color: '#E8F4FD',
    fontSize: 14,
  },
});
