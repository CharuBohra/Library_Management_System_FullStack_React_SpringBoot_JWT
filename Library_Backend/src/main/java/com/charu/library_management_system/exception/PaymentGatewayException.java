package com.charu.library_management_system.exception;

public class PaymentGatewayException extends RuntimeException {
    public PaymentGatewayException(String message ,Throwable cause) {
        super(message,cause);
    }
}
