import React, { useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  Text,
  Image,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { CalendarDaysIcon, ArrowLeftIcon } from "react-native-heroicons/outline";
import { fetchCurrentWeather, fetchWeatherForecast } from "../api/weather";
import { theme } from "../theme/color";
import { weatherImages } from "../constants";

export default function CityForecastScreen({ route, navigation }) {
  const { city } = route.params;
  const [weather, setWeather] = useState(null);
  const [upcomingDays, setUpcomingDays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getWeather = async () => {
      setLoading(true);
      try {
        const currentData = await fetchCurrentWeather({ lat: city.lat, lon: city.lon });
        const forecastData = await fetchWeatherForecast({ lat: city.lat, lon: city.lon });

        if (!currentData) {
          setWeather(null);
          setUpcomingDays([]);
          return;
        }

        setWeather({ current: currentData, location: city });

        const list = Array.isArray(forecastData?.list) ? forecastData.list : [];
        const grouped = {};
        list.forEach((item) => {
          const date = (item.dt_txt || "").split(" ")[0];
          if (!date) return;
          if (!grouped[date]) grouped[date] = [];
          grouped[date].push(item);
        });

        const sortedDates = Object.keys(grouped).sort();
        const today = new Date().toISOString().split("T")[0];
        const upcomingDates = sortedDates.filter((d) => d > today).slice(0, 5);

        const upcoming = upcomingDates
          .map((date) => {
            const entries = grouped[date] || [];
            if (entries.length === 0) return null;
            const avgTemp =
              entries.reduce((sum, e) => sum + (e?.main?.temp ?? 0), 0) / entries.length;
            let chosen =
              entries.find((e) => e.dt_txt.includes("12:00:00")) ||
              entries[Math.floor(entries.length / 2)];
            const icon = chosen?.weather?.[0]?.icon;
            const description = chosen?.weather?.[0]?.description;
            return { date, avgTemp, icon, description };
          })
          .filter(Boolean);

        setUpcomingDays(upcoming);
      } catch (err) {
        console.warn("Error fetching city forecast:", err);
        setWeather(null);
        setUpcomingDays([]);
      } finally {
        setLoading(false);
      }
    };

    getWeather();
  }, [city]);

  const getIconSource = (iconCode, conditionText) => {
    if (iconCode) return { uri: `https://openweathermap.org/img/wn/${iconCode}@4x.png` };
    return weatherImages[conditionText] || weatherImages["default"];
  };

  const getDayNameFromDateStr = (dateStr) => {
    try {
      const d = new Date(dateStr + "T00:00:00");
      return d.toLocaleDateString("en-US", { weekday: "short" });
    } catch {
      return dateStr;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Image
        source={require("../assets/images/night.jpg")}
        style={styles.bgImage}
        blurRadius={50}
      />

      <SafeAreaView style={styles.areaView}>
        {/* Back Button below status bar */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeftIcon size={28} color="white" />
        </TouchableOpacity>

        {loading && (
          <ActivityIndicator size="large" color="#fff" style={{ marginTop: 20 }} />
        )}

        {!loading && weather && (
          <View style={styles.forecastWrapper}>
            <Text style={styles.locationText}>
              {weather.location?.name}
              <Text style={styles.countryText}> {weather.location?.country}</Text>
            </Text>

            <View style={styles.weatherImageWrapper}>
              <Image
                source={getIconSource(
                  weather.current?.weather?.[0]?.icon,
                  weather.current?.weather?.[0]?.description
                )}
                style={styles.weatherImage}
              />
            </View>

            <View style={styles.degreeWrapper}>
              <Text style={styles.degreeText}>
                {weather.current?.main?.temp
                  ? Math.round(weather.current.main.temp)
                  : "--"}
                &#176;
              </Text>
              <Text style={styles.conditionText}>
                {weather.current?.weather?.[0]?.description || ""}
              </Text>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Image
                  source={require("../assets/icons/wind.png")}
                  style={styles.statIcon}
                />
                <Text style={styles.statText}>
                  {weather.current?.wind?.speed ?? "--"} m/s
                </Text>
              </View>

              <View style={styles.statItem}>
                <Image
                  source={require("../assets/icons/drop.png")}
                  style={styles.statIcon}
                />
                <Text style={styles.statText}>
                  {weather.current?.main?.humidity ?? "--"} %
                </Text>
              </View>

              <View style={styles.statItem}>
                <Image
                  source={require("../assets/icons/sun.png")}
                  style={styles.statIcon}
                />
                <Text style={styles.statText}>
                  {weather.current?.sys?.sunrise
                    ? new Date(weather.current.sys.sunrise * 1000).toLocaleTimeString(
                        [], { hour: "2-digit", minute: "2-digit" }
                      )
                    : "--"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Upcoming Days */}
        <View style={styles.forecastWrapper}>
          <View style={styles.forecastHeader}>
            <CalendarDaysIcon size={22} color="white" />
            <Text style={styles.forecastTitle}>Upcoming Days</Text>
          </View>

          {!loading && (!upcomingDays || upcomingDays.length === 0) && (
            <View style={{ paddingHorizontal: 15 }}>
              <Text style={{ color: "lightgray" }}>
                Upcoming forecast not available.
              </Text>
            </View>
          )}

          {!loading && upcomingDays && upcomingDays.length > 0 && (
            <ScrollView
              horizontal
              contentContainerStyle={{ paddingHorizontal: 15 }}
              showsHorizontalScrollIndicator={false}
            >
              {upcomingDays.map((d, idx) => (
                <View
                  key={d.date + idx}
                  style={[
                    styles.forecastCard,
                    { backgroundColor: theme.bgWhite(0.15) },
                  ]}
                >
                  <Image
                    source={getIconSource(d.icon, d.description)}
                    style={styles.forecastIcon}
                  />
                  <Text style={styles.forecastDay}>
                    {getDayNameFromDateStr(d.date)}
                  </Text>
                  <Text style={styles.forecastTemp}>
                    {Math.round(d.avgTemp)}&#176;
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  /* ========== Layout Containers ========== */
  container: {
    flex: 1,
  },
  areaView: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight : 0,
  },
  bgImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  /* ========== Navigation ========== */
  backButton: {
    position: "absolute",
    top: Platform.OS === "android" ? RNStatusBar.currentHeight + 10 : 10,
    left: 16,
    zIndex: 10,
    padding: 6,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 999,
  },

  /* ========== Forecast Section ========== */
  forecastWrapper: {
    marginHorizontal: 16,
    marginBottom: 8,
    justifyContent: "center",
  },
  locationText: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "bold",
    color: "white",
  },
  countryText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#d1d5db",
  },
  weatherImageWrapper: {
    flexDirection: "row",
    justifyContent: "center",
  },
  weatherImage: {
    width: 208,
    height: 208,
    resizeMode: "contain",
  },
  degreeWrapper: {
    alignItems: "center",
    gap: 8,
  },
  degreeText: {
    fontSize: 60,
    fontWeight: "bold",
    color: "white",
    marginLeft: 5,
  },
  conditionText: {
    fontSize: 20,
    color: "white",
    letterSpacing: 2,
    textAlign: "center",
  },

  /* ========== Stats Row ========== */
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 16,
    margin: 20,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  statIcon: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  statText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },

  /* ========== Forecast Cards ========== */
  forecastHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 12,
  },
  forecastTitle: {
    color: "white",
    fontSize: 16,
    marginLeft: 8,
  },
  forecastCard: {
    width: 96,
    borderRadius: 24,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  forecastIcon: {
    width: 44,
    height: 44,
    marginBottom: 4,
  },
  forecastDay: {
    color: "white",
    marginBottom: 4,
  },
  forecastTemp: {
    color: "white",
    fontSize: 20,
    fontWeight: "600",
  },
});
