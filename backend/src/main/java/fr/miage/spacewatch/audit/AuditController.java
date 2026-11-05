package fr.miage.spacewatch.audit;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// SCRUM-34 : journal des événements traités (utilisé par la page /audit du front, SCRUM-41)
@RestController
public class AuditController {

    private final AuditService auditService;

    public AuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping("/audit")
    public List<AuditLogView> findAll() {
        return auditService.findAll();
    }
}
