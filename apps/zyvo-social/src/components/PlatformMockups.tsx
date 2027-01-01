import React, { useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bookmark,
  Film,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Play,
  Send,
  Share2,
  Star,
  ThumbsUp,
} from 'lucide-react-native';
import type { SocialPlatform } from '@zyvo/social-contracts';
import { radius, shadows, spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

export interface PlatformMockupProps {
  platform: SocialPlatform;
  brandName: string;
  handle: string;
  caption: string;
  cta?: string | null;
  ctaActionType?: string | null;
  language?: 'pt' | 'en' | 'fr' | 'es';
  imageUri?: string | null;
  mediaType?: 'image' | 'video';
  videoUri?: string | null;
  durationSeconds?: number | null;
  onPlayVideo?: () => void;
  authHeaders?: Record<string, string>;
}

function formatDuration(sec?: number | null): string | null {
  if (!sec || sec <= 0) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function extractHttpUrl(value?: string | null): string | null {
  const raw = (value ?? '').trim();
  if (!raw) return null;
  const match = raw.match(/https?:\/\/[^\s<>"')]+/i);
  if (!match) return null;
  return match[0].replace(/[.,;:!?]+$/, '');
}

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toUpperCase();
  } catch {
    return 'ZYVO';
  }
}

function resolveCtaButtonLabel(
  ctaUrl: string,
  actionType?: string | null,
  language: 'pt' | 'en' | 'fr' | 'es' = 'pt'
): string {
  const normalized = (actionType ?? '').toUpperCase();
  const isService = normalized === 'BOOK' || ctaUrl.includes('/services/');
  const isProduct = !isService && (normalized === 'SHOP' || normalized === 'ORDER' || ctaUrl.includes('/products/'));

  if (isService) {
    if (language === 'en') return 'Book now';
    if (language === 'fr') return 'Réserver maintenant';
    if (language === 'es') return 'Reservar ahora';
    return 'Agendar agora';
  }
  if (isProduct) {
    if (language === 'en') return 'Buy now';
    if (language === 'fr') return 'Acheter maintenant';
    if (language === 'es') return 'Comprar ahora';
    return 'Comprar agora';
  }
  if (language === 'en') return 'Learn more';
  if (language === 'fr') return 'En savoir plus';
  if (language === 'es') return 'Saber más';
  return 'Saber mais';
}

export function PlatformMockup({
  platform,
  brandName,
  handle,
  caption,
  cta,
  ctaActionType,
  language = 'pt',
  imageUri,
  mediaType = 'image',
  videoUri,
  durationSeconds,
  onPlayVideo,
  authHeaders,
}: PlatformMockupProps) {
  const { colors } = useTheme();
  const [posterError, setPosterError] = useState(false);
  const initial = (brandName || 'Z').charAt(0).toUpperCase();
  const isVideo = mediaType === 'video';
  const durationLabel = formatDuration(durationSeconds);
  const ctaUrl = extractHttpUrl(cta);
  const ctaButtonLabel = ctaUrl ? resolveCtaButtonLabel(ctaUrl, ctaActionType, language) : '';
  const openCta = () => {
    if (ctaUrl) {
      void Linking.openURL(ctaUrl).catch(() => {});
    }
  };
  const imgSource = imageUri
    ? authHeaders
      ? { uri: imageUri, headers: authHeaders }
      : { uri: imageUri }
    : null;

  const renderMedia = (placeholderLabel: string, darkBg = true) => {
    if (isVideo) {
      if (Platform.OS === 'web' && videoUri) {
        return React.createElement('video', {
          src: videoUri,
          poster: imageUri || undefined,
          controls: true,
          playsInline: true,
          style: {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            backgroundColor: '#09090F',
          },
        });
      }

      return (
        <Pressable
          onPress={onPlayVideo}
          disabled={!onPlayVideo}
          style={[styles.fillImage, { backgroundColor: '#0D0C18', justifyContent: 'center', alignItems: 'center' }]}
        >
          {imgSource && !posterError ? (
            <Image
              source={imgSource}
              style={styles.fillImage}
              resizeMode="cover"
              onError={() => setPosterError(true)}
            />
          ) : (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Film size={32} color="rgba(255,255,255,0.65)" />
            </View>
          )}
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: 'rgba(9, 9, 15, 0.34)',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: 'rgba(15, 13, 28, 0.78)',
                borderWidth: 1.5,
                borderColor: 'rgba(255,255,255,0.35)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Play size={26} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 3 }} />
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(9, 9, 15, 0.72)',
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              <Film size={12} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                {durationLabel ? `VÍDEO · ${durationLabel}` : 'VER VÍDEO'}
              </Text>
            </View>
          </View>
        </Pressable>
      );
    }

    if (imgSource) {
      return <Image source={imgSource} style={styles.fillImage} resizeMode="cover" />;
    }

    return (
      <View style={[styles.placeholderMedia, { backgroundColor: darkBg ? colors.navy : colors.surfaceSubtle }]}>
        <Text style={{ color: darkBg ? '#FAF9F6' : colors.textMuted, fontWeight: '600' }}>{placeholderLabel}</Text>
      </View>
    );
  };

  if (platform === 'instagram_professional') {
    return (
      <View style={[styles.frame, { backgroundColor: colors.surface }]}>
        <View style={styles.igHeader}>
          <View style={styles.igAvatarRing}>
            <View style={styles.igAvatar}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.igHandle, { color: colors.textPrimary }]}>{handle.replace(/^@/, '')}</Text>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {isVideo ? `Reels · ${brandName}` : `Sponsored · ${brandName}`}
            </Text>
          </View>
          <MoreHorizontal size={18} color={colors.textSecondary} />
        </View>

        <View style={styles.igMediaBox}>{renderMedia('4:5 Visual Asset', true)}</View>

        <View style={styles.igActions}>
          <View style={styles.rowGap}>
            <Heart size={21} color={colors.textPrimary} />
            <MessageCircle size={21} color={colors.textPrimary} />
            <Send size={20} color={colors.textPrimary} />
          </View>
          <Bookmark size={21} color={colors.textPrimary} />
        </View>

        <View style={styles.igCaptionBox}>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            <Text style={{ fontWeight: '700' }}>{handle.replace(/^@/, '')} </Text>
            {caption}
          </Text>
          {ctaUrl ? (
            <Pressable onPress={openCta} style={[styles.igCtaBar, { backgroundColor: colors.accentSoft }]}>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '700' }]} numberOfLines={1}>
                {ctaButtonLabel} →
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  if (platform === 'facebook_page') {
    return (
      <View style={[styles.frame, { backgroundColor: colors.surface }]}>
        <View style={styles.fbHeader}>
          <View style={[styles.fbAvatar, { backgroundColor: '#1877F2' }]}>
            <Text style={styles.avatarLetter}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>{brandName}</Text>
            <View style={styles.rowGapSm}>
              <Text style={[typography.micro, { color: colors.textMuted }]}>Agora mesmo ·</Text>
              <Globe size={11} color={colors.textMuted} />
            </View>
          </View>
          <MoreHorizontal size={18} color={colors.textSecondary} />
        </View>

        <Text style={[typography.body, { color: colors.textPrimary, paddingHorizontal: spacing.md, paddingBottom: spacing.sm }]}>
          {caption}
        </Text>

        <View style={styles.fbMediaBox}>{renderMedia('Post Visual', false)}</View>

        {ctaUrl ? (
          <Pressable onPress={openCta} style={[styles.fbCtaStrip, { backgroundColor: colors.surfaceSubtle }]}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.micro, { color: colors.textMuted }]} numberOfLines={1}>
                {extractHost(ctaUrl)}
              </Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                {brandName}
              </Text>
            </View>
            <View style={styles.fbCtaBtn}>
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                {ctaButtonLabel}
              </Text>
            </View>
          </Pressable>
        ) : null}

        <View style={[styles.fbFooter, { borderTopColor: colors.border }]}>
          <View style={styles.rowGapSm}>
            <ThumbsUp size={15} color={colors.textSecondary} />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>Gostar</Text>
          </View>
          <View style={styles.rowGapSm}>
            <MessageCircle size={15} color={colors.textSecondary} />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>Comentar</Text>
          </View>
          <View style={styles.rowGapSm}>
            <Share2 size={15} color={colors.textSecondary} />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>Partilhar</Text>
          </View>
        </View>
      </View>
    );
  }

  if (platform === 'google_business_profile') {
    return (
      <View style={[styles.frame, { backgroundColor: colors.surface }]}>
        <View style={styles.gbpHeader}>
          <View style={[styles.gbpPin, { backgroundColor: '#E8F0FE' }]}>
            <MapPin size={18} color="#1A73E8" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>{brandName}</Text>
            <View style={styles.rowGapSm}>
              <Star size={12} color="#F59E0B" fill="#F59E0B" />
              <Text style={[typography.micro, { color: colors.textSecondary }]}>Google Maps · Perfil Verificado</Text>
            </View>
          </View>
        </View>

        <View style={styles.gbpMediaBox}>{renderMedia('Business Photo', false)}</View>

        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          <Text style={[typography.micro, { color: '#1A73E8' }]}>NOVIDADE LOCAL</Text>
          <Text style={[typography.body, { color: colors.textPrimary }]}>{caption}</Text>
          {ctaUrl ? (
            <Pressable onPress={openCta} style={styles.gbpBtn}>
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600' }}>
                {ctaButtonLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  // TikTok 9:16 Vertical Full-Bleed Preview
  return (
    <View style={styles.tiktokFrame}>
      {renderMedia('TikTok 9:16', true)}

      <View style={styles.tiktokOverlay} pointerEvents="none" />

      <View style={styles.tiktokTopPill} pointerEvents="none">
        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Para Ti · TikTok 9:16</Text>
      </View>

      <View style={styles.tiktokRightRail} pointerEvents="none">
        <View style={styles.tiktokAvatar}>
          <Text style={styles.avatarLetter}>{initial}</Text>
        </View>
        <View style={styles.tiktokActionItem}>
          <Heart size={24} color="#FFFFFF" />
          <Text style={styles.tiktokCount}>Preview</Text>
        </View>
        <View style={styles.tiktokActionItem}>
          <MessageCircle size={24} color="#FFFFFF" />
          <Text style={styles.tiktokCount}>0</Text>
        </View>
        <View style={styles.tiktokActionItem}>
          <Share2 size={22} color="#FFFFFF" />
          <Text style={styles.tiktokCount}>Share</Text>
        </View>
      </View>

      <View style={styles.tiktokBottom} pointerEvents="none">
        <Text style={styles.tiktokHandle}>{handle.startsWith('@') ? handle : `@${handle}`}</Text>
        <Text style={styles.tiktokCaption} numberOfLines={3}>
          {caption}
        </Text>
        <View style={styles.rowGapSm}>
          <Music2 size={13} color="#FFFFFF" />
          <Text style={styles.tiktokAudio}>Original Sound · {brandName}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  igHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
  },
  igAvatarRing: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#E1306C',
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  igAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    backgroundColor: '#121216',
    alignItems: 'center',
    justifyContent: 'center',
  },
  igHandle: { fontSize: 13.5, fontWeight: '700' },
  igMediaBox: { width: '100%', aspectRatio: 4 / 4.2, backgroundColor: '#121216' },
  igActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: 8,
  },
  igCaptionBox: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  igCtaBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  fbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
  },
  fbAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fbMediaBox: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#121216' },
  fbCtaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  fbCtaBtn: {
    backgroundColor: '#1877F2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  fbFooter: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  gbpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
  },
  gbpPin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gbpMediaBox: { width: '100%', aspectRatio: 16 / 10, backgroundColor: '#121216' },
  gbpBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#1A73E8',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: radius.full,
    marginTop: 4,
  },
  tiktokFrame: {
    width: '100%',
    height: 490,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: '#0A0A0D',
    position: 'relative',
    ...shadows.floating,
  },
  tiktokOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  tiktokTopPill: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  tiktokRightRail: {
    position: 'absolute',
    right: 12,
    bottom: 92,
    alignItems: 'center',
    gap: 16,
  },
  tiktokAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#5E48FF',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiktokActionItem: { alignItems: 'center', gap: 3 },
  tiktokCount: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  tiktokBottom: {
    position: 'absolute',
    left: 16,
    right: 74,
    bottom: 20,
    gap: 6,
  },
  tiktokHandle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  tiktokCaption: { color: '#F3F4F6', fontSize: 13.5, lineHeight: 19 },
  tiktokAudio: { color: '#E5E7EB', fontSize: 12 },
  avatarLetter: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  fillImage: { width: '100%', height: '100%' },
  placeholderMedia: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  rowGapSm: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
