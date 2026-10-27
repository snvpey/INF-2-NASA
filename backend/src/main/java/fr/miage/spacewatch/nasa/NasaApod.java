package fr.miage.spacewatch.nasa;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;

public record NasaApod(
        LocalDate date,
        String title,
        String explanation,
        String url,
        String hdurl,
        @JsonProperty("media_type") String mediaType,
        String copyright) {
}
