package com.charu.library_management_system.config;

import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.models.Genre;
import com.charu.library_management_system.models.SubscriptionPlan;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.GenreRepository;
import com.charu.library_management_system.repository.SubscriptionPlanRepository;
import com.charu.library_management_system.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DataInitializationComponentTest {

    private static final String ADMIN_EMAIL = "admin@test.local";
    private static final String ADMIN_PASSWORD = "TestAdmin@123";

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private GenreRepository genreRepository;
    @Mock private SubscriptionPlanRepository subscriptionPlanRepository;

    @InjectMocks private DataInitializationComponent component;

    @Captor private ArgumentCaptor<List<Genre>> genresCaptor;
    @Captor private ArgumentCaptor<List<SubscriptionPlan>> plansCaptor;
    @Captor private ArgumentCaptor<User> userCaptor;

    @BeforeEach
    void setUp() {
        // @Value fields aren't filled by Mockito, so set them directly (as in the service tests)
        ReflectionTestUtils.setField(component, "adminEmail", ADMIN_EMAIL);
        ReflectionTestUtils.setField(component, "adminPassword", ADMIN_PASSWORD);
    }

    // ---------- Genres ----------

    @Test
    void emptyGenreTable_seedsThreeActiveDefaults() throws Exception {
        when(userRepository.existsByEmail(ADMIN_EMAIL)).thenReturn(true);   // keep the focus on genres
        when(genreRepository.count()).thenReturn(0L);

        component.run();

        verify(genreRepository).saveAll(genresCaptor.capture());
        List<Genre> saved = genresCaptor.getValue();

        assertThat(saved)
                .extracting(Genre::getCode)
                .containsExactly("FICTION", "NON_FICTION", "EDUCATION");
        assertThat(saved).allMatch(Genre::isActive);                 // proves @Builder.Default works
        assertThat(saved).extracting(Genre::getDisplayOrder).containsExactly(1, 2, 3);
    }

    @Test
    void existingGenres_seedsNothing() throws Exception {
        when(userRepository.existsByEmail(ADMIN_EMAIL)).thenReturn(true);
        when(genreRepository.count()).thenReturn(2L);

        component.run();

        verify(genreRepository, never()).saveAll(any());
    }

    // ---------- Subscription plans ----------

    @Test
    void emptyPlanTable_seedsThreeActivePlans() throws Exception {
        when(userRepository.existsByEmail(ADMIN_EMAIL)).thenReturn(true);
        when(genreRepository.count()).thenReturn(1L);
        when(subscriptionPlanRepository.count()).thenReturn(0L);             // ← the case under test

        component.run();

        verify(subscriptionPlanRepository).saveAll(plansCaptor.capture());
        List<SubscriptionPlan> saved = plansCaptor.getValue();

        assertThat(saved)
                .extracting(SubscriptionPlan::getPlanCode)
                .containsExactly("BASIC", "STANDARD", "PREMIUM");
        assertThat(saved).allMatch(SubscriptionPlan::getActive);             // @Builder.Default → true
        assertThat(saved).extracting(SubscriptionPlan::getCurrency).containsOnly("INR");
        assertThat(saved).allMatch(p -> p.getPrice().compareTo(BigDecimal.ZERO) > 0);
        assertThat(saved).allMatch(p -> p.getMaxBooksAllowed() > 0
                && p.getMaxDaysPerBook() > 0
                && p.getDurationDays() > 0);
    }

    @Test
    void existingPlans_seedsNothing() throws Exception {
        when(userRepository.existsByEmail(ADMIN_EMAIL)).thenReturn(true);
        when(genreRepository.count()).thenReturn(1L);
        when(subscriptionPlanRepository.count()).thenReturn(3L);

        component.run();

        verify(subscriptionPlanRepository, never()).saveAll(any());
    }

    // ---------- Admin user ----------

    @Test
    void missingAdmin_createsAdminWithEncodedPassword() throws Exception {
        when(userRepository.existsByEmail(ADMIN_EMAIL)).thenReturn(false);
        when(passwordEncoder.encode(ADMIN_PASSWORD)).thenReturn("encoded-hash");
        when(genreRepository.count()).thenReturn(1L);   // skip genre seeding

        component.run();

        verify(userRepository).save(userCaptor.capture());
        User admin = userCaptor.getValue();

        assertThat(admin.getEmail()).isEqualTo(ADMIN_EMAIL);
        assertThat(admin.getRole()).isEqualTo(UserRole.ADMIN);
        assertThat(admin.getPassword()).isEqualTo("encoded-hash");   // never the raw password
    }

    @Test
    void existingAdmin_isNotCreatedAgain() throws Exception {
        when(userRepository.existsByEmail(ADMIN_EMAIL)).thenReturn(true);
        when(genreRepository.count()).thenReturn(1L);

        component.run();

        verify(userRepository, never()).save(any());
        verify(passwordEncoder, never()).encode(any());
    }
}