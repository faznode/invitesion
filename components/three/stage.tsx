'use client';

import { Component, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import type { CanvasHostProps } from './canvas-host';
import type { SceneName, SceneProps } from './scenes/registry';
import st from './stage.module.css';
import { canRender3d, useReducedMotion } from './use-stage';

type StageProps<N extends SceneName> = {
  scene: N;
  props?: SceneProps[N];
  /** The still picture: shown before the scene, without script, without WebGL and to visitors saving data. */
  poster?: ReactNode;
  className?: string;
  /** Start loading as soon as the page is idle instead of waiting for the stage to scroll near (hero stages). */
  eager?: boolean;
  /** The scene answers pointer input (drag, tap). Otherwise presses pass through to the page. */
  interactive?: boolean;
};

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * A place on the page where a 3D object can live. It costs nothing until it is needed: three.js loads when the stage
 * nears the viewport (or when the page is idle, for a hero), renders only while visible and the tab is in front,
 * and draws a single still frame for visitors who prefer reduced motion. The poster stays underneath for everyone
 * else and fades out once the scene has drawn.
 */
export function Stage<N extends SceneName>({ scene, props, poster, className = '', eager = false, interactive = false }: StageProps<N>) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [capable, setCapable] = useState(false);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [Host, setHost] = useState<ComponentType<CanvasHostProps> | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCapable(canRender3d());
    const onVisibility = () => setTabVisible(document.visibilityState === 'visible');
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) {
      setNear(true);
      setOnScreen(true);
      return;
    }
    const nearby = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '400px 0px' });
    const visible = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: '40px 0px' });
    nearby.observe(element);
    visible.observe(element);
    return () => {
      nearby.disconnect();
      visible.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!capable || Host || failed || !(near || eager)) return;
    let cancelled = false;
    const load = () => {
      import('./canvas-host')
        .then((module) => {
          if (!cancelled) setHost(() => module.default as ComponentType<CanvasHostProps>);
        })
        .catch(() => setFailed(true));
    };
    if (eager && !near && 'requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(load, { timeout: 1500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(handle);
      };
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [capable, near, eager, Host, failed]);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  return (
    <div ref={ref} className={`${st.stage} ${className}`} data-ready={ready && !failed} data-interactive={interactive} data-scene={scene}>
      <div className={st.poster} aria-hidden="true">
        {poster}
      </div>
      {Host && !failed ? (
        <div className={st.live}>
          <SceneBoundary onError={onFail}>
            <Host scene={scene} props={props} reduced={reduced} active={onScreen && tabVisible} onReady={onReady} onFail={onFail} />
          </SceneBoundary>
        </div>
      ) : null}
    </div>
  );
}
