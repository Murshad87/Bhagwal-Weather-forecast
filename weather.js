// /api/weather.js
export default async function handler(req, res) {
  // Default coordinates for Bhagwal, Kharian if not provided
  const lat = req.query.lat || "32.8214";
  const lon = req.query.lon || "73.9552";

  // Open-Meteo Free API (No API key required)
  const url = `https://open-meteo.com{lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FKarachi`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo API error: ${response.status}`);
    }

    const rawData = await response.json();

    // Helper to convert Open-Meteo weather codes into readable text & icons
    const getWeatherInfo = (code) => {
      if (code === 0) return { main: "Clear", description: "clear sky", icon: "01d" };
      if (code >= 1 && code <= 3) return { main: "Clouds", description: "partly cloudy", icon: "02d" };
      if (code === 45 || code === 48) return { main: "Fog", description: "foggy", icon: "50d" };
      if (code >= 51 && code <= 67) return { main: "Rain", description: "rain", icon: "10d" };
      if (code >= 71 && code <= 77) return { main: "Snow", description: "snow", icon: "13d" };
      if (code >= 80 && code <= 82) return { main: "Rain", description: "rain showers", icon: "09d" };
      if (code >= 95) return { main: "Thunderstorm", description: "thunderstorm", icon: "11d" };
      return { main: "Clear", description: "clear sky", icon: "01d" };
    };

    const currentInfo = getWeatherInfo(rawData.current.weather_code);

    // Format data to match OpenWeatherMap OneCall structure so your frontend works without changes
    const formattedData = {
      lat: rawData.latitude,
      lon: rawData.longitude,
      timezone: rawData.timezone,
      current: {
        dt: Math.floor(Date.now() / 1000),
        temp: rawData.current.temperature_2m,
        feels_like: rawData.current.apparent_temperature,
        humidity: rawData.current.relative_humidity_2m,
        wind_speed: rawData.current.wind_speed_10m,
        weather: [currentInfo]
      },
      daily: rawData.daily.time.map((dateStr, index) => ({
        dt: Math.floor(new Date(dateStr).getTime() / 1000),
        temp: {
          min: rawData.daily.temperature_2m_min[index],
          max: rawData.daily.temperature_2m_max[index]
        },
        weather: [getWeatherInfo(rawData.daily.weather_code[index])]
      }))
    };

    res.status(200).json(formattedData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}
