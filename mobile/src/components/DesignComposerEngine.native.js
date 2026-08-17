// Native engine — RN has no offscreen <canvas>, so this composes the same layout with
// plain Views/Image/Text (positioned off-screen, never visible to the user) and
// rasterizes it via react-native-view-shot, one variation at a time.
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { View, Image, Text } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { getBoardDimensions, getMainPhotoArea, isLightColor, FONT_SIZE_FRACTIONS } from '../utils/designComposer';

const CAPTURE_WIDTH = 800;
const IMAGE_SETTLE_MS = 700; // best-effort wait for Image sources to fetch+decode before capture

const DesignComposerEngine = forwardRef((_props, ref) => {
  const viewRef = useRef(null);
  const [spec, setSpec] = useState(null);
  const [size, setSize] = useState({ width: CAPTURE_WIDTH, height: CAPTURE_WIDTH });

  useImperativeHandle(ref, () => ({
    generateAll: async (designRequest, variationSpecs) => {
      const { widthFt, heightFt } = getBoardDimensions(designRequest.place?.flexieType, designRequest.place?.specs);
      const width = CAPTURE_WIDTH;
      const height = Math.max(200, Math.round(width / (widthFt / heightFt)));
      setSize({ width, height });

      const out = [];
      for (const s of variationSpecs) {
        setSpec(s);
        await new Promise((r) => setTimeout(r, IMAGE_SETTLE_MS));
        const uri = await captureRef(viewRef, { format: 'jpg', quality: 0.9, width, height });
        out.push({ ...s, uri, widthPx: width, heightPx: height });
      }
      setSpec(null);
      return out;
    },
  }));

  const mainArea = getMainPhotoArea(spec?.layout);
  const fontFrac = FONT_SIZE_FRACTIONS[spec?.layout?.fontSize] || FONT_SIZE_FRACTIONS.medium;
  const textColor = spec ? (isLightColor(spec.bgColor) ? '#111' : '#fff') : '#000';

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -9999, top: 0, width: size.width, height: size.height }}>
      <View ref={viewRef} collapsable={false} style={{ width: size.width, height: size.height, backgroundColor: spec?.bgColor || '#fff', overflow: 'hidden' }}>
        {!!spec?.mainPhotoUrl && (
          <Image
            source={{ uri: spec.mainPhotoUrl }}
            style={{ position: 'absolute', left: mainArea.x * size.width, top: mainArea.y * size.height, width: mainArea.w * size.width, height: mainArea.h * size.height, borderRadius: 8 }}
            resizeMode="cover"
          />
        )}
        {!!spec?.subPhotoUrl && (
          <Image
            source={{ uri: spec.subPhotoUrl }}
            style={{ position: 'absolute', left: size.width * 0.7, top: (mainArea.y + mainArea.h) * size.height - size.height * 0.14, width: size.width * 0.22, height: size.height * 0.14, borderRadius: 6, borderWidth: 3, borderColor: '#fff' }}
            resizeMode="cover"
          />
        )}
        {!!spec?.logoUrl && (
          <View style={{ position: 'absolute', left: size.width * 0.04, top: size.height * 0.04, width: size.width * 0.14, height: size.height * 0.14, backgroundColor: '#fff', borderRadius: 6, padding: 4 }}>
            <Image source={{ uri: spec.logoUrl }} style={{ width: '100%', height: '100%', borderRadius: 4 }} resizeMode="contain" />
          </View>
        )}
        {!!spec && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: (mainArea.y + mainArea.h) * size.height + size.height * 0.06, bottom: 0, alignItems: 'center', paddingHorizontal: size.width * 0.05 }}>
            <Text style={{ color: textColor, fontWeight: '800', fontSize: size.height * fontFrac, textAlign: 'center' }} numberOfLines={2}>{spec.mainContent}</Text>
            {!!spec.subContent && (
              <Text style={{ color: textColor, fontSize: size.height * fontFrac * 0.55, textAlign: 'center', marginTop: size.height * 0.02 }} numberOfLines={2}>{spec.subContent}</Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
});

export default DesignComposerEngine;
