import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  BackHandler,
  Alert,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import environment from "@/environment/environment";
import CustomHeader from "../common/CustomHeader";
import LoadingPage from "../common/LoadingPage";
import socketService from "@/services/socket/socket.service";

interface CartItem {
  id: number;
  name: string;
  price: number;
  normalPrice: number;
  discountedPrice: number;
  discount: number;
  quantity: number;
  selected: boolean;
  unitType: string;
  startValue: number;
  changeby: number;
  minValue: number;
  // Maximum allowed quantity in KG. null = no limit (retail, or not set).
  maxValue: number | null;
}

interface CratScreenProps {
  navigation: any;
  route: {
    params?: {
      id?: string;
      customerId?: any;
      number: string;
      isPackage?: number | string;
      selectedProducts?: any[];
      items?: any[];
      fromOrderSummary?: boolean;
      subtotal?: number;
      discount?: number;
      total?: number;
      fullTotal?: number;
      selectedDate?: string;
      timeDisplay?: string;
      selectedTimeSlot?: string;
      paymentMethod?: string;
      title: string;
      name: string;
      customerscreencustomerid: string;
      deliveryCharge?: number;
      selectedAddress?: any;
      buyerType?: string;
    };
  };
}

// Tolerance for floating point comparisons (e.g. 0.1 + 0.2)
const EPSILON = 1e-6;

const parseMax = (value: any): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "string" ? parseFloat(value) : Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

// Overwrite item prices with the live prices (per kg) fetched from the server
const applyLivePrices = (
  items: CartItem[],
  livePrices: Record<string, any>,
): CartItem[] =>
  items.map((item) => {
    const live = livePrices[String(item.id)];
    if (!live) return item;
    return {
      ...item,
      name: live.displayName || item.name,
      price: live.discountedPrice,
      discountedPrice: live.discountedPrice,
      normalPrice: live.normalPrice,
      discount: Math.max(0, live.normalPrice - live.discountedPrice),
    };
  });

const getValidIds = (items: { id: any }[]): number[] =>
  items.map((i) => Number(i.id)).filter((pid) => !isNaN(pid) && pid > 0);

