package com.charu.library_management_system.config;

import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.models.Genre;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.GenreRepository;
import com.charu.library_management_system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;


@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializationComponent implements CommandLineRunner {

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final GenreRepository genreRepository;

    private void initializeAdminUser(){

        if(!userRepository.existsByEmail(adminEmail))
        {
            User user = User.builder()
                    .fullName("Admin")
                    .password(passwordEncoder.encode(adminPassword))
                    .email(adminEmail)
                    .phone("9821345672")
                    .role(UserRole.ADMIN)
                    .build();

            userRepository.save(user);
        }
    }
    private void initializeDefaultGenres(){
        if(genreRepository.count()>0) return;

        List<Genre> genres = List.of(
                genre("FICTION", "Fiction",
                        "Novels, short stories and other imaginative writing", 1),
                genre("NON_FICTION", "Non-Fiction",
                        "Biographies, history, essays and other factual writing", 2),
                genre("EDUCATION", "Education",
                        "Textbooks, study guides and learning resources", 3)
        );

        genreRepository.saveAll(genres);
        log.info("Seeded {} default genres", genres.size());
    }

    private Genre genre(String code, String name, String description, int displayOrder) {
        return Genre.builder()
                .code(code)
                .name(name)
                .description(description)
                .displayOrder(displayOrder)
                .build();
    }
    @Override
    public void run(String... args) throws Exception {
        initializeAdminUser();
        initializeDefaultGenres();
    }
}
