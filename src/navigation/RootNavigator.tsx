import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "../screens/Auth/LoginScreen";
import AdminNavigator from "./AdminNavigator";
import MunicipalityAdminNavigator from "./MunicipalityAdminNavigator";
import DepartmentAdminNavigator from "./DepartmentAdminNavigator";
import FieldWorkerNavigator from "./FieldWorkerNavigator";
import { useUser } from "../contexts/UserContext";

export type RootStackParamList = {
  Login: undefined;
  MunicipalityAdmin: undefined;
  DepartmentAdmin: undefined;
  FieldWorker: undefined;
  Admin: undefined; // Keep for backward compatibility
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const RootNavigator = () => {
  const { isLoggedIn, user } = useUser();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isLoggedIn ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          {user?.role === 'municipality_admin' && (
            <Stack.Screen name="MunicipalityAdmin" component={MunicipalityAdminNavigator} />
          )}
          {user?.role === 'department_admin' && (
            <Stack.Screen name="DepartmentAdmin" component={DepartmentAdminNavigator} />
          )}
          {user?.role === 'field_worker' && (
            <Stack.Screen name="FieldWorker" component={FieldWorkerNavigator} />
          )}
          {!user?.role && (
            <Stack.Screen name="Admin" component={AdminNavigator} />
          )}
        </>
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
