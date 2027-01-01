import ErrorBoundary from "@/components/common/ErrorBoundary";
import { useEffect, useState } from "react";
import { Alert, Platform, StatusBar, LogBox } from "react-native";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { LanguageProvider } from "@/context/LanguageContext";
import { AppUpdateProvider } from "@/features/app-update";
import { TimeValidationProvider } from "@/features/time-validation";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import NavigationBar from "@/components/navigation/Navbar";
import Splash from "@/components/authentication/Splash";
import ChangePasswordScreen from "@/components/authentication/ChangePasswordScreen";
import LoginScreen from "@/components/authentication/LoginScreen";
import DashboardScreen from "@/components/dashboard/DashboardScreen";
import ViewScreen from "@/components/package/ViewScreen";
import CustomersScreen from "@/components/customer/CustomersScreen";
import SidebarScreen from "@/components/navigation/SidebarScreen";
import ProfileScreen from "@/components/authentication/ProfileScreen";
import AddComplaintScreen from "@/components/complain/AddComplaintScreen";
import ViewComplainScreen from "@/components/complain/ViewComplainScreen";
import ViewCustomerScreen from "@/components/customer/ViewCustomerScreen";
import ReminderScreen from "@/components/reminder/ReminderScreen";
import AddCustomersScreen from "@/components/customer/AddCustomersScreen";
import OtpScreen from "@/components/otp/OtpScreen";
import OtpSuccesfulScreen from "@/components/otp/OtpSuccesfulScreen";
import BannedScreen from "@/components/authentication/BannedScreen";
import EditCustomerScreen from "@/components/customer/EditCustomerScreen";
import OrderScreen from "@/components/order/OrderScreen";
import ScheduleScreen from "@/components/order/ScheduleScreen";
import SelectPaymentMethod from "@/components/order/SelectPaymentMethod";
import OrderSummeryScreen from "@/components/order/OrderSummeryScreen";
import OrderConfirmedScreen from "@/components/order/OrderConfirmedScreen";
import ViewOrdersScreen from "@/components/order/ViewOrdersScreen";
import View_CancelOrderScreen from "@/components/order/ViewCancelOrderScreen";
import SelectOrderType from "@/components/order/SelectOrderType";
import SelectOrderTypeNewCustomer from "@/components/order/SelectOrderTypeNewCustomer";
import CreateCustomPackage from "@/components/order/CreateCustomPackage";
import CratScreen from "@/components/order/CartScreen";
import ExcludeListAdd from "@/components/excludeItems/ExcludeListAdd";
import ExcludeListSummery from "@/components/excludeItems/ExcludeListSummery";
import ExcludeItemEditSummery from "@/components/excludeItems/ExcludeItemEditSummery";
import ExcludeAddMore from "@/components/excludeItems/ExcludeAddMore";
import PrivacyPolicy from "@/components/policies/PrivacyPolicy";
import TermsConditions from "@/components/policies/TermsConditions";
import DateInaccurateScreen from "@/components/common/DateInaccurateScreen";
import NetInfo from "@react-native-community/netinfo";
import AttachGeoLocationScreen from "@/components/location/AttachGeoLocationScreen";
import ViewLocationScreen from "@/components/location/ViewLocationScreen";
import * as ExpoNavigationBar from "expo-navigation-bar";
import { AlertModal, setGlobalAlertListener } from "@/components/common/AlertModal";
import ResidentialAddress from "@/components/location/ResidentialAddress";
import DeliveryAddressBooks from "@/components/location/DeliveryAddressBooks";
import AddDeliveryAddress from "@/components/location/AddDeliveryAddress";
import DeliveryAddress from "@/components/order/DeliveryAddress";
import PackageConfirmation from "@/components/order/PackageConfirmation";
import OrderConfimedOTPScreen from "@/components/otp/OrderConfimedOTPScreen";
import { updateGlobalUnreadCount } from "@/components/reminder/ReminderScreen";
import environment from "@/environment/environment";
import CameraAccess from "@/components/permission/CameraAccess";
import LocationAccess from "@/components/permission/LocationAccess";
import NotificationAccess from "@/components/permission/NotificationAccess";
import socketService from "@/services/socket/socket.service";
import pushNotificationService from "@/services/notification/pushNotification.service";
import { navigationRef } from "@/services/navigation/navigationService";
import PackagesScreen from "@/components/package/Packagesscreen";
import ExistingCustomerDetailsScreen from"@/components/customer/ExistingCustomerDetailsScreen";
import NewCustomerDetailsScreen from "@/components/customer/NewCustomerDetailsScreen";
import MonthlyOrdersTargets from "@/components/orders_targets/MonthlyOrdersTargets";
import TotalValueOfCustomersScreen from "@/components/customer/TotalValueOfCustomersScreen";
import DeveloperScreen from "@/components/developer/DeveloperScreen";
import { FloatingTokenWidget } from "@/components/developer/FloatingTokenWidget";
export { navigationRef };

