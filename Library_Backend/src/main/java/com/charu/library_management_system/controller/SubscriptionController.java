package com.charu.library_management_system.controller;

import com.charu.library_management_system.dto.SubscriptionDTO;
import com.charu.library_management_system.dto.requestDTO.SubscriptionSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.ApiResponse;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.dto.responseDTO.PaymentInitiateResponse;
import com.charu.library_management_system.service.SubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    @PostMapping("/subscribe")
    public ResponseEntity<PaymentInitiateResponse> subscribeToPlan(@Valid @RequestBody SubscriptionDTO subscriptionDTO)
    {
        PaymentInitiateResponse subscription = subscriptionService.subscribe(subscriptionDTO);
        return ResponseEntity.ok(subscription);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponseDTO<SubscriptionDTO>> getAllSubscriptions(@Valid @ModelAttribute SubscriptionSearchRequestDTO subscriptionSearchRequestDTO){
        PageResponseDTO<SubscriptionDTO> subscriptions = subscriptionService.getAllSubscriptions(subscriptionSearchRequestDTO);
        return ResponseEntity.ok(subscriptions);
    }

    @PostMapping("/deactivate-expired")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> deactivateExpiredSubscriptions()
    {
        subscriptionService.deactivateExpiredSubscriptions();
        ApiResponse apiResponse = new ApiResponse("Deactivated expired subscriptions",true);
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/active")
    public ResponseEntity<SubscriptionDTO> getUserActiveSubscription()
    {
        SubscriptionDTO subscriptionDTO = subscriptionService.getUsersActiveSubscription();
        return ResponseEntity.ok(subscriptionDTO);
    }

    @PostMapping("/{subscriptionId}/cancel")
    public ResponseEntity<SubscriptionDTO> cancelSubscription(@PathVariable("subscriptionId") Long id ,
                                                              @RequestParam(required = false) String reason){
        SubscriptionDTO subscription = subscriptionService.cancelSubscription(id,reason);
        return ResponseEntity.ok(subscription);
    }
}
