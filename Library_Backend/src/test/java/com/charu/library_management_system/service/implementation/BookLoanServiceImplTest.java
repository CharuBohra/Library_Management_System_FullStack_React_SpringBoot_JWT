package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.BookLoanSearchRequestDTO;
import com.charu.library_management_system.dto.requestDTO.CheckInRequestDTO;
import com.charu.library_management_system.enums.BookLoanStatus;
import com.charu.library_management_system.enums.BookReturnCondition;
import com.charu.library_management_system.enums.FineType;
import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.exception.BookAlreadyReturnedException;
import com.charu.library_management_system.mapper.BookLoanMapper;
import com.charu.library_management_system.models.Book;
import com.charu.library_management_system.models.BookLoan;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.BookLoanRepository;
import com.charu.library_management_system.repository.BookRepository;
import com.charu.library_management_system.repository.ReservationRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.FineService;
import com.charu.library_management_system.service.ReservationQueueService;
import com.charu.library_management_system.service.SubscriptionService;
import com.charu.library_management_system.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BookLoanServiceImplTest {

    @Mock private BookLoanRepository bookLoanRepository;
    @Mock private UserService userService;
    @Mock private UserRepository userRepository;
    @Mock private SubscriptionService subscriptionService;
    @Mock private BookLoanMapper bookLoanMapper;
    @Mock private BookRepository bookRepository;
    @Mock private ReservationRepository reservationRepository;
    @Mock private FineService fineService;
    @Mock private ReservationQueueService reservationQueueService;

    @InjectMocks private BookLoanServiceImpl bookLoanService;

    // ── Test data, rebuilt before every test ──
    private User member;
    private Book book;
    private BookLoan loan;
    private UserDTO admin;

   @BeforeEach
    void setup(){
       // @Value settings: Spring isn't running, so set them by hand
       ReflectionTestUtils.setField(bookLoanService, "overdueFinePerDay", new BigDecimal("10"));
       ReflectionTestUtils.setField(bookLoanService, "damagePercentage", 50);
       ReflectionTestUtils.setField(bookLoanService, "defaultBookPrice", new BigDecimal("500"));

       // The borrower
       member = User.builder()
               .id(7L)
               .fullName("Test Member")
               .email("member@test.com")
               .role(UserRole.CUSTOMER)
               .build();

       // The book: 5 copies, 2 on the shelf, none damaged, price 400
       book = Book.builder()
               .id(1L)
               .title("The Hobbit")
               .totalCopies(5)
               .availableCopies(2)
               .damagedCopies(0)       // set explicitly: the builder ignores "= 0"
               .price(new BigDecimal("400"))
               .active(true)           // set explicitly: the builder ignores "= true"
               .build();

       // An active loan, due in 5 days (not late)
       loan = BookLoan.builder()
               .id(100L)
               .user(member)
               .book(book)
               .status(BookLoanStatus.CHECKED_OUT)
               .checkoutDate(LocalDateTime.now().minusDays(9))
               .dueDate(LocalDateTime.now().plusDays(5))
               .isOverdue(false)       // set explicitly: the builder ignores "= false"
               .overdueDays(0)         // set explicitly: the builder ignores "= 0"
               .renewalCount(0)
               .maxRenewals(2)
               .build();

       // The admin doing the check-in
       admin = UserDTO.builder()
               .id(1L)
               .fullName("Library Admin")
               .role(UserRole.ADMIN)
               .build();
   }
    // ───────────────────────── Helpers ─────────────────────────

    // A check-in request for loan 100 with the given condition
    private CheckInRequestDTO checkIn(BookReturnCondition condition) {
        return CheckInRequestDTO.builder()
                .bookLoanId(100L)
                .condition(condition)
                .build();
    }

    // The three stubs every SUCCESSFUL check-in needs
    private void stubSuccessfulCheckIn() {
        when(bookLoanRepository.findById(100L)).thenReturn(Optional.of(loan));
        when(userService.getCurrentUser()).thenReturn(admin);
        when(bookLoanRepository.save(any(BookLoan.class))).thenAnswer(call -> call.getArgument(0));
    }

//    ---------------------------------------------Test------------------------------------

    @Test
    void checkinBook_goodCondition_returnsCopyAndServesQueue(){
       //Arrange
        stubSuccessfulCheckIn();

        //Act
        bookLoanService.checkinBook(checkIn(BookReturnCondition.GOOD));

        //Assert
        assertEquals(BookLoanStatus.RETURNED,loan.getStatus());
        assertNotNull(loan.getReturnDate());

        //Assert values
        assertEquals(3,book.getAvailableCopies());
        assertEquals(5,book.getTotalCopies());
        assertEquals(0,book.getDamagedCopies());

        //Verify serveQueue is called
        verify(reservationQueueService).promoteNextInQueue(1L);

        //Verify no fine was created
        verify(fineService,never()).createSystemFine(any(),any(),any(),any());
    }

    @Test
    void checkinBook_damaged_keepsBookAsideAndAddsDamageFine(){
       //Arrange
        stubSuccessfulCheckIn();

        //Act
        bookLoanService.checkinBook(checkIn(BookReturnCondition.DAMAGED));

        //Assert
        assertEquals(BookLoanStatus.DAMAGED,loan.getStatus());

        //Assert: Damaged copy count
        assertEquals(1,book.getDamagedCopies());
        assertEquals(2,book.getAvailableCopies());

        //Verify queue service was not called
        verify(reservationQueueService,never()).promoteNextInQueue(anyLong());

        //Verify a damage fine was create which is 400/2  = 200 (50%)
        verify(fineService).createSystemFine(eq(loan),eq(FineType.DAMAGE),eq(new BigDecimal("200.00")),anyString());
    }

    @Test
    void checkinBook_lost_reducesTotalAndAddsLossFine(){
       //Arrange
        stubSuccessfulCheckIn();

        //Act
        bookLoanService.checkinBook(checkIn(BookReturnCondition.LOST));

        //Assert
        assertEquals(BookLoanStatus.LOST,loan.getStatus());

        //Assert :  Total reduces , available stays as it is
        assertEquals(4,book.getTotalCopies());
        assertEquals(2,book.getAvailableCopies());

        //Verify it does not call serve queue
        verify(reservationQueueService,never()).promoteNextInQueue(anyLong());

        //Verify it creates a fine for loss , 100% fine
        verify(fineService).createSystemFine(eq(loan),eq(FineType.LOSS),eq(new BigDecimal("400")),anyString());
    }
    @Test
    void checkinBook_lateReturn_addOverdueFine(){
       //Arrange
        loan.setDueDate(LocalDateTime.now().minusDays(3));
        stubSuccessfulCheckIn();

        //Act
        bookLoanService.checkinBook(checkIn(BookReturnCondition.GOOD));

        //Assert
        assertEquals(BookLoanStatus.RETURNED,loan.getStatus());

        assertTrue(loan.getIsOverdue());
        assertEquals(3,loan.getOverdueDays());

        //cretae fine , no of overdue days * 10 per day
        verify(fineService).createSystemFine(eq(loan),eq(FineType.OVERDUE),eq(new BigDecimal("30")),anyString());
    }
    @Test
    void checkinBook_alreadyReturned_throwsAndSavesNothing(){
        // Arrange: this loan is already closed
        loan.setStatus(BookLoanStatus.RETURNED);
        when(bookLoanRepository.findById(100L)).thenReturn(Optional.of(loan));
        when(userService.getCurrentUser()).thenReturn(admin);

        //AssertThrow+Act
        assertThrows(BookAlreadyReturnedException.class,()-> bookLoanService.checkinBook(checkIn(BookReturnCondition.GOOD)));

        // Assert: nothing changed in the database
        verify(bookLoanRepository, never()).save(any());
        verify(bookRepository, never()).save(any());
    }

    @Test
    void checkinBook_otherMemberNotAdmin_throwsAccessDenied() {
        // Arrange: someone who is NOT the borrower (7) and NOT an admin
        UserDTO stranger = UserDTO.builder()
                .id(99L)
                .role(UserRole.CUSTOMER)
                .build();
        when(bookLoanRepository.findById(100L)).thenReturn(Optional.of(loan));
        when(userService.getCurrentUser()).thenReturn(stranger);

        // Act + Assert
        assertThrows(AccessDeniedException.class,
                () -> bookLoanService.checkinBook(checkIn(BookReturnCondition.GOOD)));

        // Assert: the loan is untouched
        assertEquals(BookLoanStatus.CHECKED_OUT, loan.getStatus());
        verify(bookLoanRepository, never()).save(any());
    }

    // ───────────────────────── Overdue calculation (pure: no mocks) ─────────────────────────

    @Test
    void calculateOverdueDays_beforeDue_returnsZero() {
        LocalDateTime due = LocalDateTime.of(2026, 12, 10, 10, 0);
        LocalDateTime today = LocalDateTime.of(2026, 12, 9, 10, 0);   // one day BEFORE

        assertEquals(0, bookLoanService.calculateOverdueDays(due, today));
    }

    @Test
    void calculateOverdueDays_exactlyDue_returnsZero() {
        LocalDateTime due = LocalDateTime.of(2026, 12, 10, 10, 0);

        // boundary: returned at the exact due moment is NOT late
        assertEquals(0, bookLoanService.calculateOverdueDays(due, due));
    }

    @Test
    void calculateOverdueDays_threeDaysLate_returnsThree() {
        LocalDateTime due = LocalDateTime.of(2026, 12, 1, 10, 0);
        LocalDateTime today = LocalDateTime.of(2026, 12, 4, 10, 0);   // same time, 3 days later

        assertEquals(3, bookLoanService.calculateOverdueDays(due, today));
    }

    // ───────────────────────── The overdue job ─────────────────────────

    @Test
    void updateOverdueBookLoan_marksOnlyCheckedOutLoans() {
        // Arrange: loan A is checked out and 2 days past due
        loan.setDueDate(LocalDateTime.now().minusDays(2));

        // loan B was already marked overdue by an earlier run
        BookLoan alreadyOverdue = BookLoan.builder()
                .id(200L)
                .user(member)
                .book(book)
                .status(BookLoanStatus.OVERDUE)
                .dueDate(LocalDateTime.now().minusDays(10))
                .isOverdue(true)
                .overdueDays(10)
                .build();

        // the "database" returns both as past due
        when(bookLoanRepository.findOverdueBookLoans(any(LocalDateTime.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(loan, alreadyOverdue)));

        // Act
        int updated = bookLoanService.updateOverdueBookLoan();

        // Assert: only ONE loan was newly marked
        assertEquals(1, updated);

        // Assert: loan A is now overdue, with its days counted
        assertEquals(BookLoanStatus.OVERDUE, loan.getStatus());
        assertTrue(loan.getIsOverdue());
        assertEquals(2, loan.getOverdueDays());

        // Assert: loan B was left alone (not saved again)
        verify(bookLoanRepository, times(1)).save(any(BookLoan.class));
        verify(bookLoanRepository).save(loan);
    }

    // ───────────────────────── Loan search ─────────────────────────

    @Test
    void getBookLoans_invalidSortField_throwsBadRequest() {
        // Arrange: a sort field that isn't on the whitelist
        BookLoanSearchRequestDTO search = BookLoanSearchRequestDTO.builder()
                .sortBy("password")
                .build();   // page, size, sortDir keep their @Builder.Default values

        // Act + Assert: rejected before the database is touched
        assertThrows(ResponseStatusException.class,
                () -> bookLoanService.getBookLoans(search));

        verify(bookLoanRepository, never()).findAll(any(Pageable.class));
    }
}
