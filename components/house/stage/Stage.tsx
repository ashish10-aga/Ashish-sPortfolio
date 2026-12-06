'use client';
import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';

import { ACESFilmicToneMapping, SRGBColorSpace } from 'three';
import { useHouse } from '@/lib/store';
import { live, fx } from '@/lib/live';
import { CameraRig } from './Camera';
import { Hall } from './Hall';
import { Lights } from './Lights';
import { Post } from './Post';
import { Drift } from './Drift';
import { WallMachines, Tosser, Spectacle } from './Decor';
import { Walker } from './Walker';
import { PerformanceMonitor } from '@react-three/drei';
import { People, SideTables } from './People';
import { CoinBurst } from './FX';
import { Lobby } from '../stations/Lobby';
import { Roulette } from '../stations/Roulette';
import { Slots } from '../stations/Slots';
import { Blackjack } from '../stations/Blackjack';
import { Cashier } from '../stations/Cashier';

export default function Stage({ onOpen, onEgg, play }: { onOpen: (id: string) => void; onEgg: () => void; play?: boolean }) {
  const tier = useHouse((s) => s.tier), setS = useHouse((s) => s.set);
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    const f = ['700 64px "Bodoni Moda Variable"', '700 40px "Bricolage Grotesque Variable"', '500 24px "JetBrains Mono Variable"'];
    Promise.all(f.map((x) => document.fonts.load(x))).catch(() => {}).finally(() => setFonts(true));
    fx.openProject = onOpen;
  }, [onOpen]);
  const [dprV, setDpr] = useState(1.5); const dpr: [number, number] = live.lite ? [1, 1] : [dprV, dprV];
  return (
    <div className="stage" aria-hidden="true">
      <Canvas dpr={dpr} camera={{ fov: 55, near: 0.1, far: 140, position: [0, 1.7, 9] }}
        gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace }}
        onPointerMove={(e) => { live.px = (e.clientX / window.innerWidth) * 2 - 1; live.py = -((e.clientY / window.innerHeight) * 2 - 1); }}>
        <PerformanceMonitor onChange={({ factor }) => setDpr(Math.max(1, Math.min(2, 1 + factor)))} />
        <CameraRig />
        <Suspense fallback={null}>
          <Hall /><Lights />
          {fonts && (<><Lobby onEgg={onEgg} /><Roulette onOpen={onOpen} /><Slots /><Blackjack /><Cashier /></>)}
          <WallMachines /><Spectacle /><SideTables /><People />{play && <Walker />}<CoinBurst /><Tosser />
        </Suspense>
        <Post />
      </Canvas>
    </div>
  );
}
