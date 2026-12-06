'use client';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, ToneMapping, SMAA, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { live } from '@/lib/live';

/** Deliberately small: gentle bloom on signage, a vignette to frame the room, filmic tone mapping. */
export function Post() {
  const bloom = useRef<{ intensity: number } | null>(null);
  useFrame(() => { if (bloom.current) bloom.current.intensity = 0.5 + live.flash * 0.6; });
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom ref={bloom as never} mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.15} radius={0.6} intensity={0.5} />
      <BrightnessContrast brightness={0.0} contrast={0.08} />
      <Vignette offset={0.38} darkness={0.42} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}
