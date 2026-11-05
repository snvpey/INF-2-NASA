package fr.miage.spacewatch.notification;

// Levée quand on veut marquer comme lue une notification qui n'existe pas.
// GlobalExceptionHandler la transforme en 404 Not Found.
public class NotificationNotFoundException extends RuntimeException {

    public NotificationNotFoundException(String message) {
        super(message);
    }
}
