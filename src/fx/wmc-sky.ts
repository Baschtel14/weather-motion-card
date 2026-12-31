// Himmel und Wetteranimation hinter dem Karteninhalt.
//
// Ein schlichtes Element ohne eigenen Shadow Root: die Engine arbeitet imperativ in seinem DOM, Lit rührt es nicht an.
// Es steht nur still oder läuft; nichts davon nimmt Zeigerereignisse an.

import { gsap } from 'gsap';
import { WeatherAnimationController } from './animation-controller';
import { cardDate, cardNow } from './clock';
import { generateCustomColorStyles } from './color-utils';
import { autoPicture, hasNightSky, hasWeatherClouds, hourAt, readEngineInputs, windySky, type WindySky } from './engine';
import { scaleAmounts, toEngineConfig } from './engine-config';
import { FlightTracker, readFlights } from './flight-tracker';
import type { ForecastEntry } from './forecast-data';
import { clearFogLayers, clearSnowAccumulation, removeClouds } from './gsap-effects';
import { moonCycle, moonLook } from './moon';
import { PlanesAnimation } from './planes-animation';
import { resolveQuality, type Quality } from './quality';
import { attachSeasons } from './seasons-overlay';
import { dateParts, leafSeason, seasonalOf, seasonsOn, type SeasonEffect, type SeasonsOverlay } from './seasons';
import { registerSkyProperties, skyPhaseFromSun, type SkyPhase } from './sky';
import { clearStarsFromWords, drawNight, starCount, wordBoxes } from './stars-animation';
import { TimeOfDayManager } from './time-manager';
import type { AnimatedWeatherCardConfig, AnimationStateKey, HomeAssistant, RainKind } from './types';
import { convertWindSpeedToKmh, getWeatherClass, killCardGSAPAnimations, pauseCardGSAPAnimations, resumeCardGSAPAnimations } from './utils';
import type { WeatherMotionCardConfig } from '../types';

/** So lange blendet das alte Wetter aus (CSS: .condition-out) */
const FADE_OUT_MS = 400;
/** Bilder, über die die Bildrate im Modus „auto“ gemessen wird */
const SAMPLE_FRAMES = 90;

export interface SkyContext {
    hass: unknown;
    config: WeatherMotionCardConfig;
    hourly?: readonly unknown[];
}

/** Laufende Karten und ihre Bildrate. Der GSAP-Takt gilt für alle, die sparsamste gibt ihn vor. */
const running = new Map<WmcSky, number>();
function syncTicker(): void {
    if (!running.size) {
        // Ohne sichtbare Karte ruht der Takt ganz
        gsap.ticker.sleep();
        return;
    }
    gsap.ticker.wake();
    gsap.ticker.fps(Math.min(...running.values()));
}

