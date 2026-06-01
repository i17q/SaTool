import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

interface Plan {
  id: string;
  name: string;
  price: string;
  period: string;
  points: number;
  features: string[];
  highlighted: boolean;
  badge?: string;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "مجاني",
    price: "0",
    period: "دائماً",
    points: 50,
    features: [
      "50 نقطة عند التسجيل",
      "جميع الأدوات المجانية",
      "المهام اليومية",
      "عجلة الحظ",
    ],
    highlighted: false,
  },
  {
    id: "bronze",
    name: "برونزي",
    price: "9.99",
    period: "شهرياً",
    points: 500,
    features: [
      "500 نقطة شهرياً",
      "جميع أدوات الشبكات",
      "أدوات الأمان الأساسية",
      "دعم بريد إلكتروني",
      "شارة العضو المميز",
    ],
    highlighted: false,
    badge: "شائع",
  },
  {
    id: "gold",
    name: "ذهبي",
    price: "24.99",
    period: "شهرياً",
    points: 1500,
    features: [
      "1500 نقطة شهرياً",
      "جميع الأدوات بلا حدود",
      "أدوات حصرية للمشتركين",
      "أولوية في الدعم",
      "شارة ذهبية",
      "رفع الأدوات للمجتمع",
    ],
    highlighted: true,
    badge: "الأفضل",
  },
];

export default function PlansScreen() {
  const colors = useColors();

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: 56, paddingHorizontal: 20, paddingBottom: 20,
      backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    backRow: { flexDirection: "row", justifyContent: "flex-end", marginBottom: 20 },
    backBtn: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: colors.secondary,
      borderWidth: 1, borderColor: colors.border,
      alignItems: "center", justifyContent: "center",
    },
    pageTitle: { fontSize: 26, fontWeight: "800", color: colors.foreground, textAlign: "right" },
    pageSub: { fontSize: 13, color: colors.mutedForeground, textAlign: "right", marginTop: 4 },
    planList: { padding: 20 },
    planCard: {
      backgroundColor: colors.card, borderWidth: 1,
      borderColor: colors.border, borderRadius: 18,
      padding: 20, marginBottom: 16,
    },
    planCardHighlighted: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + "08",
    },
    badgeRow: { flexDirection: "row", justifyContent: "flex-end", marginBottom: 12 },
    badge: {
      borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3,
    },
    badgeText: { fontSize: 11, fontWeight: "700" },
    planName: { fontSize: 22, fontWeight: "800", color: colors.foreground, textAlign: "right" },
    priceRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "flex-end", marginTop: 8, gap: 4 },
    priceNum: { fontSize: 34, fontWeight: "900" },
    priceCurr: { fontSize: 16, fontWeight: "600", color: colors.mutedForeground, marginRight: 2 },
    pricePeriod: { fontSize: 13, color: colors.mutedForeground },
    pointsRow: {
      flexDirection: "row", alignItems: "center", justifyContent: "flex-end",
      gap: 6, marginTop: 8, marginBottom: 18,
    },
    pointsText: { color: colors.amber, fontSize: 14, fontWeight: "600" },
    divider: { height: 1, backgroundColor: colors.border, marginBottom: 16 },
    feature: {
      flexDirection: "row", alignItems: "center",
      justifyContent: "flex-end", gap: 8, marginBottom: 10,
    },
    featureText: { color: colors.foreground, fontSize: 13 },
    checkIcon: {
      width: 20, height: 20, borderRadius: 10,
      backgroundColor: colors.primary + "20",
      alignItems: "center", justifyContent: "center",
    },
    subscribeBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12, paddingVertical: 14,
      alignItems: "center", marginTop: 16,
    },
    subscribeBtnOutline: {
      backgroundColor: "transparent",
      borderWidth: 1, borderColor: colors.border,
      borderRadius: 12, paddingVertical: 14,
      alignItems: "center", marginTop: 16,
    },
    subscribeBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
    subscribeBtnTextOutline: { color: colors.foreground, fontWeight: "700", fontSize: 15 },
    note: {
      margin: 20, padding: 16,
      backgroundColor: colors.amber + "10",
      borderWidth: 1, borderColor: colors.amber + "30",
      borderRadius: 12,
    },
    noteText: { color: colors.amber, fontSize: 12, textAlign: "right" },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.backRow}>
          <Pressable style={s.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-right" size={18} color={colors.foreground} />
          </Pressable>
        </View>
        <Text style={s.pageTitle}>خطط الاشتراك</Text>
        <Text style={s.pageSub}>اختر الخطة المناسبة واحصل على نقاط أكثر</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="automatic">
        <View style={s.planList}>
          {PLANS.map(plan => (
            <View key={plan.id} style={[s.planCard, plan.highlighted && s.planCardHighlighted]}>
              {plan.badge ? (
                <View style={s.badgeRow}>
                  <View style={[s.badge, {
                    backgroundColor: plan.highlighted ? colors.primary + "20" : colors.amber + "20",
                    borderWidth: 1,
                    borderColor: plan.highlighted ? colors.primary + "50" : colors.amber + "50",
                  }]}>
                    <Text style={[s.badgeText, { color: plan.highlighted ? colors.primary : colors.amber }]}>
                      {plan.badge}
                    </Text>
                  </View>
                </View>
              ) : <View style={{ height: 4 }} />}

              <Text style={s.planName}>{plan.name}</Text>

              <View style={s.priceRow}>
                <Text style={s.pricePeriod}>{plan.period}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 12 }}> / </Text>
                <Text style={[s.priceNum, { color: plan.highlighted ? colors.primary : colors.foreground }]}>
                  {plan.price}
                </Text>
                <Text style={s.priceCurr}>$</Text>
              </View>

              <View style={s.pointsRow}>
                <Text style={s.pointsText}>{plan.points} نقطة</Text>
                <Feather name="star" size={14} color={colors.amber} />
              </View>

              <View style={s.divider} />

              {plan.features.map((f, i) => (
                <View key={i} style={s.feature}>
                  <Text style={s.featureText}>{f}</Text>
                  <View style={s.checkIcon}>
                    <Feather name="check" size={12} color={colors.primary} />
                  </View>
                </View>
              ))}

              <Pressable
                style={({ pressed }) => [
                  plan.highlighted ? s.subscribeBtn : s.subscribeBtnOutline,
                  { opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => {}}
              >
                <Text style={plan.highlighted ? s.subscribeBtnText : s.subscribeBtnTextOutline}>
                  {plan.id === "free" ? "الخطة الحالية" : "الاشتراك قريباً"}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>

        <View style={s.note}>
          <Text style={s.noteText}>
            نظام الدفع قيد التطوير. يمكنك كسب النقاط مجاناً عبر المهام اليومية وعجلة الحظ.
          </Text>
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}
