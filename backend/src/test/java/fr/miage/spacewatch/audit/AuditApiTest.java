package fr.miage.spacewatch.audit;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// SCRUM-34 : test HTTP de GET /audit (comme AsteroidControllerTest), AuditService mocké.
@WebMvcTest(AuditController.class)
class AuditApiTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuditService auditService;

    @Test
    void findAll_renvoieLesEntreesDuService() throws Exception {
        AuditLogView entry = new AuditLogView("USER_CREATED", 1L,
                Instant.parse("2026-11-05T10:00:00Z"), Instant.parse("2026-11-05T10:00:02Z"));
        when(auditService.findAll()).thenReturn(List.of(entry));

        mockMvc.perform(get("/audit"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].eventType").value("USER_CREATED"))
                .andExpect(jsonPath("$[0].userId").value(1));
    }
}
