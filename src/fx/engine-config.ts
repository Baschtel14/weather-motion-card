import type { WeatherMotionCardConfig } from '../types';
import type { AnimatedWeatherCardConfig, EngineAmounts } from './types';

/** Übersetzt die gruppierten Karteneinstellungen in die flachen Optionen der Animations-Engine. */
export function toEngineConfig(config: WeatherMotionCardConfig, factor: number): AnimatedWeatherCardConfig {
    const bg = config.background ?? {};
    const an = config.animations ?? {};
    const s = an.settings ?? {};
    const c = bg.colors ?? {};
    const scaled = (value: number | undefined, base: number, min: number) => Math.max(min, (value ?? base) * factor);

    return {
        entity: config.entity,
        animate: an.enabled !== false,
        effects: an.effects,
        color_palette: bg.mode === 'theme' ? 'theme' : 'default',
        custom_colors: {
            sunny_bg: c.sunny, cloudy_bg: c.cloudy, rainy_bg: c.rainy, stormy_bg: c.stormy,
            snowy_bg: c.snowy, windy_bg: c.windy, text_color: c.text, temperature_color: c.temperature,
            sun_color: c.sun, rain_color: c.rain, snow_color: c.snow,
        } as AnimatedWeatherCardConfig['custom_colors'],
        enable_day_night_cycle: bg.day_night === 'clock',
        sunrise_hour: bg.sunrise_hour,
        sunset_hour: bg.sunset_hour,
        sun_entity: bg.sun_entity,
        moon_entity: bg.moon_entity,
        engine_mode: an.amount === 'manual' ? 'manual' : 'auto',
        engine_settings: an.amount === 'manual' ? {
            windSpeed: s.wind_speed ?? 2,
            rainCount: scaled(s.rain_count, 1, 0.1),
            snowCount: scaled(s.snow_count, 1, 0.1),
            leafCount: scaled(s.leaf_count, 1, 0.1),
            cloudCount: Math.round(scaled(s.cloud_count, 3, 1)),
            cloudBaseSize: s.cloud_size ?? 1,
            splashBounce: s.splash_bounce ?? 80,
        } : undefined,
        weather_clouds: an.weather_clouds !== false,
        cloud_shapes: an.cloud_shapes,
        disable_lightning_shake: an.lightning_shake === false,
        spill_particles: an.spill_particles === true,
        rain_rate_entity: an.rain_rate_entity,
        cloud_coverage_entity: an.cloud_coverage_entity,
        wind_speed_sensor_entity: an.wind_speed_entity,
        seasonal: an.seasonal,
        seasonal_lights: an.seasonal_lights,
        seasonal_lights_style: an.seasonal_lights_style,
        seasonal_flyovers: an.seasonal_flyovers,
        seasonal_sky: an.seasonal_sky,
        seasonal_snow: an.seasonal_snow,
        country: an.country,
        aurora_entity: an.aurora_entity,
        flights_entity: an.flights_entity,
        show_flight_labels: an.show_flight_labels,
        flight_label: an.flight_label,
        plane_speed: an.plane_speed,
        planes_on_load: an.planes_on_load,
        use_webgl: config.performance?.webgl === true,
    };
}

/** Weniger Teilchen für schwächere Geräte; die Wetterlage selbst bleibt erkennbar. */
export function scaleAmounts(a: EngineAmounts, factor: number): EngineAmounts {
    if (factor >= 1) return a;
    return {
        ...a,
        rain: { ...a.rain, drops: Math.max(4, Math.round(a.rain.drops * factor)) },
        snow: a.snow * factor,
        sleet: a.sleet * factor,
        leaves: a.leaves * factor,
        clouds: a.clouds.map(n => (n > 0 ? Math.max(1, Math.round(n * factor)) : 0)) as EngineAmounts['clouds'],
    };
}
