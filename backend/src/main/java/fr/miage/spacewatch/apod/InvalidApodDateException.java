package fr.miage.spacewatch.apod;

// Levée quand la date demandée ne peut pas avoir d'APOD : date future ou antérieure à la première APOD.
// GlobalExceptionHandler la transforme en 400 Bad Request (erreur du client, pas une panne NASA).
public class InvalidApodDateException extends RuntimeException {

    public InvalidApodDateException(String message) {
        super(message);
    }
}
