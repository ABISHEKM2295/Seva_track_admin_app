import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Feather from "react-native-vector-icons/Feather";
import EnhancedDashboard from "../screens/MunicipalityAdmin/EnhancedDashboard";
import DepartmentDetailView from "../screens/MunicipalityAdmin/DepartmentDetailView";
import EnhancedDepartmentManagement from "../screens/MunicipalityAdmin/EnhancedDepartmentManagement";
import OverallAnalytics from "../screens/MunicipalityAdmin/OverallAnalytics";
import MunicipalitySettings from "../screens/MunicipalityAdmin/Settings";
import EnhancedAllComplaints from "../screens/MunicipalityAdmin/EnhancedAllComplaints";
import StaffManagement from "../screens/MunicipalityAdmin/StaffManagement";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Dashboard Stack Navigator
const DashboardStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardMain" component={EnhancedDashboard} />
      <Stack.Screen name="DepartmentDetailView" component={DepartmentDetailView} />
      <Stack.Screen name="StaffManagement" component={StaffManagement} />
    </Stack.Navigator>
  );
};

// All Complaints Stack Navigator  
const ComplaintsStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AllComplaintsMain" component={EnhancedAllComplaints} />
      <Stack.Screen name="StaffManagement" component={StaffManagement} />
    </Stack.Navigator>
  );
};

const MunicipalityAdminNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#FF9933",
        tabBarInactiveTintColor: "gray",
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 1,
          borderTopColor: "#e0e0e0",
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="AllComplaints"
        component={ComplaintsStack}
        options={{
          tabBarLabel: "All Issues",
          tabBarIcon: ({ color, size }) => (
            <Feather name="alert-circle" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Departments"
        component={EnhancedDepartmentManagement}
        options={{
          tabBarLabel: "Departments",
          tabBarIcon: ({ color, size }) => (
            <Feather name="layers" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={OverallAnalytics}
        options={{
          tabBarLabel: "Analytics",
          tabBarIcon: ({ color, size }) => (
            <Feather name="bar-chart-2" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={MunicipalitySettings}
        options={{
          tabBarLabel: "Settings",
          tabBarIcon: ({ color, size }) => (
            <Feather name="settings" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MunicipalityAdminNavigator;
