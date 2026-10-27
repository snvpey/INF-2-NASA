package fr.miage.spacewatch.nasa;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record NasaNeoFeed(
        @JsonProperty("element_count") int elementCount,
        @JsonProperty("near_earth_objects") Map<LocalDate, List<NasaNeo>> nearEarthObjects) {
}
