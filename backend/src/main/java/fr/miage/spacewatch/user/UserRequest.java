package fr.miage.spacewatch.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record UserRequest(
        String name,
        @NotBlank(message = "L'email est obligatoire")
        @Email(message = "Format d'email invalide")
        String email) {}