const CratScreen: React.FC<CratScreenProps> = ({ navigation, route }) => {
  const {
    id,
    isPackage,
    customerId,
    title,
    name,
    number,
    customerscreencustomerid,
    buyerType,
  } = route.params || {};
  const from = (route.params as any)?.from;
  const customerOriginScreen =
    (route.params as any)?.customerOriginScreen ||
    (from !== "ViewCustomerScreen" && from !== "SelectOrderType"
      ? from
      : undefined);
  const fromOrderSummary = (route.params as any)?.fromOrderSummary;

  // Max quantity applies to wholesale customers only
  const isWholesale =
    Boolean((route.params as any)?.isWholesale) ||
    String(buyerType || "").toLowerCase() === "wholesale" ||
    from === "ViewCustomerScreen";
  const effectiveBuyerType = isWholesale ? "Wholesale" : buyerType || "Retail";
  const effectiveFrom =
    customerOriginScreen || from || (isWholesale ? "ViewCustomerScreen" : undefined);

  const incomingDeliveryCharge = route.params?.deliveryCharge ?? 0;
  const incomingSelectedAddress = route.params?.selectedAddress ?? null;

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const cartItemsRef = useRef<CartItem[]>(cartItems);
  // Used to ignore out-of-date price responses
  const priceRequestId = useRef(0);

  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const roundToTwoDecimals = (value: number): number => {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  };

  const fetchLiveCropPrices = useCallback(
    async (productIds: number[]) => {
      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        if (!storedToken || productIds.length === 0) return {};

        const response = await axios.get(
          `${environment.API_BASE_URL}api/packages/crops/all?_t=${Date.now()}`,
          {
            headers: {
              Authorization: `Bearer ${storedToken}`,
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
              Expires: "0",
            },
            params: {
              id,
              buyerType: isWholesale ? "Wholesale" : "Retail",
            },
          },
        );

        const priceMap: Record<
          string,
          {
            normalPrice: number;
            discountedPrice: number;
            displayName: string;
            startValue?: number;
            changeby?: number;
            maxQuantity?: number | null;
          }
        > = {};

        const crops = response.data?.data || [];
        crops.forEach((crop: any) => {
          const cropIdNum = Number(crop.id);
          const varietyIdNum = Number(crop.varietyId);
          const isMatch = productIds.some(
            (pid) => pid === cropIdNum || (varietyIdNum && pid === varietyIdNum),
          );

          if (isMatch) {
            const normalPrice = parseFloat(crop.normalPrice) || 0;
            const discountedPrice =
              parseFloat(crop.discountedPrice) || normalPrice;
            const priceObj = {
              normalPrice,
              discountedPrice,
              displayName: crop.displayName,
              startValue: crop.startValue
                ? parseFloat(crop.startValue)
                : undefined,
              changeby: crop.changeby ? parseFloat(crop.changeby) : undefined,
              maxQuantity: crop.maxQuantity ? parseMax(crop.maxQuantity) : null,
            };

            priceMap[crop.id.toString()] = priceObj;
            if (crop.varietyId) {
              priceMap[crop.varietyId.toString()] = priceObj;
            }
          }
        });

        return priceMap;
      } catch (err) {
        console.error("Error fetching live crop prices in CartScreen:", err);
        return {};
      }
    },
    [id, isWholesale],
  );

  const refreshCartItemPrices = useCallback(
    async (itemsToRefresh?: CartItem[]) => {
      const targetItems = itemsToRefresh || cartItemsRef.current;
      if (!targetItems || targetItems.length === 0) return;

      const productIds = getValidIds(targetItems);
      if (productIds.length === 0) return;

      const requestId = ++priceRequestId.current;
      const livePrices = await fetchLiveCropPrices(productIds);

      // A newer request started while this one was running, so ignore this result
      if (requestId !== priceRequestId.current) return;
      if (Object.keys(livePrices).length === 0) return;

      setCartItems((prevItems) => {
        const updated = applyLivePrices(prevItems, livePrices);
        cartItemsRef.current = updated;
        return updated;
      });
    },
    [fetchLiveCropPrices],
  );

  useFocusEffect(
    useCallback(() => {
      setCartItems((prevItems) =>
        prevItems.map((item) => ({ ...item, selected: false })),
      );

      // Refresh prices whenever the screen gains focus
      refreshCartItemPrices();
    }, [refreshCartItemPrices]),
  );

  useEffect(() => {
    const unsubscribe = socketService.onPackageUpdate(() => {
      console.log(
        "🔄 [CartScreen] Refreshing cart item prices from socket event",
      );
      refreshCartItemPrices();
    });

    return () => {
      unsubscribe();
    };
  }, [refreshCartItemPrices]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.navigate("CreateCustomPackage" as any, {
          id,
          isPackage,
          selectedProducts: cartItems,
          selectedProductIds: cartItems.map((item) => item.id),
          customerId,
          title,
          name,
          number,
          customerscreencustomerid,
          buyerType: effectiveBuyerType,
          from: customerOriginScreen || effectiveFrom,
          customerOriginScreen,
        });
        return true;
      };

      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      return () => backHandler.remove();
    }, [navigation, cartItems]),
  );

  useEffect(() => {
    const initializeCartItems = async () => {
      if (route.params?.selectedProducts) {
        setIsLoading(true);
        try {
          const initializedItems: CartItem[] = await Promise.all(
            route.params.selectedProducts.map(async (item) => {
              let changebyValue = item.changeby;
              let startValue = item.startValue;
              let maxQuantityRaw = item.maxQuantity;

              try {
                const storedToken = await AsyncStorage.getItem("authToken");
                const apiUrl = `${environment.API_BASE_URL}api/packages/getChnageby/${item.id}`;
                const response = await axios.get(apiUrl, {
                  headers: { Authorization: `Bearer ${storedToken}` },
                });
                if (response.data.data) {
                  changebyValue = response.data.data.changeby;
                  startValue = response.data.data.startValue;
                  maxQuantityRaw = response.data.data.maxQuantity;
                }
              } catch (error) {
                console.error(
                  `Error fetching changeby for item ${item.id}:`,
                  error,
                );
              }

              const startValueNum =
                typeof startValue === "string"
                  ? parseFloat(startValue)
                  : startValue || 0.5;

              const changebyNum =
                typeof changebyValue === "string"
                  ? parseFloat(changebyValue)
                  : changebyValue || startValueNum;

              const unitType =
                item.unitType?.toLowerCase() === "g" ? "g" : "kg";

              // Only wholesale customers get a max limit (in KG)
              const maxValue = isWholesale ? parseMax(maxQuantityRaw) : null;

              let initialQuantity: number;
              if (fromOrderSummary) {
                initialQuantity =
                  typeof item.quantity === "string"
                    ? parseFloat(item.quantity)
                    : item.quantity || startValueNum;
              } else {
                initialQuantity = startValueNum;
                if (unitType === "g") {
                  initialQuantity *= 1000;
                }
              }

              let pricePerKg: number;
              let normalPricePerKg: number;
              let discountPerKg: number;

              if (fromOrderSummary) {
                const quantityInKg =
                  unitType === "g" ? initialQuantity / 1000 : initialQuantity;

                if (quantityInKg > 0) {
                  pricePerKg = item.discountedPrice / quantityInKg;
                  normalPricePerKg = item.normalPrice / quantityInKg;
                  discountPerKg = item.discount / quantityInKg;
                } else {
                  pricePerKg = item.discountedPrice;
                  normalPricePerKg = item.normalPrice;
                  discountPerKg = Math.max(0, item.discount || 0);
                }
              } else {
                pricePerKg = item.discountedPrice;
                normalPricePerKg = item.normalPrice;
                discountPerKg = item.discount;
              }

              // Clamp the starting quantity to the max (after pricing is computed)
              if (maxValue !== null) {
                const maxInUnit = unitType === "g" ? maxValue * 1000 : maxValue;
                initialQuantity = Math.min(initialQuantity, maxInUnit);
              }

              return {
                ...item,
                name: item.name || `Product ${item.id}`,
                price: pricePerKg,
                normalPrice: normalPricePerKg,
                discountedPrice: pricePerKg,
                discount: discountPerKg,
                selected: fromOrderSummary ? false : item.selected || false,
                changeby: initialQuantity,
                quantity: initialQuantity,
                unitType: unitType,
                startValue: changebyNum,
                minValue: startValueNum,
                maxValue,
              } as CartItem;
            }),
          );

          // Fetch current prices BEFORE showing the cart so old prices never appear
          const requestId = ++priceRequestId.current;
          const livePrices = await fetchLiveCropPrices(
            getValidIds(initializedItems),
          );
          // If a newer refresh started meanwhile, it will update prices itself,
          // but we still need to show the items, so just apply what we have.
          const finalItems =
            requestId === priceRequestId.current ||
            Object.keys(livePrices).length > 0
              ? applyLivePrices(initializedItems, livePrices)
              : initializedItems;

          setCartItems(finalItems);
          cartItemsRef.current = finalItems;
        } catch (error) {
          console.error("Error initializing cart items:", error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    initializeCartItems();
  }, [route.params, fromOrderSummary, refreshCartItemPrices, fetchLiveCropPrices]);

  useEffect(() => {
    const restoreFromReturnedItems = async () => {
      if (
        route.params?.selectedProducts ||
        !route.params?.items ||
        route.params.items.length === 0 ||
        cartItems.length > 0
      ) {
        return;
      }

      setIsLoading(true);
      try {
        const storedToken = await AsyncStorage.getItem("authToken");

        const rebuiltItems: CartItem[] = await Promise.all(
          route.params.items.map(async (raw: any) => {
            const unitType = raw.unitType?.toLowerCase() === "g" ? "g" : "kg";
            let qty =
              typeof raw.qty === "string" ? parseFloat(raw.qty) : raw.qty || 0;
            const weightInKg = unitType === "g" ? qty / 1000 : qty;

            const totalDiscounted =
              typeof raw.price === "string"
                ? parseFloat(raw.price)
                : raw.price || 0;
            const totalDiscount =
              typeof raw.discount === "string"
                ? parseFloat(raw.discount)
                : raw.discount || 0;

            const discountedPricePerKg =
              weightInKg > 0 ? totalDiscounted / weightInKg : totalDiscounted;
            const discountPerKg =
              weightInKg > 0 ? totalDiscount / weightInKg : totalDiscount;
            const normalPricePerKg = discountedPricePerKg + discountPerKg;

            let startValue = unitType === "g" ? 100 : 0.5;
            let minValue = unitType === "g" ? 100 : 0.5;
            let maxValue: number | null = null;

            try {
              const apiUrl = `${environment.API_BASE_URL}api/packages/getChnageby/${raw.id}`;
              const response = await axios.get(apiUrl, {
                headers: { Authorization: `Bearer ${storedToken}` },
              });
              if (response.data?.data) {
                const fetchedMin =
                  typeof response.data.data.startValue === "string"
                    ? parseFloat(response.data.data.startValue)
                    : response.data.data.startValue;
                const fetchedStep =
                  typeof response.data.data.changeby === "string"
                    ? parseFloat(response.data.data.changeby)
                    : response.data.data.changeby;
                minValue = fetchedMin || minValue;
                startValue = fetchedStep || fetchedMin || startValue;

                if (isWholesale) {
                  maxValue = parseMax(response.data.data.maxQuantity);
                }
              }
            } catch (err) {
              console.error(`Error fetching changeby for item ${raw.id}:`, err);
            }

            // Clamp restored quantity to the max
            if (maxValue !== null) {
              const maxInUnit = unitType === "g" ? maxValue * 1000 : maxValue;
              qty = Math.min(qty, maxInUnit);
            }

            return {
              id: raw.id,
              name: raw.name || `Product ${raw.id}`,
              price: discountedPricePerKg,
              normalPrice: normalPricePerKg,
              discountedPrice: discountedPricePerKg,
              discount: discountPerKg,
              selected: false,
              unitType,
              changeby: qty,
              quantity: qty,
              startValue,
              minValue,
              maxValue,
            } as CartItem;
          }),
        );

        // Fetch current prices BEFORE showing the cart so old prices never appear
        ++priceRequestId.current;
        const livePrices = await fetchLiveCropPrices(getValidIds(rebuiltItems));
        const finalItems = applyLivePrices(rebuiltItems, livePrices);

        setCartItems(finalItems);
        cartItemsRef.current = finalItems;
      } catch (error) {
        console.error("Error restoring cart items:", error);
      } finally {
        setIsLoading(false);
      }
    };

    restoreFromReturnedItems();
  }, [
    route.params?.items,
    route.params?.selectedProducts,
    refreshCartItemPrices,
    fetchLiveCropPrices,
  ]);

  useEffect(() => {
    const hasSelectedItems = cartItems.some((item) => item.selected);
    setIsSelectionMode(hasSelectedItems);
  }, [cartItems]);

  const toggleItemSelection = (id: number) => {
    setCartItems(
      cartItems.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item,
      ),
    );
  };

  const deleteSelectedItems = () => {
    setCartItems(cartItems.filter((item) => !item.selected));
    setIsSelectionMode(false);
  };

  const isAtMin = (item: CartItem) => {
    const minValue =
      item.unitType === "g" ? item.minValue * 1000 : item.minValue;
    return item.changeby <= minValue;
  };

  // Max in the item's CURRENT unit (null = no limit)
  const getMaxInUnit = (item: CartItem): number | null => {
    if (!isWholesale || item.maxValue === null) return null;
    return item.unitType === "g" ? item.maxValue * 1000 : item.maxValue;
  };

  const isAtMax = (item: CartItem) => {
    const maxInUnit = getMaxInUnit(item);
    if (maxInUnit === null) return false;
    return item.changeby >= maxInUnit - EPSILON;
  };

  const calculateItemTotal = (item: CartItem) => {
    let total;
    if (item.unitType === "kg") {
      total = item.discountedPrice * item.changeby;
    } else {
      total = item.discountedPrice * (item.changeby / 1000);
    }
    return roundToTwoDecimals(total);
  };

  const calculateItemNormalTotal = (item: CartItem) => {
    let total;
    if (item.unitType === "kg") {
      total = item.normalPrice * item.changeby;
    } else {
      total = item.normalPrice * (item.changeby / 1000);
    }
    return roundToTwoDecimals(total);
  };

  const changeUnit = (id: number, newUnit: "kg" | "g") => {
    setCartItems(
      cartItems.map((item) => {
        if (item.id === id && item.unitType !== newUnit) {
          const newValue =
            newUnit === "kg" ? item.changeby / 1000 : item.changeby * 1000;
          return {
            ...item,
            unitType: newUnit,
            changeby: newValue,
            quantity: newValue,
          };
        }
        return item;
      }),
    );
  };

  const increaseQuantity = (id: number) => {
    setCartItems(
      cartItems.map((item) => {
        if (item.id === id) {
          if (isAtMax(item)) return item; // already at the limit

          const incrementAmount =
            item.unitType === "g" ? item.startValue * 1000 : item.startValue;
          let newValue = item.changeby + incrementAmount;

          // Never go past the maximum (last step lands exactly on the max)
          const maxInUnit = getMaxInUnit(item);
          if (maxInUnit !== null) {
            newValue = Math.min(newValue, maxInUnit);
          }

          return { ...item, changeby: newValue, quantity: newValue };
        }
        return item;
      }),
    );
  };

  const decreaseQuantity = (id: number) => {
    setCartItems(
      cartItems.map((item) => {
        if (item.id === id) {
          const decrementAmount =
            item.unitType === "g" ? item.startValue * 1000 : item.startValue;
          const minValue =
            item.unitType === "g" ? item.minValue * 1000 : item.minValue;
          const newValue = Math.max(minValue, item.changeby - decrementAmount);
          return { ...item, changeby: newValue, quantity: newValue };
        }
        return item;
      }),
    );
  };

  const currentSubtotal = cartItems.reduce((total, item) => {
    return roundToTwoDecimals(total + calculateItemNormalTotal(item));
  }, 0);

  const totalDiscountedValue = cartItems.reduce((total, item) => {
    return roundToTwoDecimals(total + calculateItemTotal(item));
  }, 0);

  const discount = cartItems.reduce((total, item) => {
    const weightInKg =
      item.unitType === "g" ? item.changeby / 1000 : item.changeby;
    const itemDiscount = roundToTwoDecimals(item.discount * weightInKg);
    return roundToTwoDecimals(total + itemDiscount);
  }, 0);

  // Service fee of 180 is only added for retail users, not wholesale
  const SERVICE_FEE = isWholesale ? 0 : 180;
  const fullTotal = roundToTwoDecimals(totalDiscountedValue + SERVICE_FEE);

  const grandTotal = roundToTwoDecimals(fullTotal + incomingDeliveryCharge);

  const handleConfirm = () => {
    const hasSelectedItems = cartItems.some((item) => item.selected);
    if (hasSelectedItems) {
      Alert.alert(
        "Action Required",
        "You have selected an item that cannot be processed. To continue, please either remove the item from the cart or uncheck it.",
        [{ text: "OK", onPress: () => {} }],
        { cancelable: false },
      );
      return;
    }

    const nonSelectedItems = cartItems.filter((item) => !item.selected);

    if (nonSelectedItems.length > 0) {
      const itemsToPass = nonSelectedItems.map((item) => {
        const weightInKg =
          item.unitType === "g" ? item.changeby / 1000 : item.changeby;
        return {
          id: item.id,
          name: item.name,
          price: roundToTwoDecimals(item.discountedPrice * weightInKg),
          discount: Math.max(0, roundToTwoDecimals(item.discount * weightInKg)),
          qty: item.changeby,
          unitType: item.unitType,
          isPackage: isPackage,
        };
      });

      navigation.navigate("DeliveryAddress" as any, {
        items: itemsToPass,
        total: fullTotal,
        subtotal: currentSubtotal,
        discount: discount,
        customerId: customerId || customerscreencustomerid || id,
        customerscreencustomerid: customerscreencustomerid || customerId || id,
        number: number,
        id: id || customerId || customerscreencustomerid,
        isPackage: isPackage,
        selectedDate: route.params?.selectedDate,
        timeDisplay: route.params?.timeDisplay,
        selectedTimeSlot: route.params?.selectedTimeSlot,
        paymentMethod: route.params?.paymentMethod,
        title,
        name,

        selectedAddressId: incomingSelectedAddress?.id,
        buyerType: effectiveBuyerType,
        from: customerOriginScreen || effectiveFrom,
        customerOriginScreen,
        scheduleType:
          (route.params as any)?.scheduleType ||
          (route.params as any)?.sheduleType,
        sheduleType:
          (route.params as any)?.sheduleType ||
          (route.params as any)?.scheduleType,
        selectedDays:
          (route.params as any)?.selectedDays ||
          (route.params as any)?.recurringDays,
        recurringDays:
          (route.params as any)?.recurringDays ||
          (route.params as any)?.selectedDays,
        validityWeeks: (route.params as any)?.validityWeeks,
        validityPeriod: (route.params as any)?.validityPeriod,
        calculatedOrders: (route.params as any)?.calculatedOrders,
        isFinalizeImdt:
          (route.params as any)?.isFinalizeImdt ??
          (isPackage === 1 || isPackage === "1" ? 1 : 0),
        packageId: (route.params as any)?.packageId,
        isWholesale: isWholesale || (route.params as any)?.isWholesale,
        epsdDate: (route.params as any)?.epsdDate,
      });
    } else {
      Alert.alert("Please add at least one item to your cart");
    }
  };

  const formatQuantity = (item: CartItem) => {
    return item.changeby.toFixed(2);
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  if (isLoading) {
    return <LoadingPage message="Loading Your Cart..." fullScreen={true} />;
  }

  return (
    <View className="flex-1 bg-white">
      <CustomHeader
        title={fromOrderSummary ? "Edit Cart" : "Custom Cart"}
        titleColor="#6C3CD1"
        showBackButton={true}
        navigation={navigation}
        onBackPress={() => {
          navigation.navigate("CreateCustomPackage" as any, {
            id,
            isPackage,
            selectedProducts: cartItems,
            selectedProductIds: cartItems.map((item) => item.id),
            customerId,
            title,
            name,
            number,
            customerscreencustomerid,
            buyerType: effectiveBuyerType,
            from: customerOriginScreen || effectiveFrom,
            customerOriginScreen,
          });
        }}
        rightComponent={
          <View className="flex-row items-center">
            {isSelectionMode && (
              <TouchableOpacity
                onPress={deleteSelectedItems}
                className="absolute right-0"
              >
                <Ionicons name="trash-outline" size={24} color="#FF2C2C" />
              </TouchableOpacity>
            )}
          </View>
        }
      />
      <View className="flex-1 items-center">
        <View className="flex-1 w-full max-w-[500px]">
          <ScrollView
            className="flex-1 mt-4 px-6"
            showsVerticalScrollIndicator={false}
          >
            {cartItems.map((item) => (
              <View
                key={item.id}
                className="flex-row items-start py-4 border-b border-gray-200"
              >
                <TouchableOpacity
                  onPress={() => toggleItemSelection(item.id)}
                  className="mr-2 mt-[5%]"
                >
                  <View
                    className={`w-5 h-5 rounded-sm border ${
                      item.selected
                        ? "bg-black border-black"
                        : "border-gray-400"
                    } justify-center items-center`}
                  >
                    {item.selected && (
                      <Ionicons name="checkmark" size={14} color="white" />
                    )}
                  </View>
                </TouchableOpacity>

                <View className="flex-1">
                  <Text className="font-medium text-gray-800">{item.name}</Text>

                  <View className="flex-row items-center justify-between mt-1">
                    <Text className="text-xs text-gray-600">
                      Rs. {formatPrice(item.discountedPrice)}
                      {"\n"}(per kg)
                    </Text>

                    <View className="flex-row items-center">
                      <View className="flex-row mr-2 items-center">
                        <TouchableOpacity
                          className={`w-6 h-6 rounded-md border shadow-xl items-center justify-center ${
                            item.unitType === "kg"
                              ? "bg-purple-100 border-[#3E206D]"
                              : "bg-white border-[#A3A3A3]"
                          }`}
                          style={{
                            shadowColor: "#00000040",
                            shadowOpacity: 0.5,
                            shadowRadius: 10,
                            elevation: 10,
                          }}
                          onPress={() => changeUnit(item.id, "kg")}
                        >
                          <Text
                            className={`text-xs mt-[-3] ${
                              item.unitType === "kg"
                                ? "text-purple-600"
                                : "text-gray-600"
                            }`}
                          >
                            kg
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          className={`w-6 h-6 rounded-md border ml-2 shadow-xl items-center justify-center ${
                            item.unitType === "g"
                              ? "bg-purple-100 border-[#3E206D]"
                              : "bg-white border-[#A3A3A3]"
                          }`}
                          style={{
                            shadowColor: "#00000040",
                            shadowOpacity: 0.5,
                            shadowRadius: 10,
                            elevation: 10,
                          }}
                          onPress={() => changeUnit(item.id, "g")}
                        >
                          <Text
                            className={`text-xs mt-[-5] ${
                              item.unitType === "g"
                                ? "text-purple-600"
                                : "text-gray-600"
                            }`}
                          >
                            g
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View className="flex-row items-center">
                        <TouchableOpacity
                          onPress={() => decreaseQuantity(item.id)}
                          disabled={isAtMin(item)}
                        >
                          <FontAwesome6
                            name="circle-minus"
                            size={20}
                            color={isAtMin(item) ? "#D3D3D3" : "#5D5D5D"}
                          />
                        </TouchableOpacity>

                        <Text className="mx-2 text-xs w-14 text-center">
                          {formatQuantity(item)}
                        </Text>

                        <TouchableOpacity
                          onPress={() => increaseQuantity(item.id)}
                          disabled={isAtMax(item)}
                        >
                          <Ionicons
                            name="add-circle"
                            size={24}
                            color={isAtMax(item) ? "#D3D3D3" : "#5D5D5D"}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            ))}

            {/* Summary Section */}
            <View className="py-4 border-t border-gray-200">
              <View className="flex-row justify-between py-2">
                <Text className="text-[#8492A3]">
                  Subtotal (Without Discount)
                </Text>
                <Text className="font-bold text-[#CA0000]">
                  Rs. {formatPrice(currentSubtotal)}
                </Text>
              </View>

              <View className="flex-row justify-between py-2">
                <Text className="text-[#8492A3]">Discount</Text>
                <Text className="font-medium text-[#686868]">
                  - Rs. {formatPrice(discount)}
                </Text>
              </View>
            </View>

            <View className="border-t border-gray-200" />

            <View className="py-4">
              <View className="flex-row justify-between py-2">
                <Text className="text-[#8492A3]">Total (Discounted Value)</Text>
                <Text className="font-bold text-[#3E206D]">
                  Rs. {formatPrice(totalDiscountedValue)}
                </Text>
              </View>

              <View className="flex-row justify-between py-2">
                <Text className="text-[#8492A3]">Service Fee</Text>
                <Text className="font-medium text-[#686868]">
                  + Rs. {SERVICE_FEE.toFixed(2)}
                </Text>
              </View>

              {incomingDeliveryCharge > 0 && (
                <View className="flex-row justify-between py-2">
                  <Text className="text-[#8492A3]">Delivery Fee</Text>
                  <Text className="font-medium text-[#686868]">
                    + Rs. {formatPrice(incomingDeliveryCharge)}
                  </Text>
                </View>
              )}
            </View>

            {/* Separator */}
            <View className="border-t border-gray-200" />

            {/* Full Total */}
            <View className="flex-row justify-between py-5">
              <Text className="font-semibold text-base text-[#414347]">
                Full Total
              </Text>
              <Text className="font-bold text-xl text-[#212121]">
                Rs.{" "}
                {formatPrice(
                  incomingDeliveryCharge > 0 ? grandTotal : fullTotal,
                )}
              </Text>
            </View>

            <View className="py-4" />
          </ScrollView>

          <View className="py-4 items-center">
            <View
              style={{
                width: "60%",
                borderRadius: 30,
                shadowColor: "#000",
                shadowOpacity: 0.25,
                shadowOffset: { width: 0, height: 6 },
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <TouchableOpacity onPress={handleConfirm} activeOpacity={0.8}>
                <LinearGradient
                  colors={["#6839CF", "#874DDB"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingVertical: 12,
                    borderRadius: 30,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontWeight: "500",
                      fontSize: 16,
                    }}
                  >
                    {fromOrderSummary ? "Update Cart" : "Confirm"}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default CratScreen;