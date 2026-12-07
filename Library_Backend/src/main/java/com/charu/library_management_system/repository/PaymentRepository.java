package com.charu.library_management_system.repository;

import com.charu.library_management_system.enums.PaymentStatus;
import com.charu.library_management_system.models.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment,Long> {

    List<Payment> findByPaymentStatusInAndCreatedAtBefore(List<PaymentStatus> statuses , LocalDateTime cutoff);
}
