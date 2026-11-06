package fr.miage.spacewatch.nasa;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

public record NasaApod(
        LocalDate date,
        String title,
        String explanation,
        String url,
        String hdurl,
        @JsonProperty("media_type") String mediaType,
        String copyright) {
}