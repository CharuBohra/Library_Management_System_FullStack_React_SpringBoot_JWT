package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.WaiveFineRequestDTO;
import com.charu.library_management_system.enums.FineStatus;
import com.charu.library_management_system.enums.FineType;
import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.exception.FineAlreadyPaidException;
import com.charu.library_management_system.exception.FineAlreadyWaivedException;
import com.charu.library_management_system.exception.FineNotFoundException;
import com.charu.library_management_system.mapper.FineMapper;
import com.charu.library_management_system.models.BookLoan;
import com.charu.library_management_system.models.Fine;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.BookLoanRepository;
import com.charu.library_management_system.repository.FineRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.PaymentService;
import com.charu.library_management_system.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FineServiceImplTest {

    // ── Fakes for all six dependencies ──
    @Mock private FineRepository fineRepository;
    @Mock private FineMapper fineMapper;
    @Mock private BookLoanRepository bookLoanRepository;
    @Mock private UserService userService;
    @Mock private PaymentService paymentService;
    @Mock private UserRepository userRepository;

    @InjectMocks private FineServiceImpl fineService;

    private User member;
    private User admin;
    private UserDTO adminDTO;
    private BookLoan loan;
    private Fine fine;

    @BeforeEach
    void setUp() {
        member = User.builder().id(7L).fullName("Test Member").role(UserRole.CUSTOMER).build();
        admin = User.builder().id(1L).fullName("Library Admin").role(UserRole.ADMIN).build();

        // what userService.getCurrentUser() returns for the logged-in admin
        adminDTO = UserDTO.builder().id(1L).fullName("Library Admin").role(UserRole.ADMIN).build();

        loan = BookLoan.builder().id(100L).user(member).build();

        // an unpaid overdue fine of 30
        fine = Fine.builder()
                .id(10L)
                .user(member)
                .bookLoan(loan)
                .type(FineType.OVERDUE)
                .amount(new BigDecimal("30"))
                .status(FineStatus.PENDING)
                .reason("Returned 3 day(s) late")
                .build();
    }

    private WaiveFineRequestDTO waiveRequest(Long fineId) {
        return WaiveFineRequestDTO.builder()
                .fineId(fineId)
                .reason("Member was in hospital")
                .build();
    }

    // ───────────────────────── Waiving ─────────────────────────

    @Test
    void waiveFine_pendingFine_marksWaivedAndRecordsAdmin() {
        // Arrange
        when(fineRepository.findById(10L)).thenReturn(Optional.of(fine));
        when(userService.getCurrentUser()).thenReturn(adminDTO);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(fineRepository.save(any(Fine.class))).thenAnswer(call -> call.getArgument(0));

        // Act
        fineService.waiveFine(waiveRequest(10L));

        // Assert: the fine is cleared, with a full audit trail
        assertEquals(FineStatus.WAIVED, fine.getStatus());
        assertEquals(admin, fine.getWaivedBy());               // WHO cleared it
        assertNotNull(fine.getWaivedAt());                     // WHEN
        assertEquals("Member was in hospital", fine.getWaiverReason()); // WHY
        verify(fineRepository).save(fine);
    }

    @Test
    void waiveFine_alreadyPaid_throwsAndSavesNothing() {
        fine.setStatus(FineStatus.PAID);
        when(fineRepository.findById(10L)).thenReturn(Optional.of(fine));

        assertThrows(FineAlreadyPaidException.class,
                () -> fineService.waiveFine(waiveRequest(10L)));

        assertEquals(FineStatus.PAID, fine.getStatus());       // untouched
        verify(fineRepository, never()).save(any());
    }

    @Test
    void waiveFine_alreadyWaived_throwsAndSavesNothing() {
        fine.setStatus(FineStatus.WAIVED);
        when(fineRepository.findById(10L)).thenReturn(Optional.of(fine));

        assertThrows(FineAlreadyWaivedException.class,
                () -> fineService.waiveFine(waiveRequest(10L)));

        verify(fineRepository, never()).save(any());
    }

    @Test
    void waiveFine_unknownFine_throwsNotFound() {
        when(fineRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(FineNotFoundException.class,
                () -> fineService.waiveFine(waiveRequest(999L)));

        verify(fineRepository, never()).save(any());
    }

    // ───────────────────────── System fines (created at check-in) ─────────────────────────

    @Test
    void createSystemFine_zeroAmount_createsNothing() {
        fineService.createSystemFine(loan, FineType.OVERDUE, BigDecimal.ZERO, "Not late");

        // never charge zero: no lookup, no save
        verify(fineRepository, never()).findByBookLoanIdAndType(anyLong(), any());
        verify(fineRepository, never()).save(any());
    }

    @Test
    void createSystemFine_firstFineForLoan_savesNewPendingFine() {
        // Arrange: no fine of this type exists for this loan yet
        when(fineRepository.findByBookLoanIdAndType(100L, FineType.DAMAGE)).thenReturn(Optional.empty());

        // Act
        fineService.createSystemFine(loan, FineType.DAMAGE, new BigDecimal("200.00"), "Return Damaged Book");

        // Assert: catch the new Fine that was saved, and check what's inside it
        ArgumentCaptor<Fine> captor = ArgumentCaptor.forClass(Fine.class);
        verify(fineRepository).save(captor.capture());
        Fine saved = captor.getValue();

        assertEquals(FineStatus.PENDING, saved.getStatus());
        assertEquals(FineType.DAMAGE, saved.getType());
        assertEquals(new BigDecimal("200.00"), saved.getAmount());
        assertEquals(member, saved.getUser());                 // charged to the borrower
        assertEquals(loan, saved.getBookLoan());
    }

    @Test
    void createSystemFine_pendingFineExists_updatesItInsteadOfDuplicating() {
        // Arrange: an overdue fine of 30 already exists for this loan
        when(fineRepository.findByBookLoanIdAndType(100L, FineType.OVERDUE)).thenReturn(Optional.of(fine));

        // Act: the system recalculates it as 50
        fineService.createSystemFine(loan, FineType.OVERDUE, new BigDecimal("50"), "Returned 5 day(s) late");

        // Assert: the SAME fine was updated, no second one was created
        assertEquals(new BigDecimal("50"), fine.getAmount());
        assertEquals("Returned 5 day(s) late", fine.getReason());
        verify(fineRepository, times(1)).save(fine);
        verify(fineRepository, times(1)).save(any(Fine.class)); // exactly one save in total
    }

    @Test
    void createSystemFine_paidFineExists_leavesItAlone() {
        // Arrange: the member already paid this fine
        fine.setStatus(FineStatus.PAID);
        when(fineRepository.findByBookLoanIdAndType(100L, FineType.OVERDUE)).thenReturn(Optional.of(fine));

        // Act
        fineService.createSystemFine(loan, FineType.OVERDUE, new BigDecimal("50"), "Recalculated");

        // Assert: a settled fine is never changed or duplicated
        assertEquals(new BigDecimal("30"), fine.getAmount());
        verify(fineRepository, never()).save(any());
    }
}