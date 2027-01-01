import React, { useState, useEffect } from "react";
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
} from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../types/types";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import axios from "axios";
import environment from "@/environment/environment";
import AsyncStorage from "@react-native-async-storage/async-storage";
import LoadingPage from "../common/LoadingPage";
import { logoBase64 as logoBase64Fallback } from "./logoBase64";

type OrderConfirmedScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "OrderConfirmedScreen"
>;
type OrderConfirmedScreenRouteProp = RouteProp<
  RootStackParamList,
  "OrderConfirmedScreen"
>;

interface OrderConfirmedScreenProps {
  navigation: OrderConfirmedScreenNavigationProp;
  route: OrderConfirmedScreenRouteProp;
}

interface PackageDetail {
  id: number;
  packageId: number;
  productTypeId: number;
  qty: number;
  productTypeName: string;
}
interface PackageInfo {
  displayName: string;
  packageDetails: PackageDetail[];
  packageId: number;
  packingFee: string;
  productPrice: string;
  serviceFee: string;
  packageFee: string;
  qty?: number;
  status: string;
}
interface AddOnPackageInfo {
  packageId: number;
  displayName: string;
  packageFee: string | number;
  qty?: number;
  status?: string;
  packageDetails?: PackageDetail[];
}
interface AdditionalItem {
  productId: number;
  qty: number;
  unit: string;
  price: string;
  discount: number;
  displayName: string;
  varietyId: number;
  name?: string;
  marketplacetablenormalPrice?: number;
  marketplacetablediscountedPrice?: number;
  marketplacetablediscount?: number;
}
interface CustomerInfo {
  buildingType: string;
  fullName: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  phoneCode?: string;
  phoneNumber2?: string;
  phoneCode2?: string;
  title: string;
  buyerType?: string;
}

interface BuildingDetails {
  buildingNo?: string;
  unitNo?: string;
  buildingName?: string;
  floorNo?: string;
  houseNo?: string;
  streetName?: string;
  city?: string;
}

interface OrderStatus {
  invoiceNumber: string;
  reportStatus: string | null;
  status: string;
  paymentMethod?: string;
  isPaid?: number;
  creditPaid?: string | number;
  moneyPaid?: string | number;
}
interface Order {
  additionalItems: AdditionalItem[];
  createdAt: string;
  customerInfo: CustomerInfo;
  discount: string;
  deliveryCharge: string;
  delivaryMethod?: string;
  fullAddress: string;
  buildingDetails?: BuildingDetails;
  fullTotal: string;
  isPackage: number;
  orderId: number;
  orderStatus: OrderStatus;
  packageInfo: PackageInfo;
  addOnPackages?: AddOnPackageInfo[];
  scheduleDate: string;
  scheduleTime: string;
  scheduleType: string;
  total: string;
  userId: number;
  buyerType?: string;
}

interface CustomerData {
  title?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  email?: string;
  buyerType?: string;
}

