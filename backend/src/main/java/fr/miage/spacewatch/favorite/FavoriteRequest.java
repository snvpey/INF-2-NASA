package fr.miage.spacewatch.favorite;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

// Corps de POST /users/{id}/favorites : { "date": "YYYY-MM-DD" }
public record FavoriteRequest(@NotNull(message = "La date est obligatoire") LocalDate date) {}
