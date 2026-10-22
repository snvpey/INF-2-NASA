package fr.miage.spacewatch.nasa;

public class NasaUnavailableException extends RuntimeException {

    public NasaUnavailableException(String message) {
        super(message);
    }

    public NasaUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
