export interface CartItem {
  id: number;
  name: string;
  price: number;
  discount: number;
  qty: string;
  normalPrice: number;
  discountedPrice: number;
  quantity: number;
  selected: boolean;
  unitType: string;
  startValue: number;
  changeby: number;
  title: string;
}

export interface PackageItem {
  originalPackageDetails: any;
  packageId: number;
  isModifiedPlus: boolean;
  isModifiedMin: boolean;
  isAdditionalItems: boolean;
  packageTotal: number;
  packageDiscount: number;
  modifiedPlusItems: ModifiedPlusItem[];
  modifiedMinItems: ModifiedMinItem[];
  additionalItems: AdditionalItem[];
  finalOrderPackageList?: Array<{
    discount: number;
    packageDetailId: any;
    itemId: any;
    id: any;
    productName: string;
    productId: number;
    quantity: number;
    price: number | string;
    isPacking: number;
  }>;
}

interface ModifiedPlusItem {
  packageDetailsId: number;
  originalQuantity: number;
  modifiedQuantity: number;
  originalPrice: number | string;
  additionalPrice: number;
  additionalDiscount: number;
}

interface ModifiedMinItem {
  packageDetailsId: number;
  originalQuantity: number;
  modifiedQuantity: number;
  originalPrice: number | string;
  additionalPrice: number;
  additionalDiscount: number;
}

export interface AdditionalItem {
  unit: any;
  qty: any;
  productId: any;
  id: number | string;
  mpItemId: number;
  quantity: number;
  price: number;
  discount: number;
}

// Full shape of an additional item as carried through the nav chain (rawAdditionalItems)
export interface RawAdditionalItem {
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
}

// Full shape of a package item as carried through the nav chain (rawPackageItems)
export interface RawPackageItem {
  name: string;
  qty: string;
}