// Disable console logs in production mode to improve React Native thread performance
if (!__DEV__) {
  console.log = () => {};
  console.warn = () => {};
  console.info = () => {};
  console.debug = () => {};
}

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

LogBox.ignoreLogs([
  "InteractionManager has been deprecated",
  "setBackgroundColorAsync is not supported with edge-to-edge enabled",
  "`expo-notifications` functionality is not fully supported in Expo Go",
]);

// MainTabNavigator component handles the bottom tab navigation and sets up the Android navigation bar appearance.
function MainTabNavigator() {
  useEffect(() => {
    if (Platform.OS === "android") {
      try {
        ExpoNavigationBar.setStyle("dark");
      } catch (e) {
        console.warn("NavigationBar setup error:", e);
      }
    }
  }, []);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: false,
        tabBarStyle: { position: "absolute", backgroundColor: "#fff" },
      })}
      tabBar={(props) => <NavigationBar {...props} />}
    >
      <Tab.Screen name="DashboardScreen" component={DashboardScreen} />
      <Tab.Screen name="ViewOrdersScreen" component={ViewOrdersScreen} />
      <Tab.Screen name="ReminderScreen" component={ReminderScreen} />
      <Tab.Screen name="EditCustomerScreen" component={EditCustomerScreen} />
      <Tab.Screen name="AddComplaintScreen" component={AddComplaintScreen} />
      <Tab.Screen
        options={{
          tabBarHideOnKeyboard: true,
          tabBarVisibilityAnimationConfig: {
            show: { animation: "timing", config: { duration: 0 } },
            hide: { animation: "timing", config: { duration: 0 } },
          },
        }}
        name="CustomersScreen"
        component={CustomersScreen}
      />
    
      <Tab.Screen
        name="OrderConfirmedScreen"
        component={OrderConfirmedScreen as any}
      />
      <Tab.Screen
        name="AddCustomersScreen"
        component={AddCustomersScreen as any}
      />
      <Tab.Screen name="ProfileScreen" component={ProfileScreen} />
      <Tab.Screen name="ViewComplainScreen" component={ViewComplainScreen} />
      <Tab.Screen
              name="ExistingCustomerDetailsScreen"
              component={ExistingCustomerDetailsScreen as any}
            />
            <Tab.Screen
              name="NewCustomerDetailsScreen"
              component={NewCustomerDetailsScreen as any}
            />
             <Tab.Screen
              name="MonthlyOrdersTargets"
              component={MonthlyOrdersTargets as any}
            />
            <Tab.Screen
              name="TotalValueOfCustomersScreen"
              component={TotalValueOfCustomersScreen as any}
            />
    </Tab.Navigator>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const [isOfflineAlertShown, setIsOfflineAlertShown] = useState(false);
  const [alertState, setAlertState] = useState({
    visible: false,
    title: "",
    message: "" as string | React.ReactNode,
    type: "error" as "success" | "error",
    onClose: (() => {}) as () => void,
    autoClose: true,
    showOkButton: undefined as boolean | undefined,
    okButtonText: undefined as string | undefined,
  });

  useEffect(() => {
    socketService.connect();
    pushNotificationService.init();

    const unsubscribe = socketService.onNewNotification((item) => {
      if (typeof item.unreadCount === "number") {
        updateGlobalUnreadCount(item.unreadCount);
      }

      // Display native system default notification
      pushNotificationService.displayLocalNotification(item);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    setGlobalAlertListener((title, message, type, onClose, autoClose, showOkButton, okButtonText) => {
      setAlertState({
        visible: true,
        title,
        message,
        type,
        onClose: () => {
          setAlertState((prev) => ({ ...prev, visible: false }));
          if (onClose) {
            onClose();
          }
        },
        autoClose,
        showOkButton,
        okButtonText,
      });
    });
  }, []);

  useEffect(() => {
    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      if (!state.isConnected && !isOfflineAlertShown) {
        setIsOfflineAlertShown(true);
        Alert.alert(
          "No Internet Connection",
          "Please check your connection and try again.",
          [
            {
              text: "OK",
              onPress: () => {
                setIsOfflineAlertShown(false);
              },
            },
          ],
        );
      }
    });

    return () => {
      unsubscribeNetInfo();
    };
  }, [isOfflineAlertShown]);



  useEffect(() => {
    let isRefreshing = false;
    let isForcingLogout = false;
    let failedQueue: Array<{
      resolve: (token: string) => void;
      reject: (error: any) => void;
    }> = [];

    const setRequestAuthHeader = (reqConfig: any, token: string) => {
      const headers = reqConfig.headers as any;
      if (typeof headers?.set === "function") {
        headers.set("Authorization", `Bearer ${token}`);
      } else {
        reqConfig.headers = headers || {};
        reqConfig.headers["Authorization"] = `Bearer ${token}`;
      }
    };

    const processQueue = (err: any, token: string | null = null) => {
      failedQueue.forEach((prom) => {
        if (err) {
          prom.reject(err);
        } else if (token) {
          prom.resolve(token);
        }
      });
      failedQueue = [];
    };

    const handleForceLogout = async (title: string, message: string) => {
      if (isForcingLogout) return;
      isForcingLogout = true;
      try {
        await AsyncStorage.multiRemove([
          "authToken",
          "refreshToken",
          "tokenStoredTime",
          "tokenExpirationTime",
          "userToken",
        ]);

        Alert.alert(
          title,
          message,
          [
            {
              text: "OK",
              onPress: () => {
                isForcingLogout = false;
                if (navigationRef.isReady()) {
                  navigationRef.reset({
                    index: 0,
                    routes: [{ name: "LoginScreen" }],
                  });
                }
              },
            },
          ],
          { cancelable: false },
        );
      } catch (e) {
        isForcingLogout = false;
        console.error("Failed to handle force logout:", e);
      }
    };

    const requestInterceptor = axios.interceptors.request.use(
      async (config) => {
        const requestUrl = config?.url || "";
        const apiBase = environment.API_BASE_URL || "";
        const isBackendRequest =
          (apiBase && requestUrl.startsWith(apiBase)) ||
          requestUrl.startsWith("/");

        if (!isBackendRequest) {
          return config;
        }

        if (
          requestUrl.includes("/api/auth/login") ||
          requestUrl.includes("/api/auth/refresh-token")
        ) {
          return config;
        }

        const headers = config.headers as any;
        const existingAuth =
          (typeof headers?.get === "function"
            ? headers.get("Authorization") || headers.get("authorization")
            : undefined) ||
          headers?.Authorization ||
          headers?.authorization;

        if (!existingAuth) {
          const storedToken = await AsyncStorage.getItem("authToken");
          if (storedToken) {
            const cleanToken = storedToken.replace(/^["']|["']$/g, "").trim();
            if (cleanToken) {
              setRequestAuthHeader(config, cleanToken);
            }
          }
        }

        return config;
      },
      (error) => Promise.reject(error),
    );

    const interceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        const errorResponse = error.response;
        const requestUrl = originalRequest?.url || "";

        // If error comes from login or refresh-token endpoint itself, allow the screen/caller to handle it
        if (requestUrl.includes("/api/auth/login") || requestUrl.includes("/api/auth/refresh-token")) {
          return Promise.reject(error);
        }

        if (errorResponse && (errorResponse.status === 401 || errorResponse.status === 403)) {
          let currentRouteName = "";
          if (navigationRef.isReady()) {
            const route = navigationRef.getCurrentRoute() as any;
            currentRouteName = route?.name || "";
          }

          // Check if employee account is banned/rejected/not approved
          const isBannedOrRejected =
            errorResponse.data?.statusType === "not_approved" ||
            errorResponse.data?.statusType === "rejected" ||
            errorResponse.data?.statusType === "pending" ||
            errorResponse.data?.message === "This account is not approved" ||
            errorResponse.data?.message === "This account is rejected" ||
            errorResponse.data?.message === "Account status is pending verification";

          if (isBannedOrRejected) {
            if (currentRouteName !== "LoginScreen" && currentRouteName !== "Splash" && currentRouteName !== "BannedScreen") {
              try {
                // Clear auth tokens
                await AsyncStorage.multiRemove([
                  "authToken",
                  "refreshToken",
                  "tokenStoredTime",
                  "tokenExpirationTime",
                  "userToken",
                ]);

                if (navigationRef.isReady()) {
                  navigationRef.reset({
                    index: 0,
                    routes: [{ 
                      name: "BannedScreen",
                      params: { 
                        statusType: errorResponse.data?.statusType,
                        message: errorResponse.data?.message 
                      }
                    }],
                  });
                }
              } catch (e) {
                console.error("Failed to perform force logout for banned account:", e);
              }

              // Return a promise that never resolves or rejects to prevent component error logs
              return new Promise(() => {});
            }
            return Promise.reject(error);
          }

          // Handle 401 Unauthorized (JWT Expired or Invalid Token)
          if (errorResponse.status === 401) {
            if (currentRouteName === "LoginScreen" || currentRouteName === "Splash" || currentRouteName === "BannedScreen") {
              return Promise.reject(error);
            }

            // If already retried with a refreshed token and still failed, do not retry again
            if (originalRequest._retry) {
              await handleForceLogout("Token Expired", "Your token has expired. Please log in again.");
              return new Promise(() => {});
            }

            // If a token refresh is already in progress, queue this request
            if (isRefreshing) {
              return new Promise<string>((resolve, reject) => {
                failedQueue.push({ resolve, reject });
              })
                .then((newToken) => {
                  originalRequest._retry = true;
                  setRequestAuthHeader(originalRequest, newToken);
                  return axios(originalRequest);
                })
                .catch((queueErr) => {
                  if (isForcingLogout) {
                    return new Promise(() => {});
                  }
                  return Promise.reject(queueErr);
                });
            }

            // Start silent token refresh
            originalRequest._retry = true;
            isRefreshing = true;

            const storedRefreshToken = await AsyncStorage.getItem("refreshToken");

            if (!storedRefreshToken) {
              isRefreshing = false;
              await handleForceLogout("Token Expired", "Your token has expired. Please log in again.");
              processQueue(new Error("No refresh token available"), null);
              return new Promise(() => {});
            }

            try {
              const refreshResponse = await axios.post(
                `${environment.API_BASE_URL}api/auth/refresh-token`,
                { refreshToken: storedRefreshToken },
                { timeout: 15000 }
              );

              if (refreshResponse.data?.success && refreshResponse.data?.data?.token) {
                const newAccessToken = refreshResponse.data.data.token;
                const newRefreshToken = refreshResponse.data.data.refreshToken;

                await AsyncStorage.setItem("authToken", newAccessToken);
                if (newRefreshToken) {
                  await AsyncStorage.setItem("refreshToken", newRefreshToken);
                }

                // Update authorization header on original request
                setRequestAuthHeader(originalRequest, newAccessToken);

                // Resolve all waiting requests in the queue
                processQueue(null, newAccessToken);

                // Retry original request seamlessly
                return axios(originalRequest);
              } else {
                throw new Error("Invalid refresh response format");
              }
            } catch (refreshErr) {
              await handleForceLogout("Token Expired", "Your token has expired. Please log in again.");
              processQueue(refreshErr, null);
              return new Promise(() => {});
            } finally {
              isRefreshing = false;
            }
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView
        style={{
          flex: 1,
          paddingBottom: insets ? insets.bottom : 0,
          backgroundColor: "#fff",
        }}
        edges={["top", "right", "left"]}
      >
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <NavigationContainer ref={navigationRef}>
          <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: false }}>
            <Stack.Screen name="Splash" component={Splash} />
            <Stack.Screen name="LoginScreen" component={LoginScreen} />
            <Stack.Screen name="SidebarScreen" component={SidebarScreen} />
            <Stack.Screen name="ViewCustomerScreen" component={ViewCustomerScreen as any} />
            <Stack.Screen name="OtpScreen" component={OtpScreen} />
            <Stack.Screen name="ViewScreen" component={ViewScreen as any} />
            <Stack.Screen name="OtpScreenUp" component={OtpScreen} />
            <Stack.Screen name="OrderScreen" component={OrderScreen as any} />
            <Stack.Screen name="CratScreen" component={CratScreen as any} />
            <Stack.Screen name="SelectOrderType" component={SelectOrderType as any} />

            <Stack.Screen
              name="ChangePasswordScreen"
              component={ChangePasswordScreen}
            />
            <Stack.Screen
              name="OtpSuccesfulScreen"
              component={OtpSuccesfulScreen as any}
            />
            <Stack.Screen
              name="BannedScreen"
              component={BannedScreen as any}
            />
            <Stack.Screen
              name="ScheduleScreen"
              component={ScheduleScreen as any}
            />
            <Stack.Screen
              name="SelectPaymentMethod"
              component={SelectPaymentMethod as any}
            />
            <Stack.Screen
              name="OrderSummeryScreen"
              component={OrderSummeryScreen as any}
            />
            <Stack.Screen
              name="View_CancelOrderScreen"
              component={View_CancelOrderScreen as any}
            />
            <Stack.Screen
              name="CreateCustomPackage"
              component={CreateCustomPackage as any}
            />
            <Stack.Screen
              name="PrivacyPolicy"
              component={PrivacyPolicy as any}
            />
            <Stack.Screen
              name="ViewLocationScreen"
              component={ViewLocationScreen as any}
            />
           
            <Stack.Screen
              name="AttachGeoLocationScreen"
              component={AttachGeoLocationScreen as any}
            />
            <Stack.Screen
              name="TermsConditions"
              component={TermsConditions as any}
            />
            <Stack.Screen
              name="DateInaccurateScreen"
              component={DateInaccurateScreen as any}
            />
            <Stack.Screen
              name="ExcludeListAdd"
              component={ExcludeListAdd as any}
            />
            <Stack.Screen
              name="ExcludeListSummery"
              component={ExcludeListSummery as any}
            />
            <Stack.Screen
              name="SelectOrderTypeNewCustomer"
              component={SelectOrderTypeNewCustomer as any}
            />
            <Stack.Screen
              name="ExcludeAddMore"
              component={ExcludeAddMore as any}
            />
            <Stack.Screen
              name="ExcludeItemEditSummery"
              component={ExcludeItemEditSummery as any}
            />
            <Stack.Screen
              name="ResidentialAddress"
              component={ResidentialAddress as any}
            />
            <Stack.Screen
              name="DeliveryAddressBooks"
              component={DeliveryAddressBooks as any}
            />
            <Stack.Screen
              name="AddDeliveryAddress"
              component={AddDeliveryAddress as any}
            />
             <Stack.Screen
              name="DeliveryAddress"
              component={DeliveryAddress as any}
            />
            <Stack.Screen
              name="PackageConfirmation"
              component={PackageConfirmation as any}
            />
            <Stack.Screen
              name="OrderConfimedOTPScreen"
              component={OrderConfimedOTPScreen as any}
            />
            <Stack.Screen
              name="CameraAccess"
              component={CameraAccess as any}
            />
            <Stack.Screen
              name="LocationAccess"
              component={LocationAccess as any}
            />
            <Stack.Screen
              name="NotificationAccess"
              component={NotificationAccess as any}
            />
            <Stack.Screen
              name="PackagesScreen"
              component={PackagesScreen as any}
            />
            <Stack.Screen
              name="TotalValueOfCustomersScreen"
              component={TotalValueOfCustomersScreen as any}
            />
            <Stack.Screen
              name="DeveloperScreen"
              component={DeveloperScreen as any}
            />
           
            <Stack.Screen name="Main" component={MainTabNavigator} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaView>
      <FloatingTokenWidget />
      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        type={alertState.type}
        onClose={alertState.onClose}
        autoClose={alertState.autoClose}
        showOkButton={alertState.showOkButton}
        okButtonText={alertState.okButtonText}
      />
    </GestureHandlerRootView>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <LanguageProvider>
          <AppUpdateProvider>
            <TimeValidationProvider>
              <AppContent />
            </TimeValidationProvider>
          </AppUpdateProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
