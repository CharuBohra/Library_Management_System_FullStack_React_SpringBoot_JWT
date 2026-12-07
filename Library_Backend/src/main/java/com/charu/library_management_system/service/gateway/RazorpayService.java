package com.charu.library_management_system.service.gateway;

import com.charu.library_management_system.dto.responseDTO.PaymentLinkResponse;
import com.charu.library_management_system.enums.PaymentType;
import com.charu.library_management_system.exception.FineNotFoundException;
import com.charu.library_management_system.exception.PaymentGatewayException;
import com.charu.library_management_system.models.Fine;
import com.charu.library_management_system.models.Payment;
import com.charu.library_management_system.models.SubscriptionPlan;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.FineRepository;
import com.charu.library_management_system.service.FineService;
import com.charu.library_management_system.service.SubscriptionPlanService;
import com.razorpay.PaymentLink;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Slf4j
public class RazorpayService {

    private final SubscriptionPlanService subscriptionPlanService;
    private final FineRepository fineRepository;

    @Value("${razorpay.key.id}")
    private String razorId;

    @Value(("${razorpay.key.secret}"))
    private String razorSecret;

    @Value("${razorpay.callback.base-url}")
    private String baseUrl;

    public PaymentLinkResponse createPaymentLink(User user , Payment payment)
    {
        try{
            RazorpayClient razorpayClient = new RazorpayClient(razorId,razorSecret);
            Long amountInPaisa = payment.getAmount().multiply(BigDecimal.valueOf(100)).longValueExact();

            JSONObject paymentLinkRequest = new JSONObject();

            paymentLinkRequest.put("amount", amountInPaisa);
            paymentLinkRequest.put("currency", payment.getCurrency());
            paymentLinkRequest.put("description", payment.getDescription());

            JSONObject customer = new JSONObject();
            customer.put("email",user.getEmail());
            customer.put("name",user.getFullName());
            if(user.getPhone()!=null)
            {
                customer.put("phone",user.getPhone());
            }

            paymentLinkRequest.put("customer", customer);

            JSONObject notify = new JSONObject();
            notify.put("email",true);
            notify.put("phone", user.getPhone()!=null);

            paymentLinkRequest.put("notify",notify);

            paymentLinkRequest.put("reminder_enable",true);

            String successUrl = baseUrl + "/api/payments/payment_success/"+ payment.getId();

            paymentLinkRequest.put("callback_url",successUrl);
            paymentLinkRequest.put("callback_method","get");

            JSONObject notes = new JSONObject();
            notes.put("user_id",user.getId());
            notes.put("payment_id",payment.getId());
            if(payment.getPaymentType()== PaymentType.MEMBERSHIP)
            {
                notes.put("subscription_id",payment.getSubscription().getId());
                notes.put("plan", payment.getSubscription().getPlan().getPlanCode());
                notes.put("type",PaymentType.MEMBERSHIP);
            }else if(payment.getPaymentType()== PaymentType.FINE)
            {
                notes.put("fine_id",payment.getFine().getId());
                notes.put("type",PaymentType.FINE);
            }
            
            paymentLinkRequest.put("notes",notes);
            
            PaymentLink paymentLink = razorpayClient.paymentLink.create(paymentLinkRequest);
            
            String paymentUrl = paymentLink.get("short_url");
            String paymentId = paymentLink.get("id");

            return PaymentLinkResponse.builder()
                    .payment_link_url(paymentUrl)
                    .payment_link_id(paymentId)
                    .build();

        } catch (RazorpayException e) {
            log.warn("Razorpay create payment link failed: {} ",e.getMessage());
            throw new PaymentGatewayException("Payment gateway request failed",e);
        }
    }

    public JSONObject fetchPaymentDetails(String paymentId)
    {
        try{
            RazorpayClient razorpayClient = new RazorpayClient(razorId,razorSecret);
            com.razorpay.Payment payment = razorpayClient.payments.fetch(paymentId);
            return payment.toJson();
        } catch (RazorpayException e) {
            log.warn("Razorpay fetch payment failed: {} ",e.getMessage());
            throw new PaymentGatewayException("Payment gateway request failed",e);
        }
    }

    public boolean isValidPayment(JSONObject paymentDetails)
    {
        try{
            String status = paymentDetails.optString("status");
            long amount = paymentDetails.optLong("amount");
            BigDecimal amountInRupees = BigDecimal.valueOf(amount).divide(BigDecimal.valueOf(100));

            JSONObject notes = paymentDetails.getJSONObject("notes");
            String paymentType = notes.optString("type");

            //check status
            if(!"captured".equalsIgnoreCase(status))
            {
                return false;
            }
            //check expected amount
            if(paymentType.equals(PaymentType.MEMBERSHIP.toString()))
            {
                String planCode = notes.optString("plan");
                SubscriptionPlan subscriptionPlan = subscriptionPlanService.getSubscriptionByPlanCode(planCode);
                return amountInRupees.compareTo(subscriptionPlan.getPrice())==0;
            }else if(paymentType.equals(PaymentType.FINE.toString()))
            {
                Long fineId = notes.optLong("fine_id");
                Fine fine = fineRepository.findById(fineId)
                        .orElseThrow(()->new FineNotFoundException("Fine not found for ID "+fineId));
                return amountInRupees.compareTo(fine.getAmount())==0;
            }

            return false;
        } catch (Exception e) {
            return false;
        }
    }

}
