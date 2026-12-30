// WebGL-Niederschlag. Im Original ein nachgeladenes Bundle, hier Teil der Karte:
// HACS liefert damit genau eine Datei aus.
import { WebGLFrozen, type FrozenOptions } from './frozen-webgl';
import { mountWebGLParticles } from './precipitation-webgl';
import { WebGLRain, type RainOptions } from './rain-webgl';
import type { RainKind } from './types';

const bundle = {
    rain(card: HTMLElement, layer: Element, options: RainOptions, color: string, kind: RainKind, count: number, fallback: () => void) {
        return mountWebGLParticles(card, layer, 'rain', options.spill,
            (surface, batch) => new WebGLRain(surface, batch, options),
            renderer => renderer.resizePopulation(kind, count, true), fallback, color);
    },
    frozen(card: HTMLElement, layer: Element, options: FrozenOptions, count: number, fallback: () => void) {
        return mountWebGLParticles(card, layer, options.kind, options.spill,
            (surface, batch) => new WebGLFrozen(surface, batch, options),
            renderer => renderer.resizePopulation(count, true, true), fallback,
            options.kind === 'sleet' ? '#e8f4fd' : undefined);
    },
};

type WebGLBundle = typeof bundle;

export function startPrecipitation(
    enabled: boolean, startDom: () => void, mount: (bundle: WebGLBundle) => boolean, _stopDom: () => void,
): (() => void) | undefined {
    if (enabled && mount(bundle)) return undefined;
    startDom();
    return undefined;
}
