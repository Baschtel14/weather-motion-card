/** Ein Vorhersageeintrag, wie Home Assistant ihn über weather/subscribe_forecast sendet. */
export interface ForecastEntry {
    datetime: string;
    condition?: string;
    temperature?: number;
    templow?: number;
    apparent_temperature?: number;
    precipitation_probability?: number;
    precipitation?: number;
    wind_speed?: number;
    wind_gust_speed?: number;
    wind_bearing?: number | string;
    uv_index?: number;
    humidity?: number;
    cloud_coverage?: number;
    dew_point?: number;
    pressure?: number;
    is_daytime?: boolean;
}
