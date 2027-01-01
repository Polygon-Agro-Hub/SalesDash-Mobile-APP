import React, { useState, useEffect, useCallback, useMemo } from "react";
import { TIME_SLOTS } from "./constants";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Alert,
  BackHandler,
  Dimensions,
} from "react-native";
import { Feather, FontAwesome, MaterialIcons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../types/types";
import { LinearGradient } from "expo-linear-gradient";
import environment from "@/environment/environment";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import CustomHeader from "../common/CustomHeader";
import LoadingPage from "../common/LoadingPage";
import GlobalSearchModal from "../common/GlobalSearchModal";
import CustomCalendarModal, {
  validateDeliveryDate,
  getMinDeliveryDate,
} from "../common/CustomCalendarModal";
import { useFocusEffect } from "@react-navigation/native";
import { AlertModal } from "../common/AlertModal";

type ScheduleScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ScheduleScreen"
>;

interface AdditionalItem {
  discount: number;
  mpItemId: number;
  unitType: string;
  price: number;
  quantity: number;
}

interface CustomerData {
  title?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  buildingType?: string;
  buyerType?: string;
  buildingDetails?: {
    buildingNo?: string;
    unitNo?: string;
    buildingName?: string;
    floorNo?: string;
    houseNo?: string;
    streetName?: string;
    city?: string;
  };
}

interface OrderData {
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
}

interface ScheduleScreenProps {
  navigation: ScheduleScreenNavigationProp;
  route: {
    params: {
      selectedTimeSlot: any;
      packageId: number | null | undefined;
      customerId: string;
      title: string;
      name: string;
      number: string;
      customerscreencustomerid: string;
      items?: Array<{
        id: number;
        name: string;
        price: number;
        normalPrice: number;
        discountedPrice: number;
        quantity: number;
        selected: boolean;
        unitType: string;
        startValue: number;
        changeby: number;
      }>;
      total?: number;
      subtotal?: number;
      discount?: number;
      id?: string;
      isPackage?: string;
      orderData?: OrderData;
      customerid?: string;
      selectedDate?: string;
      timeDisplay?: string;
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
      selectedAddress?: any;
      deliveryCharge?: number;
      fullTotal?: number;
      isFinalizeImdt?: number;
      isNewCustomer?: boolean;
      packageType?: string;
      startDate?: string;
      endDate?: string;
      scheduleType?: "One Time" | "Once a Week" | "Twice a Week";
      recurringDays?: string[];
      validityWeeks?: string;
      calculatedOrders?: Array<{ index: number; label: string; date: string }>;
    };
  };
}

interface CartItem {
  id: number;
  name: string;
  price: number;
  normalPrice: number;
  discountedPrice: number;
  quantity: number;
  selected: boolean;
  unitType: string;
  startValue: number;
  changeby: number;
  currentTotal?: number;
  currentSubtotal?: number;
  discount?: number;
}

const SCHEDULE_TYPE_OPTIONS = [
  { label: "One Time", value: "One Time" },
  { label: "Once a Week", value: "Once a Week" },
  { label: "Twice a Week", value: "Twice a Week" },
];

const WEEK_OPTIONS = [
  { label: "02 Weeks", value: "02" },
  { label: "03 Weeks", value: "03" },
  { label: "04 Weeks", value: "04" },
];

const DAYS_OF_WEEK = [
  { id: "Mo", label: "Mo", dayIndex: 1 },
  { id: "Tu", label: "Tu", dayIndex: 2 },
  { id: "We", label: "We", dayIndex: 3 },
  { id: "Th", label: "Th", dayIndex: 4 },
  { id: "Fr", label: "Fr", dayIndex: 5 },
  { id: "Sa", label: "Sa", dayIndex: 6 },
  { id: "Su", label: "Su", dayIndex: 0 },
];

const DAYS_ROW_1 = DAYS_OF_WEEK.slice(0, 4);
const DAYS_ROW_2 = DAYS_OF_WEEK.slice(4, 7);

function getDefaultRecurringDays(
  epsdDate: Date,
  type: "One Time" | "Once a Week" | "Twice a Week",
): string[] {
  const firstDayIndex = epsdDate.getDay();
  const firstDay =
    DAYS_OF_WEEK.find((d) => d.dayIndex === firstDayIndex)?.id || "Mo";

  if (type === "Twice a Week") {
    const secondDayIndex = (firstDayIndex + 3) % 7;
    const secondDay =
      DAYS_OF_WEEK.find((d) => d.dayIndex === secondDayIndex)?.id || "Th";
    return [firstDay, secondDay];
  }

  return [firstDay];
}

const ALL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const getOrdinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const toYmd = (val?: string | Date | null): string => {
  if (!val) return "";
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return "";
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const str = String(val).trim();
  const match = str.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (match) {
    return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
  }
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) return "";
  return toYmd(parsed);
};

const formatOrdinalDate = (ymd: string): string => {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return ymd;
  const [year, month, day] = parts;
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const mod100 = day % 100;
  let suffix = "th";
  if (mod100 < 11 || mod100 > 13) {
    if (day % 10 === 1) suffix = "st";
    else if (day % 10 === 2) suffix = "nd";
    else if (day % 10 === 3) suffix = "rd";
  }
  return `${day}${suffix} ${monthNames[month - 1]} ${year}`;
};

