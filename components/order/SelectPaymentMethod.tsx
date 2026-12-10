import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  BackHandler,
  ActivityIndicator,
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../types/types";
import { LinearGradient } from "expo-linear-gradient";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { StackActions } from "@react-navigation/native";
import CustomHeader from "../common/CustomHeader";
import { AlertModal } from "../common/AlertModal";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import axios from "axios";
import environment from "@/environment/environment";
import AsyncStorage from "@react-native-async-storage/async-storage";

type SelectPaymentMethodRouteProp = RouteProp<
  RootStackParamList,
  "SelectPaymentMethod"
>;

interface AdditionalItem {
  discount: number;
  mpItemId: number;
  price: number;
  quantity: number;
}

interface SelectPaymentMethodProps {
  navigation: StackNavigationProp<RootStackParamList, "SelectPaymentMethod">;
  route: SelectPaymentMethodRouteProp & {
    params: {
      items?: Array<{
        id: number;
        name: string;
        price: number;
        normalPrice: number;
        discountedPrice: number;
        quantity: number;
        selected: boolean;
        customerId: string;
        unitType: string;
        startValue: number;
        changeby: number;
      }>;
      rawPackageItems?: Array<{ name: string; qty: string }>;
      rawAdditionalItems?: Array<{
        id: number;
        name: string;
        quantity: number;
        unit: string;
        pricePerKg: number;
        discountedPricePerKg: number;
        discount: number;
        totalAmount: number;
        selected: boolean;
        changeby?: string;
        startValue?: string;
      }>;
      total?: number;
      subtotal?: number;
      discount?: number;
      fullTotal?: number;
      id?: string;
      customerId?: string;
      title: string;
      name: string;
      number: string;
      customerscreencustomerid: string;
      isPackage?: number | string;
      packageId?: number;
      customerid?: string;
      selectedMethod?: "Card" | "Cash" | null;
      selectedDate?: string;
      selectedTimeSlot?: string;
      selectedAddress?: any;
      deliveryCharge?: number;
      isFinalizeImdt?: number | boolean;
      scheduleType?: "One Time" | "Once a Week" | "Twice a Week" | string;
      sheduleType?: "One Time" | "Once a Week" | "Twice a Week" | string;
      selectedDays?: string[];
      recurringDays?: string[];
      validityWeeks?: string;
      validityPeriod?: number | null;
      calculatedOrders?: any[];
      isWholesale?: boolean;
      epsdDate?: string;
      buyerType?: string;
      from?: string;
      fromOrderSummary?: boolean;
      orderData?: {
        userId: number;
        isPackage: number;
        packageId: number | null;
        total: number;
        fullTotal: number;
        discount: number;
        additionalItems: Array<{
          productId: number;
          qty: number;
          unit: string;
          price: number;
          discount: number;
        }>;
      };
      orderItems?: Array<{
        additionalItems?: Array<AdditionalItem>;
        isAdditionalItems: boolean;
        customerid?: string;
        isModifiedMin: boolean;
        isModifiedPlus: boolean;
        modifiedMinItems: Array<{
          additionalDiscount: number;
          additionalPrice: number;
          modifiedQuantity: number;
          originalPrice: string;
          originalQuantity: number;
          packageDetailsId: number;
        }>;
        modifiedPlusItems: Array<{
          additionalDiscount: number;
          additionalPrice: number;
          modifiedQuantity: number;
          originalPrice: string;
          originalQuantity: number;
          packageDetailsId: number;
        }>;
        packageDiscount: number;
        packageId: number;
        packageTotal: number;
      }>;
      isNewCustomer?: boolean;
    };
  };
}

