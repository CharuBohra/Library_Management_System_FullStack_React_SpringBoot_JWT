package com.charu.library_management_system.config;

import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.models.Genre;
import com.charu.library_management_system.models.SubscriptionPlan;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.GenreRepository;
import com.charu.library_management_system.repository.SubscriptionPlanRepository;
import com.charu.library_management_system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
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
    private final SubscriptionPlanRepository subscriptionPlanRepository;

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
    private void initializeDefaultPlans() {
        // Seed only a brand-new database: never re-create plans an admin removed later
        if (subscriptionPlanRepository.count() > 0) {
            return;
        }

        List<SubscriptionPlan> plans = List.of(
                plan("BASIC", "Basic", "Borrow a couple of books a month",
                        "99.00", 2, 14, 30, 1, null, false),
                plan("STANDARD", "Standard", "For regular readers",
                        "199.00", 5, 21, 30, 2, "Most popular", true),
                plan("PREMIUM", "Premium", "For avid readers, billed quarterly",
                        "499.00", 10, 30, 90, 3, "Best value", false)
        );

        subscriptionPlanRepository.saveAll(plans);
        log.info("Seeded {} default subscription plans", plans.size());
    }

    private SubscriptionPlan plan(String code, String name, String description, String price,
                                  int maxBooks, int maxDaysPerBook, int durationDays,
                                  int displayOrder, String badge, boolean featured) {
        return SubscriptionPlan.builder()
                .planCode(code)
                .name(name)
                .description(description)
                .price(new BigDecimal(price))
                .maxBooksAllowed(maxBooks)
                .maxDaysPerBook(maxDaysPerBook)
                .durationDays(durationDays)
                .displayOrder(displayOrder)
                .badgeText(badge)
                .isFeatured(featured)
                .build();   // currency = INR and active = true come from @Builder.Default
    }
    @Override
    public void run(String... args) throws Exception {
        initializeAdminUser();
        initializeDefaultGenres();
        initializeDefaultPlans();
    }
}
