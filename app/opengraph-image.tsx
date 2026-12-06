import { ImageResponse } from 'next/og';
export const alt = 'Ashish Agarwal, software engineer'; export const size = { width: 1200, height: 630 }; export const contentType = 'image/png';
export default function Image() {
  return new ImageResponse(
    (<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, background: 'linear-gradient(135deg,#06070A 40%,#1a1240)', color: '#E8ECF4', fontFamily: 'sans-serif' }}>
      <div style={{ fontSize: 26, color: '#7AA2FF', letterSpacing: 4 }}>SIGNAL // ONLINE</div>
      <div style={{ fontSize: 120, fontWeight: 800, letterSpacing: -4, marginTop: 20 }}>Ashish Agarwal</div>
      <div style={{ fontSize: 38, color: '#b9c1d3', marginTop: 16 }}>Software engineer. Real systems you can play with.</div>
      <div style={{ display: 'flex', marginTop: 50, fontSize: 28 }}><div style={{ background: '#FF5B2E', color: '#14070a', padding: '12px 28px', borderRadius: 99, fontWeight: 700 }}>Portfolio + a 3D casino</div></div>
    </div>), size);
}
