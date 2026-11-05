package fr.miage.spacewatch.audit;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public List<AuditLogView> findAll() {
        return auditLogRepository.findAllByOrderByOccurredAtDesc().stream()
                .map(AuditLogView::from)
                .toList();
    }
}