const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  navigation,
  route,
}) => {
  const {
    total: originalTotal = 0,
    subtotal: originalSubtotal = 0,
    discount: originalDiscount = 0,
    items: originalItems = [],
    id: customerId = "",
    isPackage = "",
    orderData,
    customerid = "",
    orderItems = [],
    selectedDate: previousSelectedDate = null,
    timeDisplay: previousTimeSlot = null,
    id,
    title,
    name,
    number,
    customerscreencustomerid,
    deliveryCharge: incomingDeliveryCharge = 0,
    selectedAddress,
  } = route.params || {};

  const [items, setItems] = useState<CartItem[]>(() => {
    return processInitialData(originalItems, orderItems);
  });
  const [customerData, setCustomerData] = useState<CustomerData | null>(null);
  const buyerType =
    (route.params as any)?.buyerType || customerData?.buyerType;
  const isWholesale =
    String(buyerType || "").toLowerCase() === "wholesale" ||
    Boolean((route.params as any)?.isWholesale) ||
    (route.params as any)?.from === "ViewCustomerScreen";

  // Alacarte-only: retail buyer with NO package in cart (isPackage !== 1)
  // Applies the 1-day gap rule: earliest schedule = today + 2 (before 6PM) / today + 3 (after 6PM)
  const isAlacarteOnly = !isWholesale && Number(route.params?.isPackage) !== 1;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTimeSlotModal, setShowTimeSlotModal] = useState(false);

  const [total, setTotal] = useState(() => {
    if (originalTotal > 0) return originalTotal;
    if (orderData) return orderData.total;
    return calculateInitialTotal(originalTotal, orderItems);
  });

  const [subtotal, setSubtotal] = useState(() => {
    if (originalSubtotal > 0) return originalSubtotal;
    if (orderData) {
      return orderData.fullTotal + orderData.discount;
    }
    return calculateInitialSubtotal(originalSubtotal, orderItems);
  });

  const [discount, setDiscount] = useState(() => {
    if (originalDiscount > 0) return originalDiscount;
    if (orderData) return orderData.discount;
    return calculateInitialDiscount(originalDiscount, orderItems);
  });

  // Initial schedule type: read BOTH spellings so a value that came back from
  // another screen is never lost.
  const [scheduleType, setScheduleType] = useState<
    "One Time" | "Once a Week" | "Twice a Week"
  >(
    (route.params?.scheduleType as any) ||
    ((route.params as any)?.sheduleType as any) ||
    "One Time",
  );

  const [selectedTimeSlot, setSelectedTimeSlot] = useState(
    previousTimeSlot || "",
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(
    previousSelectedDate || null,
  );

  const [currentPackageType, setCurrentPackageType] = useState<string>(
    route.params?.packageType || "",
  );
  const [currentStartDate, setCurrentStartDate] = useState<string | undefined>(
    route.params?.startDate,
  );
  const [currentEndDate, setCurrentEndDate] = useState<string | undefined>(
    route.params?.endDate,
  );

  const fetchLivePackageDetails = useCallback(async () => {
    const pkgId = route.params?.packageId || (orderData as any)?.packageId;
    if (!pkgId) return;
    try {
      const storedToken = await AsyncStorage.getItem("authToken");
      if (!storedToken) return;
      const res = await axios.get<{
        data: { packageType?: string; endDate?: string; startDate?: string };
      }>(
        `${environment.API_BASE_URL}api/packages/marketplace-package/${pkgId}?_t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${storedToken}`,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
        },
      );
      if (res.data?.data) {
        if (res.data.data.packageType !== undefined) {
          setCurrentPackageType(res.data.data.packageType);
        }
        if (res.data.data.endDate !== undefined) {
          setCurrentEndDate(res.data.data.endDate);
        }
        if (res.data.data.startDate !== undefined) {
          setCurrentStartDate(res.data.data.startDate);
        }
      }
    } catch (e) {
      console.warn(
        "Could not fetch live package details in ScheduleScreen:",
        e,
      );
    }
  }, [route.params?.packageId, (orderData as any)?.packageId]);

  useEffect(() => {
    fetchLivePackageDetails();
  }, [fetchLivePackageDetails]);

  useFocusEffect(
    useCallback(() => {
      fetchLivePackageDetails();
    }, [fetchLivePackageDetails]),
  );
  const [isDateSelected, setIsDateSelected] = useState(!!previousSelectedDate);
  const [showDateModal, setShowDateModal] = useState(false);

  // Initial days: accept recurringDays OR selectedDays; otherwise default from EPSD weekday
  const [selectedDays, setSelectedDays] = useState<string[]>(() => {
    const fromRecurring = route.params?.recurringDays;
    const fromSelected = (route.params as any)?.selectedDays;
    if (fromRecurring && fromRecurring.length > 0) return fromRecurring;
    if (fromSelected && fromSelected.length > 0) return fromSelected;
    const epsdDate = getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly);
    return getDefaultRecurringDays(epsdDate, scheduleType);
  });

  // Initial weeks: accept validityWeeks OR validityPeriod
  const [selectedWeeks, setSelectedWeeks] = useState<string>(() => {
    const passed =
      route.params?.validityWeeks ||
      ((route.params as any)?.validityPeriod
        ? String((route.params as any).validityPeriod).padStart(2, "0")
        : undefined);
    if (passed === "01") return "02";
    return passed || "02";
  });

  const [typeModalVisible, setTypeModalVisible] = useState(false);
  const [weeksModalVisible, setWeeksModalVisible] = useState(false);
  const [viewOrdersModalVisible, setViewOrdersModalVisible] = useState(false);
  const [zeroOrdersAlertVisible, setZeroOrdersAlertVisible] = useState(false);

  const [baseDeliveryFee, setBaseDeliveryFee] = useState<number>(
    incomingDeliveryCharge || 0,
  );
  const [deliveryFee, setDeliveryFee] = useState<number>(
    incomingDeliveryCharge || 0,
  );
  const [hasFreeDelivery, setHasFreeDelivery] = useState<boolean>(false);
  const [freeDeliveryDateText, setFreeDeliveryDateText] = useState<string>("");

  const isDeliveryFeeReady =
    !!selectedAddress && typeof route.params?.deliveryCharge === "number";

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        setLoading(true);

        const customerIdi = route.params?.customerid || customerId;

        if (!customerIdi) {
          setError("No customer ID found");
          setLoading(false);
          return;
        }

        const storedToken = await AsyncStorage.getItem("authToken");

        if (!storedToken) {
          setError("No authentication token found");
          setLoading(false);
          return;
        }

        const apiUrl = `${environment.API_BASE_URL}api/orders/get-customer-data/${customerIdi}`;
        const response = await axios.get(apiUrl, {
          headers: { Authorization: `Bearer ${storedToken}` },
        });

        if (response.data && response.data.success) {
          setCustomerData(response.data.data);
        } else {
          const errorMsg =
            response.data?.message || "Failed to fetch customer data";
          console.error("❌ API error:", errorMsg);
          setError(errorMsg);
        }
      } catch (error: any) {
        console.error("❌ Error fetching customer data:", error);
        if (axios.isAxiosError(error)) {
          const errorMsg = error.response?.data?.message || error.message;
          console.error("❌ Axios error details:", errorMsg);
          setError(errorMsg);
        } else {
          setError("Failed to fetch customer data");
        }
      } finally {
        setLoading(false);
      }
    };

    if (customerid || customerId) {
      fetchCustomerData();
    } else {
      console.warn("⚠️ No customer ID in route params");
    }
  }, [route.params]);

  const fullTotal = total + deliveryFee;

  const timeSlots = TIME_SLOTS;

  // Keep base delivery fee in sync if params change (e.g. address re-confirmed)
  useEffect(() => {
    if (typeof route.params?.deliveryCharge === "number") {
      setBaseDeliveryFee(route.params.deliveryCharge);
      if (!hasFreeDelivery) {
        setDeliveryFee(route.params.deliveryCharge);
      }
    }
  }, [route.params?.deliveryCharge, hasFreeDelivery]);

  // Re-sync local schedule state when route params change
  useEffect(() => {
    if (previousSelectedDate) {
      setSelectedDate(previousSelectedDate);
      setIsDateSelected(true);
    }

    if (previousTimeSlot) {
      setSelectedTimeSlot(previousTimeSlot);
    }

    const incomingType =
      route.params?.scheduleType || (route.params as any)?.sheduleType;
    if (incomingType) {
      setScheduleType(incomingType);
    }
    const incomingDays =
      route.params?.recurringDays && route.params.recurringDays.length > 0
        ? route.params.recurringDays
        : (route.params as any)?.selectedDays &&
          (route.params as any).selectedDays.length > 0
          ? (route.params as any).selectedDays
          : null;
    if (incomingDays) {
      setSelectedDays(incomingDays);
    }
    const incomingWeeks =
      route.params?.validityWeeks ||
      ((route.params as any)?.validityPeriod
        ? String((route.params as any).validityPeriod).padStart(2, "0")
        : null);
    if (incomingWeeks) {
      setSelectedWeeks(incomingWeeks === "01" ? "02" : incomingWeeks);
    }
  }, [
    previousSelectedDate,
    previousTimeSlot,
    route.params?.scheduleType,
    (route.params as any)?.sheduleType,
    route.params?.recurringDays,
    (route.params as any)?.selectedDays,
    route.params?.validityWeeks,
    (route.params as any)?.validityPeriod,
  ]);

  function processInitialData(originalItems: any[], orderItems: any[]) {
    if (orderItems && orderItems.length > 0) {
      const processedItems: CartItem[] = [];
      return processedItems;
    } else if (originalItems && originalItems.length > 0) {
      return originalItems;
    } else if (
      route.params?.rawAdditionalItems &&
      route.params?.rawAdditionalItems.length > 0
    ) {
      return route.params.rawAdditionalItems.map((item: any) => ({
        id: item.id || item.productId,
        name: item.name || "",
        qty: item.quantity || item.qty || 0,
        unitType: item.unit || item.unitType || "kg",
        price: item.totalAmount || item.price || 0,
        discount: item.discount || 0,
        pricePerKg: item.pricePerKg || 0,
        discountedPricePerKg: item.discountedPricePerKg || 0,
      }));
    }
    return [];
  }

  function calculateInitialTotal(originalTotal: number, orderItems: any[]) {
    if (orderItems && orderItems.length > 0) {
      return orderItems[0].packageTotal || 0;
    }
    return originalTotal;
  }

  function calculateInitialSubtotal(
    originalSubtotal: number,
    orderItems: any[],
  ) {
    if (orderItems && orderItems.length > 0) {
      const total = orderItems[0].packageTotal || 0;
      const discount = orderItems[0].packageDiscount || 0;
      return total + discount;
    }
    return originalSubtotal;
  }

  function calculateInitialDiscount(
    originalDiscount: number,
    orderItems: any[],
  ) {
    if (orderItems && orderItems.length > 0) {
      return orderItems[0].packageDiscount || 0;
    }
    return originalDiscount;
  }

  const handleScheduleDateSelection = () => {
    setShowDateModal(true);
  };

  const handleDayToggle = (dayId: string) => {
    if (scheduleType === "Once a Week") {
      setSelectedDays([dayId]);
    } else if (scheduleType === "Twice a Week") {
      if (selectedDays.includes(dayId)) {
        if (selectedDays.length > 1) {
          setSelectedDays(selectedDays.filter((id) => id !== dayId));
        }
      } else {
        if (selectedDays.length < 2) {
          setSelectedDays([...selectedDays, dayId]);
        } else {
          setSelectedDays([selectedDays[1], dayId]);
        }
      }
    }
  };

  // ─── SEASONAL PACKAGE CUTOFF & BANNER LOGIC ─────────────────────────────
  // NOTE: The package type is decided ONLY from package data, never from the
  // "Delivery Type" dropdown (scheduleType). This keeps the banner stable when
  // switching between One Time / Once a Week / Twice a Week.
  const seasonalInfo = useMemo(() => {
    const rawType =
      currentPackageType ||
      (!route.params?.packageId ? route.params?.packageType || "" : "");
    const rawEndDate =
      currentEndDate !== undefined
        ? currentEndDate
        : !route.params?.packageId
          ? route.params?.endDate
          : undefined;
    const rawStartDate =
      currentStartDate !== undefined
        ? currentStartDate
        : !route.params?.packageId
          ? route.params?.startDate
          : undefined;

    const anyOneTimeInItems = (items || []).some((it: any) =>
      String(it.packageType || "")
        .toLowerCase()
        .includes("one"),
    );
    const anyRecurringInItems = (items || []).some((it: any) =>
      String(it.packageType || "")
        .toLowerCase()
        .includes("recur"),
    );

    const isExplicitOneTime =
      rawType.toLowerCase().includes("one") || anyOneTimeInItems;

    const isExplicitRecurring =
      rawType.toLowerCase().includes("recur") || anyRecurringInItems;

    // One Time if the package says so, or if nothing says "recurring"
    const isOneTime = isExplicitOneTime || !isExplicitRecurring;
    const isRecurring = !isOneTime;

    const parseDateStr = (dateStr: any) => {
      if (!dateStr) return null;
      if (dateStr instanceof Date) return dateStr;
      const str = String(dateStr).trim();
      if (str.includes("T") || str.includes("Z")) {
        const parsed = new Date(str);
        if (!isNaN(parsed.getTime())) {
          return new Date(
            parsed.getFullYear(),
            parsed.getMonth(),
            parsed.getDate(),
          );
        }
      }
      if (str.includes("-")) {
        const parts = str.split("T")[0].split("-");
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
          return new Date(y, m, d);
        }
      }
      const parsed = new Date(str);
      return isNaN(parsed.getTime()) ? null : parsed;
    };

    // Current hour gap check (6:00 PM cutoff)
    const now = new Date();
    const isAfter6PM = now.getHours() >= 18;
    const gapDays = isAlacarteOnly
      ? (isAfter6PM ? 2 : 1)
      : isWholesale
        ? (isAfter6PM ? 2 : 1)
        : isAfter6PM ? 3 : 2;

    const minAvailDate = getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly); // earliest possible date (today + gap)
    minAvailDate.setHours(0, 0, 0, 0);

    const standardExtraDays = isAlacarteOnly
      ? (isAfter6PM ? 3 : 2)
      : isWholesale
        ? (isAfter6PM ? 3 : 2)
        : isAfter6PM ? 4 : 3;

    const standardMinDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + standardExtraDays,
    );
    standardMinDate.setHours(0, 0, 0, 0);

    const isClampedByManagement = standardMinDate < minAvailDate;

    // Recurring package: package start date can push the real start later
    // (used for calendar limits and order filtering).
    const earliestStartDate = isRecurring ? parseDateStr(rawStartDate) : null;
    const effectiveStartDate =
      earliestStartDate && earliestStartDate > minAvailDate
        ? earliestStartDate
        : minAvailDate;

    const MONTH_SHORT = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const MONTH_LONG = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    // Banner ALWAYS shows the earliest possible date (e.g. 22),
    // never the package start date, and never changes with the dropdown.
    const displayStartDate = minAvailDate;
    const startMonth = MONTH_SHORT[displayStartDate.getMonth()];
    const startDay = displayStartDate.getDate();
    const startYear = displayStartDate.getFullYear();
    // Long format: "11th October 2026" (used in banner for alacarte / non-seasonal)
    const startDateLong = `${getOrdinal(startDay)} ${MONTH_LONG[displayStartDate.getMonth()]} ${startYear}`;
    const startDateShort = `${startMonth} ${startDay}, ${startYear}`;

    if (isOneTime && rawEndDate) {
      const earliestExpiryDate = parseDateStr(rawEndDate);
      if (earliestExpiryDate) {
        // Last orderable date = package end date - 2 days
        const cutoffDate = new Date(earliestExpiryDate.getTime());
        cutoffDate.setDate(cutoffDate.getDate() - 2);
        cutoffDate.setHours(23, 59, 59, 999);

        // Shared formatter: "11th October 2026"
        const fmtLong = (d: Date) =>
          `${getOrdinal(d.getDate())} ${MONTH_LONG[d.getMonth()]} ${d.getFullYear()}`;

        // "Packages expiring on ..." displays the cutoff date (last orderable date)
        const expiryDay = cutoffDate.getDate();
        const expiryDayOrdinal = getOrdinal(expiryDay);
        const expiryMonthFull = MONTH_LONG[cutoffDate.getMonth()];
        const expiryYear = cutoffDate.getFullYear();
        const expiryText = fmtLong(cutoffDate);

        // Same string for the note and the "Available schedule dates" line
        const rangeText = `${fmtLong(displayStartDate)} – ${fmtLong(cutoffDate)}`;

        const isAvailableNow = effectiveStartDate <= cutoffDate;

        return {
          isOneTime: true,
          isRecurring: false,
          isSeasonalExpiry: true,
          gapDays,
          isClampedByManagement,
          expiryDay,
          expiryDayOrdinal,
          expiryMonthFull,
          expiryYear,
          expiryText,
          cutoffDate,
          minAvailDate,
          earliestStartDate: null,
          effectiveStartDate,
          rangeTextLong: rangeText,
          rangeTextShort: rangeText,
          startDateFormatted: startDateLong,
          isAvailableNow,
        };
      }
    }

    if (isOneTime) {
      return {
        isOneTime: true,
        isRecurring: false,
        isSeasonalExpiry: false,
        gapDays,
        isClampedByManagement,
        expiryDay: null,
        expiryDayOrdinal: "",
        expiryMonthFull: "",
        expiryYear: null,
        expiryText: "",
        cutoffDate: null,
        minAvailDate,
        earliestStartDate: null,
        effectiveStartDate,
        rangeTextLong: "",
        rangeTextShort: "",
        startDateFormatted: startDateLong,
        isAvailableNow: true,
      };
    }

    // Recurring package
    return {
      isOneTime: false,
      isRecurring: true,
      isSeasonalExpiry: false,
      gapDays,
      isClampedByManagement,
      expiryDay: null,
      expiryDayOrdinal: "",
      expiryMonthFull: "",
      expiryYear: null,
      expiryText: "",
      cutoffDate: null,
      minAvailDate,
      earliestStartDate,
      effectiveStartDate,
      rangeTextLong: "",
      rangeTextShort: "",
      startDateFormatted: startDateLong,
      isAvailableNow: true,
    };
  }, [
    currentPackageType,
    currentEndDate,
    currentStartDate,
    route.params?.packageId,
    route.params?.packageType,
    route.params?.endDate,
    route.params?.startDate,
    route.params?.isPackage,
    isPackage,
    items,
    orderData,
    isWholesale,
    isAlacarteOnly,
  ]);

  // Expiry cutoff date formatted as "Month Day" (strictly End Date - 2 days)
  const cutoffExpiryFormatted = useMemo(() => {
    const rawEnd =
      currentEndDate !== undefined
        ? currentEndDate
        : !route.params?.packageId
          ? route.params?.endDate
          : undefined;
    if (!rawEnd) return null;

    let d: Date | null = null;
    const str = String(rawEnd).trim();
    if (str.includes("-")) {
      const parts = str.split("T")[0].split("-");
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(day)) {
        d = new Date(y, m, day);
      }
    }
    if (!d) {
      const parsed = new Date(str);
      if (!isNaN(parsed.getTime())) {
        d = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
      }
    }
    if (!d) return null;

    // Cutoff date is strictly End Date - 2 days
    const cutoff = new Date(d.getTime());
    cutoff.setDate(cutoff.getDate() - 2);

    return {
      day: cutoff.getDate(),
      monthFull: ALL_MONTHS[cutoff.getMonth()],
      year: cutoff.getFullYear(),
      formatted: `${ALL_MONTHS[cutoff.getMonth()]} ${cutoff.getDate()}, ${cutoff.getFullYear()}`,
    };
  }, [currentEndDate, route.params?.endDate, route.params?.packageId]);

  const { calculatedOrders, unfilteredFirstScheduledDate } = useMemo<{
    calculatedOrders: Array<{
      index: number;
      label: string;
      dateStr: string;
      dateObj: Date;
    }>;
    unfilteredFirstScheduledDate: Date | null;
  }>(() => {
    if (scheduleType === "One Time") {
      return { calculatedOrders: [], unfilteredFirstScheduledDate: null };
    }
    if (!selectedWeeks) {
      return { calculatedOrders: [], unfilteredFirstScheduledDate: null };
    }

    const numWeeks = parseInt(selectedWeeks, 10) || 4;
    const minDate = getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly);

    const dayIndices = selectedDays.map((id) => {
      const found = DAYS_OF_WEEK.find((d) => d.id === id);
      return found !== undefined ? found.dayIndex : 1;
    });

    let rawFirstDate: Date | null = null;
    let allDates: Date[] = [];

    dayIndices.forEach((targetDayIndex) => {
      const firstDate = new Date(minDate);
      while (firstDate.getDay() !== targetDayIndex) {
        firstDate.setDate(firstDate.getDate() + 1);
      }
      if (!rawFirstDate || firstDate < rawFirstDate) {
        rawFirstDate = firstDate;
      }

      for (let w = 0; w < numWeeks; w++) {
        const nextDate = new Date(firstDate);
        nextDate.setDate(firstDate.getDate() + w * 7);
        allDates.push(nextDate);
      }
    });

    allDates.sort((a, b) => a.getTime() - b.getTime());

    if (seasonalInfo) {
      if (seasonalInfo.earliestStartDate) {
        allDates = allDates.filter((d) => d >= seasonalInfo.earliestStartDate!);
      }
      if (seasonalInfo.cutoffDate) {
        allDates = allDates.filter((d) => d <= seasonalInfo.cutoffDate);
      }
    }

    const formattedOrders = allDates.map((date, idx) => {
      const month = ALL_MONTHS[date.getMonth()];
      const day = String(date.getDate()).padStart(2, "0");
      const year = date.getFullYear();
      const formatted = `${month} ${day}, ${year}`;
      const label = `${getOrdinal(idx + 1)} Order`;
      return {
        index: idx + 1,
        label,
        dateStr: formatted,
        dateObj: date,
      };
    });

    return {
      calculatedOrders: formattedOrders,
      unfilteredFirstScheduledDate: rawFirstDate,
    };
  }, [scheduleType, selectedDays, selectedWeeks, seasonalInfo, isWholesale]);

  const isFirstOrderPayToday = useMemo(() => {
    if (calculatedOrders.length === 0) return false;
    if (seasonalInfo && !seasonalInfo.isAvailableNow) return false;
    // When delivery date is clamped to a future date by management restriction (e.g. today is Nov 27, clamped to Dec 12),
    // Dec 12 is NOT the natural earliest date from today (today + gap), so do NOT show the text.
    // When today reaches Dec 10, Dec 12 becomes the natural earliest date (isClampedByManagement is false),
    // and this text will correctly appear.
    if (seasonalInfo?.isClampedByManagement) return false;

    const minDeliveryDate = getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly);
    minDeliveryDate.setHours(0, 0, 0, 0);

    if (seasonalInfo?.earliestStartDate) {
      const pkgStart = new Date(seasonalInfo.earliestStartDate);
      pkgStart.setHours(0, 0, 0, 0);
      if (pkgStart > minDeliveryDate) {
        return false;
      }
    }

    const firstOrderDate = new Date(calculatedOrders[0].dateObj);
    firstOrderDate.setHours(0, 0, 0, 0);

    return firstOrderDate.getTime() === minDeliveryDate.getTime();
  }, [calculatedOrders, seasonalInfo, isWholesale, isAlacarteOnly]);

  // Check if customer has a confirmed subscription order on the E.P.S.D. date
  useEffect(() => {
    let isMounted = true;
    const targetUserId = route.params?.customerid || customerId || id;
    const epsdDateObj =
      seasonalInfo?.minAvailDate ||
      getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly);
    const epsdYmd = toYmd(epsdDateObj);

    const scheduledYmd =
      scheduleType === "One Time"
        ? toYmd(selectedDate)
        : toYmd(calculatedOrders[0]?.dateObj);

    if (!targetUserId || !scheduledYmd || !epsdYmd || scheduledYmd !== epsdYmd) {
      setHasFreeDelivery(false);
      setFreeDeliveryDateText("");
      setDeliveryFee(baseDeliveryFee);
      return;
    }

    const checkSubscription = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        if (!storedToken) return;

        const response = await axios.get<{
          success: boolean;
          data?: { hasConfirmedSubscription: boolean; sheduleDate?: string };
        }>(
          `${environment.API_BASE_URL}api/orders/check-confirmed-subscription`,
          {
            params: {
              userId: Number(targetUserId),
              scheduleDate: scheduledYmd,
            },
            headers: {
              Authorization: `Bearer ${storedToken}`,
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
              Expires: "0",
            },
          },
        );

        if (!isMounted) return;

        if (response.data?.data?.hasConfirmedSubscription) {
          setHasFreeDelivery(true);
          setFreeDeliveryDateText(formatOrdinalDate(scheduledYmd));
          setDeliveryFee(0);
        } else {
          setHasFreeDelivery(false);
          setFreeDeliveryDateText("");
          setDeliveryFee(baseDeliveryFee);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("Error checking confirmed subscription on date:", err);
        setHasFreeDelivery(false);
        setFreeDeliveryDateText("");
        setDeliveryFee(baseDeliveryFee);
      }
    };

    checkSubscription();

    return () => {
      isMounted = false;
    };
  }, [
    scheduleType,
    selectedDate,
    calculatedOrders,
    seasonalInfo?.minAvailDate,
    isWholesale,
    isAlacarteOnly,
    baseDeliveryFee,
    route.params?.customerid,
    customerId,
    id,
  ]);

  const isScheduleReady = useMemo(() => {
    if (scheduleType === "One Time") {
      return !!selectedDate && !!selectedTimeSlot;
    }
    if (scheduleType === "Once a Week") {
      return selectedDays.length === 1 && !!selectedWeeks && !!selectedTimeSlot;
    }
    if (scheduleType === "Twice a Week") {
      return selectedDays.length === 2 && !!selectedWeeks && !!selectedTimeSlot;
    }
    return false;
  }, [
    scheduleType,
    selectedDate,
    selectedDays,
    selectedWeeks,
    selectedTimeSlot,
  ]);

  const isViewOrdersReady = useMemo(() => {
    if (scheduleType === "One Time") return false;
    if (!selectedWeeks || !selectedTimeSlot) return false;
    if (scheduleType === "Once a Week") return selectedDays.length === 1;
    if (scheduleType === "Twice a Week") return selectedDays.length === 2;
    return false;
  }, [scheduleType, selectedWeeks, selectedTimeSlot, selectedDays]);

  const handleOpenViewOrders = () => {
    if (calculatedOrders.length === 0) {
      setZeroOrdersAlertVisible(true);
    } else {
      setViewOrdersModalVisible(true);
    }
  };

  const handleTimeSlotSelection = (selectedValues: string[]) => {
    if (selectedValues.length > 0) {
      const val = selectedValues[0];
      if (val !== selectedTimeSlot) {
        setSelectedTimeSlot(val);
      }
    }
    setShowTimeSlotModal(false);
  };

  const convertTimeSlotTo24Hour = (timeSlot: string): string => {
    return timeSlot;
  };

  // ─── BACK PARAMS ─────────────────────────────────────────────────────────
  // Whenever the user leaves this screen going backwards, send the CURRENT
  // (live) schedule state with them. Without this the schedule type / days /
  // weeks live only in local state and are lost, so coming back shows the
  // default "One Time".
  const buildBackParams = useCallback(() => {
    const isOneTime = scheduleType === "One Time";
    return {
      ...route.params,
      selectedDate: selectedDate || undefined,
      timeDisplay: selectedTimeSlot || undefined,
      selectedTimeSlot: selectedTimeSlot || undefined,
      scheduleType,
      sheduleType: scheduleType,
      selectedDays: isOneTime ? undefined : selectedDays,
      recurringDays: isOneTime ? undefined : selectedDays,
      validityWeeks: isOneTime ? undefined : selectedWeeks,
      validityPeriod: isOneTime ? undefined : parseInt(selectedWeeks, 10) || 4,
      calculatedOrders: isOneTime
        ? undefined
        : calculatedOrders.map((o) => ({
          index: o.index,
          label: o.label,
          date: o.dateStr,
        })),
      buyerType: isWholesale
        ? "Wholesale"
        : (route.params as any)?.buyerType ||
        customerData?.buyerType ||
        "Retail",
      customerOriginScreen:
        (route.params as any)?.customerOriginScreen ||
        ((route.params as any)?.from !== "ViewCustomerScreen" && (route.params as any)?.from !== "SelectOrderType"
          ? (route.params as any)?.from
          : undefined),
      from:
        (route.params as any)?.customerOriginScreen ||
        (route.params as any)?.from ||
        (isWholesale ? "ViewCustomerScreen" : undefined),
    };
  }, [
    route.params,
    scheduleType,
    selectedDate,
    selectedTimeSlot,
    selectedDays,
    selectedWeeks,
    calculatedOrders,
    isWholesale,
    customerData,
  ]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        navigation.navigate("DeliveryAddress" as any, buildBackParams());
        return true;
      };

      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      return () => backHandler.remove();
    }, [navigation, buildBackParams]),
  );

  const handleProceed = () => {
    if (!isDeliveryFeeReady) {
      Alert.alert(
        "Delivery Address Required",
        "Please go back and select a valid delivery address.",
      );
      return;
    }

    if (scheduleType === "One Time") {
      if (!selectedDate) {
        Alert.alert("Required", "Please select a delivery date.");
        return;
      }

      const dateValidation = validateDeliveryDate(selectedDate, isWholesale, isAlacarteOnly);
      if (!dateValidation.isValid) {
        Alert.alert("Invalid Date", dateValidation.error);
        return;
      }

      if (seasonalInfo && seasonalInfo.cutoffDate) {
        const chosen = new Date(selectedDate.replace(/\//g, "-"));
        if (chosen > seasonalInfo.cutoffDate) {
          Alert.alert(
            "Package Expired",
            `This package is only available for delivery until ${seasonalInfo.rangeTextShort}. Please select an earlier date.`,
          );
          return;
        }
      }

      if (!selectedTimeSlot) {
        Alert.alert("Required", "Please select a time slot");
        return;
      }
    } else if (scheduleType === "Once a Week") {
      if (!selectedWeeks) {
        Alert.alert("Required", "Please select a valid period.");
        return;
      }
      if (selectedDays.length !== 1) {
        Alert.alert("Required", "Please select 1 delivery day for the week.");
        return;
      }
      if (calculatedOrders.length === 0) {
        setZeroOrdersAlertVisible(true);
        return;
      }
      if (!selectedTimeSlot) {
        Alert.alert("Required", "Please select a time slot.");
        return;
      }
    } else if (scheduleType === "Twice a Week") {
      if (!selectedWeeks) {
        Alert.alert("Required", "Please select a valid period.");
        return;
      }
      if (selectedDays.length !== 2) {
        Alert.alert("Required", "Please select 2 delivery days for the week.");
        return;
      }
      if (calculatedOrders.length === 0) {
        setZeroOrdersAlertVisible(true);
        return;
      }
      if (!selectedTimeSlot) {
        Alert.alert("Required", "Please select a time slot.");
        return;
      }
    }

    const scheduleTime = convertTimeSlotTo24Hour(selectedTimeSlot);

    const isPackageNum = Number(route.params?.isPackage) === 1 ? 1 : 0;

    const packageId =
      isPackageNum === 1
        ? route.params?.packageId ||
        (orderItems && orderItems.length > 0
          ? orderItems[0].packageId
          : orderData
            ? orderData.packageId
            : undefined)
        : null;

    const effectiveFirstDate =
      scheduleType === "One Time"
        ? selectedDate
        : calculatedOrders[0]?.dateStr || "";

    const navigationParams = {
      items: items,
      subtotal: subtotal,
      discount: discount,
      total: total,
      fullTotal: fullTotal,
      selectedDate: effectiveFirstDate,
      selectedTimeSlot: selectedTimeSlot,
      customerId: customerId,
      isPackage: isPackageNum,
      packageId: packageId,
      customerid: customerid,
      orderItems: orderItems,
      id: id,
      title: title,
      name: name,
      number: number,
      customerscreencustomerid: customerscreencustomerid,
      sheduleDate: effectiveFirstDate,
      sheduleTime: scheduleTime,
      isFinalizeImdt: route.params?.isFinalizeImdt,
      rawPackageItems: route.params?.rawPackageItems,
      rawAdditionalItems: route.params?.rawAdditionalItems,
      selectedAddress: selectedAddress,
      deliveryCharge: deliveryFee,
      isNewCustomer: route.params?.isNewCustomer,
      packageType: currentPackageType || route.params?.packageType,
      startDate: currentStartDate ?? route.params?.startDate,
      endDate: currentEndDate ?? route.params?.endDate,
      scheduleType: scheduleType,
      sheduleType: scheduleType,
      selectedDays: scheduleType === "One Time" ? undefined : selectedDays,
      recurringDays: scheduleType === "One Time" ? undefined : selectedDays,
      validityWeeks: scheduleType === "One Time" ? undefined : selectedWeeks,
      validityPeriod:
        scheduleType === "One Time"
          ? undefined
          : parseInt(selectedWeeks, 10) || 4,
      calculatedOrders:
        scheduleType === "One Time"
          ? undefined
          : calculatedOrders.map((o) => ({
            index: o.index,
            label: o.label,
            date: o.dateStr,
          })),
      ...(orderData && { orderData: orderData }),
      buyerType: isWholesale
        ? "Wholesale"
        : (route.params as any)?.buyerType ||
        customerData?.buyerType ||
        "Retail",
      customerOriginScreen:
        (route.params as any)?.customerOriginScreen ||
        ((route.params as any)?.from !== "ViewCustomerScreen" && (route.params as any)?.from !== "SelectOrderType"
          ? (route.params as any)?.from
          : undefined),
      from:
        (route.params as any)?.customerOriginScreen ||
        (route.params as any)?.from ||
        (isWholesale ? "ViewCustomerScreen" : undefined),
      isWholesale: isWholesale,
      epsdDate: `${(seasonalInfo?.minAvailDate || getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly)).getFullYear()}/${String((seasonalInfo?.minAvailDate || getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly)).getMonth() + 1).padStart(2, "0")}/${String((seasonalInfo?.minAvailDate || getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly)).getDate()).padStart(2, "0")}`,
    };

    navigation.navigate("SelectPaymentMethod" as any, navigationParams);
  };

  if (loading) {
    return (
      <LoadingPage
        message="Loading Delivery Information..."
        fullScreen={true}
      />
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-white justify-center items-center p-4">
        <Text className="text-red-500 text-lg mb-4">{error}</Text>
        <TouchableOpacity
          className="bg-[#6C3CD1] px-6 py-3 rounded-full"
          onPress={() => navigation.goBack()}
        >
          <Text className="text-white">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderDayPill = (day: (typeof DAYS_OF_WEEK)[number]) => {
    const isSelected = selectedDays.includes(day.id);
    return (
      <TouchableOpacity
        key={day.id}
        activeOpacity={0.8}
        onPress={() => handleDayToggle(day.id)}
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          margin: 4,
          backgroundColor: isSelected ? "#F0E9FC" : "#FFFFFF",
          borderWidth: 1,
          borderColor: isSelected ? "#6C3CD1" : "#D1D5DB",
          justifyContent: "center",
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 2,
          elevation: 2,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: isSelected ? "700" : "500",
            color: isSelected ? "#6C3CD1" : "#6B7280",
          }}
        >
          {day.label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderSeasonalBanner = (marginStyle: {
    marginTop?: number;
    marginBottom: number;
  }) => {
    if (!seasonalInfo) return null;
    return (
      <View
        style={{
          backgroundColor: "#F4EDFF",
          borderWidth: 1,
          borderColor: "#D8C5F8",
          borderRadius: 16,
          padding: 14,
          ...marginStyle,
        }}
      >
        {seasonalInfo.isSeasonalExpiry ? (
          <>
            <Text style={{ fontSize: 13, color: "#1E293B", lineHeight: 19 }}>
              <Text style={{ fontWeight: "700" }}>Note : </Text>
              {!seasonalInfo.isClampedByManagement && (
                <>A {seasonalInfo.gapDays}-day gap is required. </>
              )}
              The Packages expiring on the {seasonalInfo.expiryDayOrdinal}{" "}
              {seasonalInfo.expiryMonthFull} {seasonalInfo.expiryYear} can be
              ordered between the {seasonalInfo.rangeTextLong}.
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                marginTop: 10,
                width: "100%",
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: "#6B3BCF",
                  marginRight: 8,
                  marginTop: 5,
                  flexShrink: 0,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 13, color: "#1E293B", lineHeight: 19 }}
                >
                  Available schedule dates:
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: "#1E293B",
                    lineHeight: 19,
                  }}
                >
                  {seasonalInfo.rangeTextShort}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            {!seasonalInfo.isClampedByManagement ? (
              <>
                <Text style={{ fontSize: 13, color: "#1E293B", lineHeight: 19 }}>
                  <Text style={{ fontWeight: "700" }}>Note : </Text>A{" "}
                  {seasonalInfo.gapDays}-day gap is required.
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    marginTop: 8,
                    width: "100%",
                  }}
                >
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: "#6B3BCF",
                      marginRight: 8,
                      marginTop: 5,
                      flexShrink: 0,
                    }}
                  />
                  <Text
                    style={{ fontSize: 13, color: "#1E293B", lineHeight: 19, flex: 1 }}
                  >
                    Scheduling available from{" "}
                    <Text style={{ fontWeight: "700" }}>
                      {seasonalInfo.startDateFormatted}
                    </Text>{" "}
                    onward.
                  </Text>
                </View>
              </>
            ) : (
              <Text style={{ fontSize: 13, color: "#1E293B", lineHeight: 19 }}>
                <Text style={{ fontWeight: "700" }}>Note : </Text>
                Scheduling available from{" "}
                <Text style={{ fontWeight: "700" }}>
                  {seasonalInfo.startDateFormatted}
                </Text>{" "}
                onward.
              </Text>
            )}
          </>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      enabled
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-white items-center">
        <View className="flex-1 w-full">
          <CustomHeader
            title="Schedule"
            titleColor="#6C3CD1"
            showBackButton={true}
            navigation={navigation}
            onBackPress={() => {
              navigation.navigate("DeliveryAddress" as any, buildBackParams());
            }}
          />
          <View className="flex-1 bg-white items-center">
            <View className="flex-1 w-full">
              <View className="px-6 py-3">
                {/* Delivery Type / Schedule Type Dropdown */}
                <Text className="text-[#000000] mb-2">Delivery Type</Text>
                <TouchableOpacity
                  className="flex-row items-center px-4 py-3 bg-gray-100 rounded-full"
                  activeOpacity={0.7}
                  onPress={() => setTypeModalVisible(true)}
                >
                  <Text className="flex-1 text-black ">{scheduleType}</Text>
                  <MaterialIcons
                    name="arrow-drop-down"
                    size={24}
                    color="#666"
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{
                  paddingHorizontal: 24,
                  paddingBottom: 60,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
                bounces={true}
                overScrollMode="always"
              >
                {/* ─── SEASONAL PACKAGE BANNER ───────────────────────────── */}
                {renderSeasonalBanner({ marginTop: 10, marginBottom: 10 })}

                {/* ─── ONE TIME FLOW ─────────────────────────────── */}
                {scheduleType === "One Time" && (
                  <>
                    <Text className="text-[#000000] mt-4 mb-2">
                      Schedule Date
                    </Text>
                    <TouchableOpacity
                      onPress={handleScheduleDateSelection}
                      className="flex-row items-center bg-[#F6F6F6] p-3 rounded-full"
                    >
                      <Text
                        className={`flex-1 ${selectedDate ? "text-black " : "text-[#7F7F7F]"}`}
                      >
                        {selectedDate || "Select Date"}
                      </Text>
                      <FontAwesome name="calendar" size={20} color="#6839CF" />
                    </TouchableOpacity>

                    <Text className="text-[#000000] mt-4 mb-2">
                      Schedule Time Slot
                    </Text>

                    <TouchableOpacity
                      onPress={() => setShowTimeSlotModal(true)}
                      className="flex-row items-center bg-[#F6F6F6] p-3 rounded-full"
                    >
                      <Text
                        className={`flex-1 ${selectedTimeSlot ? "text-black" : "text-[#7F7F7F]"}`}
                      >
                        {selectedTimeSlot || "Select Time Slot"}
                      </Text>
                      <MaterialIcons
                        name="arrow-drop-down"
                        size={24}
                        color="#666"
                      />
                    </TouchableOpacity>

                    {hasFreeDelivery && (
                      <View
                        style={{
                          backgroundColor: "#E6FCF5",
                          borderRadius: 12,
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          marginTop: 20,
                          marginBottom: 12,
                        }}
                      >
                        <Text
                          style={{
                            color: "#0D9488",
                            fontWeight: "700",
                            fontSize: 14,
                            marginBottom: 4,
                          }}
                        >
                          Free Delivery Unlocked!
                        </Text>
                        <Text
                          style={{
                            color: "#0F766E",
                            fontSize: 13,
                            lineHeight: 19,
                          }}
                        >
                          This order qualifies for free delivery because it's scheduled for{" "}
                          {freeDeliveryDateText}, the same day as one of your customer's subscription orders.
                        </Text>
                      </View>
                    )}
                  </>
                )}

                {/* ─── ONCE A WEEK / TWICE A WEEK FLOW ──────────────── */}
                {scheduleType !== "One Time" && (
                  <>
                    <Text className="text-[#000000] mt-4 mb-2">
                      Valid Period
                    </Text>
                    <TouchableOpacity
                      onPress={() => setWeeksModalVisible(true)}
                      className="flex-row items-center bg-[#F6F6F6] p-3 rounded-full"
                    >
                      <Text
                        className={`flex-1 ${selectedWeeks ? "text-black" : "text-[#7F7F7F]"}`}
                      >
                        {selectedWeeks
                          ? `${selectedWeeks} Weeks`
                          : "Select Weeks"}
                      </Text>
                      <MaterialIcons
                        name="arrow-drop-down"
                        size={24}
                        color="#666"
                      />
                    </TouchableOpacity>

                    <Text className="text-center text-[#000000]  mt-5 mb-3">
                      {scheduleType === "Once a Week"
                        ? "Select a day"
                        : "Select 2 days"}
                    </Text>

                    {/* Days grid: forced 4-then-3 layout via two explicit rows */}
                    <View className="items-center mb-2">
                      <View className="flex-row justify-center">
                        {DAYS_ROW_1.map(renderDayPill)}
                      </View>
                      <View className="flex-row justify-center">
                        {DAYS_ROW_2.map(renderDayPill)}
                      </View>
                    </View>

                    <Text className="text-[#000000] mt-4 mb-2">
                      Schedule Time Slot
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowTimeSlotModal(true)}
                      className="flex-row items-center bg-[#F6F6F6] p-3 rounded-full"
                    >
                      <Text
                        className={`flex-1 ${selectedTimeSlot ? "text-black " : "text-[#7F7F7F]"}`}
                      >
                        {selectedTimeSlot || "Select Time Slot"}
                      </Text>

                      <MaterialIcons
                        name="arrow-drop-down"
                        size={24}
                        color="#666"
                      />
                    </TouchableOpacity>

                    {/* View My Orders — only shows once Valid Period +
                        Time Slot (+ correct day count) are all selected */}
                    {isViewOrdersReady && (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleOpenViewOrders}
                        style={{
                          width: 170,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: "#000000",
                          alignSelf: "center",
                          justifyContent: "center",
                          alignItems: "center",
                          marginVertical: 16,
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.1,
                          shadowRadius: 2,
                          elevation: 5,
                        }}
                      >
                        <Text
                          style={{
                            color: "#FFFFFF",
                            fontSize: 14,
                            fontWeight: "700",
                          }}
                        >
                          View My Orders
                        </Text>
                      </TouchableOpacity>
                    )}

                    {hasFreeDelivery && (
                      <View
                        style={{
                          backgroundColor: "#E6FCF5",
                          borderRadius: 12,
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          marginTop: 8,
                          marginBottom: 12,
                        }}
                      >
                        <Text
                          style={{
                            color: "#0D9488",
                            fontWeight: "700",
                            fontSize: 14,
                            marginBottom: 4,
                          }}
                        >
                          Free Delivery Unlocked!
                        </Text>
                        <Text
                          style={{
                            color: "#0F766E",
                            fontSize: 13,
                            lineHeight: 19,
                          }}
                        >
                          The first order qualifies for free delivery because it's scheduled for{" "}
                          {freeDeliveryDateText}, the same day as one of your customer's subscription orders.
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </ScrollView>

              {/* ─── SCHEDULE DATE MODAL (One Time) ────────────────── */}
              <CustomCalendarModal
                visible={showDateModal}
                onClose={() => setShowDateModal(false)}
                selectedDate={selectedDate}
                minDate={
                  seasonalInfo?.effectiveStartDate
                    ? seasonalInfo.effectiveStartDate
                    : getMinDeliveryDate(isWholesale, undefined, isAlacarteOnly)
                }
                maxDate={
                  seasonalInfo?.cutoffDate ? seasonalInfo.cutoffDate : undefined
                }
                isWholesale={isWholesale}
                isAlacarteOnly={isAlacarteOnly}
                onSelectDate={(newDate) => {
                  setSelectedDate(newDate);
                  setIsDateSelected(true);
                }}
              />
            </View>

            {/* ─── SCHEDULE TYPE MODAL ────────────────────────────────── */}
            <GlobalSearchModal
              visible={typeModalVisible}
              onClose={() => setTypeModalVisible(false)}
              title="Select Delivery Type"
              data={SCHEDULE_TYPE_OPTIONS}
              selectedItems={[scheduleType]}
              onSelect={(selectedValues) => {
                if (selectedValues.length > 0) {
                  const newType = selectedValues[0] as
                    | "One Time"
                    | "Once a Week"
                    | "Twice a Week";
                  if (newType !== scheduleType) {
                    setScheduleType(newType);
                    if (
                      newType === "Once a Week" ||
                      newType === "Twice a Week"
                    ) {
                      const epsdRefDate =
                        seasonalInfo?.effectiveStartDate ||
                        getMinDeliveryDate(
                          isWholesale,
                          undefined,
                          isAlacarteOnly,
                        );
                      setSelectedDays(
                        getDefaultRecurringDays(epsdRefDate, newType),
                      );
                    }
                  }
                }
                setTypeModalVisible(false);
              }}
              searchPlaceholder="Search delivery type..."
              doneButtonText="Done"
              noResultsText="No options found"
              multiSelect={false}
              searchKeys={["label"]}
              showSearch={false}
            />

            {/* ─── VALIDITY WEEKS MODAL ───────────────────────────────── */}
            <GlobalSearchModal
              visible={weeksModalVisible}
              onClose={() => setWeeksModalVisible(false)}
              title="Select Validity Period"
              data={WEEK_OPTIONS}
              selectedItems={[selectedWeeks]}
              onSelect={(selectedValues) => {
                if (selectedValues.length > 0) {
                  setSelectedWeeks(selectedValues[0]);
                }
                setWeeksModalVisible(false);
              }}
              searchPlaceholder="Search weeks..."
              doneButtonText="Done"
              noResultsText="No options found"
              multiSelect={false}
              searchKeys={["label"]}
              showSearch={false}
            />

            {/* ─── TIME SLOT MODAL (shared) ───────────────────────────── */}
            <GlobalSearchModal
              visible={showTimeSlotModal}
              onClose={() => setShowTimeSlotModal(false)}
              title="Select Time Slot"
              data={timeSlots}
              selectedItems={selectedTimeSlot ? [selectedTimeSlot] : []}
              onSelect={handleTimeSlotSelection}
              searchPlaceholder="Search time slot..."
              doneButtonText="Done"
              noResultsText="No time slots found"
              multiSelect={false}
              searchKeys={["label"]}
              showSearch={false}
            />

            {/* ─── VIEW MY ORDERS MODAL ───────────────────────────────── */}
            <Modal
              visible={viewOrdersModalVisible}
              transparent={true}
              animationType="slide"
              onRequestClose={() => setViewOrdersModalVisible(false)}
            >
              <View
                style={{
                  flex: 1,
                  backgroundColor: "rgba(0,0,0,0.5)",
                  justifyContent: "center",
                  alignItems: "center",
                  paddingHorizontal: 16,
                }}
              >
                <View
                  style={{
                    width: "92%",
                    maxHeight: Dimensions.get("window").height * 0.72,
                    backgroundColor: "#FFFFFF",
                    borderRadius: 20,
                    overflow: "hidden",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.18,
                    shadowRadius: 10,
                    elevation: 8,
                  }}
                >
                  {/* Header matching Global popup modal style */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingHorizontal: 20,
                      paddingVertical: 16,
                      borderBottomWidth: 1,
                      borderBottomColor: "#E5E7EB",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 17,
                        fontWeight: "700",
                        color: "#111111",
                      }}
                    >
                      Total Orders (
                      {String(calculatedOrders.length).padStart(2, "0")})
                    </Text>

                    <TouchableOpacity
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      onPress={() => setViewOrdersModalVisible(false)}
                    >
                      <MaterialIcons name="close" size={24} color="#666666" />
                    </TouchableOpacity>
                  </View>

                  {/* Order Dates List */}
                  <ScrollView
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled={true}
                    style={{
                      maxHeight: Dimensions.get("window").height * 0.58,
                    }}
                    contentContainerStyle={{
                      paddingHorizontal: 20,
                      paddingTop: 14,
                      paddingBottom: 20,
                    }}
                  >
                    {/* Seasonal Package Info Banner in Recurring Modal */}
                    {renderSeasonalBanner({ marginBottom: 16 })}

                    {calculatedOrders.map((order) => (
                      <View key={order.index} style={{ marginBottom: 12 }}>
                        {/* Order row with increased font size and px */}
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            paddingVertical: 6,
                            paddingHorizontal: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "500",
                              color: "#64748B",
                              width: 95,
                            }}
                          >
                            {order.label}
                          </Text>

                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "600",
                              color: "#111111",
                              flex: 1,
                            }}
                          >
                            : {order.dateStr}
                          </Text>
                        </View>

                        {/* Badge for 1st order - only shown when today is the earliest possible schedule date */}
                        {order.index === 1 && isFirstOrderPayToday && (
                          <View
                            style={{
                              width: "100%",
                              alignSelf: "stretch",
                              paddingHorizontal: 12,
                              paddingVertical: 10,
                              borderRadius: 14,
                              borderWidth: 1,
                              borderColor: "#818CF8",
                              backgroundColor: "#F5F6FF",
                              alignItems: "center",
                              justifyContent: "center",
                              marginVertical: 10,
                            }}
                          >
                            <Text
                              style={{
                                color: "#4F46E5",
                                fontSize: 13,
                                fontWeight: "600",
                                textAlign: "center",
                              }}
                            >
                              Only need to pay for this 1st order today.
                            </Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </ScrollView>
                </View>
              </View>
            </Modal>

            {/* ─── FOOTER: DELIVERY FEE / TOTAL / PROCEED ─────────────── */}
            <View
              className="bg-white flex-row justify-between items-center py-4 px-6 rounded-t-3xl shadow-lg"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: -4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 10,
                marginTop: -10,
              }}
            >
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Text className="text-[#5C5C5C]">Delivery Fee : </Text>
                  {hasFreeDelivery ? (
                    <View
                      style={{
                        backgroundColor: "#E6FCF5",
                        paddingHorizontal: 12,
                        paddingVertical: 3,
                        borderRadius: 999,
                        marginLeft: 4,
                      }}
                    >
                      <Text
                        style={{
                          color: "#0D9488",
                          fontWeight: "700",
                          fontSize: 12,
                        }}
                      >
                        FREE
                      </Text>
                    </View>
                  ) : (
                    <Text className="font-semibold text-[#5C5C5C]">
                      + Rs. {deliveryFee.toFixed(2)}
                    </Text>
                  )}
                </View>

                <View className="flex-row justify-between mt-2">
                  <Text className="font-semibold text-base">
                    Full Total :{" "}
                    <Text className="font-bold text-base">
                      Rs.{" "}
                      {fullTotal.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </Text>
                  </Text>
                </View>
              </View>

              <View className="py-4 items-center">
                <View
                  style={{
                    width: "100%",
                    borderRadius: 30,
                    shadowColor: "#00000033",
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.25,
                    shadowRadius: 8,
                    elevation: 10,
                  }}
                >
                  <TouchableOpacity
                    onPress={handleProceed}
                    activeOpacity={0.8}
                    disabled={!isDeliveryFeeReady || !isScheduleReady}
                    style={{
                      borderRadius: 30,
                      opacity: isDeliveryFeeReady && isScheduleReady ? 1 : 0.5,
                    }}
                  >
                    <LinearGradient
                      colors={
                        isDeliveryFeeReady && isScheduleReady
                          ? ["#854BDA", "#6E3DD1"]
                          : ["#B9B9B9", "#A0A0A0"]
                      }
                      style={{
                        paddingVertical: 12,
                        paddingHorizontal: 24,
                        borderRadius: 30,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text className="text-white font-bold text-lg mr-2">
                        Proceed
                      </Text>
                      <Feather name="check" size={20} color="white" />
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* ─── ALERT MODAL FOR 0 AVAILABLE DATES ───────────────────────── */}
      <AlertModal
        visible={zeroOrdersAlertVisible}
        type="error"
        title="We're Sorry"
        message={
          cutoffExpiryFormatted
            ? `We're sorry, but we're unable to fulfill your request at this time. Unfortunately, there are no available dates within the next two weeks, and your package expires on ${cutoffExpiryFormatted.formatted}.\n\nWe apologize for the inconvenience and appreciate your understanding.`
            : `We're sorry, but we're unable to fulfill your request at this time. Unfortunately, there are no available delivery dates for the selected schedule.\n\nWe apologize for the inconvenience and appreciate your understanding.`
        }
        onClose={() => setZeroOrdersAlertVisible(false)}
        autoClose={false}
        showOkButton={true}
        okButtonText="OK"
      />
    </KeyboardAvoidingView>
  );
};

export default ScheduleScreen;