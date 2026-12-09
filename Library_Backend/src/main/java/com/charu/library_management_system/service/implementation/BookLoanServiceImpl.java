package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.BookDTO;
import com.charu.library_management_system.dto.BookLoanDTO;
import com.charu.library_management_system.dto.SubscriptionDTO;
import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.BookLoanSearchRequestDTO;
import com.charu.library_management_system.dto.requestDTO.CheckInRequestDTO;
import com.charu.library_management_system.dto.requestDTO.CheckoutBookRequestDTO;
import com.charu.library_management_system.dto.requestDTO.RenewalRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.enums.*;
import com.charu.library_management_system.exception.*;
import com.charu.library_management_system.mapper.BookLoanMapper;
import com.charu.library_management_system.mapper.BookMapper;
import com.charu.library_management_system.mapper.UserMapper;
import com.charu.library_management_system.models.Book;
import com.charu.library_management_system.models.BookLoan;
import com.charu.library_management_system.models.Reservation;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.BookLoanRepository;
import com.charu.library_management_system.repository.BookRepository;
import com.charu.library_management_system.repository.ReservationRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.*;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class BookLoanServiceImpl implements BookLoanService {

    private final BookLoanRepository bookLoanRepository;
    private final UserService userService;
    private final UserRepository userRepository;
    private final SubscriptionService subscriptionService;
    private final BookLoanMapper bookLoanMapper;
    private final BookRepository bookRepository;
    private final ReservationRepository reservationRepository;
    private final FineService fineService;
    private final ReservationQueueService reservationQueueService;

    @Value("${app.fines.overdue-per-day}")
    private BigDecimal overdueFinePerDay;

    @Value("${app.fines.damage-percentage}")
    private int damagePercentage;

    @Value("${app.fines.default-book-price}")
    private BigDecimal defaultBookPrice;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("createdAt", "dueDate", "checkoutDate", "returnDate", "status");

    @Override
    @Transactional
    public BookLoanDTO checkoutBook(CheckoutBookRequestDTO checkoutBookRequest) {
        UserDTO user = userService.getCurrentUser();
        return doCheckout(user.getId(),checkoutBookRequest);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public BookLoanDTO checkoutBookForUser(Long userId, CheckoutBookRequestDTO checkoutBookRequest) {
        return doCheckout(userId,checkoutBookRequest);
    }

    private BookLoanDTO doCheckout(Long userId,CheckoutBookRequestDTO checkoutBookRequest)
    {
        // 1 ----->  Validate User exist
        User user = userRepository.findById(userId)
                .orElseThrow(()->new UserNotFoundException("User not found for id "+ userId));

        //2 -------> Validate user has active subscription
        SubscriptionDTO subscriptionDTO = subscriptionService.getUsersActiveSubscription(userId);

        // 3 ------>  Validate book exists and is available
        Book book = bookRepository.findById(checkoutBookRequest.getBookId())
                .orElseThrow(()-> new BookNotFoundException("Book not found for id "+checkoutBookRequest.getBookId()));

        if(!book.isActive())
        {
            throw new BookNotActiveException("Book selected by user is not active " + book.getTitle());
        }

        Optional<Reservation> hold = reservationRepository.findFirstByUserIdAndBookIdAndStatus(userId, book.getId(), ReservationStatus.AVAILABLE);
        boolean hasHold = hold.isPresent() && !hold.get().hasExpired();
        if(!hasHold && book.getAvailableCopies()<=0)
        {
            throw new BookNotAvailableException("\"" + book.getTitle() + "\" has no copies available right now.");
        }

        //4 ------> Check if user already has this book checkout
        if(bookLoanRepository.hasActiveCheckout(userId,checkoutBookRequest.getBookId())){
            throw new BookAlreadyBorrowedException("Book already has active checkout");
        }

        //5 ------> Check users active checkout limit
        long activeCheckoutCount = bookLoanRepository.countActiveBookLoansByUser(userId);
        long maxBooksAllowed = subscriptionDTO.getMaxBooksAllowed();

        if(activeCheckoutCount>=maxBooksAllowed)
        {
            throw new BookCheckoutLimitExceededException(
                    "You have reached the maximum number of books allowed by your subscription"
            );
        }

        //6 ------> Check for overdue books
        long overdueBookCount = bookLoanRepository.countOverdueBookLoansByUser(userId);
        if(overdueBookCount>0)
        {
            throw new OverdueBookExistsException(
                    "Please return your overdue book(s) before borrowing another book"
            );
        }

        if(fineService.hasUnpaidFine(userId))
        {
            throw new UnpaidFinesExistsException("Please pay your outstanding fines before borrowing new book");
        }

        //7 -----> Create Book loan
        LocalDateTime checkoutDate = LocalDateTime.now();

        int maxDaysPerBook = subscriptionDTO.getMaxDaysPerBook();
        Integer requestedDays = checkoutBookRequest.getCheckoutDays();

        int loanDays;
        if(requestedDays==null)
        {
            loanDays = maxDaysPerBook;
        }else if(requestedDays>maxDaysPerBook)
        {
            throw new LoanPeriodExceededException("Your plan allows a maximum of "+maxDaysPerBook+" days per book.");
        }else{
            loanDays = requestedDays;
        }
        BookLoan bookLoan = BookLoan.builder()
                .user(user)
                .book(book)
                .type(BookLoanType.CHECKOUT)
                .status(BookLoanStatus.CHECKED_OUT)
                .checkoutDate(checkoutDate)
                .dueDate(checkoutDate.plusDays(loanDays))
                .renewalCount(0)
                .maxRenewals(2)
                .notes("Book Loan taken by user "+user.getFullName())
                .isOverdue(false)
                .overdueDays(0)
                .build();

        // 8 -------> Update Available Copies
        if(!hasHold){
            book.setAvailableCopies(book.getAvailableCopies()-1);
        }else{
            Reservation reservation = hold.get();
            reservation.setStatus(ReservationStatus.FULFILLED);
            reservation.setFulfilledAt(LocalDateTime.now());
            reservationRepository.save(reservation);
        }

        // 9 -------> Save book
        bookRepository.save(book);
        BookLoan savedBookLoan = bookLoanRepository.save(bookLoan);

        return bookLoanMapper.toDTO(savedBookLoan);
    }

    @Override
    @Transactional
    public BookLoanDTO checkinBook(CheckInRequestDTO checkInRequest) {
        //1. Validate if book loan exists
        BookLoan bookLoan = bookLoanRepository.findById(checkInRequest.getBookLoanId())
                .orElseThrow(()->new BookLoanNotFoundException("Book Loan not found for id "+checkInRequest.getBookLoanId()));

        //Check Ownership
        UserDTO user = userService.getCurrentUser();

        if(!user.getId().equals(bookLoan.getUser().getId()) && !user.getRole().equals(UserRole.ADMIN))
        {
            throw new AccessDeniedException("You do not have permission to return this book");
        }

        //2. Check if book already returned
        if(!bookLoan.isActive())
        {
            throw new BookAlreadyReturnedException("Book is already returned by user");
        }

        //3. set return date
        bookLoan.setReturnDate(LocalDateTime.now());

        //4. Get Book Loan Condition
        BookReturnCondition condition = checkInRequest.getCondition();
        if(condition==null)
        {
            condition = BookReturnCondition.GOOD;
        }

        BookLoanStatus newStatus = switch(condition)
        {
            case GOOD -> BookLoanStatus.RETURNED;
            case LOST -> BookLoanStatus.LOST;
            case DAMAGED -> BookLoanStatus.DAMAGED;
        };
        bookLoan.setStatus(newStatus);

        //5. Work out how late the return is
        int overdueDays = calculateOverdueDays(bookLoan.getDueDate(),bookLoan.getReturnDate());
        bookLoan.setOverdueDays(overdueDays);
        bookLoan.setIsOverdue(overdueDays>0);

        //6. Set Notes
        bookLoan.setNotes(checkInRequest.getNotes()!=null
                        ? checkInRequest.getNotes()
                        :"Book returned by user");

        //7. Update availability of book

        Book book = bookLoan.getBook();
        switch(condition)
        {
            case GOOD -> book.setAvailableCopies(book.getAvailableCopies()+1);
            case LOST -> book.setTotalCopies(book.getTotalCopies()-1);
            case DAMAGED ->book.setDamagedCopies(book.getDamagedCopies()+1);
        }
        bookRepository.save(book);
        if(condition== BookReturnCondition.GOOD){
            reservationQueueService.promoteNextInQueue(book.getId());
        }

        //8. Save bookLoan
        BookLoan savedBookLoan = bookLoanRepository.save(bookLoan);

        BigDecimal bookPrice = book.getPrice() != null ? book.getPrice() : defaultBookPrice;

        //9a . overdueDays fine for book
        //Late return: days late × daily rate, never more than the book's price
        if(overdueDays>0)
        {
            BigDecimal overdueDaysAmount = overdueFinePerDay
                    .multiply(BigDecimal.valueOf(overdueDays))
                    .min(bookPrice);

            fineService.createSystemFine(savedBookLoan, FineType.OVERDUE,overdueDaysAmount ,
                    "Returned "+overdueDays+ " day(s) late");
        }

        //9b.Fines for Different condition of book
        switch(condition)
        {
            case DAMAGED -> {
                BigDecimal damageAmount = bookPrice
                        .multiply(BigDecimal.valueOf(damagePercentage))
                        .divide(BigDecimal.valueOf(100),2, RoundingMode.HALF_UP);

                fineService.createSystemFine(savedBookLoan,FineType.DAMAGE,damageAmount,
                        "Return Damaged Book");
            }
            case LOST -> {
                fineService.createSystemFine(savedBookLoan,FineType.LOSS,bookPrice,
                        "Book reported Lost");
            }
            case GOOD -> {}
        }

        return bookLoanMapper.toDTO(savedBookLoan);
    }

    @Override
    @Transactional
    public BookLoanDTO renewCheckout(RenewalRequestDTO renewalRequest) {
        //1. Validate if book loan exists
        BookLoan bookLoan = bookLoanRepository.findById(renewalRequest.getBookLoanId())
                .orElseThrow(()->new BookLoanNotFoundException("Book Loan not found for id "+renewalRequest.getBookLoanId()));

        //Check Ownership
        UserDTO user = userService.getCurrentUser();

        if(!user.getId().equals(bookLoan.getUser().getId()))
        {
            throw new AccessDeniedException("You do not have permission to renew this book");
        }

        //2 . Check if book can be renewed or not
        if(!bookLoan.canRenew())
        {
            throw new BookCannotBeRenewedException("Book cannot be renewed for id "+renewalRequest.getBookLoanId());
        }

        long waitingInQueueCount = reservationRepository.countPendingReservationsByBook(bookLoan.getBook().getId());

        if(waitingInQueueCount>0)
        {
            throw new BookCannotBeRenewedException(
                    "Book cannot be renewed because other members have reserved it");
        }

        if(fineService.hasUnpaidFine(user.getId()))
        {
            throw new UnpaidFinesExistsException("Please pay your outstanding fines before renewing new book");
        }

        SubscriptionDTO subscription = subscriptionService.getUsersActiveSubscription(user.getId());

        int extensionDays = renewalRequest.getExtensionDays();
        int maxDaysPerBook = subscription.getMaxDaysPerBook();

        if(extensionDays>maxDaysPerBook)
        {
            throw new LoanPeriodExceededException("Your plan allows a maximum of "+maxDaysPerBook+" days per renewal");
        }

        //3. update due date
        bookLoan.setDueDate(bookLoan.getDueDate().plusDays(extensionDays));
        bookLoan.setRenewalCount(bookLoan.getRenewalCount()+1);
        bookLoan.setNotes(renewalRequest.getNotes()!=null
                        ? renewalRequest.getNotes()
                        : "Book renewed by user");

        BookLoan savedBookLoan = bookLoanRepository.save(bookLoan);
        return bookLoanMapper.toDTO(savedBookLoan);
    }

    @Override
    public PageResponseDTO<BookLoanDTO> getMyBookLoans(BookLoanStatus status, int page, int size) {
        UserDTO user = userService.getCurrentUser();

        Page<BookLoan> bookLoanPage;

        if(status!=null)
        {
            //return only checkouts based on status , sorted by due date
            Pageable pageable = createPageable(page, size , "dueDate", "ASC");
            bookLoanPage = bookLoanRepository.findByUserIdAndStatus(user.getId(),status,pageable);
        }else{
            //return all history (both active and returned , sorted by descending
            Pageable pageable = createPageable(page,size,"createdAt","DESC");
            bookLoanPage = bookLoanRepository.findByUserId(user.getId(),pageable);
        }

        return convertToPageResponse(bookLoanPage);
    }

    @Override
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponseDTO<BookLoanDTO> getBookLoans(BookLoanSearchRequestDTO bookLoanSearchRequest) {
        Pageable pageable = createPageable(bookLoanSearchRequest.getPage(),
                bookLoanSearchRequest.getSize(),
                bookLoanSearchRequest.getSortBy(),
                bookLoanSearchRequest.getSortDir());

        Page<BookLoan> bookLoanPage;

        if(Boolean.TRUE.equals(bookLoanSearchRequest.getOverdueOnly()))
        {
            bookLoanPage = bookLoanRepository.findOverdueBookLoans(LocalDateTime.now(),pageable);
        }
        else if(bookLoanSearchRequest.getUserId()!=null && bookLoanSearchRequest.getStatus()!=null)
        {
            bookLoanPage = bookLoanRepository.findByUserIdAndStatus(bookLoanSearchRequest.getUserId(),bookLoanSearchRequest.getStatus(),pageable);
        }
        else if(bookLoanSearchRequest.getUserId()!=null)
        {
            bookLoanPage = bookLoanRepository.findByUserId(bookLoanSearchRequest.getUserId(),pageable);
        }
        else if(bookLoanSearchRequest.getBookId()!=null)
        {
            bookLoanPage = bookLoanRepository.findByBookId(bookLoanSearchRequest.getBookId(), pageable);
        }
        else if(bookLoanSearchRequest.getStatus()!=null)
        {
            bookLoanPage = bookLoanRepository.findByStatus(bookLoanSearchRequest.getStatus(),pageable);
        }
        else if(bookLoanSearchRequest.getStartDate()!=null && bookLoanSearchRequest.getEndDate()!=null)
        {
            bookLoanPage = bookLoanRepository.findBookLoansByDateRange(bookLoanSearchRequest.getStartDate(),bookLoanSearchRequest.getEndDate(),pageable);
        }
        else{
            bookLoanPage = bookLoanRepository.findAll(pageable);
        }

        return convertToPageResponse(bookLoanPage);
    }

    @Override
    @Transactional
    public int updateOverdueBookLoan() {
        LocalDateTime now = LocalDateTime.now();
        Pageable pageable = PageRequest.of(0,1000);
        Page<BookLoan> overduePage = bookLoanRepository.findOverdueBookLoans(now,pageable);
        int updateCount =0;

        for(BookLoan bookLoan : overduePage)
        {
            if(bookLoan.getStatus()== BookLoanStatus.CHECKED_OUT)
            {
                bookLoan.setStatus(BookLoanStatus.OVERDUE);
                bookLoan.setIsOverdue(true);
                int overdueDays = calculateOverdueDays(bookLoan.getDueDate(),now);

                bookLoan.setOverdueDays(overdueDays);

                //fine --- todo

                bookLoanRepository.save(bookLoan);
                updateCount += 1;
            }
        }
        return updateCount;
    }

    public int calculateOverdueDays(LocalDateTime dueDate , LocalDateTime today)
    {
        if(today.isBefore(dueDate) || today.isEqual(dueDate))
        {
            return 0;
        }

        return (int) ChronoUnit.DAYS.between(dueDate,today);
    }

    private Pageable createPageable(int page , int pageSize , String sortBy , String sortDirection)
    {
        page = Math.max(page, 0);

        pageSize = Math.min(pageSize,50);
        pageSize = Math.max(pageSize,1);

        if (sortBy == null || sortBy.isBlank()) {
            sortBy = "createdAt";
        }

        if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sort field: " + sortBy);
        }

        if (sortDirection == null || sortDirection.isBlank()) {
            sortDirection = "DESC";
        }

        Sort sort = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();

        return PageRequest.of(page,pageSize,sort);
    }

    private PageResponseDTO<BookLoanDTO> convertToPageResponse(Page<BookLoan> bookLoanPage)
    {
        List<BookLoanDTO> bookLoanDTOS = bookLoanPage.getContent()
                .stream()
                .map(bookLoanMapper::toDTO)
                .toList();

        return PageResponseDTO.<BookLoanDTO>builder()
                .content(bookLoanDTOS)
                .pageNumber(bookLoanPage.getNumber())
                .pageSize(bookLoanPage.getSize())
                .totalPages(bookLoanPage.getTotalPages())
                .totalElements(bookLoanPage.getTotalElements())
                .first(bookLoanPage.isFirst())
                .last(bookLoanPage.isLast())
                .empty(bookLoanPage.isEmpty())
                .build();
    }
}
