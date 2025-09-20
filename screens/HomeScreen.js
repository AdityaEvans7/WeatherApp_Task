import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  Image,
  TextInput,
  TouchableOpacity,
  Text,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MagnifyingGlassIcon } from "react-native-heroicons/outline";
import { MapPinIcon } from "react-native-heroicons/solid";
import { debounce } from "lodash";
import * as Location from "expo-location"; // For device location
import {
  fetchLocation,
  fetchCurrentWeather,
  fetchWeatherForecast,
  fetchCityFromCoords, 
} from "../api/weather";
import { theme } from "../theme/color";
import { weatherImages } from "../constants";

export default function HomeScreen({ navigation }) {
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [locations, setLocations] = useState([]);
  const inputRef = useRef(null);

  const [weather, setWeather] = useState(null);
  const [upcomingDays, setUpcomingDays] = useState([]);
  const [loading, setLoading] = useState(true);

  // Get Device Location and Weather 
  useEffect(() => {
    const getLocationWeather = async () => {
      setLoading(true);
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.warn("Permission to access location was denied");
          setLoading(false);
          return;
        }

        let location = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = location.coords;

        // Use reverse geocode to get city
        const geoData = await fetchCityFromCoords({
          lat: latitude,
          lon: longitude,
        });
        let cityData = geoData?.[0] || {
          name: "Unknown",
          country: "",
          lat: latitude,
          lon: longitude,
        };

        const currentData = await fetchCurrentWeather({
          lat: latitude,
          lon: longitude,
        });
        const forecastData = await fetchWeatherForecast({
          lat: latitude,
          lon: longitude,
        });

        setWeather({ current: currentData, location: cityData });

        // Prepare upcoming days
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
        const upcomingDates = sortedDates.filter((d) => d > today).slice(0, 7);

        const upcoming = upcomingDates
          .map((date) => {
            const entries = grouped[date] || [];
            if (!entries.length) return null;
            const avgTemp =
              entries.reduce((sum, e) => sum + (e?.main?.temp ?? 0), 0) /
              entries.length;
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
        console.warn("Error fetching device location weather:", err);
        setWeather(null);
        setUpcomingDays([]);
      } finally {
        setLoading(false);
      }
    };

    getLocationWeather();
  }, []);

  // --- Search city ---
const performSearch = useCallback(
    debounce(async (value) => {
      if (!value || value.length < 3) {
        setLocations([]);
        return;
      }
      try {
        const res = await fetchLocation({ cityName: value });
        setLocations(Array.isArray(res) ? res : []);
      } catch {
        setLocations([]);
      }
    }, 1000),
    []
  );

  const onChangeQuery = (text) => {
    setQuery(text);
    performSearch(text);
  };

  useEffect(() => {
    if (showSearch) {
      const t = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [showSearch]);

  const handleLocationPress = async (loc) => {
    setShowSearch(false);
    setLocations([]);
    setQuery(`${loc.name}${loc.state ? ", " + loc.state : ""}`);

    navigation.navigate("CityForecastScreen", { city: loc });
  };

  // fallback icon loader
  const getIconSource = (iconCode, description) => {
    if (iconCode) {
      return { uri: `https://openweathermap.org/img/wn/${iconCode}@4x.png` };
    }

    const key = description?.toLowerCase().trim();
    if (key && weatherImages[key]) {
      return weatherImages[key];
    }

    if (weatherImages["other"]) return weatherImages["other"];
    return weatherImages["default"];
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
        blurRadius={5}
      />

      <SafeAreaView style={styles.areaView}>
        {/* SEARCH */}
        <View style={styles.searchWrapper}>
          <View
            style={[
              showSearch ? styles.searchBoxExpanded : styles.searchBoxCollapsed,
              { backgroundColor: theme.bgWhite(0.2) },
            ]}
          >
            {showSearch && (
              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={onChangeQuery}
                placeholder="Search city..."
                placeholderTextColor="lightgray"
                style={styles.input}
              />
            )}
            <TouchableOpacity
              onPress={() => setShowSearch((s) => !s)}
              style={[
                styles.searchIcon,
                showSearch
                  ? styles.searchIconExpanded
                  : styles.searchIconCollapsed,
                { backgroundColor: theme.bgWhite(0.3) },
              ]}
            >
              <MagnifyingGlassIcon size={22} color="white" />
            </TouchableOpacity>
          </View>

          {/* Dropdown */}
          {showSearch && locations.length > 0 && (
            <View style={styles.dropdown}>
              {locations.map((loc, i) => (
                <TouchableOpacity
                  key={`${loc.lat}-${loc.lon}-${i}`}
                  onPress={() => handleLocationPress(loc)}
                  style={[
                    styles.dropdownItem,
                    i !== locations.length - 1 && styles.dropdownItemBorder,
                  ]}
                >
                  <MapPinIcon size={18} color="#6b7280" />
                  <Text style={styles.dropdownText}>
                    {loc.name}
                    {loc.state ? `, ${loc.state}` : ""}, {loc.country}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* CURRENT WEATHER */}
        {loading && (
          <ActivityIndicator
            size="large"
            color="#fff"
            style={{ marginTop: 20 }}
          />
        )}
        {!loading && weather && (
          <View style={styles.forecastWrapper}>
            <Text style={styles.locationText}>
              {weather.location?.name}
              <Text style={styles.countryText}>
                {" "}
                {weather.location?.country || ""}
              </Text>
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
                  {weather.current?.main?.humidity ?? "--"}%
                </Text>
              </View>
              <View style={styles.statItem}>
                <Image
                  source={require("../assets/icons/sun.png")}
                  style={styles.statIcon}
                />
                <Text style={styles.statText}>
                  {weather.current?.sys?.sunrise
                    ? new Date(
                        weather.current.sys.sunrise * 1000
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "--"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* UPCOMING DAYS */}
        <View style={styles.forecastWrapper}>
          <ScrollView
            horizontal
            contentContainerStyle={{ paddingHorizontal: 15 }}
            showsHorizontalScrollIndicator={false}
          >
            {!loading &&
              upcomingDays.length > 0 &&
              upcomingDays.map((d, idx) => (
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
        </View>
      </SafeAreaView>
    </View>
  );
}

// --- Styles ---
const styles = StyleSheet.create({
  container: { flex: 1 },
  areaView: { flex: 1 },
  bgImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  // Search
  searchWrapper: { marginHorizontal: 16, marginTop: 10, zIndex: 50 },
  searchBoxCollapsed: {
    width: 50,
    height: 50,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  searchBoxExpanded: {
    width: "100%",
    height: 50,
    borderRadius: 50,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    color: "white",
    fontSize: 16,
    paddingVertical: 0,
    paddingHorizontal: 6,
  },
  searchIcon: { justifyContent: "center", alignItems: "center" },
  searchIconCollapsed: { width: 40, height: 40, borderRadius: 999 },
  searchIconExpanded: {
    marginLeft: 10,
    width: 42,
    height: 42,
    borderRadius: 999,
  },

  // Dropdown
  dropdown: {
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 14,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dropdownItemBorder: { 
    borderBottomWidth: 0.5, 
    borderBottomColor: "#ccc" 
  },
  dropdownText: { 
    marginLeft: 10, 
    color: "#1f2937", 
    fontSize: 15 },

  // Forecast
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
    color: "#d1d5db" 
  },
  weatherImageWrapper: { 
    flexDirection: "row", 
    justifyContent: "center" 
  },
  weatherImage: { 
    width: 208, 
    height: 208, 
    resizeMode: "contain" 
  },
  degreeWrapper: { 
    alignItems: "center", 
    gap: 8 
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

  // Stats
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 16,
    margin: 20,
  },
  statItem: { 
    flexDirection: "row", 
    alignItems: "center" 
  },
  statIcon: { 
    width: 24, 
    height: 24, 
    marginRight: 8 
  },
  statText: { 
    color: "white", 
    fontWeight: "600", 
    fontSize: 16 
  },

  // Forecast cards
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
