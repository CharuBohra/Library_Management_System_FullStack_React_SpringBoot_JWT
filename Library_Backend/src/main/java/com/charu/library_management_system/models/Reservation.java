package com.charu.library_management_system.models;

import com.charu.library_management_system.enums.ReservationStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "reservation")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JoinColumn(name = "user_id",nullable = false)
    @ManyToOne(fetch = FetchType.LAZY)
    private User user;

    @JoinColumn(name = "book_id",nullable = false)
    @ManyToOne(fetch = FetchType.LAZY)
    private Book book;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    private ReservationStatus status = ReservationStatus.PENDING;

    private LocalDateTime reservedAt;

    private LocalDateTime availableAt;

    private LocalDateTime availableUntil;

    private LocalDateTime fulfilledAt;

    private LocalDateTime cancelledAt;

    private Integer queuePosition;

    @Builder.Default
    @Column(nullable = false)
    private Boolean notificationsSent = false;

    @Column(length = 500)
    private String notes;

    @Column(nullable = false)
    @CreationTimestamp
    private LocalDateTime createdAt;

    @Column(nullable = false)
    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public boolean canBeCancelled()
    {
        return status== ReservationStatus.PENDING ||
                status == ReservationStatus.AVAILABLE;
    }

    public boolean hasExpired()
    {
        return status== ReservationStatus.AVAILABLE
                && availableUntil!=null
                && LocalDateTime.now().isAfter(availableUntil);
    }

    public long getHoursUntilExpiry(){
        if(status!= ReservationStatus.AVAILABLE || availableUntil==null) return 0;
        long hours = ChronoUnit.HOURS.between(LocalDateTime.now(),availableUntil);
        return Math.max(hours,0);
    }
}