export type RootStackParamList = {
  Splash: undefined;
  LoginScreen: undefined;
  ChangePasswordScreen: undefined;
  DashboardScreen: undefined;
  CustomersScreen: { initialTab?: "Retail" | "Wholesale" } | undefined;
  SidebarScreen: undefined;
  ProfileScreen: undefined;
  AddComplaintScreen: undefined;
  ViewComplainScreen: undefined;
  ViewOrdersScreen: undefined;
  ReminderScreen: undefined;
  SelectOrderType: {
    id?: string;
    customerId?: string;
    title?: string;
    name?: string;
    number?: string;
    customerscreencustomerid?: string;
    buyerType?: string;
    from?: string;
    customerOriginScreen?: string;
  };
  PrivacyPolicy: undefined;
  TermsConditions: undefined;
  DateInaccurateScreen: undefined;
  DeveloperScreen: undefined;
  CameraAccess?: {
    returnScreen?: keyof RootStackParamList;
    returnParams?: any;
    blockBackNavigation?: boolean;
  };
  LocationAccess?: {
    returnScreen?: keyof RootStackParamList;
    returnParams?: any;
    blockBackNavigation?: boolean;
  };
  NotificationAccess?: {
    returnScreen?: keyof RootStackParamList;
    returnParams?: any;
    blockBackNavigation?: boolean;
  };
  SelectOrderTypeNewCustomer: {
    id: number;
    name: string;
    title: string;
    customerId: string;
    phoneNumber: string;
  };
  Main: {
    screen: keyof RootStackParamList;
    params?: any;
  };
  ViewScreen: {
    selectedPackageId: number;
    selectedPackageName: string;
    selectedPackageImage: string;
    selectedPackageproductPrice: string;
    selectedPackagepackingFee: string;
    selectedPackageserviceFee: string;
    selectedPackageFee: string;
    selectedPackageDescription: string;
    selectedPackageportion: number;
    selectedPackageperiod: number;
    packageType?: string;
    endDate?: string | null;
  };
  ViewCustomerScreen: {
    number: string;
    name: string;
    customerId: string;
    id: string;
    title: string;
    buyerType?: string;
    from?:
      | "CustomersScreen"
      | "ExistingCustomerDetailsScreen"
      | "NewCustomerDetailsScreen"
      | "TotalValueOfCustomersScreen"
      | "ViewCustomerScreen"
      | string;
    customerOriginScreen?: string;
  };
  AddCustomersScreen: {
    selectedLatitude?: number;
    selectedLongitude?: number;
    selectedLocationName?: string;
    preserveData?: boolean;
  };
  ViewLocationScreen: {
    latitude: number;
    longitude: number;
    locationName?: string;
    preserveData?: boolean;
  };
  OtpScreen: {
    phoneNumber: string;
    id: string;
  };
  OrderConfimedOTPScreen:{
    phoneNumber: string;
  }
  OtpSuccesfulScreen: {
    customerId?: number | string;
    name?: string;
    number?: string;
    title?: string;
    id?: string;
    buyerType?: string;
  };
  BannedScreen: {
    statusType?: "not_approved" | "rejected" | "pending";
    message?: string;
  };
  EditCustomerScreen: {
  id: number | string;
  customerId: string;
  name: string;
  title: string;
  from?: string;
  buyerType?: "Retail" | "Wholesale";
};
  OtpScreenUp: {
    phoneNumber: string;
    id: string;
    token: string;
  };
  OrderScreen: {
    id: string;
    isPackage: string;
    isCustomPackage?: string;
    isSelectPackage?: string;
    customerId: string;
    name: string;
    title: string;
    number: string;
    customerscreencustomerid: string;
    isEdit?: boolean;
    customerOriginScreen?: string;
    packageId?: number;
    packageItems?: Array<{
      id: number;
      name: string;
      quantity: string;
      quantityType: string;
      price: number;
    }>;
    additionalItems?: Array<{
      pricePerKg?: number;
      discountedPricePerKg?: number;
      totalPrice?: number;
      mpItemId?: number;
      productId?: number;
      id: number;
      name: string;
      quantity: string;
      quantityType: string;
      price: number;
      discount: string;
      cropId?: number;
      changeby?: string;
      startValue?: string;
      unitType?: string;
    }>;
    orderItems?: PackageItem[];
    subtotal?: number;
    discount?: number;
    total?: number;
    fullTotal?: number;
    selectedDate?: string;
    selectedTimeSlot?: string;
    timeDisplay?: string;
    paymentMethod?: string;
    orderData?: {
      additionalItems?: AdditionalItem[];
      [key: string]: any;
    };
  };
  ScheduleScreen: {
    totalPrice?: number;
    items?: CartItem[];
    subtotal?: number;
    discount?: number;
    total?: number;
    fullTotal?: number;
    id?: string;
    customerId?: string;
    customerid?: string;
    title?: string;
    name?: string;
    number?: string;
    customerscreencustomerid?: string;
    selectedDate?: string;
    selectedTimeSlot?: string;
    timeDisplay?: string;
    isPackage?: string | number;
    packageId?: number | null;
    rawPackageItems?: RawPackageItem[];
    rawAdditionalItems?: RawAdditionalItem[];
    orderItems?: PackageItem[];
    orderData?: {
      additionalItems?: AdditionalItem[];
      [key: string]: any;
    };

    fromOrderSummary?: boolean;
    selectedAddress?: any;
    deliveryCharge?: number;
    isFinalizeImdt?: number;
    buyerType?: string;
    from?: string;
    customerOriginScreen?: string;
  };
  SelectPaymentMethod: {
    items?: CartItem[];
    subtotal?: number;
    discount?: number;
    total?: number;
    fullTotal?: number;
    selectedDate?: string;
    selectedTimeSlot?: string;
    timeDisplay?: string;
    sheduleTime?: string;
    sheduleDate?: string;

    id?: string;
    customerId?: string;
    customerid?: string;

    title?: string;
    name?: string;
    number?: string;
    customerscreencustomerid?: string;

    isPackage?: number | string;
    packageId?: number;

    selectedMethod?: "Card" | "Cash" | null;

    rawPackageItems?: RawPackageItem[];
    rawAdditionalItems?: RawAdditionalItem[];

    orderItems?: PackageItem[];
    orderData?: {
      additionalItems?: AdditionalItem[];
      [key: string]: any;
    };

    selectedAddress?: any;
    deliveryCharge?: number;
    isFinalizeImdt?: number;
    scheduleType?: "One Time" | "Once a Week" | "Twice a Week" | string;
    sheduleType?: "One Time" | "Once a Week" | "Twice a Week" | string;
    selectedDays?: string[];
    recurringDays?: string[];
    validityWeeks?: string;
    validityPeriod?: number | null;
    calculatedOrders?: any[];
    isWholesale?: boolean;
    buyerType?: string;
    from?: string;
    epsdDate?: string;
    fromOrderSummary?: boolean;
  };
  OrderSummeryScreen: {
    items?: CartItem[];
    subtotal?: number;
    discount?: number;
    total?: number;
    fullTotal?: number;
    selectedDate?: string;
    selectedTimeSlot?: string;
    timeDisplay?: string;
    sheduleTime?: string;
    sheduleDate?: string;
    deliveryCharge?: number;
    paymentMethod?: string;

    customerId?: string | number;
    customerid?: string | number;
    id?: string;

    title?: string;
    name?: string;
    number?: string;
    customerscreencustomerid?: string;

    isPackage?: number | string;
    packageId?: number;

    rawPackageItems?: RawPackageItem[];
    rawAdditionalItems?: RawAdditionalItem[];

    orderItems?: PackageItem[];
    orderData?: {
      additionalItems?: AdditionalItem[];
      [key: string]: any;
    };

    selectedAddress?: any;
    isFinalizeImdt?: number;
    scheduleType?: "One Time" | "Once a Week" | "Twice a Week" | string;
    sheduleType?: "One Time" | "Once a Week" | "Twice a Week" | string;
    selectedDays?: string[];
    recurringDays?: string[];
    validityWeeks?: string;
    validityPeriod?: number | null;
    calculatedOrders?: any[];
    isWholesale?: boolean;
    buyerType?: string;
    from?: string;
    epsdDate?: string;
    fromOrderSummary?: boolean;
  };
  OrderConfirmedScreen: {
    orderId: number;
    processOrderId?: number;
    parentOrderId?: number;
    invoiceNumber?: string;
    total: number;
    subtotal: number;
    discount: number;
    paymentMethod: string;
    customerId: string | number;
    customerid?: string | number;
    items?: Array<CartItem>;
    selectedDate: string;
    selectedTimeSlot: string;
    orderData?: any;
    isPackage: number;
    buyerType?: string;
    isWholesale?: boolean;
  };
  View_CancelOrderScreen: {
    orderId: number;
    userId: number;
    status: string;
    reportStatus: string | null;
  };
  AttachGeoLocationScreen: {
    currentLatitude?: number;
    currentLongitude?: number;
    returnScreen?: keyof RootStackParamList;
    onLocationSelect?: (
      latitude: number,
      longitude: number,
      locationName: string,
    ) => void;
    preserveData?: boolean;
  };
  AttachGeoLocationScreenEdit: {
    currentLatitude?: number;
    currentLongitude?: number;
    onLocationSelect?: (
      latitude: number,
      longitude: number,
      locationName: string,
    ) => void;
  };
  CreateCustomPackage: {
    id: string;
    isCustomPackage?: string;
    isSelectPackage?: string;
    isPackage?: number;
    customerId?: string;
    name?: string;
    title?: string;
    number?: string;
    customerscreencustomerid?: string;
    selectedProductIds?: number[];
    buyerType?: string;
    from?: string;
    customerOriginScreen?: string;
  };
  CratScreen: {
    selectedProducts: CartItem[];
    id: string;
    customerId?: string;
    title?: string;
    name?: string;
    number?: string;
    customerscreencustomerid?: string;
    isPackage?: number;
    items?: CartItem[];
    subtotal?: number;
    discount?: number;
    total?: number;
    fullTotal?: number;
    selectedDate?: string;
    selectedTimeSlot?: string;
    timeDisplay?: string;
    paymentMethod?: string;
    fromOrderSummary?: boolean;
    buyerType?: string;
    from?: string;
    customerOriginScreen?: string;
  };
  ExcludeListAdd: {
    customerId: number;
    name?: string;
    title?: string;
    number?: string;
    id?: number;
  };
  ExcludeListSummery: {
    customerId: number;
    name?: string;
    title?: string;
    phoneNumber?: string;
    cusId?: string;
    id?: number;
  };
  ExcludeItemEditSummery: {
    id: string;
    customerId: string;
    name: string;
    title: string;
    phone:string;
  };
  ExcludeAddMore: {
    id: string;
    customerId: string;
    name: string;
    title: string;
  };
  ResidentialAddress: {
    customerId: string;
    buyerType?: string;
  };
  DeliveryAddressBooks: {
    customerId: string;
    buyerType?: string;
  };
  AddDeliveryAddress: {
    customerId: string;
    buyerType?: string;
    addressId?: number;
    addressType?: "House" | "Apartment";
    selectedLatitude?: number;
    selectedLongitude?: number;
    selectedLocationName?: string;
  };
  DeliveryAddress: {
    customerId: string;
    selectedAddressId?: number;
    onSelectAddress?: (address: any) => void;
    items?: any[];
    subtotal?: number;
    discount?: number;
    total?: number;
    fullTotal?: number;
    id?: string;
    isPackage?: any;
    customerscreencustomerid?: string;
    number?: string;
    title?: string;
    name?: string;
    rawPackageItems?: any[];
    rawAdditionalItems?: any[];
    orderItems?: any[];
    orderData?: any;
    selectedDate?: string;
    timeDisplay?: string;
    selectedTimeSlot?: string;
    paymentMethod?: string;
    selectedAddress?: any;
    deliveryCharge?: number;
    isFinalizeImdt?: number;
  };
  PackageConfirmation: {
    id?: string;
    customerId?: string;
    name?: string;
    title?: string;
    isPackage?: any;
    packageId?: number | null;
    total?: number;
    fullTotal?: number;
    discount?: number;
    orderData?: any;
    rawPackageItems?: any[];
    rawAdditionalItems?: any[];
    number?: string;
    customerscreencustomerid?: string;
  };
  PackagesScreen:undefined;
  ExistingCustomerDetailsScreen:undefined;
  NewCustomerDetailsScreen:undefined;
  MonthlyOrdersTargets:undefined;
  TotalValueOfCustomersScreen:undefined;
};
