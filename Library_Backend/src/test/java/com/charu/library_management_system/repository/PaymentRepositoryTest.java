package com.charu.library_management_system.repository;

import com.charu.library_management_system.enums.PaymentGateway;
import com.charu.library_management_system.enums.PaymentStatus;
import com.charu.library_management_system.enums.PaymentType;
import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.models.Payment;
import com.charu.library_management_system.models.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
public class PaymentRepositoryTest {
    @Autowired
    private UserRepository userRepository;
    @Autowired private PaymentRepository paymentRepository;

    private User asha;
    private User ravi;

    @BeforeEach
    void setUp() {
        // ① parents first, keeping the returned (saved) users
        asha = userRepository.save(user("Asha Rao", "asha@example.com"));
        ravi = userRepository.save(user("Ravi Mehta", "ravi@example.com"));

        // ② then the payments that point to them
        paymentRepository.saveAll(List.of(
                payment(asha, PaymentType.MEMBERSHIP, PaymentStatus.SUCCESS, "asha-membership"),
                payment(asha, PaymentType.FINE,       PaymentStatus.FAILURE, "asha-fine"),
                payment(ravi, PaymentType.FINE,       PaymentStatus.SUCCESS, "ravi-fine"),
                payment(ravi, PaymentType.MEMBERSHIP, PaymentStatus.PENDING, "ravi-membership")
        ));
    }

    private User user(String fullName, String email) {
        return User.builder()
                .fullName(fullName)
                .email(email)
                .password("not-a-real-hash")
                .role(UserRole.CUSTOMER)
                .build();
    }

    private Payment payment(User user, PaymentType type, PaymentStatus status, String label) {
        return Payment.builder()
                .user(user)
                .paymentType(type)
                .paymentStatus(status)
                .paymentGateway(PaymentGateway.RAZORPAY)
                .amount(new BigDecimal("100.00"))
                .initiatedAt(LocalDateTime.now())
                .description(label)
                .build();
    }

    @Test
    void noFilters_returnsAllPayments(){
        Page<Payment> result = paymentRepository.searchPayments(null,null,null, PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(Payment::getDescription)
                .containsExactlyInAnyOrder("asha-membership","asha-fine","ravi-fine","ravi-membership");
    }

    @Test
    void status_filtersByStatus(){
        Page<Payment> result = paymentRepository.searchPayments(PaymentStatus.SUCCESS,null,null, PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(Payment::getDescription)
                .containsExactlyInAnyOrder("asha-membership","ravi-fine");
    }

    @Test
    void type_filtersByType(){
        Page<Payment> result = paymentRepository.searchPayments(null,PaymentType.FINE,null, PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(Payment::getDescription)
                .containsExactlyInAnyOrder("asha-fine","ravi-fine");
    }

    @Test
    void userId_filtersByUser(){
        Page<Payment> result = paymentRepository.searchPayments(null,null,asha.getId(), PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(Payment::getDescription)
                .containsExactlyInAnyOrder("asha-membership","asha-fine");
    }

    @Test
    void statusAndType_combined(){
        Page<Payment> result = paymentRepository.searchPayments(PaymentStatus.SUCCESS,PaymentType.FINE,null, PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(Payment::getDescription)
                .containsExactlyInAnyOrder("ravi-fine");
    }

    @Test
    void allThreeFilters_noMatch(){
        Page<Payment> result = paymentRepository.searchPayments(PaymentStatus.SUCCESS,PaymentType.FINE,asha.getId(), PageRequest.of(0,10));

        assertThat(result.getContent())
                .extracting(Payment::getDescription)
                .isEmpty();
    }
}
