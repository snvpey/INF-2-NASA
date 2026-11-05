package fr.miage.spacewatch.favorite;

// Levée quand on retire un favori qui n'existe pas (ou qui n'appartient pas à l'utilisateur).
// GlobalExceptionHandler la transforme en 404 Not Found.
public class FavoriteNotFoundException extends RuntimeException {

    public FavoriteNotFoundException(String message) {
        super(message);
    }
}
