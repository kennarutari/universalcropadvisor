const weather_api = "https://api.open-meteo.com/v1/forecast";
const geocoding_api = "https://geocoding-api.open-meteo.com/v1/search";

async function checkPlantingConditions() {
  const location = document.getElementById("locationInput").value.trim();
  const resultsContainer = document.getElementById("resultsContainer");

  if (!location) {
    showError("Please enter your location");
    return;
  }

  resultsContainer.innerHTML = '<div class="loading">Checking Weather...</div>';

  try {
    const coordinates = await getCoordinates(location);
    const weatherData = await fetchWeatherData(
      coordinates.latitude,
      coordinates.longitude,
    );
    const advice = generateUniversalAdvice(weatherData);
    displayResults(advice, weatherData, coordinates.name);
  } catch (error) {
    showError("Can't fetch weather data, check your location and try again!");
    console.error("Error", error);
  }
}

async function getCoordinates(locationName) {
  const response = await fetch(
    `${geocoding_api}?name=${encodeURIComponent(
      locationName,
    )}&count=1&language=en&format=json`,
  );
  if (!response.ok) {
    throw new Error("Geocoding API failed");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("Location not found");
  }

  return {
    latitude: data.results[0].latitude,
    longitude: data.results[0].longitude,
    name: data.results[0].name,
  };
}

async function fetchWeatherData(lat, lon) {
  const response = await fetch(
    `${weather_api}?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&forecast_days=7`,
  );

  if (!response.ok) {
    throw new Error("Weather API failed");
  }

  return await response.json();
}

function generateUniversalAdvice(weatherData) {
  const daily = weatherData.daily;
  const today = {
    avgTemp: (daily.temperature_2m_max[0] + daily.temperature_2m_min[0]) / 2,
    rain: daily.precipitation_sum[0],
    maxTemp: daily.temperature_2m_max[0],
    minTemp: daily.temperature_2m_min[0],
  };

  if (today.avgTemp < 10) {
    return {
      verdict: "Too Cold For Planting",
      reason: `Average temperature (${today.avgTemp.toFixed(
        1,
      )}) Celcius is too low for a good germination`,
      status: "bad",
    };
  } else if (today.maxTemp > 38) {
    return {
      verdict: "Too Hot for Planting",
      reason: `High temperature (${today.avgTemp.toFixed(
        1,
      )}) Celcius can stress young plants`,
      status: "bad",
    };
  } else if (today.rain > 10) {
    return {
      verdict: "Too Much Rain",
      reason: `Heavy rain (${today.rain}mm) can wash away seeds`,
      status: "bad",
    };
  } else if (today.rain >= 1) {
    return {
      verdict: "Perfect Planting Day",
      reason: `Good temperature (${today.avgTemp.toFixed(
        1,
      )}) Celcius with rain (${today.rain}mm), ideal conditions`,
      status: "good",
    };
  } else {
    return {
      verdict: "Plant But Water After",
      reason: `Good temperature (${today.avgTemp.toFixed(
        1,
      )}) Celcius but no rain, so water thoroughly`,
      status: "warning",
    };
  }
}

function displayResults(advice, weatherData, locationName) {
  const resultsContainer = document.getElementById("resultsContainer");
  const daily = weatherData.daily;

  resultsContainer.innerHTML = `
    <div class="result-card">
      <div style="text-align: center; margin-bottom: 15px; color: #666; font-size: 1.1em;">
        ${locationName}
      </div>
      <div class="verdict status-${advice.status}">${advice.verdict}</div>
      <div class="reason">${advice.reason}</div>
      
      <div class="weather-summary">
        <h3>Today's Weather:</h3>
        <p>Average Temperature: ${(
          (daily.temperature_2m_max[0] + daily.temperature_2m_min[0]) /
          2
        ).toFixed(1)}°C</p>
        <p>High: ${daily.temperature_2m_max[0]}°C | Low: ${
          daily.temperature_2m_min[0]
        }°C</p>
        <p>Rainfall: ${daily.precipitation_sum[0]}mm</p>
      </div>
    </div>
    
    <div class="result-card">
      <h3>Farming Tip:</h3>
      <p>${getRandomFarmingTip()}</p>
    </div>
  `;
}

function showError(message) {
  const resultsContainer = document.getElementById("resultsContainer");
  resultsContainer.innerHTML = `
    <div class="result-card" style="border-left: 4px solid;">
    <div class="verdict status-bad"> Error</div>
      <div class="reason">${message}</div>
    </div>
  `;
}

function getRandomFarmingTip() {
  const tips = [
    "Plant in early morning or late afternoon to prevent heat stress on plants",
    "Always water the soil before planting seeds to ensure good moisture contact",
    "Check soil temperature, because most seeds germinate best when soil is warm",
    "Plant before expected rain to reduce the need of watering",
    "Don't work with wet soil, since it leads to poor root growth",
    "Mix compost into soil before planting to improve nutrients",
  ];
  return tips[Math.floor(Math.random() * tips.length)];
}

document
  .getElementById("locationInput")
  .addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      checkPlantingConditions();
    }
  });
