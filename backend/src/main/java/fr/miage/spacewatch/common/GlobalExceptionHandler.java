package fr.miage.spacewatch.common;

import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import fr.miage.spacewatch.apod.InvalidApodDateException;
import fr.miage.spacewatch.asteroid.AsteroidNotFoundException;
import fr.miage.spacewatch.asteroid.InvalidSyncRangeException;
import fr.miage.spacewatch.favorite.FavoriteAlreadyExistsException;
import fr.miage.spacewatch.favorite.FavoriteNotFoundException;
import fr.miage.spacewatch.nasa.NasaUnavailableException;
import fr.miage.spacewatch.notification.NotificationNotFoundException;
import fr.miage.spacewatch.user.EmailAlreadyUsedException;
import fr.miage.spacewatch.user.InvalidNameException;
import fr.miage.spacewatch.user.UserNotFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // SCRUM-28 : NotificationNotFoundException ajoutée (PATCH /notifications/{id}/read sur un id inconnu)
    // SCRUM-27 : FavoriteNotFoundException ajoutée (DELETE d'un favori inconnu)
    @ExceptionHandler({UserNotFoundException.class, AsteroidNotFoundException.class,
                       NotificationNotFoundException.class, FavoriteNotFoundException.class})
    public ResponseEntity<ErrorResponse> handleNotFound(RuntimeException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(InvalidNameException.class)
    public ResponseEntity<ErrorResponse> handleInvalidName(InvalidNameException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    // SCRUM-21 : date APOD future ou antérieure au 16/06/1995 -> 400
    @ExceptionHandler(InvalidApodDateException.class)
    public ResponseEntity<ErrorResponse> handleInvalidApodDate(InvalidApodDateException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    // SCRUM-23 : période de synchronisation invalide (fin avant début ou plus de 7 jours) -> 400
    @ExceptionHandler(InvalidSyncRangeException.class)
    public ResponseEntity<ErrorResponse> handleInvalidSyncRange(InvalidSyncRangeException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    // SCRUM-27 : FavoriteAlreadyExistsException ajoutée (doublon de favori pour une date donnée)
    @ExceptionHandler({EmailAlreadyUsedException.class, FavoriteAlreadyExistsException.class})
    public ResponseEntity<ErrorResponse> handleConflict(RuntimeException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(NasaUnavailableException.class)
    public ResponseEntity<ErrorResponse> handleNasaUnavailable(NasaUnavailableException ex) {
        return build(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining(", "));
        return build(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseEntity<ErrorResponse> build(HttpStatus status, String message) {
        return ResponseEntity.status(status)
                .body(ErrorResponse.of(status.value(), status.getReasonPhrase(), message));
    }
}


/**
curl "http://localhost:8080/asteroids?hazardous=true"
curl "http://localhost:8080/asteroids?hazardous=false"
curl "http://localhost:8080/asteroids/2465633"
curl -i "http://localhost:8080/asteroids/0000"
 */