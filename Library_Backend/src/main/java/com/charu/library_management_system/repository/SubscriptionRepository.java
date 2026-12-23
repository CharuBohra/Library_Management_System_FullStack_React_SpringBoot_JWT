package com.charu.library_management_system.repository;

import com.charu.library_management_system.models.Subscription;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription,Long> {

    @Query("Select s from Subscription s where s.user.id = :userId AND "+
    "s.active = true AND "+
    "s.startDate <= :today and s.endDate >= :today "+
    "order by s.endDate desc")
    List<Subscription> findActiveSubscriptions(Long userId, LocalDate today);

    default Optional<Subscription> getUsersActiveSubscription(Long userId, LocalDate today) {
        return findActiveSubscriptions(userId, today).stream().findFirst();
    }

    @Query("Select s from Subscription s where s.active = true AND "+
    "s.endDate < :today")
    List<Subscription> findExpiredActiveSubscription(@Param("today") LocalDate today);

    @Query("select s from Subscription s "+
            "where "+
            "(:activeOnly is null or :activeOnly = false or s.active = true ) AND " +
            "(:userId is null or s.user.id = :userId)")
    Page<Subscription> searchSubscriptions(
            @Param("activeOnly") Boolean activeOnly,
            @Param("userId") Long userId,
            Pageable pageable
    );
}
