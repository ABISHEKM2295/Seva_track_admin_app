import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import GradientBackground from '../../components/GradientBackground';
import PhotoUpload from '../../components/PhotoUpload';
import apiService from '../../services/api';

const ReportIssue = ({ navigation }: any) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [department, setDepartment] = useState<'water' | 'drainage' | 'electrical' | 'road' | 'others'>('water');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [address, setAddress] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      setGettingLocation(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission',
          'Location permission is required to report issues accurately.',
          [{ text: 'OK' }]
        );
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      // Reverse geocoding to get address
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      if (reverseGeocode.length > 0) {
        const addr = reverseGeocode[0];
        const fullAddress = `${addr.name || ''} ${addr.street || ''}, ${addr.city || ''}, ${addr.region || ''} - ${addr.postalCode || ''}`;
        setAddress(fullAddress.trim());
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Failed to get current location');
    } finally {
      setGettingLocation(false);
    }
  };

  const validateForm = () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter issue title');
      return false;
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter issue description');
      return false;
    }
    if (!category.trim()) {
      Alert.alert('Error', 'Please select issue category');
      return false;
    }
    if (!reporterName.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return false;
    }
    if (!reporterPhone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return false;
    }
    if (!address.trim()) {
      Alert.alert('Error', 'Please enter issue location');
      return false;
    }
    if (photos.length === 0) {
      Alert.alert('Error', 'Please add at least one photo of the issue');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const issueData = {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        department,
        priority,
        location: {
          address: address.trim(),
          coordinates: location || { latitude: 23.3441, longitude: 85.3096 }, // Default to Ranchi
        },
        reportedBy: {
          name: reporterName.trim(),
          phone: reporterPhone.trim(),
          email: reporterEmail.trim() || undefined,
        },
        images: photos,
        status: 'pending' as const,
      };

      await apiService.createIssue(issueData);

      Alert.alert(
        'Success!',
        'Your issue has been reported successfully. You will receive updates on the progress.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setTitle('');
              setDescription('');
              setCategory('');
              setDepartment('water');
              setPriority('medium');
              setReporterName('');
              setReporterPhone('');
              setReporterEmail('');
              setAddress('');
              setPhotos([]);
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error submitting issue:', error);
      Alert.alert('Error', 'Failed to submit issue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getDepartmentColor = (dept: string) => {
    switch (dept) {
      case 'water': return '#2196F3';
      case 'drainage': return '#4CAF50';
      case 'electrical': return '#FF9800';
      case 'road': return '#F44336';
      default: return '#9C27B0';
    }
  };

  const getDepartmentIcon = (dept: string) => {
    switch (dept) {
      case 'water': return 'water';
      case 'drainage': return 'layers';
      case 'electrical': return 'flash';
      case 'road': return 'car';
      default: return 'construct';
    }
  };

  return (
    <GradientBackground>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#003366" />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.title}>Report Civic Issue</Text>
            <Text style={styles.subtitle}>Help us improve your community</Text>
          </View>
        </View>

        {/* Issue Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Issue Information</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Issue Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="Brief title describing the issue"
              placeholderTextColor="#999"
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Detailed description of the issue, including when you noticed it and how it affects the community"
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Infrastructure, Public Safety, Sanitation"
              placeholderTextColor="#999"
              value={category}
              onChangeText={setCategory}
            />
          </View>

          <View style={styles.pickerGroup}>
            <Text style={styles.label}>Department *</Text>
            <View style={[styles.pickerContainer, { borderColor: getDepartmentColor(department) }]}>
              <View style={styles.pickerHeader}>
                <Ionicons
                  name={getDepartmentIcon(department)}
                  size={20}
                  color={getDepartmentColor(department)}
                />
                <Text style={[styles.pickerHeaderText, { color: getDepartmentColor(department) }]}>
                  {department.charAt(0).toUpperCase() + department.slice(1)} Department
                </Text>
              </View>
              <Picker
                selectedValue={department}
                onValueChange={(value) => setDepartment(value)}
                style={styles.picker}
              >
                <Picker.Item label="Water Department" value="water" />
                <Picker.Item label="Drainage Department" value="drainage" />
                <Picker.Item label="Electrical Department" value="electrical" />
                <Picker.Item label="Road Department" value="road" />
                <Picker.Item label="Others" value="others" />
              </Picker>
            </View>
          </View>

          <View style={styles.pickerGroup}>
            <Text style={styles.label}>Priority Level</Text>
            <View style={styles.priorityButtons}>
              {(['low', 'medium', 'high'] as const).map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.priorityButton,
                    priority === level && styles.selectedPriorityButton,
                    { borderColor: level === 'high' ? '#F44336' : level === 'medium' ? '#FF9800' : '#4CAF50' }
                  ]}
                  onPress={() => setPriority(level)}
                >
                  <Text style={[
                    styles.priorityButtonText,
                    priority === level && styles.selectedPriorityButtonText,
                    { color: level === 'high' ? '#F44336' : level === 'medium' ? '#FF9800' : '#4CAF50' }
                  ]}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Location Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location Information</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Address *</Text>
            <View style={styles.locationInputContainer}>
              <TextInput
                style={[styles.input, styles.locationInput]}
                placeholder="Enter the exact location of the issue"
                placeholderTextColor="#999"
                value={address}
                onChangeText={setAddress}
                multiline
              />
              <TouchableOpacity
                style={styles.locationButton}
                onPress={getCurrentLocation}
                disabled={gettingLocation}
              >
                {gettingLocation ? (
                  <ActivityIndicator size="small" color="#007AFF" />
                ) : (
                  <Ionicons name="location" size={20} color="#007AFF" />
                )}
              </TouchableOpacity>
            </View>
            {location && (
              <Text style={styles.coordinatesText}>
                📍 {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </Text>
            )}
          </View>
        </View>

        {/* Reporter Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Information</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Your full name"
              placeholderTextColor="#999"
              value={reporterName}
              onChangeText={setReporterName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="+91 XXXXX XXXXX"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              value={reporterPhone}
              onChangeText={setReporterPhone}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="your.email@example.com"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              value={reporterEmail}
              onChangeText={setReporterEmail}
            />
          </View>
        </View>

        {/* Photo Upload */}
        <View style={styles.section}>
          <PhotoUpload
            title="Issue Photos *"
            onPhotosSelected={setPhotos}
            maxPhotos={5}
            existingPhotos={photos}
          />
          <Text style={styles.photoHint}>
            📸 Please take clear photos showing the issue from different angles
          </Text>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Ionicons name="send" size={20} color="#FFF" />
              <Text style={styles.submitButtonText}>Submit Issue Report</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Your report will be reviewed and assigned to the appropriate department within 24 hours.
          </Text>
        </View>
      </ScrollView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  backButton: {
    padding: 8,
    marginRight: 15,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#DDD',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  textArea: {
    minHeight: 100,
  },
  pickerGroup: {
    marginBottom: 20,
  },
  pickerContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  pickerHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  picker: {
    height: 50,
  },
  priorityButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  priorityButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    marginHorizontal: 4,
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  selectedPriorityButton: {
    backgroundColor: '#F8F9FA',
  },
  priorityButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  selectedPriorityButtonText: {
    fontWeight: 'bold',
  },
  locationInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationInput: {
    flex: 1,
    marginRight: 10,
  },
  locationButton: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  coordinatesText: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    fontFamily: 'monospace',
  },
  photoHint: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 8,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#CCC',
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  footer: {
    marginTop: 20,
    marginBottom: 40,
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default ReportIssue;
