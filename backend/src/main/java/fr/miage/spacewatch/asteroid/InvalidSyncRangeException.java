package fr.miage.spacewatch.asteroid;

// Levée quand la période de synchronisation est invalide (fin avant début, ou plus de 7 jours).
// GlobalExceptionHandler la transforme en 400 Bad Request.
public class InvalidSyncRangeException extends RuntimeException {

    public InvalidSyncRangeException(String message) {
        super(message);
    }
}
