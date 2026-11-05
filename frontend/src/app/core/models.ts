// Modèles alignés sur les DTO du back (records Java -> JSON).
// Les dates arrivent en texte ISO : "2026-11-05" pour une LocalDate, "2026-11-05T10:42:07Z" pour un Instant.

/** UserView */
export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

/** UserRequest (création et modification) */
export interface UserRequest {
  name: string;
  email: string;
}

/** ApodView : mediaType vaut "image" ou "video" (url est alors un lien à mettre dans une iframe) */
export interface Apod {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdUrl: string | null;
  mediaType: 'image' | 'video' | string;
  copyright: string | null;
}

/** AsteroidSummaryView : liste, sans les passages */
export interface AsteroidSummary {
  id: string;
  name: string;
  nasaJplUrl: string;
  absoluteMagnitude: number;
  hazardous: boolean;
  diameterMinKm: number;
  diameterMaxKm: number;
}

/** CloseApproachView */
export interface CloseApproach {
  approachDate: string;
  missDistanceKm: number;
  missDistanceLunar: number;
  velocityKmh: number;
  orbitingBody: string;
}

/** AsteroidDetailView : l'astéroïde et tous ses passages, triés par date */
export interface AsteroidDetail extends AsteroidSummary {
  closeApproaches: CloseApproach[];
}

/** Favori APOD (SCRUM-27) */
export interface Favorite {
  id: number;
  apodDate: string;
  title: string;
  imageUrl: string;
  mediaType: string;
  savedAt: string;
}

/** Notification (SCRUM-28) */
export interface AppNotification {
  id: number;
  message: string;
  read: boolean;
  createdAt: string;
}

/** Ligne du journal d'audit (SCRUM-34) */
export interface AuditEntry {
  eventType: string;
  userId: number;
  occurredAt: string;
  processedAt: string;
}

/** ErrorResponse renvoyée par le GlobalExceptionHandler */
export interface ApiError {
  status: number;
  error: string;
  message: string;
  timestamp: string;
}
