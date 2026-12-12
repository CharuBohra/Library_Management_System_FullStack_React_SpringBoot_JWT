package com.charu.library_management_system.service;

public interface ReservationQueueService {
    boolean promoteNextInQueue( Long bookId);

    void releaseHoldAndPromote(Long bookId);

    int expireHolds();
}
