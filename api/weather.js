import axios from "axios";
import { apiKey } from "../constants/index";

// Geocoding API → get lat/lon from city
const geoEndpoint = (cityName) =>
  `https://api.openweathermap.org/geo/1.0/direct?q=${cityName}&limit=5&appid=${apiKey}`;

// Reverse Geocoding API → get city from lat/lon
const reverseGeoEndpoint = (lat, lon) =>
  `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${apiKey}`;

// Current weather
const currentWeatherEndpoint = (lat, lon) =>
  `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;

// 5-day / 3-hour forecast
const forecastEndpoint = (lat, lon) =>
  `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;

const apiCall = async (url) => {
  try {
    const response = await axios.get(url);
    return response.data;
  } catch (err) {
    console.log("API error:", err.response?.data || err.message);
    return null;
  }
};

// Fetch location by city name
export const fetchLocation = async ({ cityName }) => {
  const data = await apiCall(geoEndpoint(cityName));
  return Array.isArray(data) ? data : [];
};

// Fetch city details by coordinates (reverse geocoding)
export const fetchCityFromCoords = async ({ lat, lon }) => {
  const data = await apiCall(reverseGeoEndpoint(lat, lon));
  return Array.isArray(data) ? data : [];
};

// Fetch current weather
export const fetchCurrentWeather = async ({ lat, lon }) => {
  return await apiCall(currentWeatherEndpoint(lat, lon));
};

// Fetch forecast
export const fetchWeatherForecast = async ({ lat, lon }) => {
  return await apiCall(forecastEndpoint(lat, lon));
};
