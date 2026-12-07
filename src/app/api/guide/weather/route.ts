import { NextResponse } from "next/server";
import type { GuideWeatherData } from "@/types/booking";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const SMV_LAT = 40.3712;
const SMV_LNG = -4.3496;

let cachedWeather: { data: GuideWeatherData; fetchedAt: number } | null = null;

export async function GET() {
  const now = Date.now();
  if (cachedWeather && now - cachedWeather.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json(cachedWeather.data, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=600",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${SMV_LAT}&longitude=${SMV_LNG}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FMadrid&forecast_days=1`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json<GuideWeatherData>(
        { available: false },
        { status: 200, headers: { "X-Robots-Tag": "noindex, nofollow" } }
      );
    }

    const json = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        is_day?: number;
      };
      daily?: {
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
      };
    };

    const temp = json.current?.temperature_2m;
    const high = json.daily?.temperature_2m_max?.[0];
    const low = json.daily?.temperature_2m_min?.[0];

    if (typeof temp !== "number") {
      return NextResponse.json<GuideWeatherData>(
        { available: false },
        { status: 200, headers: { "X-Robots-Tag": "noindex, nofollow" } }
      );
    }

    const data: GuideWeatherData = {
      available: true,
      temperatureC: Math.round(temp),
      highC: typeof high === "number" ? Math.round(high) : undefined,
      lowC: typeof low === "number" ? Math.round(low) : undefined,
      weatherCode: json.current?.weather_code,
      isDay: json.current?.is_day === 1,
      updatedAt: new Date(now).toISOString(),
    };

    cachedWeather = { data, fetchedAt: now };

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=600",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return NextResponse.json<GuideWeatherData>(
      { available: false },
      { status: 200, headers: { "X-Robots-Tag": "noindex, nofollow" } }
    );
  }
}
