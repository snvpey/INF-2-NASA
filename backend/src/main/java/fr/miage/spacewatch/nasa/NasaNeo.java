package fr.miage.spacewatch.nasa;

import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

public record NasaNeo(
        String id,
        String name,
        @JsonProperty("nasa_jpl_url") String nasaJplUrl,
        @JsonProperty("absolute_magnitude_h") double absoluteMagnitudeH,
        @JsonProperty("estimated_diameter") EstimatedDiameter estimatedDiameter,
        @JsonProperty("is_potentially_hazardous_asteroid") boolean potentiallyHazardous,
        @JsonProperty("close_approach_data") List<CloseApproach> closeApproachData) {

    public record EstimatedDiameter(Diameter kilometers) {
    }

    public record Diameter(
            @JsonProperty("estimated_diameter_min") double min,
            @JsonProperty("estimated_diameter_max") double max) {
    }

    public record CloseApproach(
            @JsonProperty("close_approach_date") LocalDate closeApproachDate,
            @JsonProperty("relative_velocity") RelativeVelocity relativeVelocity,
            @JsonProperty("miss_distance") MissDistance missDistance,
            @JsonProperty("orbiting_body") String orbitingBody) {
    }

    public record RelativeVelocity(@JsonProperty("kilometers_per_hour") double kilometersPerHour) {
    }

    public record MissDistance(double kilometers, double lunar) {}
}
