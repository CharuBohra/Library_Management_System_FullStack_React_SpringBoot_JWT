package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.requestDTO.CheckoutBookRequestDTO;
import com.charu.library_management_system.enums.ReservationStatus;
import com.charu.library_management_system.exception.ReservationCannotBeFulfilledException;
import com.charu.library_management_system.exception.ReservationNotFoundException;
import com.charu.library_management_system.exception.UnpaidFinesExistsException;
import com.charu.library_management_system.mapper.ReservationMapper;
import com.charu.library_management_system.models.Book;
import com.charu.library_management_system.models.Reservation;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.BookLoanRepository;
import com.charu.library_management_system.repository.BookRepository;
import com.charu.library_management_system.repository.ReservationRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.BookLoanService;
import com.charu.library_management_system.service.ReservationQueueService;
import com.charu.library_management_system.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationServiceImplTest {

    // ── Fakes for all eight dependencies ──
    @Mock private BookLoanRepository bookLoanRepository;
    @Mock private BookRepository bookRepository;
    @Mock private BookLoanService bookLoanService;
    @Mock private UserService userService;
    @Mock private ReservationMapper reservationMapper;
    @Mock private ReservationRepository reservationRepository;
    @Mock private UserRepository userRepository;
    @Mock private ReservationQueueService reservationQueueService;

    @InjectMocks private ReservationServiceImpl reservationService;

    private User member;
    private Book book;
    private Reservation reservation;

    @BeforeEach
    void setUp() {
        member = User.builder().id(7L).fullName("Test Member").build();

        book = Book.builder()
                .id(1L)
                .title("The Hobbit")
                .totalCopies(3)
                .availableCopies(0)   // 0 on the shelf: the held copy is already set aside
                .damagedCopies(0)
                .active(true)
                .build();

        // A reservation with a copy HELD for the member until tomorrow
        reservation = Reservation.builder()
                .id(50L)
                .user(member)
                .book(book)
                .status(ReservationStatus.AVAILABLE)
                .availableAt(LocalDateTime.now().minusHours(2))
                .availableUntil(LocalDateTime.now().plusHours(24))
                .queuePosition(null)  // promotion clears it
                .notes("Reserved at the desk")
                .build();
    }

    @Test
    void fulfillReservation_validHold_checksOutHeldCopyForMember() {
        // Arrange
        when(reservationRepository.findById(50L)).thenReturn(Optional.of(reservation));

        // Act
        reservationService.fulfillReservation(50L);

        // Assert: checkout was asked to lend THIS book to THIS member
        ArgumentCaptor<CheckoutBookRequestDTO> captor =
                ArgumentCaptor.forClass(CheckoutBookRequestDTO.class);
        verify(bookLoanService).checkoutBookForUser(eq(7L), captor.capture());
        assertEquals(1L, captor.getValue().getBookId());

        // Assert: fulfil did NOT touch the queue itself (promotion already did)
        verify(reservationRepository, never()).updateQueuePosition(anyLong(), anyInt());

        // Assert: the result comes from this reservation
        verify(reservationMapper).toDTO(reservation);
    }

    @Test
    void fulfillReservation_pending_throwsAndDoesNotCheckOut() {
        // Arrange: still waiting in the queue, no copy held yet
        reservation.setStatus(ReservationStatus.PENDING);
        reservation.setAvailableUntil(null);
        reservation.setQueuePosition(1);
        when(reservationRepository.findById(50L)).thenReturn(Optional.of(reservation));

        // Act + Assert
        assertThrows(ReservationCannotBeFulfilledException.class,
                () -> reservationService.fulfillReservation(50L));

        verify(bookLoanService, never()).checkoutBookForUser(anyLong(), any());
    }

    @Test
    void fulfillReservation_expiredHold_throwsAndDoesNotCheckOut() {
        // Arrange: the 48-hour hold ran out an hour ago (the job hasn't released it yet)
        reservation.setAvailableUntil(LocalDateTime.now().minusHours(1));
        when(reservationRepository.findById(50L)).thenReturn(Optional.of(reservation));

        // Act + Assert
        assertThrows(ReservationCannotBeFulfilledException.class,
                () -> reservationService.fulfillReservation(50L));

        verify(bookLoanService, never()).checkoutBookForUser(anyLong(), any());
    }

    @Test
    void fulfillReservation_unknownReservation_throwsNotFound() {
        when(reservationRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ReservationNotFoundException.class,
                () -> reservationService.fulfillReservation(999L));

        verify(bookLoanService, never()).checkoutBookForUser(anyLong(), any());
    }

    @Test
    void fulfillReservation_memberHasUnpaidFines_passesCheckoutErrorThrough() {
        // Arrange: the hold is fine, but checkout refuses this member
        when(reservationRepository.findById(50L)).thenReturn(Optional.of(reservation));
        when(bookLoanService.checkoutBookForUser(eq(7L), any()))
                .thenThrow(new UnpaidFinesExistsException("Please pay your outstanding fines"));

        // Act + Assert: the admin sees checkout's reason
        assertThrows(UnpaidFinesExistsException.class,
                () -> reservationService.fulfillReservation(50L));

        // Assert: the hold is untouched, still waiting for the member
        assertEquals(ReservationStatus.AVAILABLE, reservation.getStatus());
        verify(reservationMapper, never()).toDTO(any());
    }
}