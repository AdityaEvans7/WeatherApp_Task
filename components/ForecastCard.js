import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import { theme } from "../theme/color";
import { weatherImages } from "../constants";

export default function ForecastCard({ icon, conditionText, temp, day }) {
  const getIconSource = (iconCode, condition) => {
    if (iconCode) {
      return { uri: `https://openweathermap.org/img/wn/${iconCode}@4x.png` };
    }
    return weatherImages[condition] || weatherImages["default"];
  };

  return (
    <View style={styles.card}>
      <Image source={getIconSource(icon, conditionText)} style={styles.icon} />
      <Text style={styles.day}>{day}</Text>
      <Text style={styles.temp}>{Math.round(temp)}&#176;</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 96,
    borderRadius: 24,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    backgroundColor: theme.bgWhite(0.15),
  },
  icon: { width: 44, height: 44, marginBottom: 4 },
  day: { color: "white", marginBottom: 4 },
  temp: { color: "white", fontSize: 20, fontWeight: "600" },
});
