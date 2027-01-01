import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  Image,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import environment from "@/environment/environment";
import socketService from "@/services/socket/socket.service";

export interface AddonPackageItem {
  name: string;
  qty: number | string;
  productTypeId?: number;
}

export interface AddonPackage {
  id: number;
  displayName: string;
  image?: string | null;
  description?: string | null;
  packageFee: string | number;
  savings: number;
  items: AddonPackageItem[];
}

interface PackageAddonSectionProps {
  packageId?: number | string | null;
  selectedAddonIds: number[];
  onChangeAddons: (selectedAddons: AddonPackage[]) => void;
  buyerType?: string;
}

interface ProductTypeProduct {
  id: number;
  displayName: string;
}

const formatCurrency = (value: number | string): string => {
  const num = parseFloat(String(value)) || 0;
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const formatQty = (qty: number | string): string => {
  const n = parseInt(String(qty), 10);
  if (isNaN(n)) return String(qty ?? "00");
  return n < 10 ? `0${n}` : String(n);
};

export const PackageAddonSection: React.FC<PackageAddonSectionProps> = ({
  packageId,
  selectedAddonIds,
  onChangeAddons,
  buyerType = "Retail",
}) => {
  const [addons, setAddons] = useState<AddonPackage[]>([]);
  const [detailAddon, setDetailAddon] = useState<AddonPackage | null>(null);
  const [infoItem, setInfoItem] = useState<AddonPackageItem | null>(null);
  const [typeProducts, setTypeProducts] = useState<ProductTypeProduct[]>([]);
  const [typeProductsLoading, setTypeProductsLoading] = useState(false);
  const [typeProductsError, setTypeProductsError] = useState<string | null>(null);
  const currentFetchIdRef = useRef<number | null>(null);
  const typeFetchSeqRef = useRef(0);
  const typeProductsCacheRef = useRef<Record<number, ProductTypeProduct[]>>({});
  const selectedIdsRef = useRef<number[]>(selectedAddonIds);
  const onChangeRef = useRef(onChangeAddons);

  useEffect(() => {
    selectedIdsRef.current = selectedAddonIds;
  }, [selectedAddonIds]);

  useEffect(() => {
    onChangeRef.current = onChangeAddons;
  }, [onChangeAddons]);

  const fetchAddons = useCallback(async (pkgIdNum: number) => {
    currentFetchIdRef.current = pkgIdNum;
    try {
      const storedToken = await AsyncStorage.getItem("authToken");
      if (!storedToken) return;

      const response = await axios.get<{ data: AddonPackage[] }>(
        `${environment.API_BASE_URL}api/packages/${pkgIdNum}/addons?_t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${storedToken}`,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        },
      );

      if (currentFetchIdRef.current !== pkgIdNum) return;

      const list = Array.isArray(response.data?.data) ? response.data.data : [];
      setAddons(list);

      // Keep selected add-ons synced with live prices and active status
      if (selectedIdsRef.current.length > 0) {
        onChangeRef.current(
          list.filter((a) => selectedIdsRef.current.includes(a.id)),
        );
      }
    } catch (error) {
      if (currentFetchIdRef.current !== pkgIdNum) return;
      console.error("Error fetching package add-ons:", error);
      setAddons([]);
    }
  }, []);

  useEffect(() => {
    const pkgIdNum = packageId ? Number(packageId) : 0;
    if (!pkgIdNum || isNaN(pkgIdNum)) {
      currentFetchIdRef.current = null;
      setAddons([]);
      return;
    }

    fetchAddons(pkgIdNum);
  }, [packageId, fetchAddons]);

  useEffect(() => {
    const pkgIdNum = packageId ? Number(packageId) : 0;
    if (!pkgIdNum || isNaN(pkgIdNum)) return;

    const unsubscribe = socketService.onPackageUpdate(() => {
      typeProductsCacheRef.current = {};
      fetchAddons(pkgIdNum);
    });

    return () => {
      unsubscribe();
    };
  }, [packageId, fetchAddons]);

  const handleOpenProductTypeInfo = useCallback(
    async (item: AddonPackageItem) => {
      setInfoItem(item);
      setTypeProductsError(null);

      const typeId = item.productTypeId ? Number(item.productTypeId) : 0;
      if (!typeId || isNaN(typeId)) {
        setTypeProducts([]);
        setTypeProductsLoading(false);
        return;
      }

      const cached = typeProductsCacheRef.current[typeId];
      if (cached) {
        setTypeProducts(cached);
        setTypeProductsLoading(false);
        return;
      }

      const reqSeq = ++typeFetchSeqRef.current;
      setTypeProducts([]);
      setTypeProductsLoading(true);

      try {
        const storedToken = await AsyncStorage.getItem("authToken");
        if (!storedToken) {
          if (typeFetchSeqRef.current === reqSeq) {
            setTypeProductsError("Authentication required to load items.");
          }
          return;
        }

        const response = await axios.get<{ data?: ProductTypeProduct[] }>(
          `${environment.API_BASE_URL}api/packages/package-item-products/${typeId}`,
          {
            params: { buyerType, _t: Date.now() },
            headers: {
              Authorization: `Bearer ${storedToken}`,
              "Cache-Control": "no-cache, no-store, must-revalidate",
              Pragma: "no-cache",
              Expires: "0",
            },
          },
        );

        if (typeFetchSeqRef.current !== reqSeq) return;

        const list = Array.isArray(response.data?.data) ? response.data.data : [];
        typeProductsCacheRef.current[typeId] = list;
        setTypeProducts(list);
      } catch (err) {
        if (typeFetchSeqRef.current !== reqSeq) return;
        console.error("Error loading product type items:", err);
        setTypeProductsError("Failed to load included items.");
      } finally {
        if (typeFetchSeqRef.current === reqSeq) {
          setTypeProductsLoading(false);
        }
      }
    },
    [buyerType],
  );

  const handleAdd = (addon: AddonPackage) => {
    if (selectedAddonIds.includes(addon.id)) return;
    const nextIds = [...selectedAddonIds, addon.id];
    onChangeAddons(addons.filter((a) => nextIds.includes(a.id)));
  };

  const handleRemove = (addonId: number) => {
    const nextIds = selectedAddonIds.filter((id) => id !== addonId);
    onChangeAddons(addons.filter((a) => nextIds.includes(a.id)));
  };

  if (!packageId || addons.length === 0) {
    return null;
  }

  return (
    <View style={{ marginTop: 4, marginBottom: 24 }}>
      <Text
        style={{
          fontSize: 13,
          color: "#6B7280",
          textAlign: "center",
          lineHeight: 19,
          marginBottom: 14,
          paddingHorizontal: 8,
        }}
      >
        Would you like to include an optional add-on pack with your
        subscription?
      </Text>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        {addons.map((addon) => {
          const isAdded = selectedAddonIds.includes(addon.id);
          const savings = Number(addon.savings) || 0;

          return (
            <View
              key={addon.id}
              style={{
                width: "48.5%",
                backgroundColor: "#FFFFFF",
                borderRadius: 14,
                borderWidth: 1,
                borderColor: "#E5E7EB",
                padding: 10,
                paddingTop: 12,
                marginBottom: 12,
                justifyContent: "space-between",
              }}
            >
              {/* Top content */}
              <View>
                <View style={{ alignItems: "center", marginBottom: 8 }}>
                  {addon.image ? (
                    <Image
                      source={{ uri: addon.image }}
                      style={{
                        width: 56,
                        height: 56,
                      }}
                      resizeMode="contain"
                    />
                  ) : (
                    <View
                      style={{
                        width: 56,
                        height: 56,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="cube-outline" size={24} color="#6839CF" />
                    </View>
                  )}
                </View>

                <Text
                  numberOfLines={2}
                  style={{
                    fontSize: 12.5,
                    fontWeight: "700",
                    color: "#111827",
                    textAlign: "center",
                    marginBottom: 2,
                  }}
                >
                  {addon.displayName}
                </Text>

                <TouchableOpacity
                  onPress={() => setDetailAddon(addon)}
                  activeOpacity={0.7}
                  style={{ alignSelf: "center", marginBottom: 6 }}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      color: "#6839CF",
                      textDecorationLine: "underline",
                      fontWeight: "500",
                    }}
                  >
                    Details
                  </Text>
                </TouchableOpacity>

                <Text style={{ textAlign: "center", marginBottom: 8 }}>
                  <Text
                    style={{ fontSize: 12.5, fontWeight: "700", color: "#111827" }}
                  >
                    Rs. {formatCurrency(addon.packageFee)}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: "#6B7280" }}>
                    {" "}/ per pack
                  </Text>
                </Text>

                {Array.isArray(addon.items) && addon.items.length > 0 && (
                  <View style={{ marginBottom: 10, paddingHorizontal: 2 }}>
                    {addon.items.map((item, idx) => (
                      <View
                        key={`${addon.id}-item-${idx}`}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: 3,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 11,
                            color: "#6B7280",
                            flex: 1,
                            marginRight: 6,
                          }}
                        >
                          {item.name}
                        </Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: "600",
                              color: "#1F2937",
                            }}
                          >
                            {formatQty(item.qty)}
                          </Text>
                          <TouchableOpacity
                            onPress={() => handleOpenProductTypeInfo(item)}
                            activeOpacity={0.6}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons
                              name="information-circle"
                              size={14}
                              color="#1F2937"
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Bottom action */}
              <View style={{ marginTop: 4 }}>
                {isAdded ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#ECFDF5",
                        borderRadius: 999,
                        paddingVertical: 7,
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={15}
                        color="#10B981"
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: "600",
                          color: "#065F46",
                        }}
                      >
                        Added
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleRemove(addon.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={{ padding: 4 }}
                    >
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => handleAdd(addon)}
                    activeOpacity={0.85}
                    style={{
                      backgroundColor: "#6839CF",
                      borderRadius: 999,
                      paddingVertical: 8,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontSize: 11.5,
                        fontWeight: "600",
                      }}
                    >
                      Add to the Cart
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Savings tab: last child so it draws above the image */}
              {savings > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: -1,
                    left: -1,
                    maxWidth: "95%",
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F5F3FF",
                    borderWidth: 1,
                    borderColor: "#C4B5FD",
                    borderTopLeftRadius: 14,
                    borderTopRightRadius: 6,
                    borderBottomRightRadius: 14,
                    borderBottomLeftRadius: 0,
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons
                    name="pricetag-outline"
                    size={12}
                    color="#6839CF"
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    numberOfLines={1}
                    style={{
                      flexShrink: 1,
                      fontSize: 10,
                      fontWeight: "600",
                      color: "#6839CF",
                    }}
                  >
                    Saves Rs. {formatCurrency(savings)}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Details modal */}
      <Modal
        visible={detailAddon !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailAddon(null)}
      >
        <Pressable
          onPress={() => setDetailAddon(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0, 0, 0, 0.4)",
            justifyContent: "center",
            alignItems: "center",
            padding: 24,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: "100%",
              maxWidth: 340,
              backgroundColor: "#FFFFFF",
              borderRadius: 14,
              padding: 16,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.18,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <Text
                numberOfLines={2}
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#111827",
                  flex: 1,
                  marginRight: 8,
                }}
              >
                {detailAddon?.displayName}
              </Text>
              <TouchableOpacity
                onPress={() => setDetailAddon(null)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12.5, color: "#6B7280", lineHeight: 19 }}>
              {detailAddon?.description?.trim() ||
                "No description available for this add-on package."}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Product type included items modal */}
      <Modal
        visible={infoItem !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoItem(null)}
      >
        <Pressable
          onPress={() => setInfoItem(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0, 0, 0, 0.4)",
            justifyContent: "center",
            alignItems: "center",
            padding: 24,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: "100%",
              maxWidth: 340,
              maxHeight: "70%",
              backgroundColor: "#FFFFFF",
              borderRadius: 14,
              padding: 16,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.18,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 10,
                paddingBottom: 8,
                borderBottomWidth: 1,
                borderBottomColor: "#E5E7EB",
              }}
            >
              <Text
                numberOfLines={2}
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#111827",
                  flex: 1,
                  marginRight: 8,
                }}
              >
                {infoItem?.name}
              </Text>
              <TouchableOpacity
                onPress={() => setInfoItem(null)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {typeProductsLoading ? (
              <View style={{ paddingVertical: 20, alignItems: "center" }}>
                <ActivityIndicator size="small" color="#6839CF" />
                <Text style={{ fontSize: 12, color: "#6B7280", marginTop: 8 }}>
                  Loading included items...
                </Text>
              </View>
            ) : typeProductsError ? (
              <Text style={{ fontSize: 12.5, color: "#DC2626", paddingVertical: 8 }}>
                {typeProductsError}
              </Text>
            ) : typeProducts.length === 0 ? (
              <Text style={{ fontSize: 12.5, color: "#6B7280", paddingVertical: 8 }}>
                No items found for this product type.
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={true}>
                {typeProducts.map((product) => (
                  <View
                    key={product.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingVertical: 7,
                      borderBottomWidth: 1,
                      borderBottomColor: "#F3F4F6",
                    }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: "#6839CF",
                        marginRight: 10,
                      }}
                    />
                    <Text style={{ fontSize: 13, color: "#374151", flex: 1 }}>
                      {product.displayName}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default PackageAddonSection;