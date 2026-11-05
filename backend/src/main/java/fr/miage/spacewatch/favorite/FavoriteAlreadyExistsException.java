package fr.miage.spacewatch.favorite;

// Levée quand l'APOD de cette date est déjà en favori pour cet utilisateur.
// GlobalExceptionHandler la transforme en 409 Conflict.
public class FavoriteAlreadyExistsException extends RuntimeException {

    public FavoriteAlreadyExistsException(String message) {
        super(message);
    }
}
