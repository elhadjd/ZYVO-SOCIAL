import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Bookmark,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Music2,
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
  imageUri?: string | null;
  authHeaders?: Record<string, string>;
}

export function PlatformMockup({
  platform,
  brandName,
  handle,
  caption,
  cta,
  imageUri,
  authHeaders,
}: PlatformMockupProps) {
  const { colors } = useTheme();
  const initial = (brandName || 'Z').charAt(0).toUpperCase();
  const imgSource = imageUri
    ? authHeaders
      ? { uri: imageUri, headers: authHeaders }
      : { uri: imageUri }
    : null;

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
            <Text style={[typography.micro, { color: colors.textMuted }]}>Sponsored · {brandName}</Text>
          </View>
          <MoreHorizontal size={18} color={colors.textSecondary} />
        </View>

        <View style={styles.igMediaBox}>
          {imgSource ? (
            <Image source={imgSource} style={styles.fillImage} resizeMode="cover" />
          ) : (
            <View style={[styles.placeholderMedia, { backgroundColor: colors.navy }]}>
              <Text style={{ color: '#FAF9F6', fontWeight: '600' }}>4:5 Visual Asset</Text>
            </View>
          )}
        </View>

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
          {cta ? (
            <View style={[styles.igCtaBar, { backgroundColor: colors.accentSoft }]}>
              <Text style={[typography.caption, { color: colors.accent, fontWeight: '600' }]}>{cta}</Text>
            </View>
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

        <View style={styles.fbMediaBox}>
          {imgSource ? (
            <Image source={imgSource} style={styles.fillImage} resizeMode="cover" />
          ) : (
            <View style={[styles.placeholderMedia, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={{ color: colors.textMuted }}>Post Visual</Text>
            </View>
          )}
        </View>

        {cta ? (
          <View style={[styles.fbCtaStrip, { backgroundColor: colors.surfaceSubtle }]}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.micro, { color: colors.textMuted }]}>ZYVO COMMERCIAL</Text>
              <Text style={[typography.h3, { color: colors.textPrimary }]} numberOfLines={1}>
                {brandName}
              </Text>
            </View>
            <View style={styles.fbCtaBtn}>
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>{cta}</Text>
            </View>
          </View>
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

        <View style={styles.gbpMediaBox}>
          {imgSource ? (
            <Image source={imgSource} style={styles.fillImage} resizeMode="cover" />
          ) : (
            <View style={[styles.placeholderMedia, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={{ color: colors.textMuted }}>Business Photo</Text>
            </View>
          )}
        </View>

        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          <Text style={[typography.micro, { color: '#1A73E8' }]}>NOVIDADE LOCAL</Text>
          <Text style={[typography.body, { color: colors.textPrimary }]}>{caption}</Text>
          <View style={styles.gbpBtn}>
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600' }}>{cta || 'Saiba mais'}</Text>
          </View>
        </View>
      </View>
    );
  }

  // TikTok 9:16 Vertical Full-Bleed Preview
  return (
    <View style={styles.tiktokFrame}>
      {imgSource ? (
        <Image source={imgSource} style={styles.fillImage} resizeMode="cover" />
      ) : (
        <View style={[styles.fillImage, { backgroundColor: '#121216' }]} />
      )}

      <View style={styles.tiktokOverlay} />

      <View style={styles.tiktokTopPill}>
        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Para Ti · TikTok 9:16</Text>
      </View>

      <View style={styles.tiktokRightRail}>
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

      <View style={styles.tiktokBottom}>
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
