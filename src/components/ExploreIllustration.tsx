import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ExploreCategory } from '../domain/explore';

interface Props {
  category: ExploreCategory;
  size?: 'card' | 'hero';
}

/**
 * Ilustrações próprias do Vínculo, desenhadas com Views em camadas.
 * Cada categoria ganha um objeto reconhecível, com volume (sombras
 * coloridas suaves e pedestal), brilho (destaques brancos) e detalhes.
 * Nenhuma imagem ou ícone de outro aplicativo é usado.
 */
export function ExploreIllustration({ category, size = 'card' }: Props) {
  const [deep, bright] = category.colors;
  const scale = size === 'hero' ? 1.35 : 1;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.stage, { transform: [{ scale }] }]}
    >
      {/* halo e anéis de fundo */}
      <View style={[styles.halo, { backgroundColor: bright }]} />
      <View style={styles.ringOuter} />
      <View style={styles.ringInner} />
      {/* pedestal com volume */}
      <View style={styles.pedestalShadow} />
      <View style={[styles.pedestal, { backgroundColor: bright }]} />
      <View style={styles.pedestalShine} />
      {/* faíscas */}
      <Sparkle left={6} top={16} size={11} />
      <Sparkle left={96} top={26} size={8} />
      <Sparkle left={88} top={78} size={6} />
      <View style={[styles.dot, { left: 16, top: 58 }]} />
      <View style={[styles.dot, styles.dotSmall, { left: 104, top: 56 }]} />

      <CategoryObject id={category.id} deep={deep} bright={bright} />
    </View>
  );
}

function Sparkle({ left, top, size }: { left: number; top: number; size: number }) {
  return (
    <View style={[styles.sparkle, { left, top, width: size, height: size, borderRadius: size / 3 }]} />
  );
}

function Heart({
  color,
  size,
  left,
  top,
  opacity = 1,
}: {
  color: string;
  size: number;
  left: number;
  top: number;
  opacity?: number;
}) {
  const lobe = size * 0.58;
  return (
    <View style={{ position: 'absolute', left, top, width: size, height: size, opacity }}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: lobe,
          height: lobe,
          borderRadius: lobe / 2,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: lobe,
          height: lobe,
          borderRadius: lobe / 2,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: size * 0.16,
          top: size * 0.24,
          width: size * 0.68,
          height: size * 0.68,
          borderBottomRightRadius: size * 0.16,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View style={styles.heartShine} />
    </View>
  );
}

