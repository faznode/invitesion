import type { CSSProperties } from 'react';
import type { PreviewSelection } from '@/lib/invitation/theme-preview';
import type { ThemeSection } from '@/lib/invitation/theme-scene';
import styles from './studio.module.css';

const presets = { sway: styles.sway, float: styles.float, drift: styles.drift };
const full = { x: 0, y: 0, width: 100, height: 100, fit: 'cover' as const };

export function ThemeLayers({ layers, section, playing, source }: {
  layers: PreviewSelection['layers']; section: ThemeSection; playing: boolean; source: (code: string) => string;
}) {
  return layers.filter((layer) => layer.section === section).sort((a, b) => a.order - b.order).map((layer) => {
    const { kind, code, frame, effect, order } = layer;
    if (kind === 'motion' && !playing) return null;
    const { x, y, width, height, fit } = frame ?? full;
    const src = source(code);
    const placement: CSSProperties = {
      left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%`,
      transform: frame?.rotate ? `rotate(${frame.rotate}deg)` : undefined, opacity: frame?.opacity,
    };
    const animation: CSSProperties = effect && playing ? {
      animationDuration: `${effect.durationMs}ms`, animationDelay: `${effect.delayMs ?? 0}ms`,
    } : {};
    const movement = effect && playing ? presets[effect.preset] : undefined;
    return (
      <div key={`${order}-${code}`} className={styles.layer} style={placement} aria-hidden="true">
        {kind === 'motion' ? (
          <video style={{ objectFit: fit ?? 'contain' }} src={src} muted loop playsInline autoPlay />
        ) : kind === 'texture' ? (
          <div className={movement} style={{ ...animation, backgroundImage: `url(${src})` }} />
        ) : (
          <img alt="" className={movement} style={{ ...animation, objectFit: fit ?? 'contain' }} src={src} />
        )}
      </div>
    );
  });
}
