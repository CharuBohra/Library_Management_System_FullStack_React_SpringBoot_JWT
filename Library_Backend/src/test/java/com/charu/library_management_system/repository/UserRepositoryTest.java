package com.charu.library_management_system.repository;

import com.charu.library_management_system.models.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import com.charu.library_management_system.enums.UserRole;

import java.util.List;


import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
public class UserRepositoryTest {

    @Autowired private UserRepository userRepository;



    @BeforeEach
    void setUp() {
        userRepository.saveAll(List.of(
                user("Asha Rao", "asha.rao@example.com", UserRole.CUSTOMER),
                user("Ashok Kumar", "ashok.admin@library.test", UserRole.ADMIN),
                user("Priya Shah", "priya@example.com", UserRole.CUSTOMER),
                user("Ravi Mehta", "ravi.m@library.test", UserRole.CUSTOMER)
        ));
    }

    private User user(String fullName, String email, UserRole role) {
        return User.builder()
                .fullName(fullName)
                .email(email)
                .password("not-a-real-hash")
                .role(role)
                .build();
    }

    @Test
    void noFilters_returnsAllUsers(){
        Page<User> result = userRepository.searchUsers(null,null, PageRequest.of(0,10));

        //2. all 4 users to come back , because of no params
        assertThat(result.getContent())
                .extracting(User::getFullName)
                .containsExactlyInAnyOrder("Asha Rao","Ashok Kumar","Priya Shah","Ravi Mehta");
    }

    @Test
    void termAndRole_combined_appliesBoth() {
        Page<User> result = userRepository.searchUsers("ash", UserRole.CUSTOMER, PageRequest.of(0, 10));

        assertThat(result.getContent())
                .extracting(User::getFullName)
                .containsExactly("Asha Rao");
    }

    @Test
    void term_matchesName_caseInsensitive(){
        Page<User> result = userRepository.searchUsers("ASH",null,PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(User::getFullName)
                .containsExactly("Asha Rao","Ashok Kumar");
    }

    @Test
    void term_matchesEmail(){
        Page<User> result = userRepository.searchUsers("library",null,PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(User::getFullName)
                .containsExactly("Ashok Kumar","Ravi Mehta");
    }

    @Test
    void role_filtersByRole(){
        Page<User> result = userRepository.searchUsers(null,UserRole.ADMIN,PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(User::getFullName)
                .containsExactly("Ashok Kumar");
    }

    void noMatch_returnsEmpty(){
        Page<User> result = userRepository.searchUsers("zzzz",null,PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(User::getFullName)
                .isEmpty();
    }

    void paging_respectsPageSize(){
        Page<User> result = userRepository.searchUsers(null,null,PageRequest.of(0,2));

        assertThat(result.getContent()).hasSize(2);

        assertThat(result.getTotalElements()).isEqualTo(4);
    }
}
