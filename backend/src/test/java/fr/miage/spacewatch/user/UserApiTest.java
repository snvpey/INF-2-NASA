package fr.miage.spacewatch.user;

import java.util.UUID;

import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import fr.miage.spacewatch.nasa.NasaApod;
import fr.miage.spacewatch.nasa.NasaClient;

import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class UserApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    // POST /users enrichit désormais l'événement USER_CREATED avec le titre APOD du jour (SCRUM-32) :
    // sans ce mock, chaque création d'utilisateur ferait un vrai appel réseau à la NASA.
    @MockitoBean
    private NasaClient nasaClient;

    @BeforeEach
    void mockNasa() {
        when(nasaClient.getApod(any())).thenReturn(new NasaApod(
                java.time.LocalDate.now(), "Nebuleuse", "...", "https://apod.nasa.gov/a.jpg", null, "image", null));
    }

    @Test
    void create_withValidBody_returns201() throws Exception {
        String email = uniqueEmail();
        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Alice", email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.name").value("Alice"))
                .andExpect(jsonPath("$.email").value(email));
    }

    @Test
    void create_withBlankName_returns400() throws Exception {
        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("", uniqueEmail())))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_withEmptyBody_returns400() throws Exception {
        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_withDuplicateEmail_returns409() throws Exception {
        String email = uniqueEmail();
        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Bob", email)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Bob bis", email)))
                .andExpect(status().isConflict());
    }

    @Test
    void findById_withUnknownId_returns404() throws Exception {
        mockMvc.perform(get("/users/{id}", 999_999L))
                .andExpect(status().isNotFound());
    }

    @Test
    void update_withValidBody_returns200() throws Exception {
        Long id = createUser("Carol", uniqueEmail());
        String newEmail = uniqueEmail();

        mockMvc.perform(put("/users/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Carol Updated", newEmail)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Carol Updated"))
                .andExpect(jsonPath("$.email").value(newEmail));
    }

    @Test
    void delete_thenGet_returns204ThenNotFound() throws Exception {
        Long id = createUser("Dave", uniqueEmail());

        mockMvc.perform(delete("/users/{id}", id))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/users/{id}", id))
                .andExpect(status().isNotFound());
    }

    private Long createUser(String name, String email) throws Exception {
        String response = mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(name, email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }

    private String json(String name, String email) throws Exception {
        return objectMapper.writeValueAsString(new UserRequest(name, email));
    }

    private String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}
