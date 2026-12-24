package com.charu.library_management_system.repository;

import com.charu.library_management_system.enums.PaymentStatus;
import com.charu.library_management_system.enums.PaymentType;
import com.charu.library_management_system.models.Payment;
import com.charu.library_management_system.models.Subscription;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment,Long> {

    List<Payment> findByPaymentStatusInAndCreatedAtBefore(List<PaymentStatus> statuses , LocalDateTime cutoff);

    @Query("select p from Payment p "+
            "where "+
            "(:status is null or p.paymentStatus = :status) AND " +
            "(:type is null or p.paymentType = :type) AND " +
            "(:userId is null or p.user.id = :userId)")
    Page<Payment> searchPayments(
            @Param("status") PaymentStatus status,
            @Param("type") PaymentType type,
            @Param("userId") Long userId,
            Pageable pageable
    );
}
