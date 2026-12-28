import type { SupportedLanguage } from '@zyvo/social-contracts';

export function pickLang<T>(
  language: SupportedLanguage,
  map: { pt: T; en: T; fr?: T; es?: T }
): T {
  if (language === 'fr' && map.fr !== undefined) return map.fr;
  if (language === 'es' && map.es !== undefined) return map.es;
  if (language === 'pt') return map.pt;
  return map.en;
}

export function formatCreditsCompact(amount: number, currency: string, language: SupportedLanguage): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency.toUpperCase() === 'CREDITS') {
    const unit = pickLang(language, { pt: 'créditos', en: 'credits', fr: 'crédits', es: 'créditos' });
    const display = Number.isInteger(safe) ? String(safe) : safe.toFixed(1);
    return `${display} ${unit}`;
  }
  return `${currency} ${safe.toFixed(2)}`;
}

export interface SmartSchedulePreset {
  id: 'today_evening' | 'tomorrow_morning' | 'ai_best_time' | 'weekend';
  label: string;
  isoValue: string;
}

function toLocalIsoMinute(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

export function buildSmartSchedulePresets(language: SupportedLanguage, now = new Date()): SmartSchedulePreset[] {
  const todayEvening = new Date(now);
  todayEvening.setHours(18, 0, 0, 0);
  if (todayEvening.getTime() <= now.getTime() + 15 * 60 * 1000) {
    todayEvening.setDate(todayEvening.getDate() + 1);
  }

  const tomorrowMorning = new Date(now);
  tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
  tomorrowMorning.setHours(9, 30, 0, 0);

  const aiBest = new Date(now);
  aiBest.setDate(aiBest.getDate() + 1);
  aiBest.setHours(12, 30, 0, 0);

  const weekend = new Date(now);
  const daysUntilSat = (6 - weekend.getDay() + 7) % 7 || 7;
  weekend.setDate(weekend.getDate() + daysUntilSat);
  weekend.setHours(11, 0, 0, 0);

  return [
    {
      id: 'today_evening',
      label: pickLang(language, { pt: 'Hoje · 18:00', en: 'Today · 6:00 PM', fr: "Aujourd'hui · 18h", es: 'Hoy · 18:00' }),
      isoValue: toLocalIsoMinute(todayEvening),
    },
    {
      id: 'tomorrow_morning',
      label: pickLang(language, { pt: 'Amanhã · 09:30', en: 'Tomorrow · 9:30 AM', fr: 'Demain · 09h30', es: 'Mañana · 09:30' }),
      isoValue: toLocalIsoMinute(tomorrowMorning),
    },
    {
      id: 'ai_best_time',
      label: pickLang(language, { pt: '✦ Melhor horário IA', en: '✦ AI Best Time', fr: '✦ Meilleur horaire IA', es: '✦ Mejor horario IA' }),
      isoValue: toLocalIsoMinute(aiBest),
    },
    {
      id: 'weekend',
      label: pickLang(language, { pt: 'Sábado · 11:00', en: 'Saturday · 11:00 AM', fr: 'Samedi · 11h00', es: 'Sábado · 11:00' }),
      isoValue: toLocalIsoMinute(weekend),
    },
  ];
}

export function formatPublicationStatus(status: string, language: SupportedLanguage): string {
  switch (status) {
    case 'published':
      return pickLang(language, { pt: 'Publicado', en: 'Published', fr: 'Publié', es: 'Publicado' });
    case 'scheduled':
      return pickLang(language, { pt: 'Agendado', en: 'Scheduled', fr: 'Planifié', es: 'Programado' });
    case 'queued':
      return pickLang(language, { pt: 'Na fila', en: 'Queued', fr: 'En file', es: 'En cola' });
    case 'publishing':
      return pickLang(language, { pt: 'A publicar', en: 'Publishing', fr: 'Publication', es: 'Publicando' });
    case 'failed':
      return pickLang(language, { pt: 'Falhou', en: 'Failed', fr: 'Échoué', es: 'Falló' });
    case 'cancelled':
      return pickLang(language, { pt: 'Cancelado', en: 'Cancelled', fr: 'Annulé', es: 'Cancelado' });
    default:
      return status;
  }
}

export function formatWalletStatus(status: string, language: SupportedLanguage): string {
  switch (status.toLowerCase()) {
    case 'active':
      return pickLang(language, { pt: 'ATIVO', en: 'ACTIVE', fr: 'ACTIF', es: 'ACTIVO' });
    case 'suspended':
      return pickLang(language, { pt: 'SUSPENSO', en: 'SUSPENDED', fr: 'SUSPENDU', es: 'SUSPENDIDO' });
    default:
      return status.toUpperCase();
  }
}

export function formatToneLabel(tone: string, language: SupportedLanguage): string {
  switch (tone) {
    case 'professional':
      return pickLang(language, { pt: 'Profissional', en: 'Professional', fr: 'Professionnel', es: 'Profesional' });
    case 'friendly':
      return pickLang(language, { pt: 'Amigável', en: 'Friendly', fr: 'Amical', es: 'Amigable' });
    case 'bold':
      return pickLang(language, { pt: 'Ousado', en: 'Bold', fr: 'Audacieux', es: 'Audaz' });
    case 'luxury':
      return pickLang(language, { pt: 'Sofisticado', en: 'Luxury', fr: 'Luxe', es: 'Sofisticado' });
    case 'educational':
      return pickLang(language, { pt: 'Educativo', en: 'Educational', fr: 'Éducatif', es: 'Educativo' });
    case 'playful':
      return pickLang(language, { pt: 'Divertido', en: 'Playful', fr: 'Ludique', es: 'Divertido' });
    default:
      return tone;
  }
}
