package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.SubscriptionDTO;
import com.charu.library_management_system.dto.requestDTO.SubscriptionSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.mapper.SubscriptionMapper;
import com.charu.library_management_system.models.Subscription;
import com.charu.library_management_system.repository.SubscriptionPlanRepository;
import com.charu.library_management_system.repository.SubscriptionRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.PaymentService;
import com.charu.library_management_system.service.UserService;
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
class SubscriptionServiceImplTest {

    // ── Fakes for all six dependencies ──
    @Mock private SubscriptionMapper subscriptionMapper;
    @Mock private SubscriptionRepository subscriptionRepository;
    @Mock private UserService userService;
    @Mock private SubscriptionPlanRepository subscriptionPlanRepository;
    @Mock private UserRepository userRepository;
    @Mock private PaymentService paymentService;

    @InjectMocks private SubscriptionServiceImpl subscriptionService;

    // A request with sensible defaults; each test changes only what it's about
    private SubscriptionSearchRequestDTO.SubscriptionSearchRequestDTOBuilder request() {
        return SubscriptionSearchRequestDTO.builder()
                .page(0)
                .size(20)
                .sortBy("createdAt")
                .sortDirection("DESC");
    }

    // Most tests only care what was ASKED for, not what came back
    private void stubEmptyResult() {
        when(subscriptionRepository.searchSubscriptions(any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));
    }

    // Catch the Pageable the service built
    private Pageable capturePageable() {
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(subscriptionRepository).searchSubscriptions(any(), any(), captor.capture());
        return captor.getValue();
    }

    // ───────────────────────── The bug this fix is about ─────────────────────────

    @Test
    void getAllSubscriptions_size20_isNoLongerCappedAt5() {
        stubEmptyResult();

        subscriptionService.getAllSubscriptions(request().size(20).build());

        // the old code silently turned 20 into 5
        assertEquals(20, capturePageable().getPageSize());
    }

    @Test
    void getAllSubscriptions_sizeAbove50_isClampedTo50() {
        stubEmptyResult();

        subscriptionService.getAllSubscriptions(request().size(500).build());

        assertEquals(50, capturePageable().getPageSize());
    }

    // ───────────────────────── Sorting ─────────────────────────

    @Test
    void getAllSubscriptions_invalidSort_throwsBadRequestAndNeverQueries() {
        assertThrows(ResponseStatusException.class,
                () -> subscriptionService.getAllSubscriptions(request().sortBy("user.password").build()));

        verify(subscriptionRepository, never()).searchSubscriptions(any(), any(), any(Pageable.class));
    }

    @Test
    void getAllSubscriptions_missingSort_defaultsToNewestFirst() {
        stubEmptyResult();

        subscriptionService.getAllSubscriptions(request().sortBy(null).sortDirection(null).build());

        Sort.Order order = capturePageable().getSort().getOrderFor("createdAt");
        assertNotNull(order);
        assertTrue(order.isDescending());
    }

    @Test
    void getAllSubscriptions_sortByEndDateAsc_buildsAscendingSort() {
        stubEmptyResult();

        subscriptionService.getAllSubscriptions(request().sortBy("endDate").sortDirection("ASC").build());

        // "ending soonest first": the useful view for renewals
        Sort.Order order = capturePageable().getSort().getOrderFor("endDate");
        assertNotNull(order);
        assertTrue(order.isAscending());
    }

    // ───────────────────────── Filters ─────────────────────────

    @Test
    void getAllSubscriptions_activeOnly_isPassedThrough() {
        stubEmptyResult();

        subscriptionService.getAllSubscriptions(request().activeOnly(true).build());

        verify(subscriptionRepository).searchSubscriptions(eq(true), isNull(), any(Pageable.class));
    }

    @Test
    void getAllSubscriptions_noFilters_passesNulls() {
        stubEmptyResult();

        subscriptionService.getAllSubscriptions(request().build());

        // null means "don't filter": every subscription
        verify(subscriptionRepository).searchSubscriptions(isNull(), isNull(), any(Pageable.class));
    }

    // ───────────────────────── Results ─────────────────────────

    @Test
    void getAllSubscriptions_results_areMappedToDTOsWithTotal() {
        // Arrange: the "database" returns two subscriptions out of 7 in total
        Subscription first = new Subscription();
        first.setId(1L);
        Subscription second = new Subscription();
        second.setId(2L);

        when(subscriptionRepository.searchSubscriptions(any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(first, second), PageRequest.of(0, 2), 7));

        SubscriptionDTO firstDTO = new SubscriptionDTO();
        SubscriptionDTO secondDTO = new SubscriptionDTO();
        when(subscriptionMapper.toDTO(first)).thenReturn(firstDTO);
        when(subscriptionMapper.toDTO(second)).thenReturn(secondDTO);

        // Act
        PageResponseDTO<SubscriptionDTO> result = subscriptionService.getAllSubscriptions(request().build());

        // Assert
        assertEquals(2, result.getContent().size());
        assertSame(firstDTO, result.getContent().get(0));
        assertSame(secondDTO, result.getContent().get(1));
        assertEquals(7, result.getTotalElements());   // the total across ALL pages, not just this one
    }
}