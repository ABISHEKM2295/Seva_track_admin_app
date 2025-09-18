import React, { useState, Fragment } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ScrollView,
  StatusBar,
  ActivityIndicator 
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser, UserRole, Department } from "../../contexts/UserContext";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const LoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("municipality_admin");
  const [department, setDepartment] = useState<Department>("water");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useUser();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const result = await login(email, password, role, role !== "municipality_admin" ? department : undefined);
      
      if (!result.success) {
        Alert.alert("Error", result.error || "Invalid credentials");
      }
    } catch (error) {
      console.error("Login error:", error);
      Alert.alert("Error", "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Fragment>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
      <LinearGradient
        colors={COLORS.gradients.primary}
        style={styles.container}
      >
        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {/* Government Header */}
          <View style={styles.governmentHeader}>
            <View style={styles.emblemContainer}>
              <Text style={styles.emblem}>🇮🇳</Text>
              <View style={styles.tricolorBar}>
                <View style={[styles.colorStripe, { backgroundColor: COLORS.primary }]} />
                <View style={[styles.colorStripe, { backgroundColor: COLORS.secondary }]} />
                <View style={[styles.colorStripe, { backgroundColor: COLORS.tertiary }]} />
              </View>
            </View>
            <Text style={styles.governmentTitle}>Government of Jharkhand</Text>
            <Text style={styles.ministryName}>Ministry of Housing and Urban Affairs</Text>
            <Text style={styles.appTitle}>Civic Issue Reporting System</Text>
            <Text style={styles.tagline}>Serving the Nation with Excellence</Text>
          </View>

          {/* Login Card */}
          <View style={styles.loginCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="shield-checkmark" size={32} color={COLORS.governmentBlue} />
              <Text style={styles.cardTitle}>Secure Login</Text>
              <Text style={styles.cardSubtitle}>Official Government Portal</Text>
            </View>

            <View style={styles.form}>
              {/* Email Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Official Email ID</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your government email"
                    placeholderTextColor={COLORS.text.light}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Enter your password"
                    placeholderTextColor={COLORS.text.light}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    autoComplete="password"
                  />
                  <TouchableOpacity 
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <Ionicons 
                      name={showPassword ? "eye-off" : "eye"} 
                      size={20} 
                      color={COLORS.text.secondary} 
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Role Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Select Your Role</Text>
                <View style={styles.pickerContainer}>
                  <Ionicons name="person-circle" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                  <Picker
                    selectedValue={role}
                    onValueChange={(itemValue) => setRole(itemValue)}
                    style={styles.picker}
                  >
                    <Picker.Item 
                      label="Municipality Administrator" 
                      value="municipality_admin"
                      color={COLORS.text.primary}
                    />
                    <Picker.Item 
                      label="Department Administrator" 
                      value="department_admin"
                      color={COLORS.text.primary}
                    />
                    <Picker.Item 
                      label="Field Worker" 
                      value="field_worker"
                      color={COLORS.text.primary}
                    />
                  </Picker>
                </View>
              </View>

              {/* Department Selection */}
              {role !== "municipality_admin" && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Select Department</Text>
                  <View style={styles.pickerContainer}>
                    <Ionicons name="business" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                    <Picker
                      selectedValue={department}
                      onValueChange={(itemValue) => setDepartment(itemValue)}
                      style={styles.picker}
                    >
                      <Picker.Item 
                        label="Water Department" 
                        value="water"
                        color={COLORS.text.primary}
                      />
                      <Picker.Item 
                        label="Drainage Department" 
                        value="drainage"
                        color={COLORS.text.primary}
                      />
                      <Picker.Item 
                        label="Electrical Department" 
                        value="electrical"
                        color={COLORS.text.primary}
                      />
                      <Picker.Item 
                        label="Road Department" 
                        value="road"
                        color={COLORS.text.primary}
                      />
                      <Picker.Item 
                        label="Others" 
                        value="others"
                        color={COLORS.text.primary}
                      />
                    </Picker>
                  </View>
                </View>
              )}

              {/* Login Button */}
              <TouchableOpacity 
                style={[styles.loginButton, loading && styles.loginButtonDisabled]} 
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.text.white} />
                ) : (
                  <>
                    <Ionicons name="log-in" size={20} color={COLORS.text.white} />
                    <Text style={styles.loginButtonText}>Secure Login</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Government Footer */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>This is an official Government of Jharkhand portal for civic issue reporting.</Text>
                <Text style={styles.copyrightText}>© 2024 Government of Jharkhand. All rights reserved.</Text>
                <View style={styles.helplineContainer}>
                  <Ionicons name="call" size={16} color={COLORS.text.secondary} />
                  <Text style={styles.helplineText}>Helpline: 1800-XXX-XXXX</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </Fragment>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
    paddingTop: SPACING.xl,
  },
  governmentHeader: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  emblemContainer: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  emblem: {
    fontSize: 48,
    marginBottom: SPACING.md,
  },
  tricolorBar: {
    flexDirection: 'row',
    width: 120,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  colorStripe: {
    flex: 1,
    height: '100%',
  },
  governmentTitle: {
    fontSize: FONTS.sizes.xxxl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.governmentBlue,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  ministryName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  appTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.governmentBlue,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  tagline: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  loginCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    ...SHADOWS.large,
    borderTopWidth: 4,
    borderTopColor: COLORS.primary,
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  cardTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  cardSubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  form: {
    gap: SPACING.lg,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.text.light,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  inputIcon: {
    marginRight: SPACING.md,
  },
  input: {
    flex: 1,
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.primary,
    paddingVertical: SPACING.md,
  },
  eyeIcon: {
    padding: SPACING.sm,
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.text.light,
    paddingHorizontal: SPACING.md,
  },
  picker: {
    flex: 1,
    height: 50,
    color: COLORS.text.primary,
  },
  loginButton: {
    backgroundColor: COLORS.governmentBlue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.xl,
    ...SHADOWS.medium,
  },
  loginButtonDisabled: {
    backgroundColor: COLORS.text.light,
  },
  loginButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    marginLeft: SPACING.sm,
  },
  footer: {
    alignItems: 'center',
    paddingTop: SPACING.xl,
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  footerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  copyrightText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  helplineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  helplineText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
    fontWeight: FONTS.weights.medium,
  },
});

export default LoginScreen;
