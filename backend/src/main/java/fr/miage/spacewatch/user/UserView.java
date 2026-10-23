package fr.miage.spacewatch.user;

import java.time.Instant;

public record UserView(Long id, String name, String email, Instant createdAt) {

    public static UserView from(UserEntity u) {
        return new UserView(u.getId(), u.getName(), u.getEmail(), u.getCreatedAt());
    }
}