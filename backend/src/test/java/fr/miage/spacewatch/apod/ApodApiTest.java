package fr.miage.spacewatch.apod;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Tests HTTP de GET /apod avec MockMvc (comme UserApiTest).
// On ne teste ici que les cas refusés AVANT l'appel à la NASA, donc aucun vrai appel réseau.
// Les cas qui appellent la NASA (image, vidéo, panne) sont dans ApodServiceTest.
@SpringBootTest
@AutoConfigureMockMvc
class ApodApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void getApod_withFutureDate_returns400() throws Exception {
        String tomorrow = LocalDate.now().plusDays(1).toString();   // format YYYY-MM-DD

        // Le message vient de notre InvalidApodDateException : ça prouve aussi que
        // Spring a bien converti "YYYY-MM-DD" en LocalDate
        mockMvc.perform(get("/apod").param("date", tomorrow))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("futur")));
    }

    @Test
    void getApod_beforeFirstApod_returns400() throws Exception {
        mockMvc.perform(get("/apod").param("date", "1995-06-15"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("16/06/1995")));
    }

    @Test
    void getApod_withInvalidDateFormat_returns400() throws Exception {
        mockMvc.perform(get("/apod").param("date", "pas-une-date"))
                .andExpect(status().isBadRequest());
    }
}