function CategoryObject({ id, deep, bright }: { id: string; deep: string; bright: string }) {
  switch (id) {
    case 'nao-monogamico':
      return (
        <View style={styles.object}>
          <View style={[styles.loop, styles.loopLeft, { borderColor: '#ffffff' }]} />
          <View style={[styles.loop, styles.loopRight, { borderColor: bright }]} />
          <Heart color="#ffffff" size={30} left={41} top={30} />
          <View style={[styles.miniDot, { left: 26, top: 22, backgroundColor: bright }]} />
          <View style={[styles.miniDot, { left: 80, top: 62, backgroundColor: '#ffffff' }]} />
        </View>
      );
    case 'fas-de-esporte':
      return (
        <View style={styles.object}>
          <View style={[styles.ball, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.ballStripe, { backgroundColor: bright, transform: [{ rotate: '-24deg' }] }]} />
            <View style={[styles.ballStripe, styles.ballStripeLow, { backgroundColor: deep, transform: [{ rotate: '18deg' }] }]} />
            <View style={[styles.ballPatch, { backgroundColor: deep }]} />
            <View style={styles.ballShine} />
          </View>
          <View style={[styles.speedLine, { top: 34, width: 26 }]} />
          <View style={[styles.speedLine, { top: 48, width: 18 }]} />
          <View style={[styles.speedLine, { top: 62, width: 22 }]} />
        </View>
      );
    case 'amantes-de-comida':
      return (
        <View style={styles.object}>
          <View style={[styles.clocheKnob, { backgroundColor: bright }]} />
          <View style={[styles.cloche, { backgroundColor: '#ffffff' }]}>
            <View style={styles.clocheShine} />
            <View style={[styles.clocheBand, { backgroundColor: bright }]} />
          </View>
          <View style={[styles.plate, { backgroundColor: deep }]} />
          <View style={styles.steamOne} />
          <View style={styles.steamTwo} />
          <Heart color={bright} size={18} left={78} top={14} />
        </View>
      );
    case 'autocuidado':
      return (
        <View style={styles.object}>
          <View style={[styles.petal, styles.petalLeft, { backgroundColor: bright }]} />
          <View style={[styles.petal, styles.petalRight, { backgroundColor: bright }]} />
          <View style={[styles.petal, styles.petalCenter, { backgroundColor: '#ffffff' }]}>
            <View style={styles.petalShine} />
          </View>
          <View style={[styles.lotusBase, { backgroundColor: deep }]} />
          <View style={[styles.miniDot, { left: 54, top: 12, backgroundColor: '#ffffff' }]} />
        </View>
      );
    case 'novas-amizades':
      return (
        <View style={styles.object}>
          <View style={[styles.bubble, styles.bubbleBack, { backgroundColor: bright }]}>
            <View style={[styles.bubbleTail, { backgroundColor: bright }]} />
          </View>
          <View style={[styles.bubble, styles.bubbleFront, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.bubbleTail, styles.bubbleTailFront, { backgroundColor: '#ffffff' }]} />
            <View style={[styles.bubbleDot, { left: 12, backgroundColor: deep }]} />
            <View style={[styles.bubbleDot, { left: 24, backgroundColor: bright }]} />
            <View style={[styles.bubbleDot, { left: 36, backgroundColor: deep }]} />
          </View>
          <Heart color={bright} size={20} left={72} top={8} />
        </View>
      );
    case 'viciados-em-serie':
      return (
        <View style={styles.object}>
          <View style={[styles.antenna, styles.antennaLeft]} />
          <View style={[styles.antenna, styles.antennaRight]} />
          <View style={[styles.tv, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.tvScreen, { backgroundColor: deep }]}>
              <View style={[styles.playTriangle, { borderLeftColor: bright }]} />
              <View style={styles.tvShine} />
            </View>
            <View style={[styles.tvKnob, { top: 14, backgroundColor: bright }]} />
            <View style={[styles.tvKnob, { top: 30, backgroundColor: deep }]} />
          </View>
          <View style={[styles.tvFoot, { left: 38 }]} />
          <View style={[styles.tvFoot, { left: 66 }]} />
        </View>
      );
    case 'gamers':
      return (
        <View style={styles.object}>
          <View style={[styles.controller, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.controllerGrip, styles.gripLeft, { backgroundColor: '#ffffff' }]} />
            <View style={[styles.controllerGrip, styles.gripRight, { backgroundColor: '#ffffff' }]} />
            <View style={[styles.dpadV, { backgroundColor: deep }]} />
            <View style={[styles.dpadH, { backgroundColor: deep }]} />
            <View style={[styles.padButton, { right: 14, top: 12, backgroundColor: bright }]} />
            <View style={[styles.padButton, { right: 26, top: 24, backgroundColor: '#fb7185' }]} />
            <View style={[styles.padButton, { right: 8, top: 26, backgroundColor: '#38bdf8' }]} />
            <View style={styles.controllerShine} />
          </View>
          <Sparkle left={88} top={12} size={10} />
        </View>
      );
    case 'relacionamento-serio':
      return (
        <View style={styles.object}>
          <Heart color={bright} size={74} left={19} top={12} opacity={0.55} />
          <Heart color="#ffffff" size={66} left={23} top={16} />
          <Text style={[styles.vLetter, { color: deep }]}>V</Text>
          <View style={[styles.miniDot, { left: 20, top: 18, backgroundColor: '#ffffff' }]} />
        </View>
      );
    case 'compromisso-serio':
      return (
        <View style={styles.object}>
          <View style={[styles.gem, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.gemFacet, { backgroundColor: bright }]} />
            <View style={styles.gemShine} />
          </View>
          <View style={[styles.ringBand, { borderColor: bright }]} />
          <Sparkle left={84} top={10} size={11} />
          <Sparkle left={18} top={30} size={7} />
        </View>
      );
    case 'planos-pra-hoje':
      return (
        <View style={styles.object}>
          <View style={[styles.sun, { backgroundColor: bright }]}>
            <View style={styles.sunShine} />
          </View>
          {Array.from({ length: 8 }).map((_, index) => (
            <View
              key={index}
              style={[
                styles.sunRay,
                { transform: [{ rotate: `${index * 45}deg` }, { translateY: -38 }] },
              ]}
            />
          ))}
          <View style={[styles.clockBadge, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.clockHandV, { backgroundColor: deep }]} />
            <View style={[styles.clockHandH, { backgroundColor: deep }]} />
          </View>
        </View>
      );
    case 'algo-casual':
      return (
        <View style={styles.object}>
          <View style={[styles.candyStick, { backgroundColor: '#ffffff' }]} />
          <Heart color={bright} size={62} left={25} top={8} />
          <View style={styles.candySwirl} />
          <View style={[styles.miniDot, { left: 84, top: 20, backgroundColor: '#ffffff' }]} />
          <View style={[styles.miniDot, { left: 18, top: 58, backgroundColor: bright }]} />
        </View>
      );
    case 'perfil-verificado':
      return (
        <View style={styles.object}>
          <View style={[styles.shield, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.shieldInner, { backgroundColor: bright }]} />
            <Text style={styles.checkMark}>✓</Text>
            <View style={styles.shieldShine} />
          </View>
          <Sparkle left={86} top={14} size={10} />
          <Sparkle left={14} top={44} size={7} />
        </View>
      );
    case 'perto-de-mim':
      return (
        <View style={styles.object}>
          <View style={[styles.mapRing, styles.mapRingOuter, { borderColor: bright }]} />
          <View style={[styles.mapRing, styles.mapRingInner, { borderColor: '#ffffff' }]} />
          <View style={[styles.pin, { backgroundColor: bright }]}>
            <View style={styles.pinHole} />
            <View style={styles.pinShine} />
          </View>
          <View style={[styles.pinPoint, { borderTopColor: bright }]} />
        </View>
      );
    case 'praia-e-natureza':
      return (
        <View style={styles.object}>
          <View style={[styles.beachSun, { backgroundColor: '#facc15' }]} />
          <View style={[styles.umbrella, { backgroundColor: bright }]}>
            <View style={[styles.umbrellaStripe, { backgroundColor: '#ffffff' }]} />
          </View>
          <View style={styles.umbrellaPole} />
          <View style={[styles.wave, styles.waveBack, { backgroundColor: bright }]} />
          <View style={[styles.wave, styles.waveFront, { backgroundColor: '#ffffff' }]} />
        </View>
      );
    case 'arte-e-cultura':
      return (
        <View style={styles.object}>
          <View style={[styles.palette, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.paintDot, { left: 14, top: 12, backgroundColor: '#fb7185' }]} />
            <View style={[styles.paintDot, { left: 34, top: 8, backgroundColor: '#facc15' }]} />
            <View style={[styles.paintDot, { left: 52, top: 18, backgroundColor: bright }]} />
            <View style={[styles.paintDot, { left: 18, top: 34, backgroundColor: '#38bdf8' }]} />
            <View style={styles.paletteHole} />
            <View style={styles.paletteShine} />
          </View>
          <View style={[styles.brush, { backgroundColor: deep }]}>
            <View style={[styles.brushTip, { backgroundColor: bright }]} />
          </View>
        </View>
      );
    case 'tecnologia':
      return (
        <View style={styles.object}>
          <View style={[styles.codeWindow, { backgroundColor: '#ffffff' }]}>
            <View style={[styles.codeBar, { backgroundColor: deep }]}>
              <View style={[styles.codeDot, { left: 8, backgroundColor: '#fb7185' }]} />
              <View style={[styles.codeDot, { left: 20, backgroundColor: '#facc15' }]} />
              <View style={[styles.codeDot, { left: 32, backgroundColor: bright }]} />
            </View>
            <Text style={[styles.codeText, { color: deep }]}>{'</>'}</Text>
            <View style={[styles.codeLine, { top: 62, width: 34, backgroundColor: bright }]} />
            <View style={[styles.codeLine, { top: 72, width: 24, backgroundColor: deep }]} />
          </View>
          <Sparkle left={90} top={12} size={9} />
        </View>
      );
    case 'viagens':
      return (
        <View style={styles.object}>
          <View style={[styles.globe, { backgroundColor: bright }]}>
            <View style={styles.globeMeridian} />
            <View style={styles.globeParallel} />
            <View style={[styles.continent, { left: 12, top: 16 }]} />
            <View style={[styles.continent, styles.continentSmall, { left: 34, top: 36 }]} />
            <View style={styles.globeShine} />
          </View>
          <View style={styles.planeTrail} />
          <Text style={styles.plane}>✈</Text>
        </View>
      );
    case 'musica':
      return (
        <View style={styles.object}>
          <View style={[styles.vinyl, { backgroundColor: '#111827' }]}>
            <View style={styles.vinylGroove} />
            <View style={[styles.vinylLabel, { backgroundColor: bright }]} />
            <View style={styles.vinylShine} />
          </View>
          <Text style={[styles.musicNote, { color: '#ffffff' }]}>♪</Text>
          <Text style={[styles.musicNoteSmall, { color: bright }]}>♫</Text>
        </View>
      );
    default:
      return (
        <View style={styles.object}>
          <Heart color="#ffffff" size={62} left={25} top={16} />
        </View>
      );
  }
}

