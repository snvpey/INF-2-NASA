package fr.miage.spacewatch.apod;

import fr.miage.spacewatch.nasa.NasaApod;

import java.time.LocalDate;

// Réponse de notre API pour GET /apod (ce que reçoit le front Angular).
// On ne renvoie pas NasaApod directement : le front ne dépend pas du format JSON de la NASA
// ("hdurl", "media_type"...), seulement du nôtre.
// mediaType vaut "image" ou "video" : pour une vidéo, url est un lien YouTube/Vimeo à mettre
// dans une <iframe> (et hdUrl est null), pour une image on utilise url ou hdUrl dans une <img>.
public record ApodView(
        LocalDate date,
        String title,
        String explanation,
        String url,
        String hdUrl,
        String mediaType,
        String copyright) {

    // Conversion format NASA -> notre format (même principe que UserView.from(UserEntity))
    public static ApodView from(NasaApod apod) {
        return new ApodView(
                apod.date(),
                apod.title(),
                apod.explanation(),
                apod.url(),
                apod.hdurl(),
                apod.mediaType(),
                cleanCopyright(apod.copyright()));
    }

    // La NASA renvoie parfois le copyright entouré de retours à la ligne ("\nJohn Doe\n"),
    // et pas de copyright du tout pour les images du domaine public (null)
    private static String cleanCopyright(String copyright) {
        return copyright == null ? null : copyright.trim();
    }
}