const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class WmcSky extends HTMLElement {
    private ctx?: SkyContext;
    private hass?: HomeAssistant;
    private cfg?: AnimatedWeatherCardConfig;
    private configKey = '';
    private card?: HTMLElement;
    private controller?: WeatherAnimationController;
    private clockManager?: TimeOfDayManager;
    private quality: Quality = resolveQuality(undefined);
    private downgrade = 0;
    private weatherClass?: string;
    /** Was der Himmel zusätzlich zur Wetterlage zeigt: Wolken, Sonne, Mond und Sterne */
    private extras: AnimationStateKey[] = [];
    private windy?: WindySky;
    private rainKind?: RainKind;
    private fadeTimer?: number;
    private minuteTimer?: number;
    private veilTimer?: number;
    private hourlySeen?: readonly unknown[];

    private observer?: IntersectionObserver;
    private offscreen = true;
    private blurred = false;
    private paused = false;
    /** Das Wetter wechselte, während die Karte ruhte */
    private restartOnResume = false;

    private seasons?: SeasonsOverlay;
    private planes?: PlanesAnimation;
    private flights = new FlightTracker();
    private lastFlights?: unknown;

    private sampleStart = 0;
    private sampleCount = 0;

    set context(ctx: SkyContext) {
        this.ctx = ctx;
        this.hass = ctx.hass as HomeAssistant;
        if (this.isConnected) this.sync();
    }

    /** Zustand für Tests und Fehlersuche */
    get status(): { paused: boolean; quality: Quality; weather?: string; phase?: string } {
        return { paused: this.paused, quality: this.quality, weather: this.weatherClass, phase: this.card?.dataset.phase };
    }

    connectedCallback(): void {
        window.WeatherMotionCardGsap = gsap as never;
        registerSkyProperties();
        this.setAttribute('aria-hidden', 'true');
        document.addEventListener('visibilitychange', this.onVisibility);
        window.addEventListener('blur', this.onBlur);
        window.addEventListener('focus', this.onFocus);
        if (typeof IntersectionObserver === 'function') {
            this.offscreen = true;
            this.observer = new IntersectionObserver(entries => {
                this.offscreen = !entries[entries.length - 1].isIntersecting;
                this.updatePause();
            }, { rootMargin: '100px' });
            this.observer.observe(this);
        } else {
            this.offscreen = false;
        }
        this.paused = document.hidden || this.offscreen;
        this.toggleAttribute('data-paused', this.paused);
        if (this.ctx) this.sync();
    }

    disconnectedCallback(): void {
        document.removeEventListener('visibilitychange', this.onVisibility);
        window.removeEventListener('blur', this.onBlur);
        window.removeEventListener('focus', this.onFocus);
        this.observer?.disconnect();
        this.observer = undefined;
        this.teardown();
        this.configKey = '';
    }

    private onVisibility = () => this.updatePause();
    private onBlur = () => { this.blurred = true; this.updatePause(); };
    private onFocus = () => { this.blurred = false; this.updatePause(); };

    private get still(): boolean {
        return this.cfg?.animate === false || reducedMotion();
    }

    private updatePause(): void {
        const unfocused = !!this.ctx?.config.performance?.pause_unfocused && this.blurred;
        const paused = document.hidden || this.offscreen || unfocused;
        if (paused === this.paused) return;
        this.paused = paused;
        this.toggleAttribute('data-paused', paused);
        if (this.still || !this.controller) return;

        if (paused) {
            window.clearInterval(this.minuteTimer);
            this.minuteTimer = undefined;
            this.controller.pauseAllAnimations();
            pauseCardGSAPAnimations(this);
            void this.planes?.pause();
            this.seasons?.pause();
            running.delete(this);
            syncTicker();
        } else {
            running.set(this, this.quality.fps);
            syncTicker();
            this.startMinutes();
            if (this.restartOnResume) {
                this.restartOnResume = false;
                this.startWeather();
            } else {
                resumeCardGSAPAnimations(this);
                this.controller.resumeAllAnimations();
                void this.planes?.resume();
                this.seasons?.resume();
            }
            this.resetSample();
            this.sync();
        }
    }

    // ── Aufbau ────────────────────────────────────────────────────────────

    private build(): void {
        this.teardown();
        const config = this.ctx!.config;
        this.quality = resolveQuality(config.performance, this.downgrade);
        this.cfg = toEngineConfig(config, this.quality.factor);

        const card = document.createElement('div');
        card.className = 'animated-weather-card no-transitions';
        card.classList.toggle('theme-colors', this.cfg.color_palette === 'theme');
        card.classList.toggle('static', this.still);
        card.setAttribute('style', generateCustomColorStyles(this.cfg));
        card.dataset.maxFps = String(this.quality.fps);
        card.dataset.quality = this.quality.level;
        if (this.cfg.spill_particles) card.dataset.spill = '';
        if (this.cfg.effects && !this.cfg.effects.includes('sun')) card.dataset.noSun = '';
        const layer = (name: string, inner: string) => `<div class="animation-container ${name}-container">${inner}</div>`;
        card.innerHTML = `
            <div class="sky"></div>
            <div class="weather-content"><div class="animation-layer">
                <div class="sun-track"><div class="sun"></div></div>
                <div class="lightning"></div>
                <div class="planes-layer"></div>
            </div></div>
            ${layer('rain', '<div class="rain-layer"></div>')}
            ${layer('snow', '<div class="snow-layer"></div>')}
            ${layer('sleet', '<div class="sleet-layer"></div>')}
            ${layer('wind', '<div class="wind-layer"></div>')}
            ${layer('lightning', '<div class="lightning"></div>')}
            ${layer('clouds', '<div class="clouds-layer"></div>')}
            ${layer('fog', '')}${layer('stars', '')}${layer('sun', '')}`;
        this.replaceChildren(card);
        this.card = card;
        requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('no-transitions')));

        this.clockManager = new TimeOfDayManager({
            enableDayNightCycle: !!this.cfg.enable_day_night_cycle,
            sunriseHour: this.cfg.sunrise_hour ?? 6,
            sunsetHour: this.cfg.sunset_hour ?? 20,
            useBrowserTime: true,
        });

        if (!this.still) {
            this.controller = new WeatherAnimationController(this, this.cfg, () => this.paused, this.clockManager);
            if (!this.paused) running.set(this, this.quality.fps);
            syncTicker();
        }
        if (!this.paused) this.startMinutes();
        this.resetSample();
    }

    private teardown(): void {
        window.clearTimeout(this.fadeTimer);
        window.clearTimeout(this.veilTimer);
        window.clearInterval(this.minuteTimer);
        this.fadeTimer = this.veilTimer = this.minuteTimer = undefined;
        gsap.ticker.remove(this.sample);
        void this.controller?.stopAllAnimations();
        this.controller = undefined;
        this.seasons?.destroy();
        this.seasons = undefined;
        void this.planes?.destroy();
        this.planes = undefined;
        this.flights.reset();
        this.lastFlights = undefined;
        killCardGSAPAnimations(this);
        this.clockManager?.destroy();
        this.clockManager = undefined;
        this.card = undefined;
        this.replaceChildren();
        this.weatherClass = undefined;
        this.rainKind = undefined;
        this.restartOnResume = false;
        running.delete(this);
        syncTicker();
    }

    private startMinutes(): void {
        this.minuteTimer ??= window.setInterval(() => this.sync(), 60_000);
    }

    // ── Abgleich mit Home Assistant ───────────────────────────────────────

    private sync(): void {
        const { config, hourly } = this.ctx!;
        const entity = this.hass?.states[config.entity];
        if (!entity) return;

        const key = JSON.stringify([config.entity, config.background, config.animations, config.performance, this.downgrade, reducedMotion()]);
        if (key !== this.configKey) {
            this.build();
            this.configKey = key;
        }
        const card = this.card!;
        const phase = this.phase();
        if (card.dataset.phase !== phase) card.dataset.phase = phase;
        this.applyMoon();

        const date = dateParts(cardNow(), this.hass?.config?.time_zone);
        const leaves = leafSeason(date, (this.hass?.config?.latitude ?? 0) < 0);
        if (leaves) card.dataset.leaves = leaves; else delete card.dataset.leaves;

        const cls = getWeatherClass(String(entity.state), this.cfg!.sunrise_hour, this.cfg!.sunset_hour, this.hass?.config?.time_zone,
            { clock: this.clockManager!.isEnabled(), night: phase === 'night' });

        const hour = hourAt(hourly as readonly ForecastEntry[] | undefined, cardNow());
        const inputs = readEngineInputs(this.hass, this.cfg!, hour);
        if (this.controller) {
            this.controller.setWindSpeed(this.windKmh());
            if (this.cfg!.engine_mode === 'auto') {
                const amounts = autoPicture(cls, inputs, this.rainKind);
                this.rainKind = amounts.rain.kind;
                this.controller.setAmounts(scaleAmounts(amounts, this.quality.factor));
            }
        }

        const night = phase === 'night';
        this.windy = cls === 'windy' ? windySky(inputs.cloud, inputs.cloud === undefined ? undefined : this.windy) : undefined;
        const extras: AnimationStateKey[] = [];
        if (this.cfg!.weather_clouds !== false && (this.windy?.clouds || hasWeatherClouds(cls, String(entity.state)))) extras.push('clouds');
        if (hasNightSky(cls, night) || (this.windy?.light && night)) extras.push('stars');
        if (this.windy?.light && !night) extras.push('sun');
        if (cls !== this.weatherClass || extras.join() !== this.extras.join()) {
            this.extras = extras;
            this.changeWeather(cls);
        }
        this.syncSeasons();
        this.syncFlights();

        if (hourly !== this.hourlySeen) {
            // Neue Texte in der Vorhersage: Sterne machen ihnen Platz
            this.hourlySeen = hourly;
            window.clearTimeout(this.veilTimer);
            this.veilTimer = window.setTimeout(() => {
                const host = this.closest('ha-card');
                if (host && !this.paused) clearStarsFromWords(host);
            }, 400);
        }
    }

    private phase(): SkyPhase {
        if (this.clockManager?.isEnabled()) return this.clockManager.getCurrentState().timePhase as SkyPhase;
        const sun = this.hass?.states[this.cfg?.sun_entity || 'sun.sun'];
        if (!sun) return 'day';
        return skyPhaseFromSun(Number(sun.attributes?.elevation), !!sun.attributes?.rising, sun.state !== 'below_horizon');
    }

    private windKmh(): number {
        const id = this.cfg?.wind_speed_sensor_entity;
        const sensor = id ? this.hass?.states[id] : undefined;
        const own = Number(sensor?.state);
        if (sensor && sensor.state !== '' && Number.isFinite(own)) return convertWindSpeedToKmh(own, sensor.attributes?.unit_of_measurement);
        const attrs = this.hass?.states[this.cfg!.entity!]?.attributes;
        const value = Number(attrs?.wind_speed);
        return attrs?.wind_speed != null && Number.isFinite(value) ? convertWindSpeedToKmh(value, attrs.wind_speed_unit) : 10;
    }

    private applyMoon(): void {
        const layer = this.card!.querySelector<HTMLElement>('.animation-layer')!;
        const id = this.cfg?.moon_entity;
        const cycle = moonCycle(cardDate(), id ? this.hass?.states[id]?.state : undefined);
        const southern = (this.hass?.config?.latitude ?? 0) < 0;
        const key = `${cycle.toFixed(3)}${southern}`;
        if (layer.dataset.moon === key) return;
        layer.dataset.moon = key;
        const look = moonLook(cycle, southern);
        layer.style.setProperty('--awc-moon-mask', look.mask);
        layer.style.setProperty('--awc-moon-halo', look.halo);
    }

    // ── Wetterwechsel ─────────────────────────────────────────────────────

    private changeWeather(cls: string): void {
        const card = this.card!;
        const first = this.weatherClass === undefined;
        const previous = this.weatherClass;
        this.weatherClass = cls;
        const swap = () => {
            this.fadeTimer = undefined;
            this.clearWeather();
            if (previous) card.classList.remove(previous);
            card.className = card.className.split(' ').filter(c => c !== 'condition-out').join(' ');
            card.classList.add(cls);
            this.startWeather();
        };
        window.clearTimeout(this.fadeTimer);
        if (first || this.still || this.paused) { swap(); return; }
        card.classList.add('condition-out');
        this.fadeTimer = window.setTimeout(swap, FADE_OUT_MS);
    }

    private startWeather(): void {
        const cls = this.weatherClass;
        if (!cls || !this.card) return;
        // Ein überholter Wechsel kann eine alte Klasse hinterlassen haben
        for (const c of Array.from(this.card.classList)) {
            if (c !== cls && !['animated-weather-card', 'theme-colors', 'static', 'no-transitions'].includes(c)) this.card.classList.remove(c);
        }
        this.card.classList.add(cls);
        this.card.toggleAttribute('data-sun', this.extras.includes('sun') && (this.cfg?.effects?.includes('sun') ?? true));
        if (this.still) {
            if (this.extras.includes('stars') && (this.cfg?.effects?.includes('stars') ?? true)) {
                const layer = this.card.querySelector('.animation-layer')!;
                const host = this.closest('ha-card');
                drawNight(layer, Math.round(starCount(0, this.clientWidth || 400) * this.quality.factor),
                    { moon: true, still: true, words: host ? wordBoxes(host) : [] });
            }
            return;
        }
        if (this.paused) { this.restartOnResume = true; return; }
        void this.controller?.applyWeatherCondition(cls, this.extras);
    }

    private clearWeather(): void {
        void this.controller?.stopAllAnimations();
        this.seasons?.land();
        void this.planes?.destroy();
        this.planes = undefined;
        killCardGSAPAnimations(this);
        this.querySelectorAll('.rain-layer, .snow-layer, .sleet-layer, .wind-layer, .lightning').forEach(l => { l.innerHTML = ''; });
        removeClouds(this);
        this.querySelectorAll('.stars-field, .star-gsap, .moon-gsap, .plane-gsap').forEach(e => e.remove());
        clearFogLayers(this.card!);
        clearSnowAccumulation(this.card!);
    }

    // ── Jahreszeiten, Polarlicht, Flugzeuge ───────────────────────────────

    private aurora(): number {
        const id = this.cfg?.aurora_entity;
        const state = id ? this.hass?.states[id]?.state : undefined;
        if (state === undefined || state === '') return 0;
        if (state === 'on') return 0.6;
        const percent = Number(state);
        return !Number.isFinite(percent) || percent < 5 ? 0 : Math.min(1, 0.2 + ((percent - 5) / 45) * 0.8);
    }

    private isNight(): boolean {
        return this.weatherClass === 'clear-night' || this.card?.dataset.phase === 'night';
    }

    private celsius(): number | undefined {
        const attrs = this.hass?.states[this.cfg!.entity!]?.attributes;
        if (attrs?.temperature == null || !Number.isFinite(Number(attrs.temperature))) return undefined;
        const unit = String(attrs.temperature_unit ?? this.hass?.config?.unit_system?.temperature ?? '');
        return unit.includes('F') ? ((Number(attrs.temperature) - 32) * 5) / 9 : Number(attrs.temperature);
    }

    private darkHours(): number | undefined {
        if (this.clockManager?.isEnabled()) {
            const d = dateParts(cardNow(), this.hass?.config?.time_zone);
            return (d.hour + d.minute / 60 - (this.cfg?.sunset_hour ?? 20) + 24) % 24;
        }
        const sun = this.hass?.states[this.cfg?.sun_entity || 'sun.sun'];
        const next = Date.parse(sun?.attributes?.next_setting);
        return sun?.state === 'below_horizon' && Number.isFinite(next) ? 24 - (next - cardNow()) / 3_600_000 : undefined;
    }

    private syncSeasons(): void {
        const mode = seasonalOf(this.cfg?.seasonal);
        if (mode === 'off' && !this.cfg?.aurora_entity) return;
        const date = () => dateParts(cardNow(), this.hass?.config?.time_zone);
        const place = { south: (this.hass?.config?.latitude ?? 0) < 0, country: this.cfg?.country?.trim() || this.hass?.config?.country };
        const on: SeasonEffect[] = [...seasonsOn(mode, date(), place)];
        if (this.aurora() > 0) on.push('aurora');
        if (!on.length) { this.seasons?.update([]); return; }
        this.seasons ??= attachSeasons({
            element: this,
            config: () => this.cfg,
            date,
            night: () => this.isNight(),
            still: () => this.still,
            paused: () => this.paused,
            wind: () => this.windKmh(),
            celsius: () => this.celsius(),
            aurora: () => this.aurora(),
            darkHours: () => this.darkHours(),
        });
        this.seasons.update(on);
    }

    private syncFlights(): void {
        const id = this.cfg?.flights_entity;
        if (!id || this.still || this.paused) return;
        if (!this.planes) {
            const planes = new PlanesAnimation(this, { intensity: 1, scale: 1, devMode: false }, this.cfg!);
            this.planes = planes;
            void planes.start().then(() => { if (this.paused) void planes.pause(); });
        }
        const state = this.hass?.states[id];
        if (state === this.lastFlights) return;
        this.lastFlights = state;
        const arrivals = this.flights.update(readFlights(this.hass, id), !!this.cfg?.planes_on_load);
        if (!arrivals.length) return;
        const planes = this.planes;
        window.setTimeout(() => {
            if (this.planes !== planes || this.paused) return;
            planes.flyOver(arrivals, {
                night: this.cfg?.color_palette !== 'theme' && this.isNight(),
                showLabels: this.cfg?.show_flight_labels !== false,
                labelMode: this.cfg?.flight_label,
                speed: this.cfg?.plane_speed,
                underWords: false,
            });
        }, 50);
    }

    // ── Bildrate beobachten ───────────────────────────────────────────────

    /** Misst im Modus „auto“ kurz mit und nimmt eine Stufe zurück, wenn das Gerät nicht hinterherkommt. */
    private resetSample(): void {
        gsap.ticker.remove(this.sample);
        this.sampleStart = this.sampleCount = 0;
        const auto = (this.ctx?.config.performance?.quality ?? 'auto') === 'auto';
        if (auto && !this.still && !this.paused && this.quality.level !== 'low') gsap.ticker.add(this.sample);
    }

    private sample = (): void => {
        const now = performance.now();
        // Die ersten Bilder nach dem Aufbau zählen nicht
        if (++this.sampleCount === 60) this.sampleStart = now;
        if (this.sampleCount < 60 + SAMPLE_FRAMES) return;
        gsap.ticker.remove(this.sample);
        const fps = (SAMPLE_FRAMES * 1000) / (now - this.sampleStart);
        const target = Math.min(...running.values());
        if (fps >= target * 0.6 || document.hidden) return;
        this.downgrade++;
        this.sync();
    };
}

if (!customElements.get('wmc-sky')) customElements.define('wmc-sky', WmcSky);