const formatPrice = (amount: number) => {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const SelectPaymentMethod: React.FC<SelectPaymentMethodProps> = ({
  navigation,
  route,
}) => {
  const {
    customerid,
    customerId,
    isPackage,
    packageId,
    selectedMethod: previousSelectedMethod,
    items,
    subtotal,
    discount,
    total,
    fullTotal,
    selectedDate,
    selectedTimeSlot,
    orderItems,
    orderData,
    id,
    title,
    name,
    number,
    customerscreencustomerid,
    rawPackageItems,
    rawAdditionalItems,
    isNewCustomer,
    isFinalizeImdt,
  } = route.params || {};

  const scheduleType =
    (route.params as any)?.scheduleType ||
    (route.params as any)?.sheduleType;
  const sheduleType = scheduleType;
  const selectedDays =
    (route.params as any)?.selectedDays ||
    (route.params as any)?.recurringDays;
  const recurringDays = selectedDays;
  const validityWeeks = (route.params as any)?.validityWeeks;
  const validityPeriod = (route.params as any)?.validityPeriod;
  const calculatedOrders = (route.params as any)?.calculatedOrders;

  const incomingBuyerType = (route.params as any)?.buyerType;
  const incomingFrom = (route.params as any)?.from;
  const customerOriginScreen =
    (route.params as any)?.customerOriginScreen ||
    (incomingFrom !== "ViewCustomerScreen" && incomingFrom !== "SelectOrderType"
      ? incomingFrom
      : undefined);
  const isWholesale =
    String(incomingBuyerType || "").toLowerCase() === "wholesale" ||
    incomingFrom === "ViewCustomerScreen";
  const effectiveBuyerType = isWholesale
    ? "Wholesale"
    : incomingBuyerType || "Retail";
  const effectiveFrom =
    customerOriginScreen ||
    incomingFrom ||
    (isWholesale ? "ViewCustomerScreen" : undefined);

  const isPackageNum = isPackage === 1 || isPackage === "1" ? 1 : 0;

  const isImmediateFinalize = !!isFinalizeImdt;

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<"Cash" | "Card" | null>(
    isImmediateFinalize ? "Card" : previousSelectedMethod || "Cash",
  );

  const [creditLimit, setCreditLimit] = useState<number | null>(null);
  const [loadingCredit, setLoadingCredit] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [showCartAlert, setShowCartAlert] = useState(false);

  // When true, the beforeRemove safety net lets the screen leave freely
  // (set right before intentionally navigating forward).
  const allowLeaveRef = useRef(false);

  const orderTotal = fullTotal || total || 0;
  const userId = customerId || customerid || id;

  useEffect(() => {
    const fetchCreditLimit = async () => {
      if (!userId) {
        setLoadingCredit(false);
        return;
      }
      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        const response = await axios.get(
          `${environment.API_BASE_URL}api/orders/delivered-total/${userId}`,
          storedToken
            ? { headers: { Authorization: `Bearer ${storedToken}` } }
            : undefined,
        );

        if (response.data?.success) {
          setCreditLimit(Number(response.data.data.creditLimit) || 0);
        }
      } catch (error) {
        console.error("❌ Error fetching credit limit:", error);
      } finally {
        setLoadingCredit(false);
      }
    };
    fetchCreditLimit();
  }, [userId]);

  const isCashDisabled =
    isImmediateFinalize || creditLimit === null || orderTotal >= creditLimit || creditLimit == 0;

  useEffect(() => {
    if (!loadingCredit && selectedMethod === "Cash" && isCashDisabled) {
      setSelectedMethod("Card");
    }
  }, [loadingCredit, isCashDisabled, selectedMethod]);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      "keyboardDidShow",
      () => setKeyboardVisible(true),
    );
    const keyboardDidHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => setKeyboardVisible(false),
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const handleSelectCash = () => {
    if (isCashDisabled) return;
    setSelectedMethod("Cash");
  };

  const handleProceed = async () => {
    if (isValidating) return;
    if (!selectedMethod) {
      Alert.alert("Required", "Please select a payment method");
      return;
    }

    if (!route.params) {
      Alert.alert("Error", "Order data is missing");
      return;
    }

    if (selectedMethod === "Cash" && isCashDisabled) {
      setSelectedMethod("Card");
      Alert.alert(
        "Cash not available",
        creditLimit !== null
          ? `Cash payment is not available for orders equal to or greater than Rs. ${formatPrice(creditLimit)}. Please use Online Payment.`
          : "Cash payment is not available right now. Please use Online Payment.",
      );
      return;
    }

    try {
      setIsValidating(true);

      const itemIds: number[] = [];
      if (items && items.length > 0) {
        items.forEach((item) => {
          if (item.id) itemIds.push(item.id);
        });
      }
      if (rawAdditionalItems && rawAdditionalItems.length > 0) {
        rawAdditionalItems.forEach((item) => {
          if (item.id) itemIds.push(item.id);
        });
      }
      if (orderData?.additionalItems && orderData.additionalItems.length > 0) {
        orderData.additionalItems.forEach((item) => {
          if (item.productId) itemIds.push(item.productId);
        });
      }
      const uniqueItemIds = Array.from(new Set(itemIds));

      const storedToken = await AsyncStorage.getItem("authToken");
      const validationResponse = await axios.post(
        `${environment.API_BASE_URL}api/packages/validate-items`,
        {
          packageId: isPackageNum === 1 ? packageId : null,
          itemIds: uniqueItemIds,
        },
        storedToken
          ? { headers: { Authorization: `Bearer ${storedToken}` } }
          : undefined,
      );

      if (validationResponse.data?.hasDisabled) {
        setShowCartAlert(true);
        return;
      }
    } catch (validationErr) {
      console.error("❌ Error running item validation:", validationErr);
      Alert.alert(
        "Error",
        "Failed to validate item availability. Please try again.",
      );
      return;
    } finally {
      setIsValidating(false);
    }

    const navigationData = {
      ...route.params,
      paymentMethod: selectedMethod,
      isPackage: isPackageNum,
      customerId: customerId || customerid,
      customerid: customerid || customerId,
      packageId: isPackageNum === 1 ? packageId : null,
      orderData: orderData,
      id,
      title,
      name,
      number,
      customerscreencustomerid,
      isFinalizeImdt: route.params?.isFinalizeImdt,
      isWholesale: isWholesale || (route.params as any)?.isWholesale,
      epsdDate: (route.params as any)?.epsdDate,
      buyerType: effectiveBuyerType,
      from: effectiveFrom,
      customerOriginScreen,
      scheduleType:
        scheduleType ||
        (route.params as any)?.scheduleType ||
        (route.params as any)?.sheduleType,
      sheduleType:
        sheduleType ||
        (route.params as any)?.sheduleType ||
        (route.params as any)?.scheduleType,
      selectedDays:
        selectedDays ||
        (route.params as any)?.selectedDays ||
        (route.params as any)?.recurringDays,
      recurringDays:
        recurringDays ||
        (route.params as any)?.recurringDays ||
        (route.params as any)?.selectedDays,
      validityWeeks: validityWeeks || (route.params as any)?.validityWeeks,
      validityPeriod: validityPeriod || (route.params as any)?.validityPeriod,
      calculatedOrders:
        calculatedOrders || (route.params as any)?.calculatedOrders,
    };

    allowLeaveRef.current = true; // intentional forward navigation
    navigation.navigate("OrderSummeryScreen" as any, navigationData);
  };

  const buildScheduleParams = () => ({
    items,
    subtotal,
    discount,
    number,
    id,
    title,
    name,
    customerscreencustomerid,
    total,
    fullTotal,
    selectedDate,
    timeDisplay: selectedTimeSlot,
    isPackage,
    packageId: route.params?.packageId,
    selectedTimeSlot,
    customerId,
    customerid: customerid?.toString() || customerId?.toString(),
    orderData,
    rawPackageItems,
    rawAdditionalItems,
    orderItems,
    selectedAddress: route.params?.selectedAddress,
    deliveryCharge: route.params?.deliveryCharge,
    isFinalizeImdt: route.params?.isFinalizeImdt,
    isNewCustomer,
    scheduleType,
    sheduleType: scheduleType,
    selectedDays,
    recurringDays: selectedDays,
    validityWeeks,
    validityPeriod,
    calculatedOrders,
    packageType: (route.params as any)?.packageType,
    startDate: (route.params as any)?.startDate,
    endDate: (route.params as any)?.endDate,
    buyerType: effectiveBuyerType,
    from: effectiveFrom,
    customerOriginScreen,
    isWholesale: isWholesale || (route.params as any)?.isWholesale,
    epsdDate: (route.params as any)?.epsdDate,
  });

  // Single place that sends the user back to ScheduleScreen
  // (system back, header back, iOS swipe back all use this).
  const goToSchedule = useCallback(() => {
    allowLeaveRef.current = true;
    navigation.dispatch(
      StackActions.popTo("ScheduleScreen", buildScheduleParams()),
    );
  }, [navigation, route.params]);

  // Android hardware back
  useFocusEffect(
    useCallback(() => {
      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          goToSchedule();
          return true;
        },
      );
      return () => backHandler.remove();
    }, [goToSchedule]),
  );

  // iOS swipe-back / any other pop (safety net)
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (allowLeaveRef.current) return;
      const type = e.data.action.type;
      // Only intercept back-style actions
      if (type !== "GO_BACK" && type !== "POP") return;
      e.preventDefault();
      goToSchedule();
    });
    return unsubscribe;
  }, [navigation, goToSchedule]);

  // Reset the flag whenever the screen is focused again
  useFocusEffect(
    useCallback(() => {
      allowLeaveRef.current = false;
    }, []),
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      enabled
      style={{ flex: 1 }}
    >
      <CustomHeader
        title="Select Payment Method"
        titleColor="#6C3CD1"
        showBackButton={true}
        navigation={navigation}
        onBackPress={goToSchedule}
      />
      <View className="flex-1 bg-white items-center">
        <View className="flex-1 w-full max-w-[500px]">
          <ScrollView
            className="bg-white flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <View className="flex-1 justify-center">
              {/* Banner image */}
              <View className="flex items-center justify-center mb-10">
                <Image
                  source={require("@/assets/images/order/payment.webp")}
                  className="w-84 h-60"
                  resizeMode="contain"
                />
              </View>

              {loadingCredit ? (
                <View className="items-center py-8">
                  <ActivityIndicator size="small" color="#6C3CD1" />
                </View>
              ) : (
                <View className="w-full items-center space-y-4 px-8">
                  {/* ── Card (Online Payment) option ── */}
                  <TouchableOpacity
                    onPress={() => setSelectedMethod("Card")}
                    className={`w-full py-5 px-5 rounded-xl flex-row items-center justify-between border ${
                      selectedMethod === "Card"
                        ? "bg-[#6C3CD1] border-[#6C3CD1]"
                        : "bg-white border-[#5D5D5D]"
                    }`}
                    style={{ marginBottom: 12 }}
                  >
                    <Text
                      className={`text-lg ${
                        selectedMethod === "Card"
                          ? "text-white font-bold"
                          : "text-gray-700 font-medium"
                      }`}
                    >
                      Online Payment
                    </Text>
                    {selectedMethod === "Card" ? (
                      <View className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
                        <Feather name="check" size={18} color="#6C3CD0" />
                      </View>
                    ) : (
                      <View className="w-6 h-6 rounded-full border-2 border-gray-400" />
                    )}
                  </TouchableOpacity>

                  {/* ── Cash option (only when order total is below creditLimit) ── */}
                  {!isCashDisabled && (
                    <TouchableOpacity
                      onPress={handleSelectCash}
                      activeOpacity={0.8}
                      className={`w-full py-5 px-5 rounded-xl flex-row items-center justify-between border ${
                        selectedMethod === "Cash"
                          ? "bg-[#6C3CD1] border-[#6C3CD1]"
                          : "bg-white border-[#5D5D5D]"
                      }`}
                      style={{ marginBottom: 4 }}
                    >
                      <Text
                        className={`text-lg ${
                          selectedMethod === "Cash"
                            ? "text-white font-bold"
                            : "text-gray-700 font-medium"
                        }`}
                      >
                        Pay By Cash
                      </Text>
                      {selectedMethod === "Cash" ? (
                        <View className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
                          <Feather name="check" size={18} color="#6C3CD0" />
                        </View>
                      ) : (
                        <View className="w-6 h-6 rounded-full border-2 border-gray-400" />
                      )}
                    </TouchableOpacity>
                  )}

                  {/* ── Restriction warning ── */}
                  {isCashDisabled && (
                    <View
                      style={{
                        width: "100%",
                        flexDirection: "row",
                        alignItems: "flex-start",
                        backgroundColor: "#FFF5F5",
                        borderRadius: 10,
                        paddingVertical: 10,
                        paddingHorizontal: 14,
                        borderWidth: 1,
                        borderColor: "#FECACA",
                        marginTop: 4,
                      }}
                    >
                      <MaterialIcons
                        name="info-outline"
                        size={16}
                        color="#DC2626"
                        style={{ marginRight: 8, marginTop: 1 }}
                      />
                      {isImmediateFinalize ? (
                        <Text
                          style={{
                            color: "#7F1D1D",
                            fontSize: 13,
                            flexShrink: 1,
                          }}
                        >
                          Immediate finalization requires online payment.
                        </Text>
                      ) : creditLimit === null || creditLimit == 0 ? (
                        <Text
                          style={{
                            color: "#7F1D1D",
                            fontSize: 13,
                            flexShrink: 1,
                          }}
                        >
                          Cash on Delivery Payment is not available right now. Please use
                          Online Payment.
                        </Text>
                      ) : (
                        <Text
                          style={{
                            color: "#7F1D1D",
                            fontSize: 13,
                            flexShrink: 1,
                          }}
                        >
                          Cash payment is not available for orders equal to or
                          greater than{" "}
                          <Text style={{ color: "#DC2626", fontWeight: "700" }}>
                            Rs. {formatPrice(creditLimit)}
                          </Text>
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              )}

              {/* ── Proceed button ── */}
              <View style={{ marginTop: 40, alignItems: "center" }}>
                <View
                  style={{
                    width: "50%",
                    borderRadius: 24,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.25,
                    shadowRadius: 8,
                    elevation: 10,
                  }}
                >
                  <TouchableOpacity
                    onPress={handleProceed}
                    activeOpacity={0.8}
                    disabled={isValidating || loadingCredit}
                    style={{ borderRadius: 24 }}
                  >
                    <LinearGradient
                      colors={["#6839CF", "#874DDB"]}
                      style={{
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        borderRadius: 24,
                        alignItems: "center",
                        justifyContent: "center",
                        minHeight: 48,
                      }}
                    >
                      {isValidating ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <Text style={{ color: "white", fontWeight: "bold" }}>
                          Proceed
                        </Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>

      <AlertModal
        visible={showCartAlert}
        title="Items No Longer Available!"
        message="Sorry, the package / a product in your cart is no longer available to order. Please go to your cart and update it before continuing."
        type="error"
        autoClose={false}
        showOkButton={true}
        okButtonText="Go to Cart"
        buttonWidth="60%"
        onClose={() => {
          setShowCartAlert(false);
          allowLeaveRef.current = true; // intentional navigation away
          if (isWholesale) {
            navigation.navigate("CreateCustomPackage" as any, {
              id: id || customerId || customerid,
              customerId: customerId || customerid,
              title,
              name,
              number,
              customerscreencustomerid,
              buyerType: "Wholesale",
              from: effectiveFrom,
              customerOriginScreen,
            });
          } else if (isNewCustomer) {
            navigation.navigate("SelectOrderTypeNewCustomer" as any, {
              id: Number(id || customerId || customerid),
              name,
              title,
              customerId: customerId || customerid,
              phoneNumber: number || "",
              customerOriginScreen: customerOriginScreen || "NewCustomerDetailsScreen",
            });
          } else {
            navigation.navigate("CreateCustomPackage" as any, {
              id: id || customerId || customerid,
              customerId: customerId || customerid,
              title,
              name,
              number,
              customerscreencustomerid,
              buyerType: effectiveBuyerType,
              from: effectiveFrom,
              customerOriginScreen,
            });
          }
        }}
      />
    </KeyboardAvoidingView>
  );
};

export default SelectPaymentMethod;