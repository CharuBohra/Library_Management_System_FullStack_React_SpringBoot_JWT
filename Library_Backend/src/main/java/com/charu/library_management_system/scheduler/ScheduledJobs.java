package com.charu.library_management_system.scheduler;

import com.charu.library_management_system.service.BookLoanService;
import com.charu.library_management_system.service.PaymentService;
import com.charu.library_management_system.service.ReservationQueueService;
import com.charu.library_management_system.service.SubscriptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ScheduledJobs {

    private final BookLoanService bookLoanService;
    private final SubscriptionService subscriptionService;
    private final ReservationQueueService reservationQueueService;
    private final PaymentService paymentService;

    @Scheduled(cron = "${app.jobs.overdue-cron}")
    public void markOverdueLoans(){
        int updated = bookLoanService.updateOverdueBookLoan();
        log.info("Overdue loans : {} loan(s) marked OVERDUE",updated);
    }

    @Scheduled(cron = "${app.jobs.subscription-expiry-cron}")
    public void deactivateExpiredSubscriptions(){
        subscriptionService.deactivateExpiredSubscriptions();
        log.info("Subscriptions expiry job finished");
    }

    @Scheduled(cron="${app.jobs.reservation-expiry-cron}")
    public void expiredReservationsHolds(){
        int expired = reservationQueueService.expireHolds();
        log.info("Reservation expiry job :{} hold(s) expired",expired);
    }

    @Scheduled(cron="${app.jobs.stale-payments-cron}")
    public void expireStalePayments(){
        int expired = paymentService.expireStalePayments();
        log.info("Stale payments job: {} payment(s) expired",expired);
    }
}
