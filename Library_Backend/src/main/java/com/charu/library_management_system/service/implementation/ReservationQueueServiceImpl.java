package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.enums.ReservationStatus;
import com.charu.library_management_system.exception.BookNotFoundException;
import com.charu.library_management_system.models.Book;
import com.charu.library_management_system.models.Reservation;
import com.charu.library_management_system.repository.BookRepository;
import com.charu.library_management_system.repository.ReservationRepository;
import com.charu.library_management_system.service.ReservationQueueService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReservationQueueServiceImpl implements ReservationQueueService {

    private final ReservationRepository reservationRepository;
    private final BookRepository bookRepository;

    @Value("${app.reservation.hold-hours}")
    private int holdHours;

    @Override
    @Transactional
    public boolean promoteNextInQueue(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()-> new BookNotFoundException("Book not found for id "+bookId));

        //1.Early return if copies are not available
        if(book.getAvailableCopies()<=0){
            return false;
        }

        //2. Get Reservation queue and check if there is queue for book or not - who is first in queue?
        Optional<Reservation> next = reservationRepository.findFirstByBookIdAndStatusOrderByReservedAtAsc(bookId, ReservationStatus.PENDING);
        if(next.isEmpty()){
            return false;
        }

        //3. Move them from PENDING-> AVAILABLE , hold the book for the user
        Reservation reservation = next.get();
        LocalDateTime now = LocalDateTime.now();
        Integer oldPosition = reservation.getQueuePosition();

        reservation.setStatus(ReservationStatus.AVAILABLE);
        reservation.setAvailableAt(now);
        reservation.setAvailableUntil(now.plusHours(holdHours));
        reservation.setQueuePosition(null);
        reservationRepository.save(reservation);

        //4. if oldPosition!=null , promote all others one psoition down
        if(oldPosition!= null){
            reservationRepository.updateQueuePosition(bookId,oldPosition);
        }

        //5 . Hold the Book , so reduce count in Book Availability
        book.setAvailableCopies((book.getAvailableCopies())-1);
        bookRepository.save(book);

        log.info("Reservation {} for book {} available until {}",reservation.getId(),book.getId(),reservation.getAvailableUntil());

        return true;
    }

    @Override
    @Transactional
    public void releaseHoldAndPromote(Long bookId) {
        Book book = bookRepository.findById(bookId).orElseThrow(()-> new BookNotFoundException("Book not found for id "+bookId));

        book.setAvailableCopies(book.getAvailableCopies()+1);
        bookRepository.save(book);

        promoteNextInQueue(bookId);
    }

    @Override
    @Transactional
    public int expireHolds() {
        List<Reservation> expired = reservationRepository.findExpiredReservations(LocalDateTime.now());

        for(Reservation reservation: expired){
            reservation.setStatus(ReservationStatus.EXPIRED);
            reservationRepository.save(reservation);
            releaseHoldAndPromote(reservation.getBook().getId());
        }

        return expired.size();
    }
}
