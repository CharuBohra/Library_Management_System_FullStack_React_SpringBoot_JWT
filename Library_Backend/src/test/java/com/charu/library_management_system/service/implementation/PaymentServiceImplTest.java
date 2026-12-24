package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.PaymentDTO;
import com.charu.library_management_system.dto.requestDTO.PaymentSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.enums.PaymentStatus;
import com.charu.library_management_system.enums.PaymentType;
import com.charu.library_management_system.events.publisher.PaymentEventPublisher;
import com.charu.library_management_system.mapper.PaymentMapper;
import com.charu.library_management_system.models.Payment;
import com.charu.library_management_system.repository.FineRepository;
import com.charu.library_management_system.repository.PaymentRepository;
import com.charu.library_management_system.repository.SubscriptionRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.UserService;
import com.charu.library_management_system.service.gateway.RazorpayService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceImplTest {

    // ── Fakes for all eight dependencies ──
    @Mock private UserService userService;
    @Mock private UserRepository userRepository;
    @Mock private SubscriptionRepository subscriptionRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private RazorpayService razorpayService;
    @Mock private PaymentMapper paymentMapper;
    @Mock private PaymentEventPublisher paymentEventPublisher;
    @Mock private FineRepository fineRepository;

    @InjectMocks private PaymentServiceImpl paymentService;

    // A request with sensible defaults; each test changes only what it's about
    private PaymentSearchRequestDTO.PaymentSearchRequestDTOBuilder request() {
        return PaymentSearchRequestDTO.builder()
                .page(0)
                .size(20)
                .sortBy("createdAt")
                .sortDirection("DESC");
    }

    // Most tests only care what was ASKED for, not what came back
    private void stubEmptyResult() {
        when(paymentRepository.searchPayments(any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));
    }

    // Catch the Pageable the service built
    private Pageable capturePageable() {
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(paymentRepository).searchPayments(any(), any(), any(), captor.capture());
        return captor.getValue();
    }

    // ───────────────────────── Filters ─────────────────────────

    @Test
    void getAllPayments_failedOnly_passesStatusThrough() {
        stubEmptyResult();

        paymentService.getAllPayments(request().status(PaymentStatus.FAILURE).build());

        // "show me failed payments": the admin's most useful view
        verify(paymentRepository).searchPayments(
                eq(PaymentStatus.FAILURE), isNull(), isNull(), any(Pageable.class));
    }

    @Test
    void getAllPayments_statusAndType_bothPassedThrough() {
        stubEmptyResult();

        paymentService.getAllPayments(
                request().status(PaymentStatus.SUCCESS).type(PaymentType.FINE).build());

        verify(paymentRepository).searchPayments(
                eq(PaymentStatus.SUCCESS), eq(PaymentType.FINE), isNull(), any(Pageable.class));
    }

    @Test
    void getAllPayments_noFilters_passesNulls() {
        stubEmptyResult();

        paymentService.getAllPayments(request().build());

        // null means "don't filter": every payment
        verify(paymentRepository).searchPayments(isNull(), isNull(), isNull(), any(Pageable.class));
    }

    // ───────────────────────── Paging ─────────────────────────

    @Test
    void getAllPayments_sizeAbove50_isClampedTo50() {
        stubEmptyResult();

        paymentService.getAllPayments(request().size(500).build());

        assertEquals(50, capturePageable().getPageSize());
    }

    // ───────────────────────── Sorting ─────────────────────────

    @Test
    void getAllPayments_sortBySignature_throwsBadRequestAndNeverQueries() {
        // ⭐ you can't even ORDER by the secret field
        assertThrows(ResponseStatusException.class,
                () -> paymentService.getAllPayments(request().sortBy("gatewayPaymentSignature").build()));

        verify(paymentRepository, never()).searchPayments(any(), any(), any(), any(Pageable.class));
    }

    @Test
    void getAllPayments_missingSort_defaultsToNewestFirst() {
        stubEmptyResult();

        paymentService.getAllPayments(request().sortBy(null).sortDirection(null).build());

        Sort.Order order = capturePageable().getSort().getOrderFor("createdAt");
        assertNotNull(order);
        assertTrue(order.isDescending());
    }

    @Test
    void getAllPayments_sortByAmountAsc_buildsAscendingSort() {
        stubEmptyResult();

        paymentService.getAllPayments(request().sortBy("amount").sortDirection("ASC").build());

        Sort.Order order = capturePageable().getSort().getOrderFor("amount");
        assertNotNull(order);
        assertTrue(order.isAscending());
    }

    // ───────────────────────── Results ─────────────────────────

    @Test
    void getAllPayments_results_areMappedToDTOsWithTotal() {
        // Arrange: a page of 2 out of 9 payments in total
        Payment first = new Payment();
        first.setId(1L);
        Payment second = new Payment();
        second.setId(2L);

        when(paymentRepository.searchPayments(any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(first, second), PageRequest.of(0, 2), 9));

        PaymentDTO firstDTO = new PaymentDTO();
        PaymentDTO secondDTO = new PaymentDTO();
        when(paymentMapper.toDTO(first)).thenReturn(firstDTO);
        when(paymentMapper.toDTO(second)).thenReturn(secondDTO);

        // Act
        PageResponseDTO<PaymentDTO> result = paymentService.getAllPayments(request().build());

        // Assert
        assertEquals(2, result.getContent().size());
        assertSame(firstDTO, result.getContent().get(0));
        assertSame(secondDTO, result.getContent().get(1));
        assertEquals(9, result.getTotalElements());
    }
}