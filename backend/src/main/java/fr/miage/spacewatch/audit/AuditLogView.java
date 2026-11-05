package fr.miage.spacewatch.audit;

import java.time.Instant;

// Ce que reçoit le front (interface AuditEntry dans models.ts) : pas le payload, interne.
public record AuditLogView(String eventType, Long userId, Instant occurredAt, Instant processedAt) {

    public static AuditLogView from(AuditLogEntity log) {
        return new AuditLogView(log.getEventType(), log.getUserId(), log.getOccurredAt(), log.getProcessedAt());
    }
}
