import React from "react";
import {
  Platform,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from "react-native";

export type BuyerTab = "Retail" | "Wholesale";

const BUYER_TABS: BuyerTab[] = ["Retail", "Wholesale"];

interface BuyerTypeTabsProps {
  activeTab: BuyerTab;
  onTabChange: (tab: BuyerTab) => void;
}

/**
 * Shared Retail / Wholesale segmented control sized so labels stay on one
 * centered line across narrow screens (e.g. Samsung A21s) and varied font scales.
 */
const BuyerTypeTabs: React.FC<BuyerTypeTabsProps> = ({
  activeTab,
  onTabChange,
}) => {
  const { height: screenHeight } = useWindowDimensions();

  return (
    <TouchableWithoutFeedback onPress={() => {}} accessible={false}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#F3F3F3",
          borderRadius: 16,
          padding: 6,
          marginHorizontal: 24,
          marginTop: 4,
          marginBottom: 8,
          ...Platform.select({
            ios: {
              shadowColor: "#000000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.08,
              shadowRadius: 4,
            },
            android: { elevation: 2 },
          }),
        }}
      >
        {BUYER_TABS.map((tab, index) => {
          const selected = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              activeOpacity={0.8}
              onPress={() => onTabChange(tab)}
              style={{
                flex: 1,
                minWidth: 0,
                paddingVertical: 12,
                paddingHorizontal: 8,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                marginLeft: index === 0 ? 0 : 6,
                backgroundColor: selected ? "#000000" : "#FFFFFF",
              }}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                maxFontSizeMultiplier={1.15}
                style={{
                  width: "100%",
                  textAlign: "center",
                  includeFontPadding: false,
                  fontWeight: selected ? "700" : "400",
                  fontSize: screenHeight > 900 ? 16 : 14,
                  letterSpacing: 0.2,
                  color: selected ? "#FFFFFF" : "#657489",
                }}
              >
                {tab} Buyers
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </TouchableWithoutFeedback>
  );
};

export default BuyerTypeTabs;
