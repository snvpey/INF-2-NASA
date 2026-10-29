package fr.miage.spacewatch.apod;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

// Expose l'APOD au front :
//   GET /apod                  -> photo du jour
//   GET /apod?date=2024-01-15  -> photo d'une date précise (format YYYY-MM-DD)
@RestController
@RequestMapping("/apod")
public class ApodController {

    private final ApodService apodService;

    public ApodController(ApodService apodService) {
        this.apodService = apodService;
    }

    // required = false : le paramètre est optionnel, s'il est absent date vaut null
    // et le service prend la date du jour. Spring convertit "2024-01-15" en LocalDate.
    @GetMapping
    public ApodView getApod(@RequestParam(required = false) LocalDate date) {
        return apodService.getApod(date);
    }
}
