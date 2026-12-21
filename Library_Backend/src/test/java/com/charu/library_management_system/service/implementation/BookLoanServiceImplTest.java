package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.enums.BookLoanStatus;
import com.charu.library_management_system.enums.UserRole;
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
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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

}