const styles = StyleSheet.create({
  stage: {
    width: 112,
    height: 104,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    opacity: 0.34,
    top: 0,
  },
  ringOuter: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    top: -2,
  },
  ringInner: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    top: 9,
  },
  pedestalShadow: {
    position: 'absolute',
    bottom: 2,
    width: 76,
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  pedestal: {
    position: 'absolute',
    bottom: 8,
    width: 70,
    height: 12,
    borderRadius: 999,
    opacity: 0.9,
  },
  pedestalShine: {
    position: 'absolute',
    bottom: 15,
    left: 34,
    width: 26,
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  sparkle: {
    position: 'absolute',
    backgroundColor: '#ffffff',
    transform: [{ rotate: '45deg' }],
    opacity: 0.95,
  },
  dot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  dotSmall: { width: 4, height: 4, borderRadius: 2 },
  miniDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  object: { width: 112, height: 96, position: 'relative' },
  heartShine: {
    position: 'absolute',
    left: '18%',
    top: '10%',
    width: '22%',
    height: '12%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.55)',
    transform: [{ rotate: '-24deg' }],
  },
  loop: {
    position: 'absolute',
    top: 24,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 11,
  },
  loopLeft: { left: 12, transform: [{ rotate: '-18deg' }] },
  loopRight: { right: 12, transform: [{ rotate: '18deg' }] },
  ball: {
    position: 'absolute',
    left: 28,
    top: 10,
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
  },
  ballStripe: { position: 'absolute', left: -8, top: 20, width: 84, height: 11, borderRadius: 999 },
  ballStripeLow: { top: 44 },
  ballPatch: {
    position: 'absolute',
    left: 24,
    top: 24,
    width: 20,
    height: 20,
    borderRadius: 6,
    transform: [{ rotate: '45deg' }],
  },
  ballShine: {
    position: 'absolute',
    left: 12,
    top: 8,
    width: 20,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.8)',
    transform: [{ rotate: '-24deg' }],
  },
  speedLine: {
    position: 'absolute',
    left: 2,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  clocheKnob: {
    position: 'absolute',
    left: 49,
    top: 14,
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  cloche: {
    position: 'absolute',
    left: 18,
    top: 28,
    width: 76,
    height: 42,
    borderTopLeftRadius: 42,
    borderTopRightRadius: 42,
    overflow: 'hidden',
  },
  clocheShine: {
    position: 'absolute',
    left: 14,
    top: 8,
    width: 24,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-20deg' }],
  },
  clocheBand: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 8 },
  plate: {
    position: 'absolute',
    left: 10,
    top: 72,
    width: 92,
    height: 10,
    borderRadius: 999,
  },
  steamOne: {
    position: 'absolute',
    left: 42,
    top: 0,
    width: 5,
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.8)',
    transform: [{ rotate: '12deg' }],
  },
  steamTwo: {
    position: 'absolute',
    left: 62,
    top: 2,
    width: 5,
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.65)',
    transform: [{ rotate: '-12deg' }],
  },
  petal: {
    position: 'absolute',
    width: 34,
    height: 56,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  petalLeft: { left: 18, top: 30, transform: [{ rotate: '-38deg' }], opacity: 0.9 },
  petalRight: { right: 18, top: 30, transform: [{ rotate: '38deg' }], opacity: 0.9 },
  petalCenter: { left: 39, top: 14, overflow: 'hidden' },
  petalShine: {
    position: 'absolute',
    left: 7,
    top: 10,
    width: 8,
    height: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  lotusBase: {
    position: 'absolute',
    left: 24,
    top: 68,
    width: 64,
    height: 16,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  bubble: { position: 'absolute', borderRadius: 18 },
  bubbleBack: { right: 10, top: 14, width: 52, height: 40, opacity: 0.92 },
  bubbleFront: { left: 12, top: 34, width: 60, height: 44 },
  bubbleTail: {
    position: 'absolute',
    right: 10,
    bottom: -7,
    width: 16,
    height: 16,
    transform: [{ rotate: '45deg' }],
    borderBottomRightRadius: 5,
  },
  bubbleTailFront: { right: undefined, left: 12 },
  bubbleDot: { position: 'absolute', top: 17, width: 9, height: 9, borderRadius: 5 },
  antenna: {
    position: 'absolute',
    top: 2,
    width: 4,
    height: 30,
    borderRadius: 999,
    backgroundColor: '#ffffff',
  },
  antennaLeft: { left: 38, transform: [{ rotate: '-28deg' }] },
  antennaRight: { right: 38, transform: [{ rotate: '28deg' }] },
  tv: {
    position: 'absolute',
    left: 14,
    top: 24,
    width: 84,
    height: 58,
    borderRadius: 14,
  },
  tvScreen: {
    position: 'absolute',
    left: 8,
    top: 8,
    width: 54,
    height: 42,
    borderRadius: 9,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playTriangle: {
    width: 0,
    height: 0,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderLeftWidth: 16,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    marginLeft: 4,
  },
  tvShine: {
    position: 'absolute',
    left: 6,
    top: 5,
    width: 22,
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.45)',
    transform: [{ rotate: '-18deg' }],
  },
  tvKnob: { position: 'absolute', right: 8, width: 9, height: 9, borderRadius: 5 },
  tvFoot: {
    position: 'absolute',
    top: 84,
    width: 5,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    transform: [{ rotate: '14deg' }],
  },
  controller: {
    position: 'absolute',
    left: 16,
    top: 26,
    width: 80,
    height: 46,
    borderRadius: 23,
  },
  controllerGrip: {
    position: 'absolute',
    bottom: -12,
    width: 30,
    height: 34,
    borderRadius: 15,
  },
  gripLeft: { left: -4, transform: [{ rotate: '24deg' }] },
  gripRight: { right: -4, transform: [{ rotate: '-24deg' }] },
  dpadV: { position: 'absolute', left: 20, top: 10, width: 9, height: 27, borderRadius: 3 },
  dpadH: { position: 'absolute', left: 11, top: 19, width: 27, height: 9, borderRadius: 3 },
  padButton: { position: 'absolute', width: 11, height: 11, borderRadius: 6 },
  controllerShine: {
    position: 'absolute',
    left: 18,
    top: 6,
    width: 28,
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  vLetter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 34,
    textAlign: 'center',
    fontSize: 34,
    fontWeight: '900',
  },
  gem: {
    position: 'absolute',
    left: 36,
    top: 6,
    width: 40,
    height: 40,
    borderRadius: 9,
    transform: [{ rotate: '45deg' }],
    overflow: 'hidden',
  },
  gemFacet: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 20,
    height: 40,
    opacity: 0.75,
  },
  gemShine: {
    position: 'absolute',
    left: 7,
    top: 6,
    width: 12,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  ringBand: {
    position: 'absolute',
    left: 28,
    top: 34,
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 10,
  },
  sun: {
    position: 'absolute',
    left: 31,
    top: 14,
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
  },
  sunShine: {
    position: 'absolute',
    left: 9,
    top: 7,
    width: 16,
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-24deg' }],
  },
  sunRay: {
    position: 'absolute',
    left: 54,
    top: 37,
    width: 5,
    height: 13,
    borderRadius: 999,
    backgroundColor: '#ffffff',
  },
  clockBadge: {
    position: 'absolute',
    right: 12,
    bottom: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  clockHandV: { position: 'absolute', left: 15, top: 7, width: 4, height: 12, borderRadius: 999 },
  clockHandH: { position: 'absolute', left: 15, top: 15, width: 10, height: 4, borderRadius: 999 },
  candyStick: {
    position: 'absolute',
    left: 53,
    top: 56,
    width: 7,
    height: 36,
    borderRadius: 999,
    transform: [{ rotate: '8deg' }],
  },
  candySwirl: {
    position: 'absolute',
    left: 42,
    top: 24,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  shield: {
    position: 'absolute',
    left: 27,
    top: 8,
    width: 58,
    height: 70,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldInner: {
    position: 'absolute',
    left: 7,
    right: 7,
    top: 7,
    bottom: 7,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  checkMark: { color: '#ffffff', fontSize: 40, fontWeight: '900', marginTop: -4 },
  shieldShine: {
    position: 'absolute',
    left: 10,
    top: 8,
    width: 16,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.7)',
    transform: [{ rotate: '-24deg' }],
  },
  mapRing: { position: 'absolute', borderWidth: 3 },
  mapRingOuter: { left: 16, top: 42, width: 80, height: 34, borderRadius: 999, opacity: 0.75 },
  mapRingInner: { left: 30, top: 50, width: 52, height: 22, borderRadius: 999, opacity: 0.9 },
  pin: {
    position: 'absolute',
    left: 33,
    top: 8,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pinHole: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#ffffff' },
  pinShine: {
    position: 'absolute',
    left: 8,
    top: 6,
    width: 14,
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-24deg' }],
  },
  pinPoint: {
    position: 'absolute',
    left: 47,
    top: 46,
    width: 18,
    height: 18,
    backgroundColor: 'transparent',
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderTopWidth: 16,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#ffffff',
    opacity: 0.9,
  },
  beachSun: {
    position: 'absolute',
    right: 12,
    top: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  umbrella: {
    position: 'absolute',
    left: 16,
    top: 22,
    width: 66,
    height: 34,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    overflow: 'hidden',
  },
  umbrellaStripe: {
    position: 'absolute',
    left: 24,
    top: 0,
    width: 18,
    height: 36,
    opacity: 0.9,
  },
  umbrellaPole: {
    position: 'absolute',
    left: 47,
    top: 52,
    width: 5,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    transform: [{ rotate: '8deg' }],
  },
  wave: { position: 'absolute', left: 10, width: 92, height: 22, borderRadius: 999 },
  waveBack: { top: 66, opacity: 0.75 },
  waveFront: { top: 76, left: 20, width: 76, opacity: 0.95 },
  palette: {
    position: 'absolute',
    left: 14,
    top: 18,
    width: 72,
    height: 58,
    borderRadius: 30,
    overflow: 'hidden',
  },
  paintDot: { position: 'absolute', width: 15, height: 15, borderRadius: 8 },
  paletteHole: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.16)',
  },
  paletteShine: {
    position: 'absolute',
    left: 10,
    top: 6,
    width: 24,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.65)',
    transform: [{ rotate: '-18deg' }],
  },
  brush: {
    position: 'absolute',
    right: 12,
    top: 22,
    width: 9,
    height: 58,
    borderRadius: 999,
    transform: [{ rotate: '28deg' }],
  },
  brushTip: {
    position: 'absolute',
    left: -3,
    bottom: -8,
    width: 15,
    height: 18,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  codeWindow: {
    position: 'absolute',
    left: 16,
    top: 14,
    width: 80,
    height: 66,
    borderRadius: 13,
    overflow: 'hidden',
  },
  codeBar: { position: 'absolute', left: 0, right: 0, top: 0, height: 18 },
  codeDot: { position: 'absolute', top: 5, width: 8, height: 8, borderRadius: 4 },
  codeText: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 22,
    textAlign: 'center',
    fontSize: 27,
    fontWeight: '900',
  },
  codeLine: { position: 'absolute', left: 23, height: 5, borderRadius: 999 },
  globe: {
    position: 'absolute',
    left: 20,
    top: 16,
    width: 66,
    height: 66,
    borderRadius: 33,
    overflow: 'hidden',
  },
  globeMeridian: {
    position: 'absolute',
    left: 20,
    top: 0,
    width: 26,
    height: 66,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  globeParallel: {
    position: 'absolute',
    left: 0,
    top: 24,
    width: 66,
    height: 18,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  continent: {
    position: 'absolute',
    width: 18,
    height: 13,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    transform: [{ rotate: '-18deg' }],
  },
  continentSmall: { width: 13, height: 10 },
  globeShine: {
    position: 'absolute',
    left: 10,
    top: 8,
    width: 18,
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-24deg' }],
  },
  planeTrail: {
    position: 'absolute',
    right: 24,
    top: 34,
    width: 34,
    height: 20,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: 'rgba(255,255,255,0.8)',
    borderTopRightRadius: 20,
    transform: [{ rotate: '-18deg' }],
  },
  plane: {
    position: 'absolute',
    right: 4,
    top: 4,
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '900',
    transform: [{ rotate: '18deg' }],
  },
  vinyl: {
    position: 'absolute',
    left: 18,
    top: 14,
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vinylGroove: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  vinylLabel: { width: 26, height: 26, borderRadius: 13 },
  vinylShine: {
    position: 'absolute',
    left: 10,
    top: 8,
    width: 22,
    height: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.5)',
    transform: [{ rotate: '-28deg' }],
  },
  musicNote: { position: 'absolute', right: 10, top: 2, fontSize: 42, fontWeight: '900' },
  musicNoteSmall: { position: 'absolute', right: 28, top: 42, fontSize: 26, fontWeight: '900' },
});
