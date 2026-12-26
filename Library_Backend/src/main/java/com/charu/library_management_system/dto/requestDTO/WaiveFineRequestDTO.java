package com.charu.library_management_system.dto.requestDTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WaiveFineRequestDTO {

    @NotNull(message = "Fine ID is required to waive the fine for user")
    private Long fineId;

    @NotBlank(message = "A reason is required to waive a fine")
    @Size(min=5 ,max = 500, message = "reason should be at least 5 characters and not exceed more than 500 characters")
    private String reason;
}
