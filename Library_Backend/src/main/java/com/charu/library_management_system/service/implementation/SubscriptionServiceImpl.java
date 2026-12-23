package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.SubscriptionDTO;
import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.PaymentInitiateRequest;
import com.charu.library_management_system.dto.requestDTO.SubscriptionSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.dto.responseDTO.PaymentInitiateResponse;
import com.charu.library_management_system.enums.PaymentGateway;
import com.charu.library_management_system.enums.PaymentType;
import com.charu.library_management_system.exception.*;
import com.charu.library_management_system.mapper.SubscriptionMapper;
import com.charu.library_management_system.models.Subscription;
import com.charu.library_management_system.models.SubscriptionPlan;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.SubscriptionPlanRepository;
import com.charu.library_management_system.repository.SubscriptionRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.PaymentService;
import com.charu.library_management_system.service.SubscriptionService;
import com.charu.library_management_system.service.UserService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;


import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SubscriptionServiceImpl implements SubscriptionService {

    private final SubscriptionMapper subscriptionMapper;
    private final SubscriptionRepository subscriptionRepository;
    private final UserService userService;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final UserRepository userRepository;
    private final PaymentService paymentService;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("startDate","endDate","createdAt","planName","price");

    @Override
    @Transactional
    public PaymentInitiateResponse subscribe(SubscriptionDTO subscriptionDTO) {
        UserDTO userDTO = userService.getCurrentUser();
        User user = userRepository.findById(userDTO.getId())
                .orElseThrow(()->new UserNotFoundException("User not found with id "+userDTO.getId()));

        if (subscriptionRepository.getUsersActiveSubscription(user.getId(), LocalDate.now()).isPresent()) {
            throw new ActiveSubscriptionExistsException(
                    "You already have an active subscription. Cancel it before subscribing to a new plan.");
        }

        SubscriptionPlan plan = subscriptionPlanRepository.findById(subscriptionDTO.getPlanId())
                .orElseThrow(()->new SubscriptionPlanNotFoundException("Subscription plan not found for id "+subscriptionDTO.getPlanId()));

        Subscription subscription = subscriptionMapper.toEntity(subscriptionDTO,user,plan);

        subscription.setActive(false);

        subscription.initializeFromPlan();

        subscriptionRepository.save(subscription);

        PaymentInitiateRequest request = PaymentInitiateRequest.builder()
                .userId(userDTO.getId())
                .paymentType(PaymentType.MEMBERSHIP)
                .paymentGateway(PaymentGateway.RAZORPAY)
                .amount(subscription.getPrice())
                .description("Library Subscription - "+plan.getName())
                .subscriptionId(subscription.getId())
                .build();

        return paymentService.initiatePayment(request);
    }

    @Override
    public SubscriptionDTO getUsersActiveSubscription() {
        UserDTO userDTO = userService.getCurrentUser();

        Subscription subscription = subscriptionRepository.getUsersActiveSubscription(userDTO.getId() , LocalDate.now())
                .orElseThrow(()-> new ActiveSubscriptionNotFoundException("No active subscriptions found for user id "+userDTO.getId()));

        return subscriptionMapper.toDTO(subscription);
    }

    @Override
    public SubscriptionDTO getUsersActiveSubscription(Long userId)
    {
        Subscription subscription = subscriptionRepository.getUsersActiveSubscription(userId , LocalDate.now())
                .orElseThrow(()-> new ActiveSubscriptionNotFoundException("No active subscriptions found for user id "+userId));

        return subscriptionMapper.toDTO(subscription);
    }

    @Override
    @Transactional
    public SubscriptionDTO cancelSubscription(Long id, String reason) {
        Subscription subscription = subscriptionRepository.findById(id)
                .orElseThrow(()-> new SubscriptionNotFoundException("Subscription not found for id "+id));

        UserDTO user = userService.getCurrentUser();
        if (!user.getId().equals(subscription.getUser().getId())) {
            throw new AccessDeniedException(
                    "You do not have permission to cancel this subscription"
            );
        }

        if(!subscription.getActive())
        {
            throw new SubscriptionAlreadyInactiveException("Subscription already inactive for id "+id);
        }

        subscription.setActive(false);
        subscription.setCancelledAt(LocalDateTime.now());
        subscription.setCancellationReason(reason != null ? reason : "Cancelled by User");

        subscriptionRepository.save(subscription);

        return subscriptionMapper.toDTO(subscription);
    }

    @Override
    @Transactional
    public SubscriptionDTO activateSubscription(Long id, Long paymentId) {
        Subscription subscription = subscriptionRepository.findById(id)
                .orElseThrow(()-> new SubscriptionNotFoundException("Subscription not found for id "+id));

        //verify payment

        subscription.setActive(true);

        subscriptionRepository.save(subscription);

        return subscriptionMapper.toDTO(subscription);
    }

    @Override
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponseDTO<SubscriptionDTO> getAllSubscriptions(SubscriptionSearchRequestDTO subscriptionSearchRequestDTO) {

        Pageable pageable = createPageable(
                subscriptionSearchRequestDTO.getPage(),
                subscriptionSearchRequestDTO.getSize(),
                subscriptionSearchRequestDTO.getSortBy(),
                subscriptionSearchRequestDTO.getSortDirection()
        );
        Page<Subscription> subscriptionsPage = subscriptionRepository.searchSubscriptions(subscriptionSearchRequestDTO.getActiveOnly(),subscriptionSearchRequestDTO.getUserId(),pageable);

        List<SubscriptionDTO> subscriptions = subscriptionsPage.getContent()
                .stream()
                .map(subscriptionMapper::toDTO)
                .toList();

        PageResponseDTO<SubscriptionDTO> pageResponseDTO = PageResponseDTO.<SubscriptionDTO>builder()
                .content(subscriptions)
                .pageNumber(subscriptionsPage.getNumber())
                .pageSize(subscriptionsPage.getSize())
                .totalPages(subscriptionsPage.getTotalPages())
                .totalElements(subscriptionsPage.getTotalElements())
                .first(subscriptionsPage.isFirst())
                .last(subscriptionsPage.isLast())
                .empty(subscriptionsPage.isEmpty())
                .build();

        return pageResponseDTO;
    }

    @Override
    @Transactional
    public void deactivateExpiredSubscriptions() {
        List<Subscription> expiredSubscriptions = subscriptionRepository.findExpiredActiveSubscription(LocalDate.now());

        for(Subscription subscription : expiredSubscriptions)
        {
            subscription.setActive(false);
            subscriptionRepository.save(subscription);
        }
    }

    private Pageable createPageable(int page , int size, String sortBy , String sortDirection){
        page = Math.max(page,0);
        size = Math.min(size,50);
        size = Math.max(size,1);

        // Missing sort → newest first (never crash on null)
        if (sortBy == null || sortBy.isBlank()) {
            sortBy = "createdAt";
        }
        if (sortDirection == null || sortDirection.isBlank()) {
            sortDirection = "DESC";
        }

        if(!ALLOWED_SORT_FIELDS.contains(sortBy)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid sort field: "+sortBy);
        }

        Sort sort = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();

        return PageRequest.of(page,size,sort);
    }
}
