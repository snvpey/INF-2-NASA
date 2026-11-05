package fr.miage.spacewatch.audit;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// SCRUM-33/34 : trace d'un événement traité par un consumer JMS. Pas de relation vers UserEntity
// (juste un userId) : l'audit doit survivre même si l'utilisateur est supprimé ensuite.
@Entity
@Table(name = "audit_log")
public class AuditLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_type", nullable = false)
    private String eventType;

    @Column(nullable = false, length = 2000)
    private String payload;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(name = "processed_at", nullable = false)
    private Instant processedAt;

    protected AuditLogEntity() {}

    public AuditLogEntity(String eventType, String payload, Long userId, Instant occurredAt, Instant processedAt) {
        this.eventType = eventType;
        this.payload = payload;
        this.userId = userId;
        this.occurredAt = occurredAt;
        this.processedAt = processedAt;
    }

    public Long getId() { return id; }
    public String getEventType() { return eventType; }
    public String getPayload() { return payload; }
    public Long getUserId() { return userId; }
    public Instant getOccurredAt() { return occurredAt; }
    public Instant getProcessedAt() { return processedAt; }
}
