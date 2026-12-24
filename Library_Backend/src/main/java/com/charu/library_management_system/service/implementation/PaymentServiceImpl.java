package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.PaymentDTO;
import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.PaymentInitiateRequest;
import com.charu.library_management_system.dto.requestDTO.PaymentSearchRequestDTO;
import com.charu.library_management_system.dto.requestDTO.PaymentVerifyRequest;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.dto.responseDTO.PaymentInitiateResponse;
import com.charu.library_management_system.dto.responseDTO.PaymentLinkResponse;
import com.charu.library_management_system.enums.PaymentGateway;
import com.charu.library_management_system.enums.PaymentStatus;
import com.charu.library_management_system.enums.PaymentType;
import com.charu.library_management_system.events.publisher.PaymentEventPublisher;
import com.charu.library_management_system.exception.FineNotFoundException;
import com.charu.library_management_system.exception.PaymentNotFoundException;
import com.charu.library_management_system.exception.SubscriptionNotFoundException;
import com.charu.library_management_system.exception.UserNotFoundException;
import com.charu.library_management_system.mapper.PaymentMapper;
import com.charu.library_management_system.models.Fine;
import com.charu.library_management_system.models.Payment;
import com.charu.library_management_system.models.Subscription;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.FineRepository;
import com.charu.library_management_system.repository.PaymentRepository;
import com.charu.library_management_system.repository.SubscriptionRepository;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.PaymentService;
import com.charu.library_management_system.service.UserService;
import com.charu.library_management_system.service.gateway.RazorpayService;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final UserService userService;
    private final UserRepository userRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final RazorpayService razorpayService;
    private final PaymentMapper paymentMapper;
    private final PaymentEventPublisher paymentEventPublisher;
    private final FineRepository fineRepository;

    @Value("${app.payments.stale-after-hours}")
    private int staleHours;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("createdAt","amount","completedAt");

    @Transactional
    @Override
    public PaymentInitiateResponse initiatePayment(PaymentInitiateRequest paymentInitiateRequest) {
        UserDTO userDTO = userService.getCurrentUser();
        User user = userRepository.findById(userDTO.getId())
                .orElseThrow(()->new UserNotFoundException("User not found with id "+userDTO.getId()));


        Payment payment = Payment.builder()
                .user(user)
                .paymentType(paymentInitiateRequest.getPaymentType())
                .paymentStatus(PaymentStatus.PENDING)
                .paymentGateway(paymentInitiateRequest.getPaymentGateway())
                .transactionId("TXN_"+ UUID.randomUUID().toString())
                .description(paymentInitiateRequest.getDescription())
                .retryCount(0)
                .initiatedAt(LocalDateTime.now())
                .build();

        if(paymentInitiateRequest.getSubscriptionId()!=null)
        {
            Subscription subscription = subscriptionRepository.findById(paymentInitiateRequest.getSubscriptionId())
                    .orElseThrow(()->new SubscriptionNotFoundException("Subscription not found for id "+paymentInitiateRequest.getSubscriptionId()));

            if (!subscription.getUser().getId().equals(user.getId())) {
                throw new AccessDeniedException(
                        "You cannot make payment for this subscription"
                );
            }

            payment.setSubscription(subscription);
            payment.setAmount(subscription.getPrice());
            payment.setCurrency(subscription.getCurrency());
        }
        else if(paymentInitiateRequest.getFineId()!=null)
        {
            Fine fine = fineRepository.findById(paymentInitiateRequest.getFineId())
                    .orElseThrow(()-> new FineNotFoundException("Fine Entry not found for ID "+paymentInitiateRequest.getFineId()));

            if (!fine.getUser().getId().equals(user.getId())) {
                throw new AccessDeniedException(
                        "You cannot make payment for this fine"
                );
            }

            payment.setFine(fine);
            payment.setAmount(fine.getAmount());
            payment.setCurrency("INR");
        }


        paymentRepository.save(payment);

        PaymentInitiateResponse response = new PaymentInitiateResponse();

        if(paymentInitiateRequest.getPaymentGateway()== PaymentGateway.RAZORPAY)
        {
            PaymentLinkResponse paymentLinkResponse = razorpayService.createPaymentLink(user,payment);
            response = PaymentInitiateResponse.builder()
                    .paymentId(payment.getId())
                    .transactionId(payment.getTransactionId())
                    .paymentGateway(payment.getPaymentGateway())
                    .amount(payment.getAmount())
                    .description(payment.getDescription())
                    .checkoutUrl(paymentLinkResponse.getPayment_link_url())
                    .message("Payment initiated successfully")
                    .success(true)
                    .build();

            payment.setGatewayOrderId(paymentLinkResponse.getPayment_link_id());

            payment.setPaymentStatus(PaymentStatus.PROCESSING);
        }

        paymentRepository.save(payment);
        return response;
    }

    @Override
    @Transactional
    public PaymentDTO verifyPayment(PaymentVerifyRequest paymentVerifyRequest) {

        JSONObject paymentDetails = razorpayService.fetchPaymentDetails(paymentVerifyRequest.getRazorPaymentId());

        JSONObject notes = paymentDetails.getJSONObject("notes");
        Long paymentId = notes.optLong("payment_id");

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(()->new PaymentNotFoundException("Payment not found for Id "+paymentId));

        // Already processed: don't re-check or change anything
        if (payment.getPaymentStatus() == PaymentStatus.SUCCESS) {
            return paymentMapper.toDTO(payment);
        }

        boolean isValid = razorpayService.isValidPayment(paymentDetails);

        if(PaymentGateway.RAZORPAY == payment.getPaymentGateway())
        {
            if(isValid)
            {
                payment.setGatewayPaymentId(paymentVerifyRequest.getRazorPaymentId());
            }
        }
        if(isValid)
        {
            payment.setPaymentStatus(PaymentStatus.SUCCESS);
            payment.setCompletedAt(LocalDateTime.now());
            payment = paymentRepository.save(payment);

            paymentEventPublisher.publishPaymentSuccessEvent(payment);
        } else {
            payment.setPaymentStatus(PaymentStatus.FAILURE);
            payment.setFailureReason("Payment verification failed");
            payment = paymentRepository.save(payment);
        }

        return paymentMapper.toDTO(payment);
    }

    @Transactional(readOnly = true)
    @Override
    public PaymentDTO getMyPayment(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId).orElseThrow(()-> new PaymentNotFoundException("Payment not found for Id "+paymentId));

        UserDTO user = userService.getCurrentUser();

        if(!user.getId().equals(payment.getUser().getId())){
            throw new AccessDeniedException(
                    "You do not allowed to view this payment."
            );
        }

        return paymentMapper.toDTO(payment);
    }

    @Override
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponseDTO<PaymentDTO> getAllPayments(PaymentSearchRequestDTO paymentSearchRequestDTO) {

        Pageable pageable = createPageable(
                paymentSearchRequestDTO.getPage(),
                paymentSearchRequestDTO.getSize(),
                paymentSearchRequestDTO.getSortBy(),
                paymentSearchRequestDTO.getSortDirection()
        );

        Page<Payment> paymentsPage = paymentRepository.searchPayments(paymentSearchRequestDTO.getStatus(),paymentSearchRequestDTO.getType(),paymentSearchRequestDTO.getUserId(),pageable);

        List<PaymentDTO> payments = paymentsPage.getContent()
                .stream()
                .map(paymentMapper::toDTO)
                .toList();

        return PageResponseDTO.<PaymentDTO>builder()
                .content(payments)
                .pageNumber(paymentsPage.getNumber())
                .pageSize(paymentsPage.getSize())
                .totalPages(paymentsPage.getTotalPages())
                .totalElements(paymentsPage.getTotalElements())
                .first(paymentsPage.isFirst())
                .last(paymentsPage.isLast())
                .empty(paymentsPage.isEmpty())
                .build();
    }

    @Override
    @Transactional
    public int expireStalePayments() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(staleHours);
        List<Payment> stale = paymentRepository.findByPaymentStatusInAndCreatedAtBefore(List.of(PaymentStatus.PROCESSING,PaymentStatus.PENDING),cutoff);

        for(Payment payment:stale){
            //1. Mark payment failure
            payment.setPaymentStatus(PaymentStatus.FAILURE);
            payment.setFailureReason("Expired: not completed within "+staleHours+" hours");
            paymentRepository.save(payment);

            //2. if its membership payment with a subscription that is not active
            Subscription subscription = payment.getSubscription();
            if(payment.getPaymentType().equals(PaymentType.MEMBERSHIP) && subscription!=null &&  !Boolean.TRUE.equals(subscription.getActive())){

                subscription.setCancelledAt(LocalDateTime.now());
                subscription.setCancellationReason("Payment not completed");
                subscriptionRepository.save(subscription);
            }
        }
        return stale.size();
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
