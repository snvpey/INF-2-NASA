package fr.miage.spacewatch.user;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    //@Transactional => Tout ce que fait la méthode s'exécute dans une transaction possibilité de rollback
    @Transactional
    public UserView create(UserRequest request) {
        String name = validateName(request.name());
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException("Email déjà utilisé : " + email);
        }
        UserEntity saved = userRepository.save(new UserEntity(name, email));
        return UserView.from(saved);
    }

    @Transactional(readOnly = true)
    public List<UserView> findAll() {
        return userRepository.findAll().stream().map(UserView::from).toList();
    }

    @Transactional(readOnly = true)
    public UserView findById(Long id) {
        return UserView.from(getOrThrow(id));
    }

    @Transactional
    public UserView update(Long id, UserRequest request) {
        UserEntity user = getOrThrow(id);
        String name = validateName(request.name());
        String email = normalizeEmail(request.email());
        if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException("Email déjà utilisé : " + email);
        }
        user.setName(name);
        user.setEmail(email);
        return UserView.from(user);   //conversion d'un UserEntity en un UserView 
    }

    @Transactional
    public void delete(Long id) {
        if (!userRepository.existsById(id)) {
            throw new UserNotFoundException("Utilisateur introuvable : " + id);
        }
        userRepository.deleteById(id);
    }

    private UserEntity getOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("Utilisateur introuvable : " + id));
    }

    private String validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new InvalidNameException("Le nom ne doit pas être vide");
        }
        return name.trim();
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}