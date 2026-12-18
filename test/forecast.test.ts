import { expect, it } from "vitest";
import { buildForecast, compass, describeSea, describeSky, type WeatherResponse } from "../lib/forecast.ts";
import { formatDay } from "../lib/format.ts";

const weather: WeatherResponse = {
  daily: {
    time: ["2026-12-17", "2026-12-18"],
    weather_code: [3, 80],
    temperature_2m_max: [15, 12],
    temperature_2m_min: [8, 5],
    precipitation_probability_max: [0, null],
    wind_speed_10m_max: [6, 16],
    wind_gusts_10m_max: [13, 34],
    wind_direction_10m_dominant: [304, 0],
  },
};

it("matches marine data by date and marks the weekend", () => {
  const { days, seaTemperature } = buildForecast(weather, {
    current: { sea_surface_temperature: 15.4 },
    daily: { time: ["2026-12-18"], wave_height_max: [0.8], wave_period_max: [5] },
  });
  expect(seaTemperature).toBe(15.4);
  expect(days[0]).toMatchObject({ isWeekend: false, windFrom: "NO", waveMetres: undefined, seaState: undefined });
  expect(days[1]).toMatchObject({ isWeekend: true, windFrom: "N", seaState: "Marejada", rainProbability: undefined });
});

it("works without marine data", () => {
  expect(buildForecast(weather).days[1]).toMatchObject({ sky: "Chubascos", waveMetres: undefined });
});

it("names sea, sky, wind and days", () => {
  expect([0.05, 0.3, 1.25, 12].map(describeSea)).toEqual(["Rizada", "Marejadilla", "Fuerte marejada", "Montañosa"]);
  expect([0, 61, 95, undefined].map(describeSky)).toEqual(["Despejado", "Lluvia", "Tormenta", "Sin datos"]);
  expect([350, 45, 225].map(compass)).toEqual(["N", "NE", "SO"]);
  expect(formatDay("2026-12-19")).toBe("Sábado 19");
});