const OrderConfirmedScreen: React.FC<OrderConfirmedScreenProps> = ({
  navigation,
  route,
}) => {
  const [order, setOrder] = useState<Order | null>(null);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerData, setCustomerData] = useState<CustomerData | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const {
    orderId = "N/A",
    processOrderId,
    invoiceNumber: passedInvoiceNumber,
    total = 0,
    subtotal = 0,
    discount = 0,
    paymentMethod = "N/A",
    customerId = "N/A",
    selectedDate = "N/A",
    selectedTimeSlot = "N/A",
    items = [],
    isPackage = "",
  } = (route.params as any) || {};

  const effectiveOrderId = processOrderId || orderId;

  useEffect(() => {
    const handleBackPress = () => {
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress,
    );

    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    let isMounted = true;
    let orderLoaded = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const fetchOrderDetails = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        const response = await axios.get(
          `${environment.API_BASE_URL}api/orders/get-order/${effectiveOrderId}`,
          {
            timeout: 30000,
            ...(storedToken
              ? { headers: { Authorization: `Bearer ${storedToken}` } }
              : {}),
          },
        );

        if (!isMounted) return;

        if (response.data.success) {
          orderLoaded = true;
          setOrder(response.data.data);
        } else {
          setError("Failed to load order details");
          setLoading(false);
        }
      } catch (err) {
        if (!isMounted) return;

        console.error("Error fetching order details:", err);
        setError("An error occurred while fetching order details");
        setLoading(false);
      }
    };

    fetchOrderDetails();

    timeoutId = setTimeout(() => {
      if (isMounted && !orderLoaded) {
        fetchOrderDetails();
      }
    }, 10000);

    return () => {
      isMounted = false;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [effectiveOrderId]);

  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!order?.userId) {
        return;
      }

      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        if (!storedToken) {
          setError("No authentication token found");
          setLoading(false);
          return;
        }

        const customerResponse = await axios.get(
          `${environment.API_BASE_URL}api/orders/get-customer-data/${order.userId}`,
          {
            headers: { Authorization: `Bearer ${storedToken}` },
          },
        );

        if (customerResponse.data && customerResponse.data.success) {
          setCustomerData(customerResponse.data.data);
          setLoading(false);
        } else {
          const errorMsg =
            customerResponse.data?.message || "Failed to fetch customer data";
          console.error("❌ Customer API error:", errorMsg);
          setError(errorMsg);
          setLoading(false);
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
        setLoading(false);
      }
    };

    if (order && order.userId) {
      fetchCustomerData();
    }
  }, [order]);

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

  const handleDownloadInvoice = async () => {
    if (isDownloading) return;

    if (!order) {
      Alert.alert(
        "Order Details Not Ready",
        "Please wait while order details are loading, or check your internet connection and try again.",
      );
      return;
    }

    try {
      setIsDownloading(true);

      const logoBase64 = logoBase64Fallback;
      const invoiceNumber =
        order?.orderStatus?.invoiceNumber ||
        passedInvoiceNumber ||
        `INV-${Date.now()}`;

      // const packagePrice = parseFloat(order?.packageInfo?.productPrice || "0");
      // const packingFee = parseFloat(order?.packageInfo?.packingFee || "0");
      // const serviceFee = parseFloat(order?.packageInfo?.serviceFee || "0");
      const packageFee = parseFloat(order?.packageInfo?.packageFee || "0");
      const discountAmount = parseFloat(order?.discount || "0");
      const totalBeforeDiscount = parseFloat(order?.total || "0");
      const totalAmount = totalBeforeDiscount - discountAmount;
      const deliveryChargeAmount = parseFloat(order?.deliveryCharge || "0");

      // Ensure additional items are unique by productId
      const uniqueAdditionalItems = (order?.additionalItems || []).filter(
        (item, index, self) =>
          index === self.findIndex((t) => t.productId === item.productId),
      );

      // Determine dynamic service fee for non-package orders:
      // max(0, fullTotal - sum(additional items price) - deliveryFee)
      const sumAdditionalPrice = uniqueAdditionalItems.reduce(
        (sum, item) => sum + (parseFloat(item.price?.toString() || "0") || 0),
        0,
      );
      const poFullTotal = parseFloat(
        order?.fullTotal ||
        (route.params as any)?.fullTotal ||
        (route.params as any)?.total ||
        "0",
      );
      const dynamicServiceFee =
        order?.isPackage === 0
          ? Math.max(0, poFullTotal - sumAdditionalPrice - deliveryChargeAmount)
          : 0;

      const additionalItemsTotal =
        uniqueAdditionalItems.reduce((sum, item) => {
          const price = parseFloat(item.price?.toString() || "0");
          const discount = parseFloat(item.discount?.toString() || "0");
          const actualAmount = price + discount;
          return sum + actualAmount;
        }, 0) || 0;

      const totaldiscount =
        uniqueAdditionalItems.reduce((sum, item) => {
          const discount =
            typeof item.discount === "number"
              ? item.discount.toString()
              : item.discount || "0";
          return sum + parseFloat(discount);
        }, 0) || 0;

      const orderPaymentMethod = order?.orderStatus?.paymentMethod;
      const orderIsPaid = Number(order?.orderStatus?.isPaid);
      const orderDeliveryMethod = order?.delivaryMethod;

      const paymentMethodLower = orderPaymentMethod?.toLowerCase();
      const deliveryMethodLower = orderDeliveryMethod?.toLowerCase();

      let paymentStatusHtml = "";

      if (paymentMethodLower === "card" && orderIsPaid === 1) {
        const creditPaid = parseFloat(
          order?.orderStatus?.creditPaid?.toString() || "0",
        );
        const moneyPaid = parseFloat(
          order?.orderStatus?.moneyPaid?.toString() || "0",
        );

        const creditRowHtml =
          creditPaid > 0
            ? `
          <div style="display: flex; justify-content: space-between; margin-right: 20px; margin-top: 10px;">
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Credit Balance Used</p>
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Rs. ${creditPaid
              .toFixed(2)
              .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
          </div>
        `
            : "";

        const onlineRowHtml =
          moneyPaid > 0
            ? `
          <div style="display: flex; justify-content: space-between; margin-right: 20px; margin-top: ${creditPaid > 0 ? "2px" : "10px"
            };">
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Online Transferred Amount</p>
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Rs. ${moneyPaid
              .toFixed(2)
              .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
          </div>
        `
            : "";

        paymentStatusHtml = `
          ${creditRowHtml}
          ${onlineRowHtml}
        `;
      } else if (paymentMethodLower === "card" && orderIsPaid === 0) {
        // Card order that has not been paid yet -> show "Online Transferred Amount (Pending)"
        const creditPaid = parseFloat(
          order?.orderStatus?.creditPaid?.toString() || "0",
        );
        const moneyPaid = parseFloat(
          order?.orderStatus?.moneyPaid?.toString() || "0",
        );
        const fullTotalAmount = parseFloat(order?.fullTotal?.toString() || "0");

        // Prefer the amount stored for the online payment; otherwise derive it
        const onlinePendingAmount =
          moneyPaid > 0 ? moneyPaid : fullTotalAmount - creditPaid;

        const creditRowHtml =
          creditPaid > 0
            ? `
          <div style="display: flex; justify-content: space-between; margin-right: 20px; margin-top: 10px;">
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Credit Balance Used</p>
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Rs. ${creditPaid
              .toFixed(2)
              .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
          </div>
        `
            : "";

        paymentStatusHtml = `
          ${creditRowHtml}
          <div style="display: flex; justify-content: space-between; margin-right: 20px; margin-top: ${creditPaid > 0 ? "2px" : "10px"
          };">
            <p style="color: #EA9A3E; font-weight: 600; font-size: 14px;">Online Transferred Amount (Pending)</p>
            <p style="color: #EA9A3E; font-weight: 600; font-size: 14px;">Rs. ${onlinePendingAmount
            .toFixed(2)
            .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
          </div>
        `;
      } else if (paymentMethodLower === "cash" && orderIsPaid === 0) {
        const creditPaid = parseFloat(
          order?.orderStatus?.creditPaid?.toString() || "0",
        );
        const fullTotalAmount = parseFloat(order?.fullTotal?.toString() || "0");
        const cashPendingAmount = fullTotalAmount - creditPaid;

        const label =
          deliveryMethodLower === "pickup"
            ? "Cash On Pickup (Pending)"
            : "Cash On Delivery (Pending)";

        const warningHtml =
          deliveryMethodLower === "pickup"
            ? ""
            : `
          <p style="font-size: 11px; color: #666666; margin-top: 5px; margin-right: 20px; line-height: 15px;">
            <span style="display: inline-block; background-color: black; color: white; border-radius: 50%; width: 14px; height: 14px; text-align: center; font-size: 10px; line-height: 14px; font-weight: bold; margin-right: 5px; vertical-align: middle;">i</span>
            <span style="vertical-align: middle;">The delivery charges might be different on the day of delivery. Your Grand Total might be changed then.</span>
          </p>
        `;

        const creditRowHtml =
          creditPaid > 0
            ? `
          <div style="display: flex; justify-content: space-between; margin-right: 20px; margin-top: 10px;">
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Credit Balance Used</p>
            <p style="color: #16A34A; font-weight: 600; font-size: 14px;">Rs. ${creditPaid
              .toFixed(2)
              .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
          </div>
        `
            : "";

        paymentStatusHtml = `
          ${creditRowHtml}
          <div style="display: flex; justify-content: space-between; margin-right: 20px; margin-top: ${creditPaid > 0 ? "2px" : "10px"
          };">
            <p style="color: #EA9A3E; font-weight: 600; font-size: 14px;">${label}</p>
            <p style="color: #EA9A3E; font-weight: 600; font-size: 14px;">Rs. ${cashPendingAmount
            .toFixed(2)
            .replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
          </div>
          ${warningHtml}
        `;
      }

      const addOnPackages = Array.isArray(order?.addOnPackages)
        ? order.addOnPackages
        : [];
      const addOnPackagesHtml = addOnPackages
        .map((addon) => {
          const addonFee = parseFloat(String(addon?.packageFee || "0")) || 0;
          const addonQty = parseInt(String(addon?.qty ?? 1), 10) || 1;
          const addonTotal = addonFee * addonQty;
          const addonDetails = Array.isArray(addon?.packageDetails)
            ? addon.packageDetails
            : [];
          const addonItemCount = addonDetails.reduce(
            (sum, item) => sum + (Number(item.qty) || 0),
            0,
          );
          const addonRows = addonDetails
            .map(
              (item, index) => `<tr>
        <td style="text-align: center">${index + 1}</td>
        <td class="tabledata">${item.productTypeName || "Item"}</td>
        <td class="tabledata">${item.qty || "N/A"}</td>
      </tr>`,
            )
            .join("");

          return `
      <!-- Add-on Package Section -->
      <div class="section" style="margin-top: 20px; margin-bottom: 30px">
        <div
          style="
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            border-bottom: 1px solid #ccc;
            padding-bottom: 10px;
          "
        >
          <div class="bold">${addon?.displayName || "Add-on Package"}${addonItemCount > 0 ? ` (${String(addonItemCount).padStart(2, "0")} ${addonItemCount === 1 ? "Item" : "Items"})` : ""}</div>
          <div style="font-weight: 550; font-size: 16px">Rs. ${addonTotal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</div>
        </div>
        ${addonRows
              ? `<div style="border: 1px solid #ddd; border-radius: 10px">
          <table class="table package-table">
            <tr>
              <th style="text-align: center; border-top-left-radius: 10px; width: 15%">
                Index
              </th>
              <th style="width: 45%">Item Description</th>
              <th style="border-top-right-radius: 10px; width: 40%">QTY</th>
            </tr>
            ${addonRows}
          </table>
        </div>`
              : ""
            }
      </div>`;
        })
        .join("");

      const addOnPackagesTotal = addOnPackages.reduce((sum, addon) => {
        const addonFee = parseFloat(String(addon?.packageFee || "0")) || 0;
        const addonQty = parseInt(String(addon?.qty ?? 1), 10) || 1;
        return sum + addonFee * addonQty;
      }, 0);
      const mainPackageQty =
        parseInt(String(order?.packageInfo?.qty ?? 1), 10) || 1;
      const totalPackagesPrice = packageFee * mainPackageQty + addOnPackagesTotal;

      let packageDetailsRows = "";
      if (
        order?.packageInfo?.packageDetails &&
        order.packageInfo.packageDetails.length > 0
      ) {
        order.packageInfo.packageDetails.forEach((item, index) => {
          packageDetailsRows += `<tr>
        <td style="text-align: center">${index + 1}</td>
        <td class="tabledata">${item.productTypeName || "Item"}</td>
        <td class="tabledata">${item.qty || "N/A"}</td>
      </tr>`;
        });
      }

      let additionalItemsRows = "";
      if (uniqueAdditionalItems && uniqueAdditionalItems.length > 0) {
        uniqueAdditionalItems.forEach((item, index) => {
          const price = parseFloat(item.price?.toString() || "0");
          const discount = parseFloat(item.discount?.toString() || "0");
          const quantity = parseFloat(item.qty?.toString() || "0");

          const actualAmount = price + discount;

          const unitPrice = parseFloat(
            item.marketplacetablenormalPrice?.toString() || "0",
          );

          const displayQuantity =
            item.unit === "g" ? quantity / 1000 : quantity;

          additionalItemsRows += `
  <tr>
    <td style="text-align: center">${index + 1}</td>
    <td class="tabledata">${item.displayName || item.name || "Item"}</td>
    <td class="tabledata">${unitPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</td>
    <td class="tabledata">${displayQuantity % 1 === 0 ? displayQuantity : displayQuantity.toFixed(3).replace(/\.?0+$/, "")} </td>
    <td class="tabledata">${actualAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</td>
  </tr>`;
        });
      }

      const htmlContent = `
       <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Purchase Invoice</title>

    <style>
    @page {
      margin-top: 20px;
      size: A4;
    }
      body {
        font-family: Arial, sans-serif;
        padding: 10px;
        margin: 0;
        background-color: #ffffff;
        height: fit-content;
        overflow: hidden;
      }
      .invoice-container {
        width: 100%;
        max-width: 730px;
        margin: auto;
        background: white;
        padding: 20px;
        height: fit-content;
        overflow: hidden;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 30px;
      }
      .top h1 {
        color: #3e206d;
        font-size: 20px;
        text-align: center;
        justify-items: center;
        align-items: center;
      }
      .headerp {
        font-size: 14px;
        line-height: 10px;
      }
      .label {
        color: #929292;
        font-weight: 500;
      }
      .value {
        color: #000000;
        font-weight: normal;
      }
      .logo {
        width: 180px;
        height: auto;
      }
      .bold {
        font-weight: 550;
        font-size: 14px;
      }
      .table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 20px;
      }
      .package-table {
        table-layout: fixed;
        width: 100%;
      }
      .table th,
      .table td {
        border-left: none;
        border-right: none;
        padding: 15px;
        text-align: left;
      }
      .table th {
        background-color: #f8f8f8;
        font-size: 14px;
        font-weight: ;
        justify-items: center;
        border-bottom: 1px solid #ddd;
      }
      .tabledata {
        font-size: 14px;
        font-weight: bold;
        color: #666666;
      }
      .table td {
        text-align: left;
      }
      .footer {
        text-align: center;
        font-size: 12px;
        margin-top: 30px;
        color: #8492A3;
        page-break-after: avoid;
      }
      .section1 {
        margin-top: 10px;
      }
      .section2 {
        margin-top: 10px;
      }
      .section3 {
        margin-top: 10px;
      }
      .section {
        page-break-inside: avoid;
      }
      .ptext {
        font-size: 14px;
      }
    </style>
  </head>
  <body>
    <div class="invoice-container">
      <!-- Header Section -->
      <div class="top">
        <h1>INVOICE</h1>
      </div>
      <div class="header">
        <div>
          <p>
            <span style="font-weight: 550; font-size: 16px"
              >Polygon Holdings (Private) Limited</span
            >
          </p>
          <p class="headerp">Level 2, Building 2 No. 46/42, Nawam Mawatha, Colombo 02</p>
          <p class="headerp">Contact No : +94 71 2 795 795</p>
          <p class="headerp">Email Address : info@polygon.lk</p>
        </div>
        <div>
          <img
            src="${logoBase64}"
            alt="Polygon Logo"
            class="logo"
          />
        </div>
      </div>

      <!-- Billing Section -->
      <div
        class="section1"
        style="display: flex; justify-content: space-between"
      >
        <div>
<p class="bold">Bill To :</p>
<p class="headerp">${order?.customerInfo?.title ? `${order.customerInfo.title}. ` : ""}${order?.customerInfo?.fullName || ""}</p>
<p class="headerp">${order?.customerInfo?.phoneCode || "+94"} ${order?.customerInfo?.phoneNumber || ""}</p>
${order?.customerInfo?.phoneNumber2
          ? `<p class="headerp">${order?.customerInfo?.phoneCode2 || "+94"} ${order.customerInfo.phoneNumber2}</p>`
          : ""
        }
<p class="headerp">${customerData?.email || ""}</p>
              <div style="margin-top: 10px">
      ${order?.customerInfo?.buildingType === "Apartment"
          ? `
  <p class="bold">Apartment Address :</p>
  ${order?.buildingDetails?.buildingNo ? `<p class="headerp"><span class="label">No : </span><span class="value">${order.buildingDetails.buildingNo},</span></p>` : ""}
  ${order?.buildingDetails?.buildingName ? `<p class="headerp"><span class="label">Name : </span><span class="value">${order.buildingDetails.buildingName},</span></p>` : ""}
  ${order?.buildingDetails?.unitNo ? `<p class="headerp"><span class="label">Flat : </span><span class="value">${order.buildingDetails.unitNo},</span></p>` : ""}
  ${order?.buildingDetails?.floorNo ? `<p class="headerp"><span class="label">Floor : </span><span class="value">${order.buildingDetails.floorNo},</span></p>` : ""}
  ${order?.buildingDetails?.houseNo ? `<p class="headerp"><span class="label">House No : </span><span class="value">${order.buildingDetails.houseNo},</span></p>` : ""}
  ${order?.buildingDetails?.streetName ? `<p class="headerp"><span class="label">Street Name : </span><span class="value">${order.buildingDetails.streetName},</span></p>` : ""}
  ${order?.buildingDetails?.city ? `<p class="headerp"><span class="label">City : </span><span class="value">${order.buildingDetails.city}</span></p>` : ""}
    `
          : `
  <p class="bold">House Address :</p>
  ${order?.buildingDetails?.houseNo ? `<p class="headerp"><span class="label">House No : </span><span class="value">${order.buildingDetails.houseNo},</span></p>` : ""}
  ${order?.buildingDetails?.streetName ? `<p class="headerp"><span class="label">Street Name : </span><span class="value">${order.buildingDetails.streetName},</span></p>` : ""}
  ${order?.buildingDetails?.city ? `<p class="headerp"><span class="label">City : </span><span class="value">${order.buildingDetails.city}</span></p>` : ""}
    `
        }
    </div>
          
        </div>
        <div>
          <div style="margin-right: 55px">
            <p class="bold">Grand Total :</p>
            <p style="font-weight: 550; font-size: 16px">Rs. ${totalAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
            <div class="section" style="margin-top: 30px">
              <p class="bold">Payment Method :</p>
              <p class="headerp">${paymentMethodLower === "card" ? "Online Transfer" : "Cash On Delivery"}</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div
          class="section2"
          style="display: flex; justify-content: space-between"
        >
          <div>
            <p class="bold">Invoice No :</p>
            <p class="headerp">${invoiceNumber}</p>
          </div>
       <div style="margin-right: 79px">
            <p class="bold">Ordered Date :</p>
            <p class="headerp">${new Date(order?.createdAt || "").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-")}</p>
          </div>
        </div>

        <div
          class="section2"
          style="display: flex; justify-content: space-between"
        >
          <div>
            <p class="bold">Delivery Method :</p>
             <p class="headerp">${deliveryMethodLower?.toLowerCase() === "pickup" ? "Store Pickup" : "Home Delivery"}</p>
          </div>
          <div style="margin-right: 64px">
            <p class="bold">Scheduled Date :</p>
         <p class="headerp">${new Date(order?.scheduleDate || "").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-")}</p>
          </div>
        </div>
      </div>

      ${order?.isPackage === 1
          ? `
      <!-- Package Section -->
      <div class="section" style="margin-top: 40px; margin-bottom: 30px">
        <div
          style="
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            border-bottom: 1px solid #ccc;
            padding-bottom: 10px;
          "
        >
          <div class="bold">${order?.packageInfo?.displayName || "Package"} (${String(order?.packageInfo?.packageDetails?.reduce((sum, item) => sum + (item.qty || 0), 0) || 0).padStart(2, "0")} Items)</div>
          <div style="font-weight: 550; font-size: 16px">Rs. ${(packageFee).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</div>
        </div>
        <div style="border: 1px solid #ddd; border-radius: 10px">
          <table class="table package-table">
            <tr>
              <th style="text-align: center; border-top-left-radius: 10px; width: 15%">
                Index
              </th>
              <th style="width: 45%">Item Description</th>
              <th style="border-top-right-radius: 10px; width: 40%">QTY</th>
            </tr>
            ${packageDetailsRows}
          </table>
        </div>
      </div>`
          : ""
        }

      ${addOnPackagesHtml}

      ${uniqueAdditionalItems && uniqueAdditionalItems.length > 0
          ? `
      <!-- Additional Items Section -->
      <div class="section 4">
        <div
          style="
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            border-bottom: 1px solid #ccc;
            padding-bottom: 10px;
            margin-top:10px
          "
        >
         <div class="bold">${order?.isPackage === 1 ? "Additional Items" : "Custom Items"} (${String(uniqueAdditionalItems.length).padStart(2, "0")} ${uniqueAdditionalItems.length === 1 ? "Item" : "Items"})</div>
    <div style="font-weight: 550; font-size: 16px">Rs. ${additionalItemsTotal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</div>
        </div>
        <div style="border: 1px solid #ddd; border-radius: 10px">
          <table class="table">
            <tr>
              <th style="text-align: center; border-top-left-radius: 10px">
                Index
              </th>
              <th>Item Description</th>
              <th>Unit Price (Rs.)</th>
              <th>QTY (kg)</th>
              <th style="border-top-right-radius: 10px">Amount (Rs.)</th>
            </tr>
            ${additionalItemsRows}
          </table>
        </div>
      </div>`
          : ""
        }

      <!-- Grand Total Section -->
      <div class="section" style="margin-top: 30px">
        <div style="margin-bottom: 20px; border-bottom: 1px solid #ccc;padding-bottom: 10px;" >
          <div class="bold">Grand Total for all items</div>
        </div>
        ${order?.isPackage === 1 || totalPackagesPrice > 0
          ? `
        <div style="display: flex; justify-content: space-between; margin-right: 20px;" class="ptext">
          <p>Total Price for Packages</p>
          <p>Rs. ${totalPackagesPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
        </div>`
          : ""
        }
        ${uniqueAdditionalItems && uniqueAdditionalItems.length > 0
          ? `
        <div style=" display: flex; justify-content: space-between; margin-right: 20px;" class="ptext" > 
          <p>${order?.isPackage === 1 ? "Additional Items" : "Custom Items"}</p>
          <p>Rs. ${additionalItemsTotal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
        </div>`
          : ""
        }
         ${order?.isPackage === 0
          ? `
        <div style="display: flex; justify-content: space-between; margin-right: 20px; " class="ptext" >
          <p>Service Fee</p>
          <p>Rs. ${dynamicServiceFee.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
        </div>`
          : ""
        }
       
        <div style="display: flex; justify-content: space-between; margin-right: 20px;" class="ptext" >
          <p>Discount</p>
          <p> Rs. ${totaldiscount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
        </div>
        <div style="display: flex; justify-content: space-between; margin-right: 20px;" class="ptext">
          <p>Delivery Fee</p>
          <p>Rs. ${deliveryChargeAmount.toFixed(2)}</p>
        </div>

        <div style="margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px;" ></div>
      </div>

      <!-- Payment Method Section -->
      <div style="margin-top: -10px; display: flex; justify-content: space-between; font-size: 16px; font-weight: 600; margin-right: 20px;">
        <p>Grand Total</p>
        <p>Rs. ${totalAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
      </div>

      <!-- Payment Status Section (dynamic: Online Transferred / Online Transferred (Pending) / Credit Balance Used / Cash On Delivery / Cash On Pickup) -->
      ${paymentStatusHtml}

      <!-- Remarks Section -->
      <div class="section">
        <p style=" margin-top: 50px; display: flex; justify-content: space-between; font-size: 14px; font-weight: 600;">
          Remarks :
        </p>

        <div style="color: #666666; font-size: 12px; line-height: 10px;">
          <p>Kindly inspect all goods at the time of delivery to ensure accuracy and condition.</p>
          <p>Polygon does not accept returns under any circumstances.</p>
          <p>Please report any issues or discrepancies within 24 hours of delivery to ensure prompt attention.</p>
          <p>For any assistance, feel free to contact our customer service team.</p>
        </div>
       
      </div>

      <!-- Footer Section -->
      <div class="footer">
        <p style=" margin-top: 30px; font-size: 16px; font-weight: 600; color:#000; font-style:italic">Thank you for shopping with us!</p>
        <p style=" margin-top: -5px; font-size: 14px; font-weight: 500; color:#4B4B4B; font-style:italic">WE WILL SEND YOU MORE OFFERS, LOWEST PRICED VEGGIES FROM US.</p>
        <p style=" margin-top: 30px; font-style:italic">
          - THIS IS A COMPUTER GENERATED INVOICE, THUS NO SIGNATURE REQUIRED -
        </p>
      </div>
    </div>
  </body>
</html>
      `;

      const generatePdfPromise = Print.printToFileAsync({
        html: htmlContent,
        width: 595,
        base64: true,
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Invoice generation timed out. Please try again.")),
          15000,
        ),
      );

      const { uri: pdfUri, base64: pdfBase64 } = (await Promise.race([
        generatePdfPromise,
        timeoutPromise,
      ])) as { uri: string; base64: string };

      const fileName = `Invoice_${invoiceNumber}.pdf`;

      if (Platform.OS === "android") {
        const permissions =
          await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

        if (!permissions.granted) {
          Alert.alert(
            "Permission denied",
            "Please allow access to save the PDF.",
          );
          return;
        }

        const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          fileName,
          "application/pdf",
        );

        await FileSystem.writeAsStringAsync(fileUri, pdfBase64!, {
          encoding: FileSystem.EncodingType.Base64,
        });

        Alert.alert("Success", "Invoice downloaded successfully.");
      } else {
        const fileUri = `${FileSystem.documentDirectory}${fileName}`;

        try {
          await FileSystem.copyAsync({
            from: pdfUri,
            to: fileUri,
          });
        } catch (copyErr) {
          console.log("Copy file error, using base64 write fallback:", copyErr);
          await FileSystem.writeAsStringAsync(fileUri, pdfBase64!, {
            encoding: FileSystem.EncodingType.Base64,
          });
        }

        const isSharingAvailable = await Sharing.isAvailableAsync();
        if (isSharingAvailable) {
          await Sharing.shareAsync(fileUri, {
            mimeType: "application/pdf",
            dialogTitle: "Save Invoice PDF",
          });
        } else {
          Alert.alert("Success", "Invoice saved to documents.");
        }
      }
    } catch (error) {
      console.error("Invoice generation error:", error);
      Alert.alert("Error", "Failed to generate invoice. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (loading) {
    return <LoadingPage message="Loading Order Details..." fullScreen={true} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      enabled
      style={{ flex: 1 }}
      className="relative bg-white"
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
        keyboardShouldPersistTaps="handled"
        className="w-full"
      >
        <View className="bg-white w-full items-center mb-20">
          <View
            style={{ paddingHorizontal: wp(6), paddingVertical: hp(1) }}
            className="w-full items-center"
          >
            <View className="px-2">
              <Text
                style={{ fontSize: 20 }}
                className="text-black text-center font-bold"
              >
                Order Placed Successful!
              </Text>
              <Text
                style={{ fontSize: 18 }}
                className="text-[#3F3F3F] text-center mt-2"
              >
                Order No: #{order?.orderStatus?.invoiceNumber || passedInvoiceNumber || ""}
              </Text>
              <Text
                style={{ fontSize: 16 }}
                className="text-[#747474] text-center mt-5"
              >
                Order placement message has been sent to your Customer.
              </Text>
            </View>

            <View className="flex items-center justify-center mt-5">
              <Image
                source={require("@/assets/images/order/confirmed.webp")}
                style={{ width: wp(80), height: hp(40) }}
                resizeMode="contain"
              />
            </View>

            <View
              style={{
                marginTop: hp(7),
                alignSelf: "center",
                width: "60%",
                borderRadius: 30,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.12,
                shadowRadius: 8,
                elevation: 6,
              }}
            >
              <TouchableOpacity
                onPress={handleDownloadInvoice}
                disabled={isDownloading}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={
                    isDownloading
                      ? ["#9ca3af", "#6b7280"]
                      : ["#6839CF", "#874DDB"]
                  }
                  style={{
                    paddingVertical: 12,
                    borderRadius: 30,
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: "white", fontWeight: "bold" }}>
                    {isDownloading ? "Downloading..." : "Download Invoice"}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default OrderConfirmedScreen;