package fr.miage.spacewatch.asteroid;

import fr.miage.spacewatch.nasa.NasaClient;
import fr.miage.spacewatch.nasa.NasaNeo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Importe les astéroïdes du feed NeoWs dans la base.
@Service
public class AsteroidSyncService {

    // Le feed NASA refuse une période de plus de 7 jours
    static final int MAX_DAYS = 7;

    private final NasaClient nasaClient;
    private final AsteroidRepository asteroidRepository;

    public AsteroidSyncService(NasaClient nasaClient, AsteroidRepository asteroidRepository) {
        this.nasaClient = nasaClient;
        this.asteroidRepository = asteroidRepository;
    }

    // Renvoie le nombre d'astéroïdes importés (créés ou mis à jour).
    // Upsert : l'id NASA est la clé primaire, donc save() met à jour une ligne existante
    // au lieu d'en créer une nouvelle -> une resynchronisation ne crée pas de doublons.
    @Transactional
    public int sync(LocalDate start, LocalDate end) {
        if (end.isBefore(start)) {
            throw new InvalidSyncRangeException("La date de fin doit être après la date de début");
        }
        if (ChronoUnit.DAYS.between(start, end) + 1 > MAX_DAYS) {
            throw new InvalidSyncRangeException("La période ne peut pas dépasser " + MAX_DAYS + " jours");
        }

        // Un même astéroïde peut apparaître sur plusieurs jours du feed : on le garde une seule fois.
        // shortcut: on garde la dernière occurrence (une seule approche), fusionner les approches si besoin
        Map<String, AsteroidEntity> byId = new LinkedHashMap<>();
        for (List<NasaNeo> neos : nasaClient.getNeoFeed(start, end).nearEarthObjects().values()) {
            for (NasaNeo neo : neos) {
                byId.put(neo.id(), NeoMapper.toEntity(neo));
            }
        }

        asteroidRepository.saveAll(byId.values());
        return byId.size();
    }
}